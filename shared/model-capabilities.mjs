// Name-based inference is a catalog hint, never proof of upstream availability.
const specialized = ['image', 'video', 'tts', 'asr', 'realtime'];
// Match model IDs, not arbitrary names containing "banana" (e.g. banana-chat).
export function bananaModel(id = '') {
  const m = String(id).match(/(?:^|\/)(?:gemini-)?(?:nano[-_ ]?)?banana(?:[-_ ]?(pro|2(?:\.1)?|3))?(?:[-_ ]([124])k)?$/i);
  return m && { variant: m[1]?.toLowerCase(), tier: Number(m[2]) || undefined };
}
export function modelCapabilities(id = '') {
  const name = String(id);
  const caps = {
    chat: true,
    image: !!bananaModel(name) || /image|(?:^|[\/._-])flux(?:[\/._-]|$)|seedream|stable-diffusion|dall-e|recraft/i.test(name),
    video: /video|(?:^|[\/._-])(?:wan\d|sora(?:[._-]|$)|veo(?:[._-]|$))|[ti]2v/i.test(name),
    tts: /tts/i.test(name),
    asr: /asr|whisper|transcribe/i.test(name),
    realtime: /realtime/i.test(name),
  };
  if (caps.video) caps.image = false;
  if (caps.realtime) { caps.tts = false; caps.asr = false; }
  caps.chat = !specialized.some(kind => caps[kind]);
  // These flags describe parameters our media pipeline forwards, not compliance guarantees.
  if (caps.image || caps.video) { caps.reference = true; caps.seed = true; }
  if (caps.video) caps.keyframe = true;
  return caps;
}

export function effectiveCapabilities(model, infer = modelCapabilities) {
  const raw = model?.capabilities;
  const explicit = Array.isArray(raw) ? Object.fromEntries(raw.filter(k => typeof k === 'string').map(k => [k, true]))
    : Object.fromEntries(Object.entries(raw || {}).filter(([, value]) => typeof value === 'boolean'));
  const caps = { ...infer(model?.id), ...explicit };
  // Repair only stale auto-detection, never an operator's capability override.
  if (model?.capabilitySource === 'inferred' && bananaModel(model.id) && explicit.image === false) {
    Object.assign(caps, { image: true, chat: false, reference: true, seed: true });
  }
  if (!Object.hasOwn(explicit, 'chat') && specialized.some(kind => caps[kind])) caps.chat = false;
  return caps;
}

export const isTextModel = model => model?.enabled !== false && effectiveCapabilities(model).chat === true;
// Display-only: explicit selections in Model Hub and media routing have different rules.
export const isChatMenuModel = model => !!model && !model.mediaOnly && isTextModel(model);
export const homeChatModel = (choices, key) =>
  choices.some(m => m.provider + '/' + m.id === key) ? key : 'auto/auto';

// mediaOnly（纯出图/视频等媒体模型）：后台与出图路由可见可用，但不能被选为对话主驾（2026-10-12）。
// 替代历史上"一刀切 enabled:false"——那会把它们连出图路由一起隐藏，aieyra 就这么丢过。
export const isChatSelectable = model => model?.enabled !== false && model?.mediaOnly !== true
  && ['chat', 'image', 'video'].some(kind => effectiveCapabilities(model)[kind] === true);
