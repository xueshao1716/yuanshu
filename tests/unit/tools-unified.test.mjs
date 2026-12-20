// ===== tools-unified.test.mjs —— 统一工具集单测（安全防线 + 文件工具 + 执行器工厂）=====
import { test } from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  BASE_TOOL_SCHEMAS, SHARE_PROJECT_SCHEMA, executeShareProject, createUnifiedToolExecutor, rewriteInlineCode, rewriteCmdForWin32, ensureCommandDirectories, webSearchTool, stripHtml,
} from "../../engine/tools/unified-tools.mjs";
import { matchDenyRule, isProtectedPath, safeJoin, DANGEROUS_CMD_RE, INTERACTIVE_CMD_RE } from "../../engine/tools/security.mjs";
import { commandTouchesSensitive } from "../../engine/tools/secrets-guard.mjs";

// Windows：刚被 kill 的 shell 会攥着它当初的 cwd（临时目录）几百毫秒，期间 rmSync 报 EPERM。
async function rmTempDir(dir, timeoutMs = 8000) {
  const started = Date.now();
  for (;;) {
    try { fs.rmSync(dir, { recursive: true, force: true }); return; } catch (err) {
      const retriable = ["EPERM", "EBUSY", "ENOTEMPTY", "EACCES"].includes(err?.code);
      if (!retriable || Date.now() - started > timeoutMs) throw err;
      await new Promise((r) => setTimeout(r, 150));
    }
  }
}

test("engine/tools 安全线（security.mjs）", (t) => {
  t.test("deny 规则：隧道/强推git/系统篡改/密钥写入命中", () => {
    assert.equal(matchDenyRule("cloudflared tunnel run")?.id, "no-tunnel");
    assert.equal(matchDenyRule("ngrok http 8080")?.id, "no-tunnel");
    assert.equal(matchDenyRule("git push -f origin main")?.id, "no-force-git");
    assert.equal(matchDenyRule("reg delete HKLM\\Soft")?.id, "no-system-mutate");
    assert.equal(matchDenyRule("echo password >> .env")?.id, "no-secrets-write");
    assert.equal(matchDenyRule("Start-Process node node_modules/.bin/vite.js --port 5173")?.id, "no-second-server");
    assert.equal(matchDenyRule("cd D:/pi-web && node server.mjs")?.id, "no-second-server");
    assert.equal(matchDenyRule('curl -s -X POST http://127.0.0.1:8787/api/image -d "{}"')?.id, "no-self-image-api");
  });
  t.test("deny 规则：正常命令不误伤", () => {
    assert.equal(matchDenyRule("node --check server.mjs"), null);
    assert.equal(matchDenyRule("git status"), null);
    assert.equal(matchDenyRule("dir /b"), null);
    assert.equal(matchDenyRule("curl -s http://127.0.0.1:8787/api/health"), null);
  });
  t.test("危险命令正则：rm -rf / format / shutdown", () => {
    assert.ok(DANGEROUS_CMD_RE.test("rm -rf /"));
    assert.ok(DANGEROUS_CMD_RE.test("format C:"));
    assert.ok(DANGEROUS_CMD_RE.test("shutdown /s"));
    assert.ok(DANGEROUS_CMD_RE.test("rm script.js")); // 原版语义：rm 一律拦截（flag 组可选）
  });
  t.test("交互命令正则", () => {
    assert.ok(INTERACTIVE_CMD_RE.test("npm login"));
    assert.ok(!INTERACTIVE_CMD_RE.test("npm install lodash"));
  });
  t.test("受保护路径：人格/宪法/凭据只读", () => {
    assert.ok(isProtectedPath("D:/pi-workspace/APPEND_SYSTEM.md"));
    assert.ok(isProtectedPath("/home/x/SOUL"));
    assert.ok(isProtectedPath("D:/x/宪法.json"));
    assert.ok(isProtectedPath("C:/Users/x/.token"));
    assert.ok(!isProtectedPath("D:/pi-workspace/记忆.md"));
    assert.ok(!isProtectedPath("D:/x/token.md")); // .token 结尾才算，token.md 不算
  });
  t.test("safeJoin：工作空间内放行、../ 越权拒绝", () => {
    const root = "D:\\ws";
    assert.ok(safeJoin(root, "工程/a.txt")?.startsWith(root));
    assert.equal(safeJoin(root, "../outside.txt"), null);
    assert.equal(safeJoin(root, "a/../../b.txt"), null); // 解析后跳出 root
  });
});

