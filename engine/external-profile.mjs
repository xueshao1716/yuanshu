// 外部智能体隔离配置与凭据注入（2026-12-25，借鉴 Aieyra With 的 clients.cjs）
//
// 为什么：元枢派活给 Codex 时若沿用用户全局 ~/.codex，会带上用户自己的 skills/旧线程 provider/
// 大体积配置（实测触发 skills context budget 超限，旧线程还会钉死旧 provider）。
// 现在给 Codex 生成独立的 CODEX_HOME + 最小 config.toml：
//   - config.toml 里只有 model / model_provider / base_url / env_key / wire_api，不写任何密钥
//   - API key 沿用元枢自己的 auth.json（不在本模块另存一份），只在拉起子进程时通过环境变量注入
//   - profile.json 只记录 provider/model/baseUrl 元数据，不写 key
//   - 缺 key / 缺 base_url 时明确报错，不悄悄退回全局配置
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export const CODEX_PROFILE_ENV_KEY = 'YUANSHU_EXT_CODEX_KEY';
export const CODEX_PROFILE_PROVIDER_ID = 'yuan';
export const QWEN_PROFILE_ENV_KEY = 'YUANSHU_EXT_QWEN_KEY';
export const DEFAULT_EXT_AGENT_DIR = process.env.PI_CODING_AGENT_DIR || path.join(os.homedir(), '.pi', 'agent');

const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) || {}; } catch { return {}; } };
const str = (v) => String(v ?? '').trim();

export function codexProfileDir(agentDir = DEFAULT_EXT_AGENT_DIR) {
  return path.join(agentDir, 'external-profiles', 'codex');
}
export function qwenProfileDir(agentDir = DEFAULT_EXT_AGENT_DIR) {
  return path.join(agentDir, 'external-profiles', 'qwen');
}

function normalizeBaseUrl(raw) {
  let s = str(raw);
  if (!s) return '';
  let u;
  try { u = new URL(s); } catch { throw new Error('Base URL 不是合法地址'); }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('Base URL 需要是 http(s) 地址');
  s = s.replace(/\/+$/, '');
  // OpenAI 兼容客户端通常要求 base_url 到 /v1；服务商若存的是根域名就补上
  if (!/\/v1$/i.test(u.pathname.replace(/\/+$/, ''))) s += '/v1';
  return s;
}

/** 校验并规范化 Codex 隔离接入配置；空配置返回 null（= 不启用隔离，沿用 Codex 自己的配置）。 */
export function validateCodexProfile(input) {
  if (!input || typeof input !== 'object') return null;
  const provider = str(input.provider);
  const model = str(input.model);
  const baseUrlRaw = str(input.baseUrl);
  if (!provider && !model && !baseUrlRaw) return null;
  if (!provider) throw new Error('请选择服务商（provider）');
  if (!/^[A-Za-z0-9][A-Za-z0-9._:/+-]{0,127}$/.test(model)) throw new Error('请填写合法的模型 ID');
  if (baseUrlRaw) normalizeBaseUrl(baseUrlRaw); // 提前校验
  return { provider, model, baseUrl: baseUrlRaw };
}

/** 读取配置里的原始 codexProfile（不校验/不抛错；空则 null）。 */
export function rawCodexProfile(rawConfig) {
  const p = rawConfig && typeof rawConfig === 'object' ? rawConfig.codexProfile : null;
  if (!p || typeof p !== 'object') return null;
  const provider = str(p.provider), model = str(p.model), baseUrl = str(p.baseUrl);
  if (!provider && !model && !baseUrl) return null;
  return { provider, model, baseUrl };
}

/** Qwen Code 隔离接入：与 Codex 同一套 provider/model/baseUrl 字段；空配置返回 null。 */
export function validateQwenProfile(input) {
  return validateCodexProfile(input);
}

export function rawQwenProfile(rawConfig) {
  const p = rawConfig && typeof rawConfig === 'object' ? rawConfig.qwenProfile : null;
  if (!p || typeof p !== 'object') return null;
  const provider = str(p.provider), model = str(p.model), baseUrl = str(p.baseUrl);
  if (!provider && !model && !baseUrl) return null;
  return { provider, model, baseUrl };
}

