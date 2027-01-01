// engine/media-api.mjs —— 媒体生成：图像/视频/TTS（2026-08-20 从 server.mjs 拆出）
// 依赖注入：initMediaApi({ resolveAuth, readJsonFile, modelsPath, getModelList })
import { json } from "../http-utils.mjs";
import { httpJsonFetch, httpBufferFetch } from "../http.mjs";
import { effectiveCapabilities } from '../../shared/model-capabilities.mjs';
import { saveArtifact, WS_ROOT } from "../workspace-api.mjs"; // saveArtifact 定义在 workspace-api（工作空间块拆分时随走）
import { videoCreateBody, videoPollPath, repairVideoRequest, decodeAgnesVideoId } from "../video-request.mjs";
import { materializeMedia, materializeVideoBody } from "./inline.mjs";
import { extractPlayableMedia, isLocalPlayableUrl, localImageUrl, mediaDeliveryKey, REMOTE_IMAGE_NOTE } from "./embed.mjs";
import { colorCardStyleLine, hasColorCardMark } from "../color-cards.mjs";
import { currentColorCard } from "../color-prefs.mjs";
import { resolveImageRequest } from './request.mjs';
import { verifyImageDimensions, imageVerificationNotice } from './dimensions.mjs';
import { imageCandidates, runImageCandidates } from './routing.mjs';
import { bananaModel } from '../../shared/model-capabilities.mjs';
import { checkImageCatalog } from './image-catalog.mjs';
import { generateProviderImage, imageProviderSize } from './provider-adapters.mjs';
import { setTimeout as delay } from 'node:timers/promises';
import { observeMediaRequest, recordMediaFailure, readMediaJson } from './observations.mjs';
// 2026-11-09：退化自救的 text-only 闸。所有出图/出片/合成语音的入口都先问一句
// 「现在是不是只让说话不让生成」，闸开就**直接拒绝并说清原因**（不悄悄降级、不偷偷重试）。
import { isPaused } from "../degradation.mjs";

/** 媒体生成现在停着吗；停着返回闸对象（带理由），否则 null。 */
function mediaPauseGate() {
  try {
    const gate = isPaused(WS_ROOT, "media");
    return gate || null;
  } catch { return null; }   // 读闸失败不能让出图整体坏掉：按"没停"继续
}

/** 停用时给用户的原话（要能照着做：等谁、怎么恢复）。 */
function mediaPausedNote(gate) {
  const why = String(gate?.reason || "").slice(0, 120);
  return `媒体生成已暂停（退化自救 text-only${gate?.on ? " / 全局暂停" : ""}）${why ? `：${why}` : ""}。`
    + `这轮只出文字；恢复后出图/出片会自动可用（解闸：POST /api/degradation/pause {on:false} 或人工清 记忆/运行时/高危暂停.json）。`;
}

/** 媒体类型 → 回话里用的 type（tts 对外叫 audio）。 */
const mediaKindOf = (intent) => (intent?.type === "tts" ? "audio" : intent?.type === "video" ? "video" : "image");

let _resolveAuth = null, _readJsonFile = null, _modelsPath = "", _authPath = "", _getModelList = () => [];
export function initMediaApi({ resolveAuth = null, readJsonFile = null, modelsPath = "", authPath = "", getModelList = null } = {}) {
  _resolveAuth = resolveAuth; _readJsonFile = readJsonFile; _modelsPath = modelsPath; _authPath = authPath; _getModelList = getModelList || _getModelList;
}

export function findMediaModel(type) {
  const hits = [];
  for (const m of _getModelList()) {
    if (m.enabled === false) continue;
    const caps = effectiveCapabilities(m);
    if (type === "image" && caps.image) hits.push(m);
    else if (type === "tts" && caps.tts) hits.push(m);
    else if (type === "video" && caps.video) hits.push(m);
  }
  if (!hits.length) return null;
  if (type !== "image") return hits[0];
  const rank = (m) => {
    const id = String(m.id || "").toLowerCase();
    if (/2\.5|3\.|latest|pro/.test(id)) return 0;
    if (/2\.0/.test(id)) return 2;
    return 1;
  };
  return hits.reduce((best, m) => (rank(m) < rank(best) ? m : best));
}
// 检测消息中的媒体意图（支持多意图：配图+配音同时）
// 续画意图（2026-09-16，④）：用户上一轮就是在出图，这一轮只说"再换个词的出一下 / 再来一张 /
// 重画一下"——关键词检测必然漏，于是宿主旁路不出图、模型又不主动调工具，表现就是"经常不画"。
// 真机原话：「这个就有那么点意思，不管字对不对，效果对了，再换个词的出一下」。
// 只在"上一轮确实出过图"且这句是**短**祈使追加要求时才认，避免把闲聊/改代码当出图。
const FOLLOWUP_DRAW = /(再|又|重新|重|换|改|调整|继续|接着).{0,10}(画|图|一张|一版|一稿|出|试试|生成)/;
export function isFollowUpDrawRequest(message) {
  const msg = String(message || "").trim();
  if (!msg || msg.length > 48) return false;
  if (/(不用|别|不要|无需|不需要)/.test(msg)) return false;
  if (/(代码|函数|脚本|文档|接口|测试|方案|原因|日志|报错)/.test(msg)) return false;   // 别把工程追问当出图
  return FOLLOWUP_DRAW.test(msg);
}

