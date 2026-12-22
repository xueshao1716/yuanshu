// engine/creative-quality.mjs —— 创作质检（2.248.0）
//
// 四条可定位的检查：
//   video  黑帧、画面冻结/重复、字幕（轨或同名外挂）、静音/无音轨；缺陷带时间点
//   deck   演示稿溢出（Chromium 实测 1280×720；不可用时静态估算兜底）+ 现有 slides-lint；缺陷带页码和文件
//   image  分辨率、纯色/空镜（ffmpeg 像素统计）、可疑小文件；缺陷带文件
//   code   JS/JSON/Python 语法；缺陷带文件与行号
//
// 自动修正的硬护栏（runAutoFix）：
//   · 最多 2 轮（传入更大也截到 2）
//   · 预算（默认 180s）内才允许开下一轮；超预算立即停（stoppedReason='budget'）
//   · 任何修正前先把目标复制到 记忆/运行时/创作质检/原件/<时间>-<名>/，原版永远保留
//   · 报告保存 before/after 问题列表与 rounds 日志，comparison 同时指向原版与当前版
//   · 只有演示稿溢出有内置保守修正器（逐轮 zoom ×0.88）；其他类型只检查不改
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readDeck } from './gallery-core.mjs';
import { lintPage } from './slides-lint-core.mjs';
import { readThemeCss } from './ppt-html-paths.mjs';
import { imageStats, looksEmpty, ffmpegPath } from './media/stats.mjs';
import { atomicWriteText } from './atomic-io.mjs';

const execFileP = promisify(execFile);
export const QUALITY_KINDS = ['video', 'deck', 'image', 'code'];
export const QUALITY_REPORTS_REL = path.join('记忆', '运行时', '创作质检');
export const AUTO_FIX_MAX_ROUNDS = 2;
export const AUTO_FIX_DEFAULT_BUDGET_MS = 180_000;