/** 从元枢 auth.json / models-store.json 解析 provider 的 key 与 baseUrl（不暴露给前端）。 */
export function resolveProviderConnection(provider, { agentDir = DEFAULT_EXT_AGENT_DIR } = {}) {
  const auth = readJson(path.join(agentDir, 'auth.json'))?.[provider];
  const store = readJson(path.join(agentDir, 'models-store.json'))?.[provider];
  const key = str(auth?.key);
  const baseUrl = str(auth?.baseUrl) || str(store?.baseUrl) || str(store?.models?.[0]?.baseUrl);
  return { key, baseUrl, api: str(store?.api) };
}

/** 生成 Codex 最小 config.toml（纯函数，易于测试）：绝不包含密钥。 */
export function buildCodexProfileToml({ provider, model, baseUrl, envKey = CODEX_PROFILE_ENV_KEY } = {}) {
  return [
    `model = ${JSON.stringify(String(model || ''))}`,
    `model_provider = ${JSON.stringify(CODEX_PROFILE_PROVIDER_ID)}`,
    `[model_providers.${CODEX_PROFILE_PROVIDER_ID}]`,
    `name = ${JSON.stringify(String(provider || ''))}`,
    `base_url = ${JSON.stringify(String(baseUrl || ''))}`,
    `env_key = ${JSON.stringify(String(envKey || CODEX_PROFILE_ENV_KEY))}`,
    'wire_api = "responses"',
    '',
  ].join('\n');
}

/**
 * 生成 Qwen Code 0.31.x 的最小 settings.json（纯函数，绝不包含密钥）：
 * - openai provider 下声明一个 wireApi=responses 的模型（GPT-6 家族需 Responses 才可带工具）
 * - 密钥只引用 envKey，真实值仅由启动环境变量携带
 * - model.name 固定选中该模型；security.auth.selectedType=openai
 */
export function buildQwenProfileSettings({ model, baseUrl, envKey = QWEN_PROFILE_ENV_KEY } = {}) {
  return JSON.stringify({
    modelProviders: {
      openai: [{ id: String(model || ''), name: String(model || ''), wireApi: 'responses', envKey: String(envKey || QWEN_PROFILE_ENV_KEY), baseUrl: String(baseUrl || '') }],
    },
    security: { auth: { selectedType: 'openai' } },
    model: { name: String(model || '') },
  }, null, 2) + '\n';
}

function atomicWrite(file, text, mode = 0o600) {
  fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  try {
    fs.writeFileSync(tmp, text, { encoding: 'utf8', mode });
    fs.renameSync(tmp, file);
  } finally { try { if (fs.existsSync(tmp)) fs.unlinkSync(tmp); } catch {} }
}

/**
 * 为元枢派出的 Codex 准备隔离 CODEX_HOME 与仅运行期环境变量。
 * @returns {{env: Record<string,string>, meta: {provider:string,model:string,baseUrl:string,dir:string}}|null}
 * 未配置 profile → null；profile 已配置但缺 key/baseUrl → 抛错（不寂静回退全局配置）。
 */
export function prepareCodexProfileEnv({ profile, agentDir = DEFAULT_EXT_AGENT_DIR } = {}) {
  const p = validateCodexProfile(profile);
  if (!p) return null;
  const conn = resolveProviderConnection(p.provider, { agentDir });
  const baseUrl = normalizeBaseUrl(p.baseUrl || conn.baseUrl);
  if (!baseUrl) throw new Error(`服务商 ${p.provider} 没有可用 baseUrl，请先配置或填写覆盖地址`);
  if (!conn.key) throw new Error(`服务商 ${p.provider} 没有保存 API Key，请先在模型中心配置`);
  const dir = codexProfileDir(agentDir);
  const toml = buildCodexProfileToml({ provider: p.provider, model: p.model, baseUrl });
  atomicWrite(path.join(dir, 'config.toml'), toml, 0o600);
  atomicWrite(path.join(dir, 'profile.json'), JSON.stringify({
    provider: p.provider, model: p.model, baseUrl,
    envKey: CODEX_PROFILE_ENV_KEY, updatedAt: new Date().toISOString(),
    note: '元枢外部 Codex 隔离配置；密钥不在此文件，仅在启动时通过环境变量注入',
  }, null, 2) + '\n', 0o600);
  return {
    env: { CODEX_HOME: dir, [CODEX_PROFILE_ENV_KEY]: conn.key },
    meta: { provider: p.provider, model: p.model, baseUrl, dir },
  };
}