// ctx（可选）：{ lastMediaType: 'image'|'video'|'', lastPrompt: string }
// 由调用方按会话记住"上一轮出过什么、用的什么提示词"，这里只做意图判断。
export function detectMediaIntents(message, ctx = {}) {
  const intents = [];
  const msg = String(message || "");
  const imageRequest = resolveImageRequest({}, msg);
  // 否定检测：明确说不要图/不要语音时绝不触发（“不用配图”“别画”“不需要语音”等）
  const negated = /(?:不用|别|不要|无需|不需要)[^，。！？,;；\n]{0,6}(?:图|画)|不(?:再)?(?:生成?|制作|做|画|配|出)?(?:图|画)/.test(msg);
  // 强指令词：明确的祈使动词，任意位置都触发（如“配图”“画图”“生成图片”）
  const STRONG = /(配图|画图|画个|画一|插画|生成图片|绘图|配一幅|做个.{0,4}(图|插画)|配个图)/;
  // 弱意图词：可能误触发的模糊表达，仅在前 30 字内触发（指令通常在开头）
  const WEAK = /(画.{0,8}(图|图片)|生成.{0,6}(图|图片)|一张.{0,8}(图|图片)|配.{0,3}(图|图片)|插图|配图)/;
  // 贴文污染防护（2026-09-20）：用户复制界面文本贴回来时，消息里会夹着历史出图指令词
  // （"做个图""画这个"）和 UI 痕迹（📎 交付路径/思考过程标签/工具卡）——这类长贴文不该触发自动出图。
  //
  // 2026-09-20 二次修：判据只认**界面转录标记**。原来还拿 `pi-workspace` 与 `localhost:8787` 当判据，
  // 但真实的长提示词里带本机路径或地址很常见（"画一张海报，参考 D:\pi-workspace\生成物\a.png"），
  // 结果这类正常请求被静默吞掉——实测 462 字带路径的请求 detectMediaIntents 返回空，出图功能像丢了。
  // 转录标记则是界面自己产出的字样，正常提示词里不会出现，做判据才准。
  const looksLikeQuotedDump = msg.length > 300 && /(思考过程|📎\s*交付|本轮主引擎|工具卡)/.test(msg);
  // “各画猫 / 用不同模型画猫”没有“图”或量词；只在已识别多模型时放宽。
  const multiDraw = ctx.multiImage && /(?:各自?|分别|各给我|给我|帮我|模型)\s*画(?!面|风|质|幅|师|法)|(?:各|分别)(?:出|生成)一张|(?:各|分别|模型)\s*(?:出图|生图)/.test(msg);
  if (!negated && !looksLikeQuotedDump && (STRONG.test(msg) || WEAK.test(msg.slice(0, 30)) || multiDraw)) {
    intents.push({ type: "image", ...imageRequest });
  }
  const ttsNeg = /(?:不用|别|不要|无需|不需要)[^，。！？,;；\n]{0,6}(?:朗读|配音|语音|读出来)|不(?:再)?(?:生成|做)?(?:朗读|配音|语音|读出来)/.test(msg);
  if (!ttsNeg && /(配音|朗读|读出来|生成语音|配个音|读一下|配个音)/.test(msg)) intents.push({ type: "tts" });
  const videoNeg = /(?:不用|别|不要|无需|不需要)[^，。！？,;；\n]{0,6}(?:视频|片子|短片)|不(?:再)?(?:生成|制作|做|出|拍)?(?:视频|片子|短片)/.test(msg);
  // 有「剧本」时交给 agent 写镜/对白再 generate_video；宿主旁路会把原话当 prompt，叠出废片。
  const videoNeedsScript = /剧本/.test(msg);
  if (!videoNeg && !videoNeedsScript && /(做个视频|做视频|生成视频|拍个视频|出个视频|视频生成|做个片子|做个短片)/.test(msg)) {
    intents.push({ type: "video" });
  }
  // 续画：上一轮出过图 + 这句是短祈使追加要求 → 补一个 image 意图（标 followUp，提示词用上一轮那句）
  if (!negated && !intents.length && ctx.lastMediaType === "image" && isFollowUpDrawRequest(msg)) {
    intents.push({ type: "image", followUp: true, ...imageRequest });
  }
  return intents;
}
import { buildSelfPortraitPrompt, isSelfPortraitAsk as _isSelfPortraitAsk, seedLookFile, FALLBACK_LOOK } from "../persona-look.mjs";

// 2026-10-28：不再写死——只作最后兜底；真正的提示词由 persona-look 从 记忆/外观.md + 人格定义.json 拼出来
const XIAOYU_PORTRAIT_PROMPT = FALLBACK_LOOK;

const MEDIA_INTENT_STRIP = /(配图|配.{0,2}图|插画|画图|画个|画一|画.{0,2}图|插图|生成图片|绘图|配一幅|生成.{0,8}图片|画.{0,10}图片|一张.{0,10}图片|做个.{0,6}图|做个视频|做视频|生成视频|拍个视频|出个视频|视频生成|做个片子|做个短片|配音|朗读|读出来|语音|生成语音|读一下|说出来)/g;

