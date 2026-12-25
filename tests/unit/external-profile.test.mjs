import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  CODEX_PROFILE_ENV_KEY, CODEX_PROFILE_PROVIDER_ID, buildCodexProfileToml, validateCodexProfile, rawCodexProfile,
  resolveProviderConnection, prepareCodexProfileEnv, codexProfileStatus, codexProfileDir,
  QWEN_PROFILE_ENV_KEY, buildQwenProfileSettings, validateQwenProfile, rawQwenProfile, prepareQwenProfileEnv, qwenProfileStatus, qwenProfileDir,
} from '../../engine/external-profile.mjs';
import { EXTERNAL_AGENT_FILE, saveExternalConfig, externalStatus, createDelegateExternal, runExternalAgent } from '../../engine/external-agent.mjs';

// 2026-12-25：借鉴 Aieyra With clients.cjs —— 元枢派 Codex 时用隔离 CODEX_HOME + 最小 config，
// 密钥只走运行期环境变量，不写 config/profile，不读用户全局 ~/.codex。
const tmpAgent = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-profile-'));
  fs.writeFileSync(path.join(dir, 'auth.json'), JSON.stringify({ aieyra: { type: 'api_key', key: 'sk-test-secret-key', baseUrl: 'https://fast.aieyra.cn' } }));
  fs.writeFileSync(path.join(dir, 'models-store.json'), JSON.stringify({ aieyra: { baseUrl: 'https://fast.aieyra.cn/v1', api: 'openai-completions', models: [{ id: 'gpt-6.3-astra' }] } }));
  return dir;
};
const tmpWs = () => fs.mkdtempSync(path.join(os.tmpdir(), 'ext-ws-'));

test('buildCodexProfileToml 最小配置：有 env_key/wire_api，不含任何密钥', () => {
  const toml = buildCodexProfileToml({ provider: 'aieyra', model: 'gpt-6.3-astra', baseUrl: 'https://fast.aieyra.cn/v1' });
  assert.match(toml, /^model = "gpt-6\.3-astra"$/m);
  assert.match(toml, new RegExp(`^model_provider = "${CODEX_PROFILE_PROVIDER_ID}"$`, 'm'));
  assert.match(toml, /^base_url = "https:\/\/fast\.aieyra\.cn\/v1"$/m);
  assert.match(toml, new RegExp(`^env_key = "${CODEX_PROFILE_ENV_KEY}"$`, 'm'));
  assert.match(toml, /^wire_api = "responses"$/m);
  assert.ok(!toml.includes('sk-test-secret'));
  assert.ok(!/api[_-]?key\s*=/.test(toml));
});

test('validateCodexProfile/rawCodexProfile：空=不启用；非法 provider/model 报错', () => {
  assert.equal(validateCodexProfile(null), null);
  assert.equal(validateCodexProfile({}), null);
  assert.equal(rawCodexProfile({ codexProfile: { provider: 'aieyra', model: 'gpt-6.3-astra' } }).provider, 'aieyra');
  assert.throws(() => validateCodexProfile({ provider: '', model: 'm' }), /服务商/);
  assert.throws(() => validateCodexProfile({ provider: 'aieyra', model: 'bad model!' }), /模型/);
  assert.throws(() => validateCodexProfile({ provider: 'aieyra', model: 'm', baseUrl: 'ftp://x' }), /http/);
});

test('prepareCodexProfileEnv：独立 CODEX_HOME，config/profile 不写 key，环境变量仅运行期注入', () => {
  const agentDir = tmpAgent();
  const r = prepareCodexProfileEnv({ profile: { provider: 'aieyra', model: 'gpt-6.3-astra' }, agentDir });
  assert.ok(r);
  assert.equal(r.env.CODEX_HOME, codexProfileDir(agentDir));
  assert.equal(r.env[CODEX_PROFILE_ENV_KEY], 'sk-test-secret-key');
  assert.equal(r.meta.provider, 'aieyra');
  assert.equal(r.meta.model, 'gpt-6.3-astra');
  assert.equal(r.meta.baseUrl, 'https://fast.aieyra.cn/v1');
  const toml = fs.readFileSync(path.join(r.meta.dir, 'config.toml'), 'utf8');
  const meta = fs.readFileSync(path.join(r.meta.dir, 'profile.json'), 'utf8');
  assert.match(toml, /gpt-6\.3-astra/);
  assert.match(toml, /env_key = "YUANSHU_EXT_CODEX_KEY"/);
  assert.ok(!toml.includes('sk-test-secret-key'));
  assert.ok(!meta.includes('sk-test-secret-key'));
  assert.match(meta, /供应商|provider|aieyra/);
  // 显式 baseUrl 覆盖：根域名自动补 /v1
  const r2 = prepareCodexProfileEnv({ profile: { provider: 'aieyra', model: 'gpt-6.3-astra', baseUrl: 'https://relay.example' }, agentDir });
  assert.equal(r2.meta.baseUrl, 'https://relay.example/v1');
  // resolveProviderConnection 读 auth/models-store
  assert.deepEqual(resolveProviderConnection('aieyra', { agentDir }).key, 'sk-test-secret-key');
});

