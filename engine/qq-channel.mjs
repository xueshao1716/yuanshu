// ===== qq-channel.mjs —— QQ 推送通道（2026-12-22）=====
//
// 为什么有：微信（iLink）经常限流 ret=-2，伙伴要一条能兜底的 QQ 推送。
// 两种形态，共用一套「配置 / 状态 / 测试」：
//   · qmsg   —— Qmsg酱 v3（托管，免费，QQ 扫码绑机器人）：POST https://qmsg.zendee.cn/v3/jsend/{key}
//               请求体 { msg, group? }；响应 { success:true, code:0, data:消息ID }。
//               注意：内容里 URL / IPv4 / 连续数字串会被判违规，最好别发链接。
//   · onebot —— 自建 OneBot v11（NapCat / LLOneBot 等）：POST {baseUrl}/send_private_msg | send_group_msg
// 配置和状态只落本机工作区（工程/qq-channel.json、工程/qq-channel-state.json），状态接口只回脱敏尾巴。
import fs from "node:fs";
import path from "node:path";

export const CONFIG_REL = path.join("工程", "qq-channel.json");
export const STATE_REL = path.join("工程", "qq-channel-state.json");
export const QMSG_JSEND = "https://qmsg.zendee.cn/v3/jsend/";
const cfgPath = (ws) => path.join(String(ws || "."), CONFIG_REL);
const statePath = (ws) => path.join(String(ws || "."), STATE_REL);

export const maskSecret = (t) => {
  const s = String(t || "");
  if (!s) return "";
  if (s.length <= 8) return "****";
  return `${s.slice(0, 4)}…${s.slice(-4)}`;
};

export function readConfig(wsRoot) {
  try {
    const j = JSON.parse(fs.readFileSync(cfgPath(wsRoot), "utf8"));
    return j && typeof j === "object" ? j : null;
  } catch { return null }
}

export function validateConfig(b = {}) {
  const provider = String(b.provider || "qmsg").toLowerCase();
  if (!["qmsg", "onebot"].includes(provider)) return { ok: false, error: "provider 只支持 qmsg 或 onebot" };
  if (provider === "qmsg") {
    const key = String(b.key || "").trim();
    if (!key) return { ok: false, error: "Qmsg 的 key 不能为空" };
    if (key.length < 8 || key.length > 128) return { ok: false, error: "key 长度不对（应在 8~128）" };
    if (!/^[A-Za-z0-9._-]+$/.test(key)) return { ok: false, error: "key 含有非法字符" };
    const group = String(b.group || "").trim();
    if (group && !/^\d{5,12}$/.test(group)) return { ok: false, error: "群号应为 5~12 位数字" };
    return { ok: true, config: { provider, key, group: group || undefined } };
  }
  // onebot
  const baseUrl = String(b.baseUrl || "http://127.0.0.1:3000").trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(baseUrl)) return { ok: false, error: "baseUrl 要以 http:// 或 https:// 开头" };
  const userId = String(b.userId || "").trim();
  const group = String(b.group || "").trim();
  if (!userId && !group) return { ok: false, error: "OneBot 需要填 QQ 号（userId）或群号（group）" };
  if (userId && !/^\d{5,12}$/.test(userId)) return { ok: false, error: "userId 应为 5~12 位数字" };
  if (group && !/^\d{5,12}$/.test(group)) return { ok: false, error: "group 应为 5~12 位数字" };
  return { ok: true, config: { provider, baseUrl, userId: userId || undefined, group: group || undefined, accessToken: String(b.accessToken || "").trim() || undefined } };
}

export function readState(wsRoot) {
  try { return JSON.parse(fs.readFileSync(statePath(wsRoot), "utf8")) } catch { return {} }
}
function writeState(wsRoot, data) {
  const p = statePath(wsRoot);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(data, null, 2), "utf8");
}

export function saveConfig(wsRoot, raw) {
  const v = validateConfig(raw);
  if (!v.ok) return v;
  const p = cfgPath(wsRoot);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify({ ...v.config, savedAt: Date.now() }, null, 2), "utf8");
  return {
    ok: true, provider: v.config.provider,
    masked: maskSecret(v.config.provider === "qmsg" ? v.config.key : (v.config.accessToken || v.config.userId || "")),
  };
}