// 提取媒体 prompt（去掉意图词）。画个你不能剥成「给我模型你」这种残渣。
// ctx（可选）：{ followUp: true, lastPrompt: string } —— 续画那一句本身没有画面信息
// （"再换个词的出一下"），剥完只剩残渣，所以续画一律沿用**上一轮真正用过的那句**。
export function extractMediaPrompt(message, ctx = {}) {
  const raw = String(message || "").trim();
  if (ctx.followUp && ctx.lastPrompt) return String(ctx.lastPrompt).trim();
  if (_isSelfPortraitAsk(raw)) {
    // 2026-10-28：提示词来自人设文件（记忆/外观.md + 人格定义.json + 形象 wiki），
    // 并把「画个你，穿汉服」里的附加要求带上；场景/构图轮换，不再永远同一句。
    const extra = raw
      .replace(/画个你|画一下你|画你的|你的样子|自画像|画个小语|画一下小语|你长什么样|你长啥样/g, " ")
      .replace(/[，。！？,.]/g, " ")
      .replace(/给我|帮我|请|一张|图片|画|一下/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const root = ctx.wsRoot || ".";
    try { seedLookFile(root) } catch {}   // 第一次就把可编辑的外观文件写出来
    return buildSelfPortraitPrompt({ wsRoot: root, extra: extra.length >= 2 ? extra : "" });
  }
  const stripped = raw.replace(MEDIA_INTENT_STRIP, "").replace(/[，。！？,.]/g, " ").replace(/\s+/g, " ").trim();
  if (!stripped || stripped.length < 8) return raw || message;
  return stripped;
}

// 远端视频只写一行提示 + 链接，不发播放器：临时签名链接过期后就是永远转圈的黑框。
const REMOTE_VIDEO_NOTE = "（视频仍在远端，未落盘，可能过期）";

// 聊天块里只留本地/同源图片（2026-11-08）：远端厂商地址不进图片块——厂商随时会关，
// 关了别的终端就永远看不到那张图。没落盘的图片只留一行"未落盘"文字（不带厂商地址）。
//
// 2026-11-13 去重：同一张图只进一次。两个来源都会造成"一条消息里同一张图出现两三遍"：
//   · mediaResults 里重复（媒体意图早跑 / 工具直传都收了同一张）；
//   · 正文里模型自己把工具返回的 `![图片](…)` 原样回显了一遍，落库时又追加一个图片块。
// 这里按"落盘路径归一后的键"去重，并把正文已引用的图视为已交付。
export function assistantContentWithMedia(text, mediaResults) {
  const blocks = [];
  const remoteVideos = [];
  let unlocalizedImages = 0;
  const t = String(text || "").trim();
  if (t) blocks.push({ type: "text", text: t });
  // 正文已引用的图片（模型回显/它自己写的 markdown）：同一张不再追加图片块。
  const referenced = new Set();
  for (const m of t.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)) {
    const key = mediaDeliveryKey(m[1]);
    if (key) referenced.add(key);
  }
  const seenMedia = new Set();
  for (const m of mediaResults || []) {
    if (m && m.type === "image" && m.url) {
      const local = localImageUrl(m.url);
      if (!local) { unlocalizedImages += 1; continue; }   // 远端/坏地址：绝不发图片块
      const key = mediaDeliveryKey(local);
      if (key && (referenced.has(key) || seenMedia.has(key))) continue;   // 同一张图只出现一次
      if (key) seenMedia.add(key);
      blocks.push({ type: "image", url: local, ...(m.model ? { model: m.model } : {}), ...(m.attempts ? { attempts: m.attempts } : {}), ...(m.verification ? { verification: m.verification } : {}) });
    }
    // 视频只认本地/同源产物（/api/ws/file 或 生成物/工程/交付 相对路径）。远端 URL 是临时地址，
    // 没下载到本地就不能当成品发播放器——改成一行文本 + 链接，至少不会让用户对着黑框等。
    else if (m && m.type === "video" && m.url) {
      if (isLocalPlayableUrl(m.url)) {
        const key = mediaDeliveryKey(m.url);
        if (!(key && seenMedia.has(key))) { if (key) seenMedia.add(key); blocks.push({ type: "video", url: m.url }); }
      } else remoteVideos.push(m.url);
    }
    else if (m && (m.type === "audio" || m.type === "tts") && m.url) {
      const key = mediaDeliveryKey(m.url);
      if (!(key && seenMedia.has(key))) { if (key) seenMedia.add(key); blocks.push({ type: "audio", url: m.url }); }
    }
  }
  const scraped = extractPlayableMedia(t);
  for (const url of scraped.videos) {
    // 正文里扫到的同样只认本机产物；example.com 这类外链/示例地址不再变成播放器。
    if (!isLocalPlayableUrl(url)) continue;
    if (!blocks.some((b) => b.type === "video" && b.url === url)) blocks.push({ type: "video", url });
  }
  if (remoteVideos.length) {
    const note = [...new Set(remoteVideos)].map((url) => `${REMOTE_VIDEO_NOTE}[打开远端视频](${url})`).join("\n");
    const textBlock = blocks.find((b) => b.type === "text");
    if (textBlock) textBlock.text = `${textBlock.text}\n\n${note}`;
    else blocks.unshift({ type: "text", text: note });
  }
  if (unlocalizedImages) {
    const note = `（${unlocalizedImages} 张图未落盘，已不展示；${REMOTE_IMAGE_NOTE}）`;
    const textBlock = blocks.find((b) => b.type === "text");
    if (textBlock) textBlock.text = `${textBlock.text}\n\n${note}`;
    else blocks.unshift({ type: "text", text: note });
  }
  return blocks.length ? blocks : [{ type: "text", text: t }];
}

let _imagePromptSeq = 0;
const IMAGE_PROMPT_FRAMINGS = [
  "构图变体：半身三分之二，略微侧光，视线看向镜头左侧",
  "构图变体：正面近景，柔光从右上方来，背景光点更疏",
  "构图变体：微俯视，肩线倾斜，发梢蓝光更亮",
  "构图变体：微仰视，胸口徽章更近，背景数据流更淡",
];

// 仅默认自画像做构图变体。不能给用户的海报/产品/其他主体偷偷加上小语人像语义。
export function varyImagePrompt(prompt) {
  const text = String(prompt || '').trim();
  // 2026-10-30：自画像提示词现在由 persona-look 生成，跟常量不再逐字相同。
  // 只比较常量会永远原样返回，两次调用一模一样 → 平台按 prompt 缓存吐同一张图。
  const selfPortrait = text === XIAOYU_PORTRAIT_PROMPT || text.startsWith("【小语自画像】");
  if (!selfPortrait) return text;
  _imagePromptSeq += 1;
  const frame = IMAGE_PROMPT_FRAMINGS[(_imagePromptSeq - 1) % IMAGE_PROMPT_FRAMINGS.length];
  // 2026-10-30：自画像提示词本身就带 seed=…（persona-look 生成），不能原样返回——
  // 那样两次调用完全一样，平台按 prompt 缓存会反复吐同一张图。
  const seedNum = Date.now() * 1000 + _imagePromptSeq;
  if (/seed=\d+/.test(text)) return text.replace(/seed=\d+/, `seed=${seedNum}`);
  return `${text}。${frame}。seed=${seedNum}`;
}

export function isPureImageRequest(message, { multiImage = false } = {}) {
  const raw = String(message || "").trim();
  if (!raw || (!multiImage && raw.length > 80)) return false;
  if (!detectMediaIntents(raw, { multiImage }).some(i => i.type === "image")) return false;
  if (/ppt|幻灯|页面|网页|代码|svg|html|修复|部署|启动|vite|实现|工坊|小说|脚本|文件|视频/i.test(raw)) return false;
  return true;
}

