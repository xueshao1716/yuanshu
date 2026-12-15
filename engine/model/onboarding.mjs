import { catalogModel, discoverCustomModels } from './probe.mjs';
import { normalizeModelBase } from './endpoints.mjs';
import { verifyTextModel } from './verification.mjs';

const invalid = message => Object.assign(new Error(message), { localStatus: 400 });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function createModelOnboarding({ read, write, authPath, modelsPath, refresh, presets, json, syncDsh }) {
  function persist(file, value) {
    try { if (write(file, value) !== false) return; } catch {}
    throw Object.assign(new Error('配置写入失败，请检查磁盘空间和文件权限后重试'), { localStatus: 500 });
  }
  function settings(body) {
    const provider = typeof body?.provider === 'string' ? body.provider.trim() : '';
    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(provider) || ['__proto__', 'prototype', 'constructor'].includes(provider)) throw invalid('服务商名称只能包含字母、数字、横线和下划线');
    const auth = read(authPath)[provider], cfg = read(modelsPath)[provider] || {};
    const suppliedKey = body.apiKey ?? body.key;
    const key = typeof suppliedKey === 'string' && suppliedKey.trim() ? suppliedKey.trim() : auth?.key;
    if (!key) throw invalid('请填写 API Key');
    if (/[^\x21-\x7E]/.test(key)) throw invalid('API Key 包含空格或特殊字符，请重新复制密钥');
    // 2026-11-19：OpenRouter 的旧目录是 SDK 内置的混合清单，第一个模型恰好是 anthropic-messages + https://openrouter.ai/api，
    // 拿它当协议和地址去探测就是 404。预设服务商且不是元枢自己管的目录时，用预设，不看第一个模型。
    const preset = presets[provider], firstModel = cfg.managedCatalog || !preset ? cfg.models?.[0] : null;
    const previousApi = cfg.api || firstModel?.api || preset?.api || (provider === 'anthropic' ? 'anthropic-messages' : 'openai-completions');
    const api = body.api || previousApi;
    if (!['openai-completions', 'anthropic-messages'].includes(api)) throw invalid('接入支持 OpenAI Chat 和 Anthropic Messages 协议，请选择对应协议');
    const rawBase = body.baseUrl?.trim() || cfg.baseUrl || firstModel?.baseUrl || auth?.baseUrl || preset?.baseUrl;
    const baseUrl = provider === 'cloudflare-ai' ? '' : normalizeModelBase(rawBase);
    const account_id = body.account_id || auth?.account_id;
    if (provider === 'cloudflare-ai' && !/^[a-zA-Z0-9]{16,64}$/.test(account_id || '')) throw invalid('Cloudflare 需要有效的 Account ID');
    const ids = body.modelIds;
    if (ids !== undefined && (!Array.isArray(ids) || ids.length > 200 || ids.some(id => typeof id !== 'string' || !id.trim() || id.length > 512))) throw invalid('模型 ID 必须是非空文本列表，最多 200 项');
    return { provider, auth, cfg, key, api, previousApi, baseUrl, account_id, preset: Boolean(preset), ids: [...new Set((ids || []).map(id => id.trim()))] };
  }
  async function discover(s) {
    if (s.provider === 'cloudflare-ai') return [catalogModel('@cf/black-forest-labs/flux-1-schnell', '', s.api, 'FLUX.1 Schnell', 'manual')].map(m => ({ ...m, capabilities: { chat: false, image: true } }));
    if (s.ids.length) return s.ids.map(id => catalogModel(id, s.baseUrl, s.api, id, 'manual'));
    return discoverCustomModels(s.baseUrl, s.key, new Map(), { api: s.api });
  }
  function failure(res, error) {
    // Upstream 401 must not masquerade as a Yuanshu login failure.
    return json(res, error.localStatus || (error.status ? 422 : 400), { error: error.message, upstreamStatus: error.status || null, saved: false });
  }
  async function preview(res, body) {
    try {
      const s = settings(body), models = await discover(s);
      return json(res, 200, { models: models.map(m => ({ id: m.id, name: m.name })), modelCount: models.length, api: s.api, baseUrl: models[0]?.baseUrl || s.baseUrl, source: s.ids.length ? 'manual' : 'catalog', saved: false });
    } catch (e) { return failure(res, e); }
  }
  async function add(res, body) {
    let saved = false;
    try {
      const s = settings(body), discovered = await discover(s);
      // ── 注入防线（2026-10-10 用户令，同日加严：可乐/code28 类平台上骗模型公司、下对用户检测做对策）──
      // 1) 超长凭据：正常平台 API Key 不会超过 10000 字符；超长令牌 = 疑似注入代理，硬拒
      if (String(s.key || '').length > 10000) {
        throw invalid('API Key 超过 10000 字符，正常平台不会发这种长度的令牌（疑似实时注入代理），已拒绝加入；详见 文档/平台注入检测教程.md');
      }
      // 2) 自动发现目录按 token 分档：>10000 token（40KB）硬拒；3000~10000 token 不自动收，必须手动勾选模型（“该查”档；2026-11-24 用户令由 1000 放宽到 3000）；手动勾选不受限
      if (!s.ids?.length) {
        const catalogJson = JSON.stringify(discovered || []);
        const catalogKtokens = catalogJson.length / 4000; // 1 token ≈ 4 字符
        // 预设里的正规聚合平台（OpenRouter 四百多个模型、约 4 万 token）目录大是正常的，不当造假，只要求手动勾选
        if (catalogKtokens > 10 && !s.preset) {
          throw invalid(`平台注入的模型目录过大（约 ${Math.round(catalogKtokens)} 千 token）——超过 10000 token 的实时注入目录疑似造假，已拒绝加入；详见 文档/平台注入检测教程.md`);
        }
        if (catalogKtokens > 3 || (discovered?.length || 0) > 60) {
          throw invalid(`平台注入目录 ${discovered?.length || 0} 个模型（约 ${Math.round(catalogKtokens * 1000)} token，超过 3000）——这类目录不自动收录，请回到添加页手动勾选你实际要用的模型再保存`);
        }
      }
      const auth = read(authPath), store = read(modelsPath);
      if (!same(auth[s.provider], s.auth) || !same(store[s.provider] || {}, s.cfg)) throw invalid('配置在探测期间已变更，请刷新后重试');
      // 预设服务商的 SDK 内置旧目录（OpenRouter 四百多个）不并回来，只留这次勾选的
      const old = new Map((s.cfg.managedCatalog || !s.preset ? s.cfg.models || [] : []).map(m => [m.id, m]));
      const oldBase = s.cfg.baseUrl || s.cfg.models?.[0]?.baseUrl || s.auth?.baseUrl;
      const sameBase = oldBase && normalizeModelBase(oldBase) === s.baseUrl;
      const sameCredentials = sameBase && s.auth?.key === s.key;
      const changedApi = Boolean(body.api && body.api !== s.previousApi);
      const models = discovered.map(m => {
        const previous = old.get(m.id);
        if (!previous) return m;
        const merged = { ...m, ...previous, discoverySource: m.discoverySource,
          baseUrl: sameBase ? previous.baseUrl || m.baseUrl : m.baseUrl,
          api: changedApi ? s.api : previous.api || m.api };
        if (!sameCredentials || changedApi) delete merged.verification;
        return merged;
      });
      // Refresh is additive: preserve manually curated IDs and metadata when catalogs omit them.
      for (const m of old.values()) if (!models.some(n => n.id === m.id)) {
        const retained = { ...m, ...(sameBase ? {} : { baseUrl: s.baseUrl }), ...(changedApi ? { api: s.api } : {}) };
        if (!sameCredentials || changedApi) delete retained.verification;
        models.push(retained);
      }
      auth[s.provider] = { ...s.auth, type: 'api_key', key: s.key, baseUrl: s.baseUrl, ...(s.account_id ? { account_id: s.account_id } : {}) };
      store[s.provider] = { ...s.cfg, models, api: s.api, baseUrl: s.baseUrl, managedCatalog: true, checkedAt: new Date().toISOString() };
      try { persist(modelsPath, store); persist(authPath, auth); }
      catch (error) {
        const rollbackStore = read(modelsPath), rollbackAuth = read(authPath);
        if (Object.keys(s.cfg).length) rollbackStore[s.provider] = s.cfg; else delete rollbackStore[s.provider];
        if (s.auth) rollbackAuth[s.provider] = s.auth; else delete rollbackAuth[s.provider];
        try { write(modelsPath, rollbackStore); write(authPath, rollbackAuth); } catch {}
        throw error;
      }
      saved = true;
      await refresh();
      const dsh = body.toDsh ? syncDsh(s.key) : { dsh: false, dshNote: '' };
      return json(res, 200, { ok: true, saved: true, pi: s.provider, provider: s.provider, modelCount: models.length, discoveredCount: discovered.length,
        models: models.map(m => m.id), manual: s.ids.length > 0 || s.provider === 'cloudflare-ai', ...dsh });
    } catch (e) {
      if (saved) return json(res, 200, { ok: true, saved: true, warning: '配置已保存，但运行列表刷新失败，请刷新页面或重启服务后重试' });
      return failure(res, e);
    }
  }
  async function verify(res, body) {
    try {
      const provider = body?.provider, id = body?.modelId;
      if (typeof provider !== 'string' || typeof id !== 'string') throw invalid('请选择要验证的模型');
      const auth = read(authPath)[provider], cfg = read(modelsPath)[provider];
      const model = cfg?.models?.find(m => m.id === id);
      if (!model || !auth?.key) throw invalid('模型或密钥不存在，请先保存接入配置');
      const result = await verifyTextModel({ ...model, provider, api: model.api || cfg.api, baseUrl: model.baseUrl || cfg.baseUrl || auth.baseUrl }, auth.key);
      const current = read(modelsPath), currentAuth = read(authPath)[provider];
      if (!same(current[provider], cfg) || !same(currentAuth, auth)) throw invalid('配置在验证期间已变更，请重新验证');
      current[provider].models.find(m => m.id === id).verification = result;
      persist(modelsPath, current);
      return json(res, 200, result);
    } catch (e) { return failure(res, e); }
  }

  // 2026-12-15：服务商模型管理——读取该服务商当前目录（不保存），供 UI 勾选。
  async function catalog(res, body) {
    try {
      const s = settings({ provider: body?.provider });
      const models = await discover(s);
      const configured = (read(modelsPath)[s.provider]?.models || []).map(m => m.id);
      const LIMIT = 500;
      return json(res, 200, {
        ok: true, provider: s.provider, api: s.api,
        baseUrl: models[0]?.baseUrl || s.baseUrl,
        configured,
        models: models.slice(0, LIMIT).map(m => ({ id: m.id, name: m.name || m.id })),
        modelCount: models.length,
        ...(models.length > LIMIT ? { truncated: models.length - LIMIT } : {}),
      });
    } catch (e) { return failure(res, e); }
  }

  // 2026-12-15：保存选择——保留 modelIds，移除其余；新勾选的从服务商目录补回。
  async function select(res, body) {
    let saved = false;
    try {
      const provider = typeof body?.provider === 'string' ? body.provider.trim() : '';
      if (!/^[a-zA-Z0-9_-]{1,100}$/.test(provider)) throw invalid('服务商名称不合法');
      const rawIds = body?.modelIds;
      if (!Array.isArray(rawIds) || rawIds.length > 500 || rawIds.some(id => typeof id !== 'string' || !id.trim() || id.length > 512)) throw invalid('模型 ID 必须是非空文本列表，最多 500 项');
      const ids = [...new Set(rawIds.map(id => id.trim()))];
      if (!ids.length) throw invalid('至少保留一个模型；想整家移除请用「移除」');
      const auth = read(authPath)[provider], store = read(modelsPath), cfg = store[provider];
      if (!auth?.key || !cfg) throw invalid('服务商不存在或缺少密钥，请先保存接入配置');
      const existing = new Map((cfg.models || []).map(m => [m.id, m]));
      const missing = ids.filter(id => !existing.has(id));
      let fromCatalog = new Map();
      if (missing.length) {
        const s = settings({ provider });
        const catalogModels = await discover(s);
        fromCatalog = new Map(catalogModels.map(m => [m.id, m]));
        const unknown = missing.filter(id => !fromCatalog.has(id));
        if (unknown.length) throw invalid(`服务商目录里没有这些模型：${unknown.slice(0, 5).join('、')}${unknown.length > 5 ? ' 等' : ''}`);
      }
      // CAS：探测可能耗时，期间配置被改过就不覆盖
      const currentAuth = read(authPath)[provider], currentCfg = read(modelsPath)[provider];
      if (!same(currentAuth, auth) || !same(currentCfg, cfg)) throw invalid('配置在选择期间已变更，请刷新后重试');
      const models = ids.map(id => existing.get(id) || fromCatalog.get(id));
      store[provider] = { ...cfg, models, managedCatalog: true, checkedAt: new Date().toISOString() };
      persist(modelsPath, store);
      saved = true;
      await refresh();
      return json(res, 200, { ok: true, saved: true, provider, modelCount: models.length, models: models.map(m => m.id) });
    } catch (e) {
      if (saved) return json(res, 200, { ok: true, saved: true, warning: '配置已保存，但运行列表刷新失败，请刷新页面或重启服务后重试' });
      return failure(res, e);
    }
  }

  return { add, preview, verify, catalog, select };
}