test("凭据防护：Object.keys 不是密钥文件", () => {
  const listModels = "node -e \"fetch('http://127.0.0.1:8787/api/models').then(r=>r.json()).then(d=>{console.log('keys:',Object.keys(d).slice(0,15).join(','))})\"";
  assert.equal(commandTouchesSensitive(listModels), false, "JS 的 Object.keys 不能当成 .key 文件");
  assert.equal(commandTouchesSensitive("console.log(Object.keys(data))"), false);
  assert.equal(commandTouchesSensitive("type auth.json"), true);
  assert.equal(commandTouchesSensitive("Get-Content .token"), true);
  assert.equal(commandTouchesSensitive("type D:\\\\secret\\\\id_rsa"), true);
});

test("share_project：统一工具可复制项目并返回稳定公网链接", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "yuanshu-share-"));
  const project = path.join(root, "demo");
  fs.mkdirSync(project, { recursive: true });
  fs.writeFileSync(path.join(project, "index.html"), "<h1>demo</h1>");
  const result = await executeShareProject({ path: "demo" }, {
    cwd: root,
    safePath: (p) => safeJoin(root, p),
    shareDir: path.join(root, "published"),
    host: "share.example.test",
    port: 8644,
    isPortOpen: async () => true,
  });
  assert.equal(result.isError, false);
  assert.match(result.text, /https:\/\/share\.example\.test\/demo\//);
  assert.equal(fs.readFileSync(path.join(root, "published", "demo", "index.html"), "utf8"), "<h1>demo</h1>");
  assert.equal(SHARE_PROJECT_SCHEMA.function.name, "share_project");
});

test("share_project：分享服务未运行时不伪造成功链接", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "yuanshu-share-down-"));
  fs.mkdirSync(path.join(root, "demo"), { recursive: true });
  fs.writeFileSync(path.join(root, "demo", "index.html"), "ok");
  const result = await executeShareProject({ path: "demo" }, {
    cwd: root,
    safePath: (p) => safeJoin(root, p),
    shareDir: path.join(root, "published"),
    isPortOpen: async () => false,
  });
  assert.equal(result.isError, true);
  assert.match(result.text, /8644|分享服务|分享域名/);
  assert.doesNotMatch(result.text, /✅ 已分享到外网/);
});

test("engine/tools 工具集（unified-tools.mjs）", (t) => {
  t.test("schema：基础工具齐全且为 function 格式", () => {
    // 2026-10-25：新增 pwsh（Windows 原生 PowerShell 通道）。两个 shell 通道挨在一起，
    // 模型选工具时先看到"这台机器有什么壳"。
    const names = BASE_TOOL_SCHEMAS.map((s) => s.function.name);
    // 2026-12-20：新增 audit_digest（动作审计按天压缩摘要；大 JSONL 不再直接喂上下文）。
    assert.deepEqual(names, ["delivery_check", "candidate_compare", "record_taste", "genome_status", "bash", "pwsh", "read", "audit_digest", "write", "edit", "read_url", "web_search"]);
    for (const s of BASE_TOOL_SCHEMAS) assert.equal(s.type, "function");
  });

  t.test("rewriteInlineCode：多行 node -e 改写为临时文件", () => {
    const r = rewriteInlineCode('node -e "const a=1;\nconsole.log(a)"');
    assert.ok(r && r.file.endsWith(".js"));
    assert.equal(r.interp, process.execPath);
  });
  t.test("rewriteInlineCode：简单命令不改写", () => {
    assert.equal(rewriteInlineCode("node --check server.mjs"), null);
    assert.equal(rewriteInlineCode('node -e "console.log(1)"'), null); // 单行无嵌套引号
  });
  t.test("rewriteCmdForWin32：Unix 重定向改成 cmd 认的 nul", () => {
    const out = rewriteCmdForWin32("ls D:/pi-web/public/static/ 2>/dev/null | head -20");
    assert.ok(!out.includes("/dev/null"), "cmd 会把 /dev/null 当成路径");
    assert.ok(/2>nul/i.test(out));
  });
  t.test("ensureCommandDirectories：为 Windows 下载/媒体命令预建中文目录", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "piweb-media-"));
    const target = path.join(root, "生成物", "焦点访谈AI圆桌", "素材", "clip1.mp4");
    ensureCommandDirectories(`curl -L -o "${target}" "https://example.com/clip.mp4"`);
    assert.ok(fs.existsSync(path.dirname(target)));
    fs.rmSync(root, { recursive: true, force: true });
  });
  t.test("bash 工具说明必须写明是 Windows cmd，不要去 curl 出图接口", () => {
    const bash = BASE_TOOL_SCHEMAS.find((s) => s.function.name === "bash");
    assert.ok(/cmd/i.test(bash.function.description));
    assert.ok(/\/api\/image|\.token|5173/i.test(bash.function.description));
  });

  t.test("webSearchTool：HTTP 失败返回错误文案（不抛异常）", async () => {
    const fake = async () => ({ status: 500, ok: false, text: async () => "" });
    const r = await webSearchTool("test", fake);
    assert.match(r, /^（搜索请求失败/);
  });
  t.test("webSearchTool：解析 Bing 结果块 + 跳转链接还原", async () => {
    const real = Buffer.from("https://example.com/page", "utf8").toString("base64");
    const html = `<ol><li class="b_algo"><h2><a href="https://www.bing.com/ck/a?u=a1${real}">示例 <b>标题</b></a></h2><p class="b_lineclamp">这是&amp;摘要</p></li></ol>`;
    const fake = async () => ({ status: 200, ok: true, text: async () => html });
    const r = await webSearchTool("test", fake);
    assert.match(r, /1\. 示例 标题/);
    assert.match(r, /https:\/\/example\.com\/page/); // base64 解码还原真实地址
    assert.match(r, /这是&摘要/); // stripHtml 解实体
  });

  t.test("stripHtml：去标签 + 解 HTML 实体", () => {
    assert.equal(stripHtml("<p>a &amp; b &lt;c&gt;</p>"), "a & b <c>");
  });
});