/** 设置页展示用：只返回 provider/model/baseUrl 与就绪状态，不返回 key。 */
export function codexProfileStatus(profile, { agentDir = DEFAULT_EXT_AGENT_DIR } = {}) {
  let p = null;
  try { p = validateCodexProfile(profile); } catch (e) { return { provider: str(profile?.provider), model: str(profile?.model), baseUrl: str(profile?.baseUrl), ready: false, reason: String(e?.message || e) }; }
  if (!p) return null;
  try {
    const conn = resolveProviderConnection(p.provider, { agentDir });
    const baseUrl = normalizeBaseUrl(p.baseUrl || conn.baseUrl);
    const ready = !!(conn.key && baseUrl);
    return { provider: p.provider, model: p.model, baseUrl, ready, reason: ready ? '' : (!conn.key ? '没有保存 API Key' : '没有可用 baseUrl') };
  } catch (e) {
    return { provider: p.provider, model: p.model, baseUrl: p.baseUrl, ready: false, reason: String(e?.message || e) };
  }
}

/**
 * 为元枢派出的 Qwen Code 准备隔离 QWEN_HOME 与仅运行期环境变量。
 * 不读写用户全局 ~/.qwen；settings.json 不含密钥，密钥通过 YUANSHU_EXT_QWEN_KEY 注入。
 */
export function prepareQwenProfileEnv({ profile, agentDir = DEFAULT_EXT_AGENT_DIR } = {}) {
  const p = validateQwenProfile(profile);
  if (!p) return null;
  const conn = resolveProviderConnection(p.provider, { agentDir });
  const baseUrl = normalizeBaseUrl(p.baseUrl || conn.baseUrl);
  if (!baseUrl) throw new Error(`服务商 ${p.provider} 没有可用 baseUrl，请先配置或填写覆盖地址`);
  if (!conn.key) throw new Error(`服务商 ${p.provider} 没有保存 API Key，请先在模型中心配置`);
  const dir = qwenProfileDir(agentDir);
  atomicWrite(path.join(dir, 'settings.json'), buildQwenProfileSettings({ model: p.model, baseUrl }), 0o600);
  // 把系统级 settings/defaults 也指到隔离目录内的空文件，避免宿主机系统设置混入
  atomicWrite(path.join(dir, 'system-settings.json'), '{}\n', 0o600);
  atomicWrite(path.join(dir, 'system-defaults.json'), '{}\n', 0o600);
  atomicWrite(path.join(dir, 'profile.json'), JSON.stringify({
    provider: p.provider, model: p.model, baseUrl,
    envKey: QWEN_PROFILE_ENV_KEY, updatedAt: new Date().toISOString(),
    note: '元枢外部 Qwen Code 隔离配置；密钥不在此文件，仅在启动时通过环境变量注入',
  }, null, 2) + '\n', 0o600);
  return {
    env: {
      QWEN_HOME: dir,
      QWEN_CODE_SYSTEM_SETTINGS_PATH: path.join(dir, 'system-settings.json'),
      QWEN_CODE_SYSTEM_DEFAULTS_PATH: path.join(dir, 'system-defaults.json'),
      [QWEN_PROFILE_ENV_KEY]: conn.key,
    },
    meta: { provider: p.provider, model: p.model, baseUrl, dir },
  };
}

/** 设置页展示用：只返回 provider/model/baseUrl 与就绪状态，不返回 key。 */
export function qwenProfileStatus(profile, { agentDir = DEFAULT_EXT_AGENT_DIR } = {}) {
  let p = null;
  try { p = validateQwenProfile(profile); } catch (e) { return { provider: str(profile?.provider), model: str(profile?.model), baseUrl: str(profile?.baseUrl), ready: false, reason: String(e?.message || e) }; }
  if (!p) return null;
  try {
    const conn = resolveProviderConnection(p.provider, { agentDir });
    const baseUrl = normalizeBaseUrl(p.baseUrl || conn.baseUrl);
    const ready = !!(conn.key && baseUrl);
    return { provider: p.provider, model: p.model, baseUrl, ready, reason: ready ? '' : (!conn.key ? '没有保存 API Key' : '没有可用 baseUrl') };
  } catch (e) {
    return { provider: p.provider, model: p.model, baseUrl: p.baseUrl, ready: false, reason: String(e?.message || e) };
  }
}
