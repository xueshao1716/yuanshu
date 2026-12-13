// engine/mcp-client.mjs —— MCP client，连接外部 MCP server（Windows-MCP 等），2026-10-08
// 支持 streamable-http 和 SSE 传输；动态发现工具并注册到元枢工具集。
// autoStart: 配置了 cmd 就自动 spawn 进程，不用用户手动跑 shell。
import { randomUUID } from 'node:crypto';
import { negotiationPlan, initializeParams, discoverParams, shouldFallback, answerServerRequest, isToolsListChanged, normalizeToolList } from './mcp-protocol.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { registerMcpToolTraits } from './yuanshu-sandbox.mjs';

// ── 自动启动子进程 ───────────────────────────────────────────────────────────
const spawnedProcesses = new Map(); // name -> ChildProcess

export async function autoStartServer(serverCfg) {
  if (!serverCfg.cmd) return; // 无 cmd 配置，跳过
  if (spawnedProcesses.has(serverCfg.name)) return; // 已启动

  const [exe, ...args] = serverCfg.cmd.split(/\s+/);
  const child = spawn(exe, args, {
    detached: false,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
    shell: process.platform === 'win32', // Windows 上 uvx 需要 shell
  });
  spawnedProcesses.set(serverCfg.name, child);
  child.on('error', e => { spawnedProcesses.delete(serverCfg.name); console.log(`[MCP:${serverCfg.name}] 启动失败：${e.message}`); });

  child.stderr?.on('data', chunk => {
    const msg = chunk.toString().trim();
    if (msg) console.log(`[MCP:${serverCfg.name}] ${msg.slice(0, 120)}`);
  });
  child.on('exit', (code) => {
    spawnedProcesses.delete(serverCfg.name);
    console.log(`[MCP:${serverCfg.name}] 进程退出，code=${code}`);
  });

  // 等待 server 启动就绪（轮询 url，最多 10s）
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    try {
      await fetch(serverCfg.url, { method: 'POST', signal: AbortSignal.timeout(1000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: '0', method: 'ping', params: {} }) });
      return; // 连上了
    } catch {
      await new Promise(r => setTimeout(r, 600));
    }
  }
  // 超时也不报错，继续尝试连接
}

export function stopServer(name) {
  const child = spawnedProcesses.get(name);
  if (child) { child.kill(); spawnedProcesses.delete(name); }
}

// ── 持久化配置 ──────────────────────────────────────────────────────────────
export function getMcpConfigPath(wsRoot) {
  return path.join(wsRoot, '.yuanshu', 'mcp-servers.json');
}

export function loadMcpConfig(wsRoot) {
  try {
    const p = getMcpConfigPath(wsRoot);
    if (!fs.existsSync(p)) return { servers: [] };
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch { return { servers: [] }; }
}

export function saveMcpConfig(wsRoot, cfg) {
  const p = getMcpConfigPath(wsRoot);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(cfg, null, 2), 'utf8');
}

// ── stdio 传输连接（2026-10-12 接 REA：`rea mcp` 是 stdio 服务）────────────────
// 协议：MCP stdio = 按行分隔的 JSON-RPC 2.0。子进程由本管理器托管，随 disconnect/进程退出回收。
const stdioChildren = new Map(); // name -> ChildProcess

export function stopStdioServer(name) {
  const child = stdioChildren.get(name);
  if (child) { try { child.kill(); } catch {} stdioChildren.delete(name); }
}
process.on('exit', () => { for (const c of stdioChildren.values()) { try { c.kill(); } catch {} } });