test('缺 key / 缺 provider 明确报错；status 不泄露 key 且能区分就绪', () => {
  const agentDir = tmpAgent();
  fs.writeFileSync(path.join(agentDir, 'auth.json'), '{}');
  assert.throws(() => prepareCodexProfileEnv({ profile: { provider: 'aieyra', model: 'gpt-6.3-astra' }, agentDir }), /API Key/);
  const st = codexProfileStatus({ provider: 'aieyra', model: 'gpt-6.3-astra' }, { agentDir });
  assert.equal(st.ready, false); assert.match(st.reason, /API Key/);
  assert.ok(!('key' in st));
  const good = tmpAgent();
  const ok = codexProfileStatus({ provider: 'aieyra', model: 'gpt-6.3-astra' }, { agentDir: good });
  assert.equal(ok.ready, true); assert.equal(ok.baseUrl, 'https://fast.aieyra.cn/v1'); assert.ok(!('key' in ok));
  assert.equal(codexProfileStatus(null, { agentDir: good }), null);
});

test('external-agent 配置保存/读取 codexProfile；派 Codex 时注入 env 且不把 key 写进工作区配置', async () => {
  const ws = tmpWs(); const agentDir = tmpAgent();
  const st = saveExternalConfig(ws, { enabled: true, codexProfile: { provider: 'aieyra', model: 'gpt-6.3-astra' } });
  assert.equal(st.codexProfile.provider, 'aieyra'); assert.equal(st.codexProfile.model, 'gpt-6.3-astra');
  assert.equal(typeof st.codexProfile.ready, 'boolean');
  assert.ok(!('key' in st.codexProfile));
  const rawCfg = fs.readFileSync(path.join(ws, EXTERNAL_AGENT_FILE), 'utf8');
  assert.ok(!rawCfg.includes('sk-test-secret-key'));
  const seen = [];
  const run = createDelegateExternal({ wsRoot: ws, agentDir, run: async (o) => { seen.push(o); return { text: 'ok', isError: false }; } });
  const r = await run({ agent: 'codex', task: 'x' });
  assert.equal(r.isError, false);
  assert.ok(seen[0].env.CODEX_HOME.endsWith(path.join('external-profiles', 'codex')));
  assert.equal(seen[0].env[CODEX_PROFILE_ENV_KEY], 'sk-test-secret-key');
  // 其他 agent 不注入 Codex profile
  await run({ agent: 'claude', task: 'x' });
  assert.equal(seen[1].env, undefined);
  // 清理：null 清掉 profile
  assert.equal(saveExternalConfig(ws, { codexProfile: null }).codexProfile, null);
  assert.throws(() => saveExternalConfig(ws, { codexProfile: { provider: '', model: 'm' } }), /服务商/);
});

test('profile 缺 key 时派活直接报错且不消耗额度；runExternalAgent 把 env 传给 OAR session', async () => {
  const ws = tmpWs(); const agentDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-empty-'));
  saveExternalConfig(ws, { enabled: true, codexProfile: { provider: 'aieyra', model: 'gpt-6.3-astra' } });
  const run = createDelegateExternal({ wsRoot: ws, agentDir, run: async () => assert.fail('不应跑') });
  const r = await run({ agent: 'codex', task: 'x' });
  assert.equal(r.isError, true); assert.match(r.text, /隔离接入配置不可用/);
  assert.equal(externalStatus(ws).usedToday, 0);
  // runExternalAgent 透传 env 到 session opts
  const seen = {};
  const fakeLoad = async () => ({ runtime: { installation: async () => ({ kind: 'available' }), session: async (_inst, opts) => { seen.opts = opts; return { events: () => {}, dispose: async () => {} }; } }, promptAndWait: async () => ({ kind: 'ended', outcome: { kind: 'completed' }, text: 'done' }) });
  const out = await runExternalAgent({ agent: 'codex', task: 't', cwd: '.', env: { CODEX_HOME: 'X', [CODEX_PROFILE_ENV_KEY]: 'k' }, load: fakeLoad });
  assert.equal(out.isError, false);
  assert.deepEqual(seen.opts.env, { CODEX_HOME: 'X', [CODEX_PROFILE_ENV_KEY]: 'k' });
});