// 旁路出图只推前端的话，主模型看不见，会以为没画过。告知即可，不要禁 SVG：有时任务就是要矢量成品。
export function mediaAwarePrompt(userMessage, mediaResults, opts = {}) {
  const herDriven = opts.herDriven === true;   // 2026-10-28：宿主不抢跑时，出图是她的活
  const msg = String(userMessage || "");
  const intents = detectMediaIntents(msg, { multiImage: opts.multiImage });
  const wantsImage = intents.some(i => i.type === "image");
  const wantsVideo = intents.some(i => i.type === "video");
  if (!wantsImage && !wantsVideo) return msg;
  const stayOff = "不要自己 POST /api/image 或 /api/media，不要读 auth.json / .token 或令牌，不要启动 Vite（5173）或第二份 8787。做视频/出图请用 generate_video / generate_image。";
  const notes = [];
  if (wantsImage) {
    const drawn = (mediaResults || []).filter(m => m && m.type === "image" && m.url);
    if (drawn.length) {
      notes.push(...drawn.map(m => imageVerificationNotice(m.verification)).filter(Boolean));
      notes.push(`【系统】图像模型已出图并已展示给用户：${drawn.map(m => m.url).join("、")}。你开口说明这张图即可。${stayOff}若任务更适合 SVG/矢量或其他成品，也可以再画了交出来。不要假装没出过图。`);
    } else {
      notes.push(herDriven
        ? `【系统】这次**没有**后台代画：要图就由你自己调用 generate_image 出图。查通道不等于派发；收到工具受理或图片回执前，不得声称已提交、绘制中或已完成。${opts.multiImage ? "多模型绘图：按用户要求为每个模型分别指定 provider 和 modelId，各调用一次 generate_image，传 wait_for_result=true。不要轮询或重复提交，逐路按真实回执汇报。" : ""}画你自己时传 subject="self"（外观由人设文件决定，保证同一张脸），prompt 只写这次的场景/服装/光线等附加要求。${stayOff}`
        : `【系统】系统图像模型正在并行走出图，完成后会直接显示在对话里。你开口说明即可，不必干等。${stayOff}若任务还需要 SVG/矢量或其他成品，再动手交出来。`);
    }
  }
  if (wantsVideo) {
    const done = (mediaResults || []).filter(m => m && m.type === "video" && m.url);
    if (done.length) {
      notes.push(`【系统】视频模型已出片并已展示给用户：${done.map(m => m.url).join("、")}。对话里有播放器。你判断还要不要本机打开、加长、配音或复制到交付目录，做完汇报。${stayOff}`);
    } else {
      notes.push(herDriven
        ? `【系统】这次**没有**后台代出片：要视频就由你自己调用 generate_video。${stayOff}`
        : `【系统】系统视频模型正在并行走出片，完成后会显示在对话播放器里。你继续把工作做完并汇报。${stayOff}`);
    }
  }
  return `${msg}\n\n${notes.join("\n")}`;
}

export function mediaReadyNotice(mediaResults) {
  const parts = [];
  const drawn = (mediaResults || []).filter(m => m && m.type === "image" && m.url);
  if (drawn.length) {
    parts.push(...drawn.map(m => imageVerificationNotice(m.verification)).filter(Boolean));
    parts.push(...drawn.filter(m => m.model).map(m => `实际绘图模型：${m.model}${m.attempts?.length > 1 ? `；调用记录：${m.attempts.map(a => `${a.model} ${a.status || a.outcome}`).join(' → ')}` : ''}。请按实际模型汇报。`));
    parts.push(`【系统】配图已生成并已展示给用户：${drawn.map(m => m.url).join("、")}。你可以说明这张图；若还需要 SVG/矢量或其他成品，也可以再交。`);
  }
  const vids = (mediaResults || []).filter(m => m && m.type === "video" && m.url);
  if (vids.length) {
    parts.push(`【系统】视频已生成并已展示给用户：${vids.map(m => m.url).join("、")}。你可以说明这部片子。`);
  }
  return parts.join("\n");
}

export function explainMediaError(err) {
  const msg = String(err?.message || err || "");
  if (/fetch failed|Failed to fetch/i.test(msg)) return "上游网络失败（常见是代理不通或出图/模型接口超时）";
  if (/timeout/i.test(msg)) return "出图超时";
  return msg.slice(0, 300) || "出图失败";
}

// ── seed 的取值范围是**上游接口契约**，不是可以随便猜的 ──
// 2026-09-16 真机报错原文：`seed must be between -1 and 999`（Agnes 图像接口）。
// 而 story-orchestrator 的 randomSeed() 掷的是 0..2^31-1 —— 于是**每一张画面都被上游 400 拒掉**，
// 界面上只看到一句"图像模型未返回图片"。这是"seed 真的上送"那次改动带出来的回归，
// 单测不可能发现（测试替身不校验取值范围），只有真机调用才会报。
// -1 是上游的"随机"约定，我们不使用；可用区间取 [0, 999]。
export const SEED_RANGE = { min: 0, max: 999 };
export function clampSeed(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return { seed: undefined, clamped: false };
  const seed = Math.min(SEED_RANGE.max, Math.max(SEED_RANGE.min, Math.round(n)));
  return { seed, clamped: seed !== Math.round(n), asked: Math.round(n) };
}
// 出图结果落盘（2026-11-08）：模型的图**必须先下载进 生成物/图片/**，块里只发本地地址。
// 用户原话："聊天界面给我放的图的地址是模型平台的地址，不是我们约定的图存档本地。
// 所以刚有一个 gpt 平台的图，在一个终端可以看到，别的终端都看不到了。"
// 所以这里和视频同一条规矩、并且更硬：下不下来就按失败回报（带原因），
// **不退回厂商地址**，也不给同源代理（代理仍要靠厂商地址活着）。
// saveArtifact / verify 可注入，单测据此覆盖"落盘成功 / 下载失败"两条分支。
export async function deliverImageResult(result, { prompt = "", requestedSize = "1024x1024", aspectRatio = "", saveArtifact: save = saveArtifact, verify = verifyImageDimensions } = {}) {
  const url = String(result?.url || "").trim();
  const meta = { type: "image", prompt, ...(result?.model ? { model: result.model } : {}), ...(result?.attempts ? { attempts: result.attempts } : {}) };
  if (!url) return { ...meta, ...(result?.error ? { error: result.error } : {}) };
  let verification;
  try { verification = await verify(url, requestedSize, aspectRatio); } catch { verification = undefined; }
  const saved = await save({ type: "image", url, prompt });
  if (!saved?.local) {
    const reason = saved?.reason || "下载失败";
    console.log(`[元枢] 媒体 image: 未落盘 ${reason}`);
    return { ...meta, error: `图片已生成但没能存到本地（${reason}）；${REMOTE_IMAGE_NOTE}，未按交付处理`, unlocalized: true };
  }
  return { ...meta, url: saved.url, localized: true, ...(verification ? { verification } : {}) };
}