export function createStdioConnection({ name, cmd, cwd, timeoutMs = 120000, protocol = 'auto' }) {
  const protocolOpt = protocol || 'auto';
  let tools = [], connected = false, error = null;
  const pending = new Map();
  let child = null, buf = '';
  // server 会问"你的工作区根是什么"（roots/list）；我们能给的就是这个子进程的工作目录
  const cwdForRoots = () => (cwd ? [cwd] : []);
  const rpc = (method, params = {}) => new Promise((resolve, reject) => {
    if (!child || !child.stdin?.writable) return reject(new Error(`MCP ${name}: stdio 服务未在运行`));
    const id = randomUUID();
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`MCP ${name}: ${method} 超时`)); }, timeoutMs);
    pending.set(id, { resolve: v => { clearTimeout(timer); resolve(v); }, reject: e => { clearTimeout(timer); reject(e); } });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
  const handleLine = (line) => {
    const text = line.trim();
    if (!text || !text.startsWith('{')) return;
    let msg;
    try { msg = JSON.parse(text); } catch { return; }
    if (msg.id !== undefined && pending.has(msg.id)) {
      const entry = pending.get(msg.id); pending.delete(msg.id);
      if (msg.error) entry.reject(new Error(`MCP ${name}: ${msg.error.message || JSON.stringify(msg.error)}`));
      else entry.resolve(msg.result);
      return;
    }
    // server → client 的请求（roots/list、ping…）：必须应答，否则 server 会一直等应答
    if (msg.id !== undefined && msg.method) {
      const ans = answerServerRequest({ method: msg.method, roots: rootsForAnswer() });
      const reply = ans.handled
        ? { jsonrpc: '2.0', id: msg.id, result: ans.result }
        : { jsonrpc: '2.0', id: msg.id, error: ans.error };
      try { child?.stdin?.write(JSON.stringify(reply) + '\n'); } catch {}
      return;
    }
    // 工具列表变化：重新拉一次，让模型看到新工具（拉失败就保留旧列表，不影响既有连接）
    if (isToolsListChanged(msg)) void refreshTools().catch(() => {});
  };
  const rootsForAnswer = () => (typeof cwdForRoots === 'function' ? cwdForRoots() : [cwdForRoots]).filter(Boolean);
  async function refreshTools() {
    const result = await rpc('tools/list', {});
    tools = normalizeToolList(result, name);
    return tools;
  }
  async function connect() {
    try {
      // cmd 是整条命令行（含空格/参数），所有平台都必须走 shell；否则 Linux 上整串当可执行名 → ENOENT
      child = spawn(cmd, { cwd: cwd || undefined, shell: true, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
      // spawn 失败（ENOENT 等）只让本次连接失败，绝不能变成未捕获异常拖垮整个服务
      child.on('error', e => { error = e.message; connected = false; for (const [, entry] of pending) entry.reject(new Error(`MCP ${name}: 启动失败 ${e.message}`)); pending.clear(); });
      stdioChildren.set(name, child);
      child.stdout.setEncoding('utf8');
      child.stdout.on('data', chunk => {
        buf += chunk;
        const lines = buf.split('\n');
        buf = lines.pop() || '';
        for (const l of lines) handleLine(l);
      });
      child.stderr.setEncoding('utf8');
      child.stderr.on('data', chunk => { const m = chunk.trim(); if (m) console.log(`[MCP:${name}] ${m.slice(0, 120)}`); });
      child.on('exit', code => { stdioChildren.delete(name); child = null; connected = false;
        for (const [, entry] of pending) entry.reject(new Error(`MCP ${name}: 进程退出 code=${code}`)); pending.clear(); });
      // 2026-12-13：按协商计划握手——老 server 只认 initialize，新 server 可能只认 server/discover。
      // 顺序由 mcp-protocol.negotiationPlan 决定（纯函数，有单测），这里只负责按顺序试。
      let handshakeDone = false, lastErr = null, protocolUsed = '';
      for (const step of negotiationPlan({ protocol: protocolOpt })) {
        try {
          if (step.kind === 'discover') {
            await rpc('server/discover', discoverParams());
          } else {
            await rpc('initialize', initializeParams(step.version));
            child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
          }
          protocolUsed = step.version;
          handshakeDone = true;
          break;
        } catch (e) {
          lastErr = e;
          // 只有"明确不认这个方式"才换下一种；进程已退出/其它硬错误直接失败，别浪费时间
          if (!shouldFallback(e)) throw e;
        }
      }
      if (!handshakeDone) throw lastErr || new Error(`MCP ${name}: 握手失败`);
      if (protocolUsed) console.log(`  [MCP:${name}] 协商协议 ${protocolUsed}`);
      const result = await rpc('tools/list', {});
      tools = normalizeToolList(result, name);
      connected = true; error = null;
      return tools;
    } catch (e) { connected = false; error = e.message; tools = [];
      try { child?.kill(); } catch {} stdioChildren.delete(name); child = null;
      throw e;
    }
  }
  async function callTool(toolName, args = {}) {
    return rpc('tools/call', { name: toolName, arguments: args });
  }
  const status = () => ({ name, cmd, transport: 'stdio', connected, error, toolCount: tools.length });
  const getTools = () => tools;
  const kill = () => { try { child?.kill(); } catch {} stdioChildren.delete(name); };
  return { connect, callTool, status, getTools, kill };
}

// ── 单个 MCP server 连接 ─────────────────────────────────────────────────────
// 协议：JSON-RPC 2.0，通过 HTTP POST (streamable-http) 或 SSE 传输。
// Windows-MCP 默认是 streamable-http；SSE 也支持。

export function createMcpConnection({ url, name, transport = 'streamable-http', protocol = 'auto' }) {
  const protocolOpt = protocol || 'auto';
  let tools = [];        // 已发现的工具列表
  let connected = false;
  let error = null;

  // JSON-RPC over HTTP POST（streamable-http 模式）
  async function rpc(method, params = {}) {
    const body = JSON.stringify({ jsonrpc: '2.0', id: randomUUID(), method, params });
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json, text/event-stream' },
      body,
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`MCP server ${name} HTTP ${res.status}`);
    const ct = res.headers.get('content-type') || '';
    // streamable-http 可能回 SSE 流，也可能直接回 JSON
    if (ct.includes('text/event-stream')) {
      return await readSseResponse(res);
    }
    const json = await res.json();
    if (json.error) throw new Error(`MCP ${name}: ${json.error.message || JSON.stringify(json.error)}`);
    return json.result;
  }

  // 读取 SSE 响应流，找第一条有 result 的消息
  async function readSseResponse(res) {
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = '';
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() || '';
      for (const line of lines) {
        if (!line.startsWith('data:')) continue;
        try {
          const msg = JSON.parse(line.slice(5).trim());
          if (msg.result !== undefined) return msg.result;
          if (msg.error) throw new Error(`MCP ${name}: ${msg.error.message}`);
        } catch (e) { if (e.message.startsWith('MCP')) throw e; }
      }
    }
    throw new Error(`MCP ${name}: SSE 流结束无结果`);
  }

  // 初始化握手 + 发现工具
  async function connect() {
    try {
      // 2026-12-13：与 stdio 走同一套协商计划（老握手优先，被明确拒绝再试无状态修订）
      let handshakeDone = false, lastErr = null, protocolUsed = '';
      for (const step of negotiationPlan({ protocol: protocolOpt })) {
        try {
          if (step.kind === 'discover') await rpc('server/discover', discoverParams());
          else await rpc('initialize', initializeParams(step.version));
          protocolUsed = step.version;
          handshakeDone = true;
          break;
        } catch (e) {
          lastErr = e;
          if (!shouldFallback(e)) throw e;
        }
      }
      if (!handshakeDone) throw lastErr || new Error(`MCP ${name}: 握手失败`);
      if (protocolUsed) console.log(`  [MCP:${name}] 协商协议 ${protocolUsed}`);
      // 发现工具列表
      const result = await rpc('tools/list', {});
      tools = normalizeToolList(result, name);
      connected = true;
      error = null;
      return tools;
    } catch (e) {
      connected = false;
      error = e.message;
      tools = [];
      throw e;
    }
  }

  // 调用工具
  async function callTool(toolName, args = {}) {
    const result = await rpc('tools/call', { name: toolName, arguments: args });
    // MCP 工具结果格式：{ content: [{type, text|data}], isError? }
    return result;
  }

  const status = () => ({ name, url, transport, connected, error, toolCount: tools.length });
  const getTools = () => tools;

  return { connect, callTool, status, getTools };
}