export function clearConfig(wsRoot) {
  try { fs.rmSync(cfgPath(wsRoot), { force: true }) } catch {}
  try { writeState(wsRoot, { ...readState(wsRoot), configured: false, at: Date.now() }) } catch {}
  return { ok: true };
}

export function channelStatus(wsRoot) {
  const cfg = readConfig(wsRoot);
  const st = readState(wsRoot);
  const provider = cfg?.provider || "";
  return {
    configured: !!cfg,
    provider,
    masked: cfg ? maskSecret(provider === "qmsg" ? cfg.key : (cfg.accessToken || cfg.userId || cfg.group || "")) : "",
    target: cfg ? (cfg.group ? `群 ${cfg.group}` : (cfg.userId ? `QQ ${maskSecret(cfg.userId)}` : "单聊")) : "",
    ok: typeof st.ok === "boolean" ? st.ok : null,
    at: Number(st.at) || 0,
    detail: String(st.detail || ""),
    okCount: Number(st.okCount) || 0,
    failCount: Number(st.failCount) || 0,
  };
}

/** 真正发一条。成功返回 {ok:true, msgId?}，失败抛错（调用方决定吞不吞）。 */
export async function sendQq(wsRoot, text, { fetch: f = globalThis.fetch, timeoutMs = 15000, cfg = undefined } = {}) {
  const c = cfg || readConfig(wsRoot);
  if (!c) throw new Error("QQ 通道未配置");
  const msg = String(text || "").trim();
  if (!msg) throw new Error("消息内容为空");
  if (c.provider === "qmsg") {
    const body = { msg: msg.slice(0, 1800) };
    if (c.group) body.group = c.group;
    const res = await f(QMSG_JSEND + encodeURIComponent(c.key), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const raw = await res.text().catch(() => "");
    let j = null; try { j = JSON.parse(raw) } catch {}
    if (!res.ok || j?.success !== true) {
      throw new Error(`Qmsg ${res.status} ${String(j?.message || raw || "空响应").slice(0, 120)}`);
    }
    return { ok: true, msgId: j?.data ?? null };
  }
  if (c.provider === "onebot") {
    const base = String(c.baseUrl || "http://127.0.0.1:3000").replace(/\/+$/, "");
    const useGroup = !!c.group && !c.userId;
    const endpoint = useGroup ? "/send_group_msg" : "/send_private_msg";
    const payload = useGroup
      ? { group_id: Number(c.group), message: msg, auto_escape: true }
      : { user_id: Number(c.userId), message: msg, auto_escape: true };
    const headers = { "Content-Type": "application/json" };
    if (c.accessToken) headers.Authorization = `Bearer ${c.accessToken}`;
    const res = await f(base + endpoint, {
      method: "POST", headers, body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
    const raw = await res.text().catch(() => "");
    let j = null; try { j = JSON.parse(raw) } catch {}
    if (!res.ok || (j && j.status !== "ok" && j.retcode !== 0)) {
      throw new Error(`OneBot ${res.status} ${String(j?.wording || j?.message || raw || "空响应").slice(0, 120)}`);
    }
    return { ok: true, msgId: j?.data?.message_id ?? null };
  }
  throw new Error(`未知 provider ${c.provider}`);
}

function record(wsRoot, ok, detail) {
  const at = Date.now();
  const prev = readState(wsRoot);
  writeState(wsRoot, {
    at, ok, channel: "qq", provider: readConfig(wsRoot)?.provider || prev.provider || "",
    detail, configured: !!readConfig(wsRoot),
    lastOkAt: ok ? at : (Number(prev.lastOkAt) || 0),
    okCount: (Number(prev.okCount) || 0) + (ok ? 1 : 0),
    failCount: (Number(prev.failCount) || 0) + (ok ? 0 : 1),
  });
}

export async function sendTest(wsRoot, { text = "元枢 QQ 推送测试：收到这条说明通道通了。", fetch: f = globalThis.fetch } = {}) {
  if (!readConfig(wsRoot)) return { ok: false, error: "QQ 通道还没配置" };
  try {
    await sendQq(wsRoot, text, { fetch: f });
    record(wsRoot, true, "已提交");
    return { ok: true, detail: "已提交，去 QQ 看看" };
  } catch (e) {
    const msg = String(e?.message || e).slice(0, 160);
    record(wsRoot, false, msg);
    return { ok: false, error: `QQ 推送失败：${msg}` };
  }
}
