// 按需取工具：被工具档收起的只给目录，点名后本会话一直带着（2026-11-19）
import { test } from "node:test";
import assert from "node:assert/strict";
import { composeTools, requestToolExec, unlockedFor, _resetToolUnlock, REQUEST_TOOL_NAME } from "../../engine/tool-unlock.mjs";
import { filterToolsByTier } from "../../engine/brain-regions.mjs";
import { toolSandboxNeed } from "../../engine/yuanshu-sandbox.mjs";

const T = (name, description = `${name} 的用途。更多说明`) => ({ type: "function", function: { name, description, parameters: { type: "object", properties: {} } } });
const ALL = [T("read"), T("bash"), T("run_code", "跑一段代码。细节"), T("canvas_write"), T("mcp_x_a"), T("tp_y_b")];
const names = (ts) => ts.map((t) => t.function.name);
const kept = () => filterToolsByTier(ALL, { tooling: 0.5 });

test("收起的工具只给一行目录，并附上 request_tool", () => {
  _resetToolUnlock();
  const { tools, catalog } = composeTools(ALL, kept(), "s1");
  assert.deepEqual(names(tools), ["read", "bash", REQUEST_TOOL_NAME]);
  assert.match(catalog, /run_code：跑一段代码/);
  assert.doesNotMatch(catalog, /细节/);
  assert.match(catalog, /另有 2 个 MCP/);
});

test("点名后下一次组装就带上，且同会话一直保留；别的会话不受影响", () => {
  _resetToolUnlock();
  composeTools(ALL, kept(), "s1");
  const r = requestToolExec({ names: ["run_code", "nope"] }, { sessionId: "s1" });
  assert.equal(r.isError, false);
  assert.match(r.text, /已取回：run_code/);
  assert.match(r.text, /没找到：nope/);
  assert.deepEqual(unlockedFor("s1"), ["run_code"]);
  assert.ok(names(composeTools(ALL, kept(), "s1").tools).includes("run_code"));
  assert.ok(!names(composeTools(ALL, kept(), "s2").tools).includes("run_code"));
});

test("取不回这一轮原始表里没有的工具（值班/唤醒的受限表）", () => {
  _resetToolUnlock();
  const wake = [T("read"), T("run_code")];
  composeTools(wake, filterToolsByTier(wake, { tooling: 0.5 }), "w1");
  const r = requestToolExec({ names: ["bash"] }, { sessionId: "w1" });
  assert.equal(r.isError, true);
  // 即便同会话在别处取回过 bash，受限表里也不会出现
  const { tools } = composeTools(wake, [T("read")], "w1");
  assert.ok(!names(tools).includes("bash"));
});

test("全部取回后不再附 request_tool 和目录；没有会话就不提供", () => {
  _resetToolUnlock();
  composeTools(ALL, kept(), "s1");
  requestToolExec({ names: ["run_code", "canvas_write", "mcp_x_a", "tp_y_b"] }, { sessionId: "s1" });
  const r = composeTools(ALL, kept(), "s1");
  assert.equal(r.catalog, "");
  assert.ok(!names(r.tools).includes(REQUEST_TOOL_NAME));
  assert.equal(composeTools(ALL, kept(), "").catalog, "");
});

test("request_tool 本身按只读算，不要求更高沙箱档", () => {
  assert.equal(toolSandboxNeed("request_tool", {}), "read-only");
});

// 2026-12-02：MCP 按服务分组列目录，报服务名整组取回
const M = (name, srv, viaField = true) => ({ ...T(name, `[MCP:${srv}] ${name} 用途`), ...(viaField ? { _mcpServer: srv } : {}) });
const MCP_ALL = [T("read"), T("bash"), M("mcp_Screenshot", "windows-mcp"), M("mcp_Click", "windows-mcp", false), M("mcp_inspect_x", "rea"), T("mcp_orphan")];

test("目录按 MCP 服务分组；认不出服务的仍只报个数", () => {
  _resetToolUnlock();
  const { catalog } = composeTools(MCP_ALL, filterToolsByTier(MCP_ALL, { tooling: 0.5 }), "g1");
  assert.match(catalog, /MCP 服务 windows-mcp（2 个）：Screenshot、Click/);
  assert.match(catalog, /MCP 服务 rea（1 个）：inspect_x/);
  assert.match(catalog, /另有 1 个 MCP/);
});

test("报服务名（不分大小写）整组取回，取回后目录里那一行消失", () => {
  _resetToolUnlock();
  const kept1 = filterToolsByTier(MCP_ALL, { tooling: 0.5 });
  composeTools(MCP_ALL, kept1, "g1");
  const r = requestToolExec({ names: ["Windows-MCP"] }, { sessionId: "g1" });
  assert.equal(r.isError, false);
  assert.match(r.text, /windows-mcp 的 2 个工具/);
  const after = composeTools(MCP_ALL, kept1, "g1");
  assert.ok(names(after.tools).includes("mcp_Screenshot") && names(after.tools).includes("mcp_Click"));
  assert.doesNotMatch(after.catalog, /windows-mcp/);
  assert.match(after.catalog, /rea（1 个）/);
  assert.equal(requestToolExec({ names: ["nosuch-mcp"] }, { sessionId: "g1" }).isError, true);
});

// 2026-12-03：工具包（tp_）按插件分组，报插件名整组取回
test("工具包按插件分组列目录，报插件名整组取回", () => {
  _resetToolUnlock();
  const P = (name, pack, viaField = true) => ({ ...T(name, `[插件 ${pack}] ${name} 用途`), ...(viaField ? { _toolpack: pack } : {}) });
  const ALL = [T("read"), T("bash"), P("tp_url_inspector_inspect_url", "网页体检（工具包）"), P("tp_url_inspector_ping", "网页体检（工具包）", false)];
  const kept = filterToolsByTier(ALL, { tooling: 0.5 });
  const { catalog } = composeTools(ALL, kept, "p1");
  assert.match(catalog, /插件 网页体检（工具包）（2 个）：tp_url_inspector_inspect_url、tp_url_inspector_ping/);
  assert.doesNotMatch(catalog, /另有/);
  const r = requestToolExec({ names: ["网页体检（工具包）"] }, { sessionId: "p1" });
  assert.equal(r.isError, false);
  assert.match(r.text, /插件 网页体检（工具包） 的 2 个工具/);
  const after = composeTools(ALL, kept, "p1");
  assert.ok(names(after.tools).includes("tp_url_inspector_ping"));
  assert.equal(after.catalog, "");
});

// 2026-12-03：search 只查不取（参考 mcpfs 本地 /search）
test("search 关键词查收起的工具：只返回名字和用途，不解锁", () => {
  _resetToolUnlock();
  const ALL = [T("read"), T("bash"), M("mcp_Screenshot", "windows-mcp"), M("mcp_Click", "windows-mcp"), M("mcp_inspect_x", "rea")];
  const kept = filterToolsByTier(ALL, { tooling: 0.5 });
  composeTools(ALL, kept, "s1");
  const r = requestToolExec({ search: "SCREEN" }, { sessionId: "s1" });
  assert.equal(r.isError, false);
  assert.match(r.text, /mcp_Screenshot：mcp_Screenshot 用途/);
  assert.doesNotMatch(r.text, /mcp_Click|mcp_inspect_x/);
  assert.deepEqual(unlockedFor("s1"), []);
  assert.match(requestToolExec({ search: "nothing-here" }, { sessionId: "s1" }).text, /没有匹配/);
  assert.equal(requestToolExec({}, { sessionId: "s1" }).isError, true);
});