// ── MCP 管理器：管理多个连接 ───────────────────────────────────────────────
export function createMcpManager({ wsRoot }) {
  const connections = new Map(); // name -> connection
  // 2026-10-12 修复：wsRoot 支持传函数延迟求值——原先在 server.mjs 模块顶层传 WS_ROOT（空串，
  // initWorkspaceApi 之后才赋值），bootAll/status/save 全部读错目录（进程 cwd/.yuanshu）。
  const ws = () => (typeof wsRoot === 'function' ? wsRoot() : wsRoot);

  function load() {
    const cfg = loadMcpConfig(ws());
    return cfg.servers || [];
  }

  function save(servers) {
    saveMcpConfig(ws(), { servers });
  }

  // 启动时连接所有已启用的 server
  async function bootAll() {
    const servers = load();
    const results = [];
    for (const s of servers) {
      if (!s.enabled) continue;
      try {
        let conn;
        if (s.transport === 'stdio') {
          // 2026-10-12 接 REA：stdio 服务由连接内部托管子进程
          conn = createStdioConnection({ name: s.name, cmd: s.cmd, cwd: s.cwd, protocol: s.protocol });
        } else {
          // 2026-10-08 autoStart：配置了 cmd 就自动 spawn 进程，不用用户手跑 shell
          await autoStartServer(s);
          conn = createMcpConnection({ url: s.url, name: s.name, transport: s.transport || 'streamable-http', protocol: s.protocol });
        }
        await conn.connect();
        connections.set(s.name, conn);
        results.push({ name: s.name, ok: true, tools: conn.getTools().length });
      } catch (e) {
        results.push({ name: s.name, ok: false, error: e.message });
      }
    }
    return results;
  }

  // 连接单个 server
  async function connect(serverCfg) {
    let conn;
    if (serverCfg.transport === 'stdio') {
      // 2026-10-12 接 REA：stdio 服务由连接内部托管子进程
      conn = createStdioConnection({ name: serverCfg.name, cmd: serverCfg.cmd, cwd: serverCfg.cwd, protocol: serverCfg.protocol });
    } else {
      // 2026-10-08 autoStart：配置了 cmd 就自动 spawn 进程，不用用户手跑 shell
      await autoStartServer(serverCfg);
      conn = createMcpConnection({ url: serverCfg.url, name: serverCfg.name, transport: serverCfg.transport || 'streamable-http', protocol: serverCfg.protocol });
    }
    await conn.connect();
    connections.set(serverCfg.name, conn);
    return allTools().filter(t => t.serverName === serverCfg.name);
  }

  // 断开单个 server
  function disconnect(name) {
    connections.delete(name);
    stopStdioServer(name); // stdio 子进程一并回收（无则 no-op）
  }

  // 所有已连接工具的扁平列表（去重）
  function allTools() {
    const list = [];
    const taken = new Set();
    for (const conn of connections.values()) {
      for (const t of conn.getTools()) {
        let exposedName = t.name;
        if (taken.has(exposedName)) exposedName = `${String(t.serverName).replace(/[^A-Za-z0-9_-]/g, '_')}__${t.name}`;
        taken.add(exposedName);
        list.push({ ...t, exposedName });
      }
    }
    return list;
  }

  // 调用工具（找到对应 server 的连接转发）
  async function callTool(toolName, args = {}) {
    const target = allTools().find(t => t.exposedName === toolName);
    for (const conn of connections.values()) {
      const tools = conn.getTools();
      const rawName = target ? target.name : toolName;
      if (target ? target.serverName === conn.status().name && tools.some(t => t.name === rawName) : tools.some(t => t.name === toolName)) {
        const result = await conn.callTool(rawName, args);
        // 把 MCP content 数组转成文本
        if (result?.content) {
          const text = result.content.map(c => c.text || c.data || '').join('\n');
          return { text, isError: !!result.isError };
        }
        return { text: JSON.stringify(result), isError: false };
      }
    }
    throw new Error(`MCP 工具 ${toolName} 未找到已连接的 server`);
  }

  // 重连单个 server
  async function reconnect(name) {
    const servers = load();
    const cfg = servers.find(s => s.name === name);
    if (!cfg) throw new Error(`未找到 MCP server 配置：${name}`);
    disconnect(name);
    return await connect(cfg);
  }

  const status = () => {
    const servers = load();
    return servers.map(s => {
      const conn = connections.get(s.name);
      return conn ? { ...conn.status(), enabled: s.enabled } : { name: s.name, url: s.url, enabled: s.enabled, connected: false, error: null, toolCount: 0 };
    });
  };

  return { bootAll, connect, disconnect, reconnect, allTools, callTool, status, load, save };
}

// ── 把 MCP 工具转成元枢工具 schema 格式 ─────────────────────────────────────
export function mcpToolToSchema(mcpTool) {
  const exposed = mcpTool.exposedName || mcpTool.name;
  registerMcpToolTraits(`mcp_${exposed}`, { readOnly: mcpTool.readOnly === true });
  return {
    type: 'function',
    function: {
      name: `mcp_${exposed}`,  // 加前缀避免和内置工具冲突；跨 server 重名的后来者带 server 名前缀
      description: `[MCP:${mcpTool.serverName}] ${mcpTool.description}`,
      parameters: mcpTool.inputSchema,
    },
    _mcpTool: mcpTool.name,           // 原始工具名，供执行时还原
    _mcpServer: mcpTool.serverName,
  };
}

export function mcpToolName(name) {
  // 执行时把 mcp_ 前缀去掉，找对应的 MCP 工具
  return name.startsWith('mcp_') ? name.slice(4) : name;
}