test("engine/tools 执行器工厂（createUnifiedToolExecutor）", (t) => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "piweb-tools-"));
  // Windows 上刚被 kill 的 shell（cwd 就是这个临时目录）要几百毫秒才放开目录句柄；
  // 期间 rmSync 直接 EPERM（实测 bash/cmd 都会，跟孤儿进程无关）。Node 自带的 maxRetries
  // 在这个错误路径上并不吃重试，所以这里自己轮询。
  t.after(() => rmTempDir(tmp));
  const exec = createUnifiedToolExecutor({
    cwd: () => tmp,
    safePath: (p) => safeJoin(tmp, p),
  });

  t.test("bash：危险命令被拦截", async () => {
    const r = await exec("bash", { command: "rm -rf D:/" });
    assert.equal(r.isError, true);
    assert.match(r.text, /拒绝执行/);
  });
  t.test("bash：deny 规则拦截并报规则 id", async () => {
    const r = await exec("bash", { command: "ngrok http 8080" });
    assert.equal(r.isError, true);
    assert.match(r.text, /宪法规则 no-tunnel/);
  });
  t.test("bash：正常命令执行并返回输出", async () => {
    const r = await exec("bash", { command: "echo hello-tools" });
    assert.equal(r.isError, false);
    assert.match(r.text, /hello-tools/);
  });
  t.test("bash：abort 必须中止已启动的命令", async () => {
    const ac = new AbortController();
    const started = Date.now();
    const p = exec("bash", { command: "node -e \"setTimeout(()=>{},30000)\"" }, { signal: ac.signal });
    setTimeout(() => ac.abort(), 80);
    const r = await p;
    assert.equal(r.isError, true);
    assert.match(r.text, /执行已中断，未收到明确原因/);
    assert.doesNotMatch(r.text, /客户端已断开|用户已取消/);
    assert.ok(Date.now() - started < 8000, "中断后不能再等满 5 分钟");
  });
  t.test("read/write/edit：正常读写改", async () => {
    const w = await exec("write", { path: "a/b.txt", content: "hello" });
    assert.equal(w.isError, false);
    const r = await exec("read", { path: "a/b.txt" });
    assert.equal(r.text, "hello");
    const e = await exec("edit", { path: "a/b.txt", oldText: "hello", newText: "world" });
    assert.equal(e.isError, false);
    assert.equal((await exec("read", { path: "a/b.txt" })).text, "world");
  });
  t.test("write/edit：目标状态已存在时返回幂等成功", async () => {
    await exec("write", { path: "idempotent.txt", content: "same" });
    const same = await exec("write", { path: "idempotent.txt", content: "same" });
    assert.equal(same.isError, false);
    assert.match(same.text, /已是目标内容|幂等/);

    const edited = await exec("edit", { path: "idempotent.txt", oldText: "same", newText: "changed" });
    assert.equal(edited.isError, false);
    const replay = await exec("edit", { path: "idempotent.txt", oldText: "same", newText: "changed" });
    assert.equal(replay.isError, false);
    assert.match(replay.text, /已是目标内容|幂等/);
  });
  t.test("write：路径越权拒绝", async () => {
    const r = await exec("write", { path: "../escape.txt", content: "x" });
    assert.equal(r.isError, true);
    assert.match(r.text, /路径越权/);
  });
  t.test("write：受保护路径只读拒绝", async () => {
    const r = await exec("write", { path: "APPEND_SYSTEM.md", content: "x" });
    assert.equal(r.isError, true);
    assert.match(r.text, /受保护文件/);
  });
  t.test("write：超长内容被分段闸门拦下（并给出分块写法）", async () => {
    // 约 3 万汉字 ≈ 4.5 万 token，超过单次安全写入上限 → 必须拦，否则参数会断在 JSON 中间
    const huge = "中".repeat(30000);
    const r = await exec("write", { path: "big.md", content: huge });
    assert.equal(r.isError, true);
    assert.match(r.text, /拒绝写入 \[分段\]/);
    assert.match(r.text, /append:true/, "要告诉模型怎么分块，不能只说「太大了」");
    assert.equal(fs.existsSync(path.join(tmp, "big.md")), false, "被拦下就不许落盘（半截文件比失败更糟）");
  });
  t.test("write：分块写 —— 首块写入 + append 追加，拼出来必须与原内容一致", async () => {
    const block1 = "第一块：".repeat(200);
    const block2 = "第二块：".repeat(200);
    const w1 = await exec("write", { path: "chunked.txt", content: block1 });
    assert.equal(w1.isError, false);
    const w2 = await exec("write", { path: "chunked.txt", content: block2, append: true });
    assert.equal(w2.isError, false);
    assert.match(w2.text, /已追加/);
    assert.equal((await exec("read", { path: "chunked.txt" })).text, block1 + block2);
    // append 下的幂等检查不能误伤：同一段内容重复追加是合法的（分段重试），必须真追加
    const w3 = await exec("write", { path: "chunked.txt", content: block2, append: true });
    assert.equal(w3.isError, false);
    assert.equal((await exec("read", { path: "chunked.txt" })).text, block1 + block2 + block2);
  });
  t.test("write：schema 里说明了分块协议（模型看得见 append 参数）", () => {
    const w = BASE_TOOL_SCHEMAS.find((s) => s.function.name === "write");
    assert.ok(w.function.parameters.properties.append, "write 必须有 append 参数");
    assert.match(w.function.description, /分块|append/);
  });
  t.test("read：不存在的文件报错", async () => {
    const r = await exec("read", { path: "nope.txt" });
    assert.equal(r.isError, true);
  });
  t.test("未知工具：返回错误而非抛异常", async () => {
    const r = await exec("nonexistent", {});
    assert.equal(r.isError, true);
    assert.match(r.text, /未知工具/);
  });
  t.test("think：返回思考标记（调试工具）", async () => {
    const r = await exec("think", { content: "分析…" });
    assert.ok(!r.isError); // 原版语义：think 成功时无 isError 字段
    assert.equal(r.think, "分析…");
  });
});

// 2026-10-07 真机：git-bash 的 taskkill //F 与 /F 后置写法曾绕过拦截。
test("DANGEROUS_CMD_RE 拦住 taskkill 强杀的各种写法，放过普通查询", () => {
  for (const c of ["taskkill /F /PID 1", "taskkill //F //PID 1", "taskkill /PID 1 /F", "taskkill //PID 1 //F", "TASKKILL /im node.exe /f"])
    assert.ok(DANGEROUS_CMD_RE.test(c), c);
  for (const c of ["taskkill /PID 1", "tasklist /FI \"PID eq 1\"", "taskkill /fi \"x\""])
    assert.ok(!DANGEROUS_CMD_RE.test(c), c);
});