const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
const iso = d => { const t = d instanceof Date ? d : new Date(d ?? Date.now()); return Number.isNaN(t.getTime()) ? new Date().toISOString() : t.toISOString(); };
const round2 = n => Math.round(Number(n) * 100) / 100;
const newId = prefix => `${prefix}_${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;

export function formatTimepoint(sec) {
  const s = Number(sec);
  if (!Number.isFinite(s) || s < 0) return '';
  const m = Math.floor(s / 60), rem = s - m * 60;
  return `${String(m).padStart(2, '0')}:${rem.toFixed(1).padStart(4, '0')}`;
}

export function resolveQualityTarget(wsRoot, target) {
  const root = path.resolve(String(wsRoot || ''));
  let raw = String(target || '').trim();
  if (!raw) throw bad('缺少要检查的目标');
  // 演示稿允许写 ppthtml-xxx，自动补 workshop-out/
  if (!path.isAbsolute(raw) && !raw.replace(/\\/g, '/').startsWith('workshop-out/')) {
    const inOut = path.resolve(root, 'workshop-out', raw);
    if (!fs.existsSync(path.resolve(root, raw)) && fs.existsSync(inOut)) raw = `workshop-out/${raw.replace(/\\/g, '/')}`;
  }
  const abs = path.isAbsolute(raw) ? path.resolve(raw) : path.resolve(root, raw);
  const rel = path.relative(root, abs);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) throw bad('目标必须在工作空间内（相对路径，如 交付/xxx.mp4）', 403);
  if (!fs.existsSync(abs)) throw bad(`目标不存在：${raw}`, 404);
  return { root, abs, rel: rel.replace(/\\/g, '/') };
}

async function runTool(cmd, args, { timeout = 120_000, maxBuffer = 64 * 1024 * 1024 } = {}) {
  try {
    const r = await execFileP(cmd, args, { timeout, windowsHide: true, maxBuffer, encoding: 'utf8' });
    return { ok: true, code: 0, stdout: r.stdout || '', stderr: r.stderr || '', out: `${r.stdout || ''}\n${r.stderr || ''}` };
  } catch (e) {
    return {
      ok: false, code: e?.code ?? -1, stdout: e?.stdout || '', stderr: e?.stderr || '',
      out: `${e?.stdout || ''}\n${e?.stderr || ''}`, error: String(e?.message || e),
    };
  }
}

/** 从 blackdetect 的 stderr 抽黑帧段（纯函数）。 */
export function parseBlackdetect(text = '') {
  const out = [];
  const re = /black_start:\s*([\d.]+)\s+black_end:\s*([\d.]+)\s+black_duration:\s*([\d.]+)/g;
  let m;
  while ((m = re.exec(String(text || '')))) out.push({ start: Number(m[1]), end: Number(m[2]), duration: Number(m[3]) });
  return out;
}

/** 从 freezedetect 的 stderr 抽画面冻结/重复段（纯函数）。 */
export function parseFreezedetect(text = '', { duration = 0 } = {}) {
  const out = [];
  let cur = null;
  const finish = c => {
    if (!c) return null;
    const end = c.end != null ? c.end : (c.duration != null ? c.start + c.duration : c.start);
    return { start: round2(c.start), end: round2(end), duration: round2(c.duration != null ? c.duration : Math.max(0, end - c.start)) };
  };
  for (const line of String(text || '').split(/\r?\n/)) {
    let m = line.match(/freeze_start:\s*([\d.]+)/);
    if (m) { if (cur) { const e = finish(cur); if (e) out.push(e); } cur = { start: Number(m[1]) }; continue; }
    m = line.match(/freeze_duration:\s*([\d.]+)/);
    if (m && cur) { cur.duration = Number(m[1]); continue; }
    m = line.match(/freeze_end:\s*([\d.]+)/);
    if (m && cur) { cur.end = Number(m[1]); const e = finish(cur); if (e) out.push(e); cur = null; }
  }
  if (cur) {
    // 片尾仍冻结时 ffmpeg 只输出 freeze_start。
    if (cur.duration == null && Number.isFinite(duration) && duration > cur.start) cur.end = duration;
    out.push(finish(cur));
  }
  return out;
}

/** 从 silencedetect 的 stderr 抽静音段（纯函数；duration 用于没有 silence_end 的片尾）。 */
export function parseSilencedetect(text = '', { duration = 0 } = {}) {
  const out = [];
  let cur = null;
  const finish = (c, end) => {
    if (!c) return null;
    const e = end != null ? end : c.end;
    if (e == null) return null;
    const d = c.duration != null ? c.duration : Math.max(0, e - c.start);
    return { start: round2(c.start), end: round2(e), duration: round2(d) };
  };
  for (const line of String(text || '').split(/\r?\n/)) {
    let m = line.match(/silence_start:\s*([\d.]+)/);
    if (m) { if (cur) { const e = finish(cur, cur.end); if (e) out.push(e); } cur = { start: Number(m[1]) }; continue; }
    m = line.match(/silence_end:\s*([\d.]+)\s*\|\s*silence_duration:\s*([\d.]+)/);
    if (m && cur) { cur.end = Number(m[1]); cur.duration = Number(m[2]); const e = finish(cur, cur.end); if (e) out.push(e); cur = null; continue; }
    m = line.match(/silence_duration:\s*([\d.]+)/);
    if (m && cur && cur.duration == null) cur.duration = Number(m[1]);
  }
  if (cur) { const e = finish(cur, duration > 0 ? duration : null); if (e) out.push(e); }
  return out;
}

async function probeVideo(file, { ffprobe = process.env.YUANSHU_FFPROBE || 'ffprobe', timeoutMs = 30_000 } = {}) {
  const r = await runTool(ffprobe, ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', file], { timeout: timeoutMs });
  if (!r.ok) return { ok: false, error: (r.stderr || r.error || 'ffprobe 失败').trim().slice(0, 300) };
  try {
    const j = JSON.parse(r.stdout);
    const streams = j.streams || [];
    const v = streams.find(s => s.codec_type === 'video');
    const a = streams.find(s => s.codec_type === 'audio');
    const subs = streams.filter(s => s.codec_type === 'subtitle');
    const fps = (() => {
      const raw = v?.avg_frame_rate || v?.r_frame_rate || '';
      const [n, d] = String(raw).split('/').map(Number);
      return d ? Math.round((n / d) * 100) / 100 : null;
    })();
    return {
      ok: true, durationSec: Number(j.format?.duration) || (v?.duration ? Number(v.duration) : null),
      width: v?.width || null, height: v?.height || null, fps: Number.isFinite(fps) ? fps : null,
      hasVideo: !!v, hasAudio: !!a, videoCodec: v?.codec_name || '', audioCodec: a?.codec_name || '',
      subtitleCount: subs.length, subtitleCodecs: subs.map(s => s.codec_name).filter(Boolean),
      sizeBytes: Number(j.format?.size) || null,
    };
  } catch (e) { return { ok: false, error: String(e?.message || e).slice(0, 200) }; }
}

function makeReport(kind, target, issues, extra = {}) {
  const errors = issues.filter(i => i.severity === 'error').length;
  const warnings = issues.filter(i => i.severity === 'warn').length;
  return {
    ok: issues.length === 0, status: issues.length ? 'issues' : 'pass', kind, target,
    at: iso(new Date()), issues, summary: { total: issues.length, errors, warnings, ...(extra.summary || {}) }, ...extra,
  };
}

function findSidecarSubtitle(file) {
  const base = path.join(path.dirname(file), path.basename(file, path.extname(file)));
  for (const ext of ['.srt', '.vtt', '.ass', '.ssa']) {
    if (!fs.existsSync(base + ext)) continue;
    let cues = 0;
    try {
      const raw = fs.readFileSync(base + ext, 'utf8');
      cues = ext === '.srt' || ext === '.vtt' ? (raw.match(/-->/g) || []).length : (raw.match(/^\s*Dialogue:/gm) || []).length;
    } catch {}
    return { file: path.basename(base + ext), cues };
  }
  return null;
}

const SHOT_FPS = 10, SHOT_PIXELS = 16 * 12, MIN_SHOT = 1.5 * SHOT_FPS;
const SHOT_LIMIT = 30 * 60 * SHOT_FPS;

// 整段精确匹配和稀疏亮度差容错匹配并行查找，最多核对 1 + 16 个非重叠候选。
function repeatedShots(bytes) {
  const count = Math.floor(bytes.length / SHOT_PIXELS);
  const keys = [], motion = [0], index = new Map(), shots = [];
  function difference(a, b) {
    let sum = 0;
    for (let p = 0; p < SHOT_PIXELS; p++) sum += Math.abs(bytes[a * SHOT_PIXELS + p] - bytes[b * SHOT_PIXELS + p]);
    return sum / SHOT_PIXELS;
  }
  for (let i = 0; i < count; i++) {
    let key = 0;
    for (let p = i * SHOT_PIXELS; p < (i + 1) * SHOT_PIXELS; p += 8) {
      key = (key << 1) | Number(bytes[p] > bytes[p + 4] + 8);
    }
    // 纵向擦除的每一行都同色。再编码中列相邻行变亮、变暗或不变，避免同桶挤掉原段。
    // 24 位横向指纹加 11 个三进制位仍是安全整数，不用会截到 32 位的位运算。
    for (let p = i * SHOT_PIXELS + 8; p + 16 < (i + 1) * SHOT_PIXELS; p += 16) {
      const delta = bytes[p + 16] - bytes[p];
      key = key * 3 + (delta > 8 ? 1 : delta < -8 ? 2 : 0);
    }
    keys.push(key);
    if (i) motion.push(motion[i - 1] + Number(difference(i - 1, i) > 1.5));
  }
  // 至少四次明显变化，排除静帧和偶尔切换的静态画面。
  const moving = i => motion[i + MIN_SHOT - 1] - motion[i] >= 4;
  // 每个 1.5 秒窗口的全部灰度像素一起散列，不依赖运动方向，也不会因首帧相同而挤掉原段。
  const exact = new Map();
  const hashes = Array.from({ length: count - MIN_SHOT + 1 }, (_, i) => moving(i)
    ? crypto.createHash('sha256').update(bytes.subarray(i * SHOT_PIXELS, (i + MIN_SHOT) * SHOT_PIXELS)).digest('base64')
    : null);
  let reportedUntil = 0;
  for (let i = MIN_SHOT; i + MIN_SHOT <= count && shots.length < 30; i++) {
    const prior = i - MIN_SHOT;
    if (moving(prior)) {
      if (!exact.has(hashes[prior])) exact.set(hashes[prior], prior);
      const bucket = index.get(keys[prior]) || [];
      if (bucket.length === 16) bucket.shift();
      bucket.push(prior);
      index.set(keys[prior], bucket);
    }
    if (i < reportedUntil || !moving(i)) continue;
    const match = exact.get(hashes[i]);
    const candidates = index.get(keys[i]) || [];
    for (const source of match == null ? candidates : [match, ...candidates]) {
      let n = 0;
      while (source + n < i && i + n < count && difference(source + n, i + n) <= 1.5) n++;
      if (n < MIN_SHOT) continue;
      shots.push({ sourceStart: source / SHOT_FPS, sourceEnd: (source + n) / SHOT_FPS,
        timeStart: i / SHOT_FPS, timeEnd: (i + n) / SHOT_FPS, durationSec: n / SHOT_FPS });
      reportedUntil = i + n;
      break;
    }
  }
  return shots;
}

export async function checkVideo(file, target, { ffmpeg = ffmpegPath(), ffprobe = process.env.YUANSHU_FFPROBE || 'ffprobe', timeoutMs = 120_000 } = {}) {
  const probe = await probeVideo(file, { ffprobe, timeoutMs: Math.min(timeoutMs, 30_000) });
  const issues = [];
  const add = (code, severity, message, extra = {}) => issues.push({ code, severity, message, file: target, ...extra });
  if (!probe.ok) {
    add('video_unreadable', 'error', `视频无法读取：${probe.error}`);
    return makeReport('video', target, issues, { summary: { probe } });
  }
  if (!probe.hasVideo) add('video_missing_track', 'error', '文件里没有视频轨');
  if (!probe.hasAudio) add('audio_missing', 'error', '视频没有音频轨（无法检查声音）');
  // 字幕：内嵌字幕轨或同名外挂；两者都没有要明说
  const sidecar = findSidecarSubtitle(file);
  if (probe.subtitleCount === 0 && !sidecar) add('subtitles_missing', 'warn', '没有字幕轨，也没有同名 .srt/.vtt/.ass 字幕文件');
  else if (sidecar && sidecar.cues === 0) add('subtitles_empty', 'warn', `字幕文件 ${sidecar.file} 里没有可识别的字幕条目`);
  let blackCount = 0, freezeCount = 0, repeatCount = 0, silenceCount = 0;
  if (probe.hasVideo) {
    const black = await runTool(ffmpeg, ['-hide_banner', '-nostats', '-i', file, '-vf', 'blackdetect=d=0.25:pix_th=0.10', '-an', '-f', 'null', '-'], { timeout: timeoutMs });
    if (!black.ok) add('video_check_failed', 'warn', `黑帧检测未完成：${(black.error || '').slice(0, 120)}`);
    else {
      const segs = parseBlackdetect(black.out).slice(0, 30);
      blackCount = segs.length;
      for (const s of segs) add('black_frames', 'error', `黑帧 ${formatTimepoint(s.start)}–${formatTimepoint(s.end)}（${s.duration.toFixed(1)} 秒）`, { timepoint: formatTimepoint(s.start), timeStart: s.start, timeEnd: s.end, durationSec: s.duration });
    }
    const freeze = await runTool(ffmpeg, ['-hide_banner', '-nostats', '-i', file, '-vf', 'freezedetect=n=0.003:d=0.5', '-an', '-f', 'null', '-'], { timeout: timeoutMs });
    if (!freeze.ok) add('video_check_failed', 'warn', `重复/冻结帧检测未完成：${(freeze.error || '').slice(0, 120)}`);
    else {
      const segs = parseFreezedetect(freeze.out, { duration: probe.durationSec }).filter(s => s.duration >= 0.5).slice(0, 30);
      freezeCount = segs.length;
      for (const s of segs) add('duplicate_frames', 'warn', `画面冻结/重复帧 ${formatTimepoint(s.start)}–${formatTimepoint(s.end)}（${s.duration.toFixed(1)} 秒）`, { timepoint: formatTimepoint(s.start), timeStart: s.start, timeEnd: s.end, durationSec: s.duration });
    }
    try {
      const { stdout } = await execFileP(ffmpeg, ['-v', 'error', '-i', file, '-map', '0:v:0',
        '-vf', `fps=${SHOT_FPS},scale=16:12:flags=area,format=gray`, '-frames:v', String(SHOT_LIMIT),
        '-f', 'rawvideo', 'pipe:1'], { encoding: 'buffer', windowsHide: true, timeout: timeoutMs, maxBuffer: SHOT_LIMIT * SHOT_PIXELS });
      const shots = repeatedShots(stdout);
      repeatCount = shots.length;
      for (const s of shots) add('repeated_shot', 'warn',
        `疑似重复镜头 ${formatTimepoint(s.timeStart)}–${formatTimepoint(s.timeEnd)}（原段 ${formatTimepoint(s.sourceStart)}–${formatTimepoint(s.sourceEnd)}）`,
        { timepoint: formatTimepoint(s.timeStart), ...s });
      if (probe.durationSec > SHOT_LIMIT / SHOT_FPS) add('video_check_partial', 'warn', '重复镜头检测仅覆盖前 30 分钟');
    } catch (e) {
      add('video_check_failed', 'warn', `重复镜头检测未完成：${String(e.message).slice(0, 120)}`);
    }
  }
  if (probe.hasAudio) {
    const silence = await runTool(ffmpeg, ['-hide_banner', '-nostats', '-i', file, '-vn', '-af', 'silencedetect=noise=-45dB:d=0.8', '-f', 'null', '-'], { timeout: timeoutMs });
    if (!silence.ok) add('video_check_failed', 'warn', `静音检测未完成：${(silence.error || '').slice(0, 120)}`);
    else {
      const segs = parseSilencedetect(silence.out, { duration: probe.durationSec || 0 }).filter(s => s.duration >= 0.8).slice(0, 30);
      silenceCount = segs.length;
      for (const s of segs) add('audio_silence', 'warn', `静音片段 ${formatTimepoint(s.start)}–${formatTimepoint(s.end)}（${s.duration.toFixed(1)} 秒）`, { timepoint: formatTimepoint(s.start), timeStart: s.start, timeEnd: s.end, durationSec: s.duration });
    }
  }
  return makeReport('video', target, issues, {
    summary: {
      durationSec: probe.durationSec, width: probe.width, height: probe.height, fps: probe.fps,
      hasAudio: probe.hasAudio, hasVideo: probe.hasVideo, subtitleCount: probe.subtitleCount,
      sidecarSubtitle: sidecar?.file || '', blackCount, freezeCount, repeatCount, silenceCount,
    },
  });
}

async function probeImage(file, { ffprobe = process.env.YUANSHU_FFPROBE || 'ffprobe', timeoutMs = 30_000 } = {}) {
  const r = await runTool(ffprobe, ['-v', 'error', '-print_format', 'json', '-show_streams', '-show_format', file], { timeout: timeoutMs });
  if (!r.ok) return { ok: false, error: (r.stderr || r.error || 'ffprobe 失败').trim().slice(0, 300) };
  try {
    const j = JSON.parse(r.stdout);
    const v = (j.streams || []).find(s => s.codec_type === 'video');
    if (!v) return { ok: false, error: '没有图像流' };
    return { ok: true, width: v.width || null, height: v.height || null, codec: v.codec_name || '', format: j.format?.format_name || '', sizeBytes: Number(j.format?.size) || 0 };
  } catch (e) { return { ok: false, error: String(e?.message || e).slice(0, 200) }; }
}

export async function checkCreativeImage(file, target) {
  const info = await probeImage(file);
  const issues = [];
  const add = (code, severity, message, extra = {}) => issues.push({ code, severity, message, file: target, ...extra });
  if (!info.ok) { add('image_unreadable', 'error', `图片无法读取：${info.error}`); return makeReport('image', target, issues, { summary: { probe: info } }); }
  if ((info.width || 0) < 320 || (info.height || 0) < 320) add('image_low_resolution', 'warn', `分辨率 ${info.width || '?'}×${info.height || '?'} 偏低（建议至少 320×320）`);
  let stats = null;
  try { stats = await imageStats(file); } catch { stats = null; }
  if (stats && looksEmpty(stats)) add('image_blank', 'error', `画面近乎纯色/空镜（标准差 ${stats.stddev}，主色占比 ${stats.dominantShare}）`);
  else if (!stats) add('image_stats_unavailable', 'warn', '像素统计不可用（ffmpeg 未安装或格式不支持），只完成了尺寸检查');
  const size = info.sizeBytes || (() => { try { return fs.statSync(file).size; } catch { return 0; } })();
  if (size > 0 && size < 1024) add('image_tiny_file', 'warn', `文件只有 ${size} 字节，疑似未正常导出`);
  return makeReport('image', target, issues, { summary: { width: info.width, height: info.height, sizeBytes: size, stats } });
}

export async function checkCodeFile(file, target) {
  const ext = path.extname(file).toLowerCase();
  const issues = [];
  const add = (code, severity, message, extra = {}) => issues.push({ code, severity, message, file: target, ...extra });
  if (['.js', '.mjs', '.cjs'].includes(ext)) {
    const r = await runTool(process.execPath, ['--check', file], { timeout: 30_000 });
    if (!r.ok) {
      const text = String(r.stderr || r.error || '').trim();
      const line = Number((text.match(/:(\d+)\s*$/m) || text.match(/:(\d+)\b/) || [])[1]) || undefined;
      const lines = text.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
      const errLine = lines.find(l => /SyntaxError|Error:/.test(l)) || lines[0] || '';
      add('code_syntax', 'error', `JavaScript 语法错误：${errLine.slice(0, 240)}`, line ? { line } : {});
    }
  } else if (ext === '.json') {
    try { JSON.parse(fs.readFileSync(file, 'utf8')); }
    catch (e) {
      const m = String(e?.message || e).match(/position\s+(\d+)/i);
      let line; if (m) { try { line = fs.readFileSync(file, 'utf8').slice(0, Number(m[1])).split('\n').length; } catch {} }
      add('code_syntax', 'error', `JSON 语法错误：${String(e?.message || e).slice(0, 240)}`, line ? { line } : {});
    }
  } else if (ext === '.py') {
    const py = process.env.YUANSHU_PYTHON || 'python';
    const script = 'import pathlib,sys; compile(pathlib.Path(sys.argv[1]).read_text(encoding="utf-8"), sys.argv[1], "exec")';
    const r = await runTool(py, ['-c', script, file], { timeout: 30_000 });
    if (!r.ok) {
      const text = String(r.stderr || r.error || '').trim();
      const m = text.match(/line\s+(\d+)/i) || text.match(/:(\d+)/);
      add('code_syntax', 'error', `Python 语法错误：${text.split(/\r?\n/).filter(Boolean).slice(-2).join(' ').slice(0, 240)}`, m ? { line: Number(m[1]) || undefined } : {});
    }
  } else throw bad('代码检查目前支持 .js/.mjs/.cjs/.json/.py');
  return makeReport('code', target, issues, { summary: { extension: ext } });
}

function staticOverflow(pageHtml) {
  const stripped = String(pageHtml || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
  const blocks = (String(pageHtml || '').match(/<(?:p|li|h[1-6]|section|div|tr)\b/gi) || []).length;
  if (stripped.length > 1000 || blocks > 40) return { textLength: stripped.length, blocks };
  return null;
}

/**
 * 演示稿：溢出用 Chromium 实测 1280×720；其它版式问题复用 slides-lint。返回每页页码 1-based + file。
 */
export async function checkDeck({ wsRoot, target, browserLauncher = null } = {}) {
  const t = resolveQualityTarget(wsRoot, target);
  const outRoot = path.join(t.root, 'workshop-out');
  let rel = t.rel;
  if (!rel.startsWith('workshop-out/')) rel = `workshop-out/${rel}`;
  const deck = readDeck(outRoot, rel);
  if (!deck) throw bad('演示稿不存在或路径无效', 404);
  const pages = deck.pages;
  let themeCss = '';
  try { const m = pages[0]?.html?.match(/theme-([\w-]+)/); if (m) themeCss = readThemeCss(m[1]) || ''; } catch {}
  const issues = [];
  const add = (code, severity, message, extra = {}) => issues.push({ code, severity, message, ...extra });
  // 现有版式硬质检 → 带页码/文件
  pages.forEach((p, i) => {
    let list = [];
    try { list = lintPage(p.html, themeCss) || []; } catch {}
    for (const it of list) add(`deck_lint:${it.rule}`, it.severity === 'error' ? 'error' : 'warn', `第 ${i + 1} 页：${it.msg}`, { page: i + 1, file: p.file, title: p.title || '' });
  });
  let detection = 'static';
  let browser = null;
  const overflowByPage = new Map();
  try {
    let chromium = browserLauncher;
    if (!chromium) { try { const pw = await import('playwright'); chromium = pw.chromium; } catch { chromium = null; } }
    if (chromium) {
      browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
      detection = 'browser';
      for (let i = 0; i < pages.length; i++) {
        const p = pages[i];
        let html = p.html;
        if (themeCss && !/<style[^>]*data-theme-measure/i.test(html)) {
          html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `<style data-theme-measure>${themeCss}</style></head>`) : `<style data-theme-measure>${themeCss}</style>${html}`;
        }
        await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 15_000 });
        const found = await page.evaluate(() => {
          const vw = 1280, vh = 720;
          const out = [];
          const describe = (el) => {
            if (!el) return 'unknown';
            const cls = typeof el.className === 'string' ? el.className.trim().split(/\s+/).slice(0, 2).filter(Boolean).join('.') : '';
            return `${String(el.tagName || 'node').toLowerCase()}${el.id ? '#' + el.id : ''}${cls ? '.' + cls : ''}`;
          };
          const doc = document.documentElement, body = document.body;
          if (doc.scrollWidth > vw + 2 || doc.scrollHeight > vh + 2) out.push({ selector: 'html', reason: '页面内容超出 1280×720 画布', detail: `内容 ${doc.scrollWidth}×${doc.scrollHeight}` });
          for (const el of document.querySelectorAll('body *')) {
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
            if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue;
            const r = el.getBoundingClientRect();
            if (r.width <= 0 || r.height <= 0) continue;
            if ((el.scrollHeight > el.clientHeight + 2 && el.clientHeight > 0 && cs.overflowY !== 'visible')
              || (el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 0 && cs.overflowX !== 'visible')) {
              out.push({ selector: describe(el), reason: '元素内容被裁切（overflow）', detail: `内容 ${el.scrollWidth}×${el.scrollHeight} / 可见 ${el.clientWidth}×${el.clientHeight}` });
            }
          }
          try {
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            const seen = new Set(); let node;
            while ((node = walker.nextNode())) {
              if (!node.nodeValue || !node.nodeValue.trim()) continue;
              const range = document.createRange(); range.selectNodeContents(node);
              const r = range.getBoundingClientRect();
              if (r.width <= 0 || r.height <= 0) continue;
              if (r.right > vw + 2 || r.left < -2 || r.bottom > vh + 2 || r.top < -2) {
                const el = node.parentElement; if (!el) continue;
                const key = describe(el) + '|' + Math.round(r.left) + ',' + Math.round(r.top);
                if (seen.has(key)) continue; seen.add(key);
                out.push({ selector: describe(el), reason: '文字超出 1280×720 画布', detail: `「${node.nodeValue.trim().slice(0, 30)}」` });
              }
            }
          } catch {}
          const uniq = [], seen = new Set();
          for (const x of out) { const k = `${x.selector}|${x.reason}`; if (seen.has(k)) continue; seen.add(k); uniq.push(x); if (uniq.length >= 12) break; }
          return uniq;
        });
        if (found?.length) overflowByPage.set(i, found);
      }
      await page.close();
    }
  } catch (e) {
    // 浏览器不可用/渲染失败：退回静态估算（不丢检查，也不假装浏览器实测过）
    detection = 'static';
    try { await browser?.close(); } catch {}
    browser = null;
    if (e) { /* eslint no-empty */ }
  } finally {
    try { await browser?.close(); } catch {}
  }
  if (detection === 'static') {
    pages.forEach((p, i) => {
      if (overflowByPage.has(i)) return;
      const hit = staticOverflow(p.html);
      if (hit) overflowByPage.set(i, [{ selector: 'body', reason: '静态估算：文字/内容块密度过高，可能溢出 1280×720', detail: `${hit.textLength} 字 / ${hit.blocks} 个块` }]);
    });
  }
  for (const [i, hits] of overflowByPage.entries()) {
    const p = pages[i];
    for (const h of hits) add('deck_overflow', 'error', `第 ${i + 1} 页溢出：${h.reason}${h.detail ? `（${h.detail}）` : ''}`, { page: i + 1, file: p.file, title: p.title || '', selector: h.selector, reason: h.reason, timepoint: `第 ${i + 1} 页` });
  }
  const overflowCount = [...overflowByPage.values()].reduce((n, x) => n + x.length, 0);
  return makeReport('deck', rel, issues, { pages: pages.length, summary: { pages: pages.length, overflowCount, detection } });
}

export async function checkCreativeQuality({ wsRoot, kind, target } = {}) {
  const k = String(kind || '').toLowerCase();
  if (!QUALITY_KINDS.includes(k)) throw bad('kind 只支持 video / deck / image / code');
  const t = resolveQualityTarget(wsRoot, target);
  if (k === 'deck') return checkDeck({ wsRoot: t.root, target: t.rel });
  if (!fs.statSync(t.abs).isFile()) throw bad('目标不是文件');
  if (k === 'video') return checkVideo(t.abs, t.rel);
  if (k === 'image') return checkCreativeImage(t.abs, t.rel);
  return checkCodeFile(t.abs, t.rel);
}

// ── 报告存储 ───────────────────────────────────────────────
export function qualityReportsDir(wsRoot) { return path.join(path.resolve(String(wsRoot || '')), QUALITY_REPORTS_REL); }
export function saveQualityReport(wsRoot, report) {
  const dir = qualityReportsDir(wsRoot);
  fs.mkdirSync(dir, { recursive: true });
  const id = String(report?.id || newId('q')).replace(/[^A-Za-z0-9_-]/g, '');
  const stored = { ...report, id, savedAt: iso(new Date()) };
  const file = path.join(dir, `${id}.json`);
  atomicWriteText(file, JSON.stringify(stored, null, 2));
  try {
    const files = fs.readdirSync(dir).filter(n => n.endsWith('.json')).sort();
    for (const old of files.slice(0, Math.max(0, files.length - 50))) { try { fs.unlinkSync(path.join(dir, old)); } catch {} }
  } catch {}
  return { id, file };
}
export function listQualityReports(wsRoot, { limit = 20 } = {}) {
  const dir = qualityReportsDir(wsRoot);
  const out = [];
  try {
    const files = fs.readdirSync(dir).filter(n => n.endsWith('.json')).sort().reverse();
    for (const n of files.slice(0, Math.max(1, Math.min(100, Number(limit) || 20)))) {
      try { const r = JSON.parse(fs.readFileSync(path.join(dir, n), 'utf8')); if (r && r.kind) out.push(r); } catch {}
    }
  } catch {}
  return { reports: out };
}

// ── 自动修正：硬上限 2 轮 + 预算 + 原版保留 + 前后对比 ──────────
function backupOriginal(wsRoot, targetRel, abs, nowMs) {
  const root = path.resolve(String(wsRoot || ''));
  const stamp = new Date(nowMs).toISOString().replace(/[-:.TZ]/g, '').slice(0, 14) + '-' + crypto.randomBytes(3).toString('hex');
  const base = (path.basename(abs) || 'target').replace(/[^\w.\-\u4e00-\u9fa5]+/g, '_').slice(0, 48) || 'target';
  const dir = path.join(root, QUALITY_REPORTS_REL, '原件');
  fs.mkdirSync(dir, { recursive: true });
  const dest = path.join(dir, `${stamp}-${base}`);
  // 注意：Node v25.8.2 在 Windows 上 fs.cpSync 复制到含中文的目标目录时会把目标名写成乱码；
  // 这里用 mkdir/copyFile 自己递归，路径编码稳定，原版备份不会“看起来成功、实际找不到”。
  if (fs.statSync(abs).isDirectory()) copyDirRecursive(abs, dest);
  else fs.copyFileSync(abs, dest);
  return { rel: path.relative(root, dest).replace(/\\/g, '/'), abs: dest };
}

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const ent of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, ent.name), d = path.join(dest, ent.name);
    if (ent.isDirectory()) copyDirRecursive(s, d);
    else if (ent.isFile()) fs.copyFileSync(s, d);
  }
}

/**
 * runAutoFix：可注入 fixer/check（单测用）。fixer({round, issues, target, kind, wsRoot, remainingMs}) 可返回 {changed, summary}。
 * 最多 2 轮；每轮前检查预算；超预算立即停。备份在任何修正前完成，报告必带 before/after 与原版路径。
 */
export async function runAutoFix({
  wsRoot, kind, target, fixer = null, check = checkCreativeQuality,
  maxRounds = AUTO_FIX_MAX_ROUNDS, budgetMs = AUTO_FIX_DEFAULT_BUDGET_MS, now = () => Date.now(),
} = {}) {
  if (typeof fixer !== 'function') throw bad('没有可用的自动修正器（不会盲目改文件）');
  if (!QUALITY_KINDS.includes(String(kind || '').toLowerCase())) throw bad('kind 只支持 video / deck / image / code');
  const t = resolveQualityTarget(wsRoot, target);
  const started = Date.now ? now() : Date.now();
  const budget = Math.max(0, Number.isFinite(Number(budgetMs)) ? Number(budgetMs) : AUTO_FIX_DEFAULT_BUDGET_MS);
  const deadline = started + budget;
  const cap = Math.max(0, Math.min(AUTO_FIX_MAX_ROUNDS, Number.isFinite(Number(maxRounds)) ? Math.floor(Number(maxRounds)) : AUTO_FIX_MAX_ROUNDS));
  const original = backupOriginal(t.root, t.rel, t.abs, started);
  const before = await check({ wsRoot: t.root, kind, target: t.rel });
  let current = before;
  const rounds = [];
  let stoppedReason = '';
  let prevCount = (before.issues || []).length;
  for (let round = 1; round <= cap; round++) {
    if (!(current.issues || []).length) break;
    if (now() >= deadline) { stoppedReason = 'budget'; break; }
    let res = null;
    try { res = await fixer({ round, issues: current.issues, target: t.rel, kind, wsRoot: t.root, remainingMs: Math.max(0, deadline - now()) }); }
    catch (e) {
      rounds.push({ round, at: iso(new Date(now())), beforeIssues: prevCount, afterIssues: prevCount, error: String(e?.message || e), remainingMs: Math.max(0, deadline - now()) });
      stoppedReason = 'fixer_error'; break;
    }
    let next;
    try { next = await check({ wsRoot: t.root, kind, target: t.rel }); }
    catch (e) {
      rounds.push({ round, at: iso(new Date(now())), beforeIssues: prevCount, afterIssues: null, error: String(e?.message || e) });
      stoppedReason = 'check_error'; break;
    }
    prevCount = (next.issues || []).length;
    rounds.push({ round, at: iso(new Date(now())), beforeIssues: (rounds.length ? rounds[rounds.length - 1].afterIssues : (before.issues || []).length) ?? prevCount, afterIssues: prevCount, changed: res?.changed === undefined ? null : !!res.changed, fixSummary: res?.summary || '', remainingMs: Math.max(0, deadline - now()) });
    current = next;
    if (now() >= deadline) { stoppedReason = 'budget'; break; }
    if (!(current.issues || []).length) break;
    if (res?.changed === 0) { stoppedReason = 'no_change'; break; }
  }
  if (!(current.issues || []).length) stoppedReason = 'passed';
  else if (!stoppedReason) stoppedReason = rounds.length >= cap ? 'max_rounds' : 'stopped';
  const report = {
    id: newId('af'), kind, target: t.rel, at: iso(new Date(started)), ok: !(current.issues || []).length,
    stoppedReason, status: !(current.issues || []).length ? 'passed' : (stoppedReason === 'budget' ? 'stopped_budget' : 'stopped'),
    maxRounds: cap, budgetMs: budget, elapsedMs: Math.max(0, now() - started), rounds,
    originalPath: original.rel, finalPath: t.rel,
    before: { ok: before.ok, issues: before.issues || [] }, after: { ok: current.ok, issues: current.issues || [] },
    comparison: {
      original: original.rel, current: t.rel,
      beforeCount: (before.issues || []).length, afterCount: (current.issues || []).length,
      beforeIssues: before.issues || [], afterIssues: current.issues || [], rounds,
    },
  };
  saveQualityReport(t.root, report);
  return report;
}

/** 演示稿溢出的内置保守修正器：对溢出页追加/更新 zoom 样式，每轮缩小到 0.88^n。 */
export function deckOverflowFixer({ wsRoot, kind, target, issues = [] } = {}) {
  if (kind !== 'deck') return { changed: 0, summary: '该类型没有内置自动修正器（只检查，不改文件）' };
  const overflow = issues.filter(i => i.code === 'deck_overflow' && i.file);
  const files = [...new Set(overflow.map(i => i.file))];
  const dirAbs = path.resolve(String(wsRoot || ''), target);
  let changed = 0; const notes = [];
  for (const f of files) {
    const abs = path.resolve(dirAbs, ...String(f).split('/'));
    if (!abs.startsWith(dirAbs + path.sep) || !fs.existsSync(abs)) continue;
    let html = fs.readFileSync(abs, 'utf8');
    const m = html.match(/<style[^>]*data-quality-compact="(\d+)"[^>]*>[\s\S]*?<\/style>/i);
    const level = m ? Number(m[1]) + 1 : 1;
    const factor = Math.pow(0.88, level).toFixed(4);
    const style = `<style data-quality-compact="${level}">html{zoom:${factor} !important;}</style>`;
    if (m) html = html.replace(m[0], style);
    else if (/<\/head>/i.test(html)) html = html.replace(/<\/head>/i, `${style}</head>`);
    else html = style + html;
    fs.writeFileSync(abs, html, 'utf8');
    changed++;
    notes.push(`${(overflow.find(i => i.file === f)?.page) || '?'} 页`);
  }
  return { changed, summary: changed ? `保守缩小溢出页（zoom ×0.88/轮，第 ${notes.join('、')}）` : '没有可缩小的溢出页' };
}