// ── Qwen Code 隔离接入（2026-12-25 追加）──
test('buildQwenProfileSettings：最小 settings.json 选 openai/responses 模型，只引用 envKey 不写密钥', () => {
  const text = buildQwenProfileSettings({ model: 'gpt-6.3-astra', baseUrl: 'https://fast.aieyra.cn/v1' });
  const j = JSON.parse(text);
  assert.equal(j.modelProviders.openai[0].id, 'gpt-6.3-astra');
  assert.equal(j.modelProviders.openai[0].wireApi, 'responses');
  assert.equal(j.modelProviders.openai[0].envKey, QWEN_PROFILE_ENV_KEY);
  assert.equal(j.modelProviders.openai[0].baseUrl, 'https://fast.aieyra.cn/v1');
  assert.equal(j.security.auth.selectedType, 'openai');
  assert.equal(j.model.name, 'gpt-6.3-astra');
  assert.ok(!text.includes('sk-test-secret'));
  assert.throws(() => validateQwenProfile({ provider: '', model: 'm' }), /服务商/);
  assert.equal(validateQwenProfile(null), null);
  assert.equal(rawQwenProfile({ qwenProfile: { provider: 'aieyra', model: 'gpt-6.3-astra' } }).model, 'gpt-6.3-astra');
});

test('prepareQwenProfileEnv：独立 QWEN_HOME + settings/系统空配置；配置无 key，env 仅运行期带 key', () => {
  const agentDir = tmpAgent();
  const r = prepareQwenProfileEnv({ profile: { provider: 'aieyra', model: 'gpt-6.3-astra' }, agentDir });
  assert.ok(r);
  assert.equal(r.env.QWEN_HOME, qwenProfileDir(agentDir));
  assert.equal(r.env[QWEN_PROFILE_ENV_KEY], 'sk-test-secret-key');
  assert.equal(r.env.QWEN_CODE_SYSTEM_SETTINGS_PATH, path.join(r.meta.dir, 'system-settings.json'));
  const settings = fs.readFileSync(path.join(r.meta.dir, 'settings.json'), 'utf8');
  const meta = fs.readFileSync(path.join(r.meta.dir, 'profile.json'), 'utf8');
  assert.equal(JSON.parse(settings).model.name, 'gpt-6.3-astra');
  assert.ok(!settings.includes('sk-test-secret-key'));
  assert.ok(!meta.includes('sk-test-secret-key'));
  assert.deepEqual(JSON.parse(fs.readFileSync(r.env.QWEN_CODE_SYSTEM_SETTINGS_PATH, 'utf8')), {});
  const st = qwenProfileStatus({ provider: 'aieyra', model: 'gpt-6.3-astra' }, { agentDir });
  assert.equal(st.ready, true); assert.ok(!('key' in st));
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-noauth-'));
  fs.writeFileSync(path.join(empty, 'auth.json'), '{}');
  fs.writeFileSync(path.join(empty, 'models-store.json'), JSON.stringify({ aieyra: { baseUrl: 'https://fast.aieyra.cn/v1' } }));
  assert.throws(() => prepareQwenProfileEnv({ profile: { provider: 'aieyra', model: 'gpt-6.3-astra' }, agentDir: empty }), /API Key/);
});

test('external-agent 保存/派发 qwenProfile：env 注入，其他 agent 不受影响；UI 契约包含 Qwen 隔离接入', async () => {
  const ws = tmpWs(); const agentDir = tmpAgent();
  const st = saveExternalConfig(ws, { enabled: true, agents: { qwen: true }, qwenProfile: { provider: 'aieyra', model: 'gpt-6.3-astra' } });
  assert.equal(st.qwenProfile.provider, 'aieyra'); assert.equal(typeof st.qwenProfile.ready, 'boolean'); assert.ok(!('key' in st.qwenProfile));
  const rawCfg = fs.readFileSync(path.join(ws, EXTERNAL_AGENT_FILE), 'utf8');
  assert.ok(!rawCfg.includes('sk-test-secret-key'));
  const seen = [];
  const run = createDelegateExternal({ wsRoot: ws, agentDir, run: async (o) => { seen.push(o); return { text: 'ok', isError: false }; } });
  await run({ agent: 'qwen', task: 'x' });
  assert.ok(seen[0].env.QWEN_HOME.endsWith(path.join('external-profiles', 'qwen')));
  assert.equal(seen[0].env[QWEN_PROFILE_ENV_KEY], 'sk-test-secret-key');
  await run({ agent: 'claude', task: 'x' });
  assert.equal(seen[1].env, undefined);
  assert.equal(saveExternalConfig(ws, { qwenProfile: null }).qwenProfile, null);
  assert.throws(() => saveExternalConfig(ws, { qwenProfile: { provider: '', model: 'm' } }), /服务商/);
  const ui = fs.readFileSync(new URL('../../frontend/src/components/panels/ExternalAgentsPanel.tsx', import.meta.url), 'utf8');
  for (const s of ['Qwen Code 隔离接入', 'saveQwenProfile', 'qwenProfile', 'QWEN_HOME']) assert.ok(ui.includes(s), `UI 缺 ${s}`);
});