// 异步生成媒体（与主模型并行）
export async function generateMediaAsync(intent, prompt, observations = {}) {
  const paused = mediaPauseGate();   // text-only / 全局暂停闸：开着一律不发起生成
  if (paused) return { type: mediaKindOf(intent), error: mediaPausedNote(paused), paused: true };
  try {
    if (intent.type === "image") {
      const candidates = imageCandidates(_getModelList(), intent, observations.requestText ?? prompt);
      const drawnPrompt = varyImagePrompt(prompt);
      const modelId = candidates[0].id;
      const layout = bananaModel(modelId) && observations.requestText || prompt;
      intent = { ...intent, ...resolveImageRequest({ ...intent, provider: candidates[0].provider, modelId }, layout) };
      const result = await runImageCandidates(candidates, m => generateImage(m.provider, m.id, drawnPrompt, intent.size, undefined, { onRequest: observations.onImageRequest }));
      // 出图侧「不落盘就不交付」：先下载进 生成物/图片/，再返回本地地址；下不下来按失败回报。
      const delivered = await deliverImageResult(result, { prompt: drawnPrompt, requestedSize: intent.size || "1024x1024", aspectRatio: intent.aspectRatio });
      console.log(`[元枢] 媒体 image: ${delivered.error ? `失败（${delivered.error}）` : delivered.localized ? "成功（已落盘）" : "成功"} prompt=${String(drawnPrompt).slice(0,30)}`);
      return delivered;
    }
    if (intent.type === "tts") {
      const url = await generateTTS(prompt);
      console.log(`[元枢] 媒体 tts: ${url ? "成功" : "失败"}`);
      return url ? { type: "audio", url, model: "xiaomi-token-plan-cn/mimo-v2.5-tts" } : null;
    }
    if (intent.type === "video") {
      const m = findMediaModel("video");
      if (!m) { console.log(`[元枢] 媒体: 无 video 模型`); return { type: "video", error: "无 video 模型" }; }
      const r = await generateVideo(m.provider, m.id, prompt, intent);
      if (r?.video) {
        // 出片侧「不落盘就不交付」：上游给的是临时签名链接，先下载进工作区再当成品。
        // 下不来就按失败回报（带上原因），绝不把远端 URL 透传给对话/播放器。
        const saved = await saveArtifact({ type: "video", url: r.video, prompt });
        if (!saved.local) {
          const error = `片子没存到本地（${saved.reason || "下载失败"}）；远端临时链接会过期，未按交付处理`;
          console.log(`[元枢] 媒体 video: 未落盘 ${saved.reason || ""}`);
          return { type: "video", error };
        }
        console.log(`[元枢] 媒体 video: 成功（已落盘）`);
        return { type: "video", url: saved.url, model: `${m.provider}/${m.id}`, prompt, localized: true };
      }
      const error = r?.error || "视频模型未返回片子";
      console.log(`[元枢] 媒体 video: 失败 ${error}`);
      return { type: "video", error };
    }
  } catch (e) {
    const error = explainMediaError(e);
    console.log(`[元枢] 媒体异常: ${error}`);
    return { type: intent?.type === "tts" ? "audio" : intent?.type === "video" ? "video" : "image", error };
  }
  return null;
}
// TTS：mimo-tts 走 chat/completions（内容放 assistant 消息），返回音频 data URL
export async function generateTTS(text) {
  try {
    const provider = "xiaomi-token-plan-cn";
    const resolved = _resolveAuth(provider);
    if (!resolved) return null;
    const base = (resolved.baseUrl || "https://token-plan-cn.xiaomimimo.com/v1").replace(/\/+$/, "");
    const baseNoV1 = base.endsWith("/v1") ? base.slice(0, -3) : base;
    const observation = {kind:'tts',provider,model:'mimo-v2.5-tts'};
    const r = await observeMediaRequest(observation, () => httpJsonFetch(`${baseNoV1}/v1/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${resolved.key}` },
      body: JSON.stringify({
        model: "mimo-v2.5-tts",
        messages: [
          { role: "assistant", content: String(text).slice(0, 2000) },
          { role: "user", content: "请朗读以上内容" },
        ],
        max_tokens: 500,
      }),
      timeout: 90000,
    }));
    if (r.ok) {
      const data = await readMediaJson(observation,r);
      const audio = data.choices?.[0]?.message?.audio?.data;
      if (audio) return `data:audio/wav;base64,${audio}`;
      recordMediaFailure(observation,{code:'invalid_response'});
    }
    // mimo 失败/未返回音频 → 阶跃备用
    return await stepfunTtsFallback(text);
  } catch {
    return await stepfunTtsFallback(text);
  }
}

// 阶跃备用 TTS（2026-09-20 接入）：mimo 主通道失败/未配置时走 step_plan 真人级 TTS。
// 音色 cixingnansheng（慈溪男声）实测可用；返回 data:audio/mpeg;base64,... 或 null。
async function stepfunTtsFallback(text) {
  try {
    const resolved = _resolveAuth?.("stepfun-plan");
    if (!resolved?.key) return null;
    const observation = {kind:'tts',provider:'stepfun-plan',model:'stepaudio-2.5-tts'};
    const r = await observeMediaRequest(observation, () => httpBufferFetch("https://api.stepfun.com/step_plan/v1/audio/speech", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${resolved.key}` },
      body: JSON.stringify({
        model: "stepaudio-2.5-tts",
        input: String(text).slice(0, 2000),
        voice: "cixingnansheng",
        response_format: "mp3",
      }),
      timeout: 120000,
    }));
    if (!r.ok) return null;
    const bytes = r.buffer();
    if (!bytes || bytes.length < 100) {recordMediaFailure(observation,{code:'invalid_response'});return null;}
    return `data:audio/mpeg;base64,${bytes.toString("base64")}`;
  } catch { return null; }
}

// 全局创作配色（2026-09-16）：配色卡以前只挂在连续创作项目上，绘画/视频工坊吃不到。
// 这里在**所有出图/出片的出口**补一行色调——这是"选一套色，整个工作台都按它走"的落点。
// 故事层已经在提示词里写过配色（## 配色方案 / 【本片配色】）时不重复追加。
export function withGlobalPalette(prompt) {
  const text = String(prompt || "");
  if (!text.trim()) return prompt;
  if (hasColorCardMark(text)) return prompt;
  const card = currentColorCard();
  if (!card) return prompt;
  const line = colorCardStyleLine(card);
  return line ? `${text}\n配色：${line}` : prompt;
}

// 绘图：返回图片数据（供 handleChat 绘图模型通道复用）
// image 参数为可选的参考图（URL 或 data URI）→ 图生图/参考锁定。
// opts.seed / opts.negative 是 2026-09-15 补的：在此之前 seed **根本没有上送**——
// story-adapters 只在提示词里插了一句 `seed=123` 文本，模型不认那个东西，
// 而 model-probe 却对每个图/视频模型声明 caps.seed=true，于是界面上"固定 seed"是一项
// 声称支持、实际一次都没生效的能力。参数要么真的生效，要么别说。
export async function generateImage(provider, modelId, prompt, size, image, opts = {}) {
  const paused = mediaPauseGate();
  // 工坊/故事层直接调这个函数（不经 generateMediaAsync），所以闸也要在这里读一次。
  // 抛错而不是静默换通道：媒体入口的纪律是"不落盘就不交付"，停了更不能假装生成过。
  if (paused) throw Object.assign(new Error(mediaPausedNote(paused)), { paused: true, code: "DEGRADATION_PAUSED" });
  prompt = withGlobalPalette(prompt);
  opts.signal?.throwIfAborted();
  const resolved = _resolveAuth(provider);
  // 配置问题也要说清是哪一种：以前这里 return null，界面只剩一句
  // "图像模型未返回图片"，跟"上游拒绝了参数"长得一模一样。
  if (!resolved) throw new Error(`${provider} 未配置 API Key（在模型管理里加上再试）`);
  // 参考图同样要落地：上游只认公网 http(s) 或 base64，元枢的 /api/ws/file 地址会被拒。
  // 落不下来就**明确报错**，不要悄悄退化成纯文生图——那等于把"锁定人物"变成一句假话。
  let refImage = image;
  if (image) {
    const r = materializeMedia(image, { wsRoot: WS_ROOT });
    if (!r.value) throw new Error(r.note || `参考图无法上送：${String(image).slice(0, 80)}`);
    refImage = r.value;
  }
  const seed = Number.isFinite(opts?.seed) ? Number(opts.seed) : null;
  const negative = String(opts?.negative || '').trim();
  size = imageProviderSize(provider, modelId, size);
  const model = _readJsonFile?.(_modelsPath)?.[provider]?.models?.find(m => m.id === modelId);
  const baseUrl = resolved.baseUrl || model?.baseUrl;
  const key = resolved.key;
  const special = await generateProviderImage({ provider, modelId, prompt, size, image: refImage, seed, negative, baseUrl, key,
    beforeDispatch: typeof opts.beforeDispatch === 'function' ? opts.beforeDispatch : undefined,
    signal: opts.signal, onRequest: opts.onRequest,
    accountId: provider === 'cloudflare-ai' ? _readJsonFile(_authPath)?.['cloudflare-ai']?.account_id || process.env.CLOUDFLARE_ACCOUNT_ID : undefined });
  if (special) return special;
  await checkImageCatalog({provider,modelId,model,baseUrl,key});
  opts.signal?.throwIfAborted();
  const gate = mediaPauseGate();
  if (gate) throw Object.assign(new Error(mediaPausedNote(gate)), { paused:true, code:'DEGRADATION_PAUSED' });
  const base = (baseUrl || "").replace(/\/+$/, "");
  const baseNoV1 = base.endsWith("/v1") ? base.slice(0, -3) : base;
  const body = JSON.stringify({ model: modelId, prompt, n: 1, size: size || '1024x1024',
    ...(seed != null ? { seed } : {}), ...(negative ? { negative_prompt: negative } : {}),
    ...(refImage ? { image: refImage } : {}) });
  const observation = {kind:'image',provider,model:modelId,signal:opts.signal};
  const mkReq = (u) => observeMediaRequest(observation, () => httpJsonFetch(u, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    // negative_prompt 只有在调用方真的给了才带：不赌每家上游都认这个字段，
    // 空的时候带上反而可能被拒。
    body,
    signal: opts.signal,
    timeout: 180000,
  }));
  // 上游失败必须带上**状态码与响应体**。以前这里是 `if (!r.ok) return null`，
  // 于是界面上只有一句"图像模型未返回图片"——Key 无效、模型名不对、参数不认、被限流，
  // 四种完全不同的原因长得一模一样，用户没法处理，我也没法排查
  //（2026-09-16 真机批量两段画面全失败，零线索，就是这条把它变成瞎猜）。
  //
  // 另外：**400/401/403/429 不换地址重试**。这些是"请求或账号"的问题，换 endpoint 一样被拒，
  // 白白多打两次上游还把真正的错误挤出了错误信息。只有 404/405/501（地址不对）才继续试下一个。
  const RETRY_STATUS = new Set([404, 405, 501]);
  const attempts = [];
  for (const endpoint of [`${baseNoV1}/v1/images/generations`, `${baseNoV1}/images/generations`, `${baseNoV1}/v3/images/generations`]) {
    opts.signal?.throwIfAborted();
    if (typeof opts.beforeDispatch === 'function') opts.beforeDispatch();
    // Per-call allowlist: never expose credentials, host/query, prompt or reference images.
    // This proves host dispatch intent, not receipt by an independent upstream.
    try {
      const observed = opts.onRequest?.({ source: 'host_http_dispatch', model: modelId, size: JSON.parse(body).size,
        endpointPath: endpoint.slice(baseNoV1.length), attempt: attempts.length + 1 });
      if (observed?.catch) observed.catch(() => {});
    } catch { /* diagnostics must not turn a completed purchase into a retry */ }
    const r = await mkReq(endpoint);
    const text = await r.text().catch(() => "");
    if (r.ok) {
      let data = null;
      try { data = JSON.parse(text) } catch { /* 非 JSON，下面按"没有图片数据"报 */ }
      const item = data?.data?.[0];
      if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
      if (item?.url) return item.url;
      recordMediaFailure(observation,{code:'invalid_response'});
      throw new Error(`上游 ${r.status} 但没有图片数据（模型 ${modelId}）：${text.replace(/\s+/g, " ").slice(0, 200)}`);
    }
    attempts.push({ path: endpoint.slice(baseNoV1.length), status: r.status, text: text.replace(/\s+/g, " ").slice(0, 200) });
    if (!RETRY_STATUS.has(r.status)) break;
  }
  const first = attempts[0];
  const sameStatus = attempts.every(a => a.status === first.status);
  const detail = sameStatus && attempts.length > 1
    ? `${first.status}（${attempts.length} 个地址都一样）：${first.text}`
    : attempts.map(a => `${a.path} → ${a.status} ${a.text}`).join(" ｜ ");
  throw Object.assign(new Error(`绘图接口失败（模型 ${modelId}）：${detail}`), { status: attempts.at(-1)?.status });
}

export async function handleImage(res, body) {
  const { provider, modelId, prompt, size, image } = body || {};
  if (!provider || !modelId || !prompt) return json(res, 400, { error: "缺少 provider / modelId / prompt" });
  try {
    const output = await generateImage(provider, modelId, prompt, size, image, body);
    return json(res, 200, { image: output });
  } catch (e) {
    return json(res, e.status ? 502 : 500, { error: String(e?.message || e).slice(0, 800) });
  }
}

// 出图后自动落盘到本地（生成物/图片/日期），返回本地 URL——稳定展示 + 留档
// 避免第三方 OSS 链接不稳定导致页面图不展示
export async function handleImageWithSave(res, req, body) {
  // 2026-08-20 改造：不再覆盖模块级 json（ESM 只读绑定）——传 fakeRes 给 handleImage，捕获其输出
  let payload = null;
  const fakeRes = {
    writeHead(code) { payload = payload || { code }; },
    end(data) { if (!payload) payload = { code: 200 }; try { payload.obj = JSON.parse(data); } catch { payload.obj = { raw: String(data) }; } },
  };
  try {
    await handleImage(fakeRes, body);
  } catch (e) {
    payload = { code: 500, obj: { error: String(e?.message || e).slice(0, 200) } };
  }
  // 成功出图 → 落盘本地，覆盖返回
  if (payload && payload.code === 200 && payload.obj?.image) {
    const saved = await saveArtifact({ type: "image", url: payload.obj.image, prompt: body?.prompt });
    // 本地存档是唯一交付路径（2026-11-08）：没落成就不回厂商地址——厂商链接随时可能被关，
    // 关了就永远没图看。按失败回报，错误里写清"未落盘、原图可能已失效"。
    if (!saved.local) {
      const localizeError = saved.reason || "下载失败";
      console.log(`[元枢] /api/image 未落盘: ${localizeError}`);
      return json(res, 502, { error: `图片已生成但没能存到本地（${localizeError}）；${REMOTE_IMAGE_NOTE}，未按交付处理`, localizeError });
    }
    payload.obj.image = saved.url;
    // 相对路径补全为绝对 URL（按实际访问 Host，本地/公网都可用）——修复"每次手动拼 127.0.0.1:8787"的坑
    if (typeof payload.obj.image === "string" && payload.obj.image.startsWith("/")) {
      const host = req?.headers?.host || "127.0.0.1:8787";
      const proto = req?.headers?.["x-forwarded-proto"]?.startsWith("https") ? "https" : "http";
      payload.obj.image = `${proto}://${host}${payload.obj.image}`;
    }
  }
  // 统一输出（只发一次）
  try { json(res, payload?.code || 500, payload?.obj || { error: "未知错误" }); } catch {}
}


function resolveVideoAuth(provider, modelId) {
  const resolved = _resolveAuth(provider);
  if (!resolved) return { error: `${provider} 未配置 API Key` };
  const baseUrl = resolved.baseUrl || (_readJsonFile(_modelsPath)[provider]?.models || []).find(m => m.id === modelId)?.baseUrl;
  const key = resolved.key;
  const base = (baseUrl || "").replace(/\/+$/, "");
  const baseNoV1 = base.endsWith("/v1") ? base.slice(0, -3) : base;
  return { key, baseNoV1 };
}

export function explainVideoHttp(status, text = "") {
  if (status === 524 || status === 522 || status === 504 || status === 408) {
    return "上游出片网关超时。任务可能还在排队，请用任务号短轮询，不要一条请求干等三分钟。";
  }
  // 2026-10-18 真机：agnes 返回 503 video_queue_full（上游队列满）。
  // 原样甩 JSON 用户既看不懂，也不知道该等还是该改参数。
  if (/video_queue_full|queue is full/i.test(String(text))) {
    return "视频服务排队已满（上游队列满），不是参数问题：等一两分钟再点一次「生成视频」就行。";
  }
  return `视频任务创建失败 ${status}: ${String(text).slice(0, 150)}`;
}

// 只创建、立刻返回。工坊走这条，避免 Cloudflare 100s 掐成 524。
export async function startVideoJob(provider, modelId, prompt, body = {}) {
  // 出片入口同 generateImage：闸开就拒，别把"停了"变成一条排队中的假任务。
  const paused = mediaPauseGate();
  if (paused) return { error: mediaPausedNote(paused), paused: true };
  prompt = withGlobalPalette(prompt);
  const auth = resolveVideoAuth(provider, modelId);
  if (auth.error) return auth;
  try {
    body.signal?.throwIfAborted();
    const bodyObj = videoCreateBody(modelId, prompt, body);
    // 出口前把 media 落地：上游只认公网 http(s) 或 base64，元枢自己的 /api/ws/file 地址
    // 会被它当成"本地文件路径"直接 400（见 media-inline.mjs 顶部实测记录）。
    const inlined = materializeVideoBody(bodyObj, { wsRoot: WS_ROOT });
    const notes = inlined.notes;
    const observation = {kind:'video',provider,model:modelId,phase:'create',signal:body.signal};
    const postVideo = (payload) => observeMediaRequest(observation, () => httpJsonFetch(`${auth.baseNoV1}/v1/videos`, {
      method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${auth.key}` },
      body: JSON.stringify(payload), timeout: 60000, signal: body.signal,
    }));
    let createR = await postVideo(inlined.body);
    if (!createR.ok) {
      const t = await createR.text().catch(() => "");
      const err = `视频任务创建失败 ${createR.status}: ${t}`;
      const repaired = [400, 422].includes(createR.status) && repairVideoRequest(modelId, prompt, { ...body, ...inlined.body }, err);
      if (repaired) {
        createR = await postVideo(repaired);
        if (!createR.ok) {
          const t2 = await createR.text().catch(() => "");
          return { error: explainVideoHttp(createR.status, t2), notes };
        }
      } else {
        return { error: explainVideoHttp(createR.status, t), notes };
      }
    }
    const created = await readMediaJson(observation,createR);
    let taskId = created.task_id || created.id || created.video_id || created.data?.task_id;
    // v2.0 通道：轮询键用解码后的 video_id（task_ id 会 404 死锁，2026-09-20 实测）；2.5 通道仍用 task_id
    if (!/2\.5/.test(String(modelId || ""))) {
      const decoded = decodeAgnesVideoId(created.video_id);
      if (decoded) taskId = decoded;
    }
    const url = created.url || created.video_url || created.output?.url || created.data?.url;
    if (url) return { video: url, task_id: taskId, notes };
    if (!taskId) {recordMediaFailure(observation,{code:'invalid_response'});return { error: "视频接口未返回任务 ID", notes };}
    return { task_id: taskId, status: "pending", notes };
  } catch (e) { return { error: String(e?.message || e).slice(0, 150) }; }
}

export async function checkVideoJob(provider, modelId, taskId, opts = {}) {
  const auth = resolveVideoAuth(provider, modelId);
  if (auth.error) return auth;
  if (!taskId) return { error: "缺少任务 ID" };
  try {
    opts.signal?.throwIfAborted();
    const observation = {kind:'video',provider,model:modelId,phase:'poll',signal:opts.signal};
    const qR = await observeMediaRequest(observation, () => httpJsonFetch(`${auth.baseNoV1}${videoPollPath(taskId, modelId)}`, {
      headers: { Authorization: `Bearer ${auth.key}` }, timeout: 20000, signal: opts.signal,
    }));
    if (!qR.ok) return { status: "pending", task_id: taskId };
    const q = await readMediaJson(observation,qR);
    const url = q.url || q.video_url || q.output?.url || q.data?.url || q.data?.video_url || q.metadata?.url;
    if (url) return { video: url, task_id: taskId };
    if (q.status === "failed" || q.state === "failed" || q.internal_status === "failed") {
      recordMediaFailure(observation,{code:'generation_failed'});
      return { error: "视频生成失败", status: "failed", task_id: taskId };
    }
    return { status: q.status || q.state || "pending", task_id: taskId };
  } catch {
    return { status: "pending", task_id: taskId };
  }
}

// 同步等待上游出片的轮询次数/间隔。可配：`VIDEO_POLL_ATTEMPTS` / `VIDEO_POLL_INTERVAL_MS`。
// 注意这是**同步路径**（聊天旁路 / 工坊的兼容入口）。连续创作不再走它——那边改成
// "创建 + 短轮询"，因为把一个 HTTP 请求挂几分钟既会被网关掐断，也让人以为卡死。
export function videoPollPlan(env = process.env) {
  const attempts = Number(env?.VIDEO_POLL_ATTEMPTS);
  const interval = Number(env?.VIDEO_POLL_INTERVAL_MS);
  return {
    attempts: Number.isFinite(attempts) && attempts >= 1 && attempts <= 600 ? Math.round(attempts) : 36,
    intervalMs: Number.isFinite(interval) && interval >= 500 && interval <= 60000 ? Math.round(interval) : 5000,
  };
}

export async function generateVideo(provider, modelId, prompt, body = {}) {
  const started = await startVideoJob(provider, modelId, prompt, body);
  if (started.error || started.video) return started;
  const taskId = started.task_id;
  // 创建阶段摘掉过参考图的话，这个问题要跟着结果一路传回来，不能在这里丢掉
  const notes = Array.isArray(started.notes) ? started.notes : [];
  const { attempts, intervalMs } = videoPollPlan();
  for (let i = 0; i < attempts; i++) {
    try { await delay(intervalMs, undefined, { signal: body.signal }); }
    catch (e) {
      if (!body.signal?.aborted) throw e;
      return { error: '已停止等待；上游任务可能仍在运行，请凭任务号查询，勿重复提交', cancelled: true, task_id: taskId, notes };
    }
    const q = await checkVideoJob(provider, modelId, taskId, { signal: body.signal });
    if (body.signal?.aborted) return { error: '已停止等待；上游任务可能仍在运行', cancelled: true, task_id: taskId, notes };
    if (q.video) return { video: q.video, task_id: taskId, notes };
    if (q.error && q.status !== "pending") return { error: q.error, task_id: taskId, notes };
  }
  // 「还没等到」不是「失败」：任务号带回去，调用方还能接着查
  return { error: `等上游出片超时（${Math.round(attempts * intervalMs / 1000)}s 内没等到，任务号 ${taskId} 仍可继续查）`, timedOut: true, task_id: taskId, notes };
}

// POST /api/media —— 工坊短请求：无 task_id 只创建；有 task_id 只查一次
export async function handleMedia(res, body) {
  const { provider, modelId, prompt, task_id } = body || {};
  if (!provider || !modelId) return json(res, 400, { error: "缺少参数" });
  if (task_id) {
    const r = await checkVideoJob(provider, modelId, task_id);
    if (r.video) {
      // 外站视频必须先落到本地（临时链接会过期）；没落成就按失败回报，不能把远端链接当交付物。
      const saved = await saveArtifact({ type: "video", url: r.video, prompt });
      if (!saved.local) return json(res, 502, { error: `片子已生成但没能下载到本地（${saved.reason || "下载失败"}）；远端临时链接会过期，未按交付处理`, task_id });
      return json(res, 200, { video: saved.url, task_id });
    }
    if (r.error && r.status !== "pending") return json(res, 500, { error: r.error, task_id });
    return json(res, 200, { status: r.status || "pending", task_id });
  }
  if (!prompt) return json(res, 400, { error: "缺少参数" });
  const r = await startVideoJob(provider, modelId, prompt, body);
  if (r.video) {
    const saved = await saveArtifact({ type: "video", url: r.video, prompt });
    if (!saved.local) return json(res, 502, { error: `片子已生成但没能下载到本地（${saved.reason || "下载失败"}）；远端临时链接会过期，未按交付处理`, task_id: r.task_id });
    return json(res, 200, { video: saved.url, task_id: r.task_id });
  }
  if (r.error) return json(res, 500, { error: r.error });
  return json(res, 202, { task_id: r.task_id, status: "pending" });
}
