import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  formatTimepoint, parseBlackdetect, parseFreezedetect, parseSilencedetect,
  checkCreativeQuality, runAutoFix, listQualityReports,
} from '../../engine/creative-quality.mjs';
import { createCreativeQualityRoutes } from '../../engine/creative-quality-api.mjs';

// 2.248.0 创作质检：视频黑帧/重复/字幕/声音，演示稿溢出，图片空镜/分辨率，代码语法；
// 缺陷定位到时间点/页码/文件；自动修正最多 2 轮、超预算立即停、保留原版与对比。

function fixture(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ys-quality-'));
  t.after(() => { try { fs.rmSync(root, { recursive: true, force: true }); } catch {} });
  return root;
}
const write = (root, rel, text) => { const fp = path.join(root, ...rel.split('/')); fs.mkdirSync(path.dirname(fp), { recursive: true }); fs.writeFileSync(fp, text); return fp; };
const haveTool = name => spawnSync(name, ['-version'], { stdio: 'ignore', windowsHide: true }).status === 0;

test('定位与解析：时间点格式；黑帧/冻结/静音 stderr 解析成带起止的段', () => {
  assert.equal(formatTimepoint(0), '00:00.0');
  assert.equal(formatTimepoint(65.4), '01:05.4');
  const black = parseBlackdetect('[blackdetect @ 000] black_start:1 black_end:2.25 black_duration:1.25');
  assert.deepEqual(black, [{ start: 1, end: 2.25, duration: 1.25 }]);
  const freeze = parseFreezedetect('[freezedetect @ 0] lavfi.freezedetect.freeze_start: 2.5\n[freezedetect @ 0] lavfi.freezedetect.freeze_duration: 1.2\n[freezedetect @ 0] lavfi.freezedetect.freeze_end: 3.7');
  assert.deepEqual(freeze, [{ start: 2.5, end: 3.7, duration: 1.2 }]);
  const silence = parseSilencedetect('[silencedetect @ 0] silence_start: 2.5\n[silencedetect @ 0] silence_end: 3.6 | silence_duration: 1.1', { duration: 4 });
  assert.deepEqual(silence, [{ start: 2.5, end: 3.6, duration: 1.1 }]);
  const open = parseSilencedetect('[silencedetect @ 0] silence_start: 3.5', { duration: 4 });
  assert.deepEqual(open, [{ start: 3.5, end: 4, duration: 0.5 }]);
});

test('片尾冻结：缺少 freeze_end 时用视频时长收尾，保留已知的冻结时长', () => {
  assert.deepEqual(parseFreezedetect('freeze_start: 3', { duration: 5 }), [{ start: 3, end: 5, duration: 2 }]);
  assert.deepEqual(parseFreezedetect('freeze_start: 3\nfreeze_duration: 1', { duration: 5 }), [{ start: 3, end: 4, duration: 1 }]);
});

const videoTools = { skip: !haveTool('ffmpeg') || !haveTool('ffprobe') ? '缺 ffmpeg/ffprobe' : false, timeout: 120000 };
async function inspectClip(t, filter) {
  const wsRoot = fixture(t);
  const target = 'clip.mkv';
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', filter,
    '-c:v', 'ffv1', path.join(wsRoot, target)], { windowsHide: true, timeout: 30000 });
  return checkCreativeQuality({ wsRoot, kind: 'video', target });
}

const moving = 'testsrc2=s=320x180:r=10';
const aba = (source, seconds) => `${source}:d=${seconds}[a];${moving}:d=2,hflip[b];${source}:d=${seconds}[c];[a][b][c]concat=n=3:v=1:a=0`;

test('视频检查：两秒静止片尾定位到文件结尾', videoTools, async t => {
  const r = await inspectClip(t, `${moving}:d=2,tpad=stop_mode=clone:stop_duration=2`);
  const freeze = r.issues.find(i => i.code === 'duplicate_frames');
  assert.ok(freeze && freeze.timeStart >= 1.8 && freeze.timeStart <= 2);
  assert.equal(freeze.timeEnd, 4);
});

test('视频检查：A-B-A 动态镜头只报一次重复，定位到原段与重放段', videoTools, async t => {
  for (const seconds of [2, 1.5]) {
    const r = await inspectClip(t, aba(moving, seconds));
    const matches = r.issues.filter(i => i.code === 'repeated_shot');
    assert.equal(matches.length, 1);
    const [shot] = matches;
    assert.deepEqual([shot.sourceStart, shot.sourceEnd, shot.timeStart, shot.timeEnd, shot.durationSec],
      [0, seconds, seconds + 2, seconds * 2 + 2, seconds]);
    assert.equal(shot.timepoint, formatTimepoint(seconds + 2));
    assert.equal(r.summary.repeatCount, 1);
    assert.equal(r.summary.freezeCount, 0);
  }
});

for (const fps of [10, 30]) {
  test(`视频检查：${fps} fps 纵向擦除经过反向擦除后重放，能找到原段`, videoTools, async t => {
    const wipe = d => `color=s=160x120:r=${fps}:d=${d},geq=lum='if(lt(Y,H*T/${d}),235,16)':cb=128:cr=128`;
    const r = await inspectClip(t, `${wipe(1.5)}[a];${wipe(2)},vflip[b];${wipe(1.5)}[c];[a][b][c]concat=n=3:v=1:a=0`);
    const shots = r.issues.filter(i => i.code === 'repeated_shot');
    assert.deepEqual(shots.map(s => [s.sourceStart, s.sourceEnd, s.timeStart, s.timeEnd]), [[0, 1.5, 3.5, 5]]);
  });

  test(`视频检查：${fps} fps 从右向左变亮的横向擦除，不被同向不同亮度的过场挤掉`, videoTools, async t => {
    const wipe = (d, light) => `color=s=160x120:r=${fps}:d=${d},geq=lum='if(gt(X,W*(1-T/${d})),${light},16)':cb=128:cr=128`;
    const a = wipe(1.5, 235);
    const r = await inspectClip(t, `${a}[a];${wipe(2, 150)}[b];${a}[c];[a][b][c]concat=n=3:v=1:a=0`);
    const shots = r.issues.filter(i => i.code === 'repeated_shot');
    assert.deepEqual(shots.map(s => [s.sourceStart, s.sourceEnd, s.timeStart, s.timeEnd]), [[0, 1.5, 3.5, 5]]);
  });
}

test('视频检查：连续运动、重复静态画面、不足 1.5 秒的重放不报重复镜头', videoTools, async t => {
  for (const filter of [`${moving}:d=8`, aba('color=c=blue:s=320x180:r=10', 2), aba(moving, 1.4)]) {
    const r = await inspectClip(t, filter);
    assert.equal(r.summary.repeatCount, 0, filter);
    assert.ok(!r.issues.some(i => ['repeated_shot', 'video_check_failed'].includes(i.code)), filter);
  }
});

test('代码检查：语法错误定位到文件与行号；正常文件通过', async (t) => {
  const root = fixture(t);
  write(root, 'scripts/bad.mjs', 'const ok = 1\nconst broken = ;\n');
  write(root, 'scripts/good.mjs', 'export const ok = 1\n');
  let r = await checkCreativeQuality({ wsRoot: root, kind: 'code', target: 'scripts/bad.mjs' });
  assert.equal(r.ok, false);
  const issue = r.issues.find(i => i.code === 'code_syntax');
  assert.ok(issue, '应有语法错误');
  assert.equal(issue.file, 'scripts/bad.mjs');
  assert.equal(issue.line, 2, '定位到第 2 行');
  assert.match(issue.message, /语法错误/);
  r = await checkCreativeQuality({ wsRoot: root, kind: 'code', target: 'scripts/good.mjs' });
  assert.equal(r.ok, true);
  assert.equal(r.issues.length, 0);
  await assert.rejects(() => checkCreativeQuality({ wsRoot: root, kind: 'code', target: '../outside.mjs' }), err => err.status === 403 || err.status === 404);
});

test('演示稿溢出：Chromium 实测（或静态兜底）定位到第 2 页与 pages/02.html', async (t) => {
  const root = fixture(t);
  const page1 = `<!doctype html><html><head><style>html,body{margin:0;width:1280px;height:720px;overflow:hidden;font-family:sans-serif} h1{font-size:48px}</style></head><body><h1 data-field="title">第一页 正常页</h1></body></html>`;
  const lines = Array.from({ length: 80 }, (_, i) => `<p data-field="p${i}">第 ${i + 1} 行：这是一段溢出测试用的正文内容，确保内容超过七百二十像素画布高度并且足够长以被检测到。</p>`).join('');
  const page2 = `<!doctype html><html><head><style>html,body{margin:0;width:1280px;min-height:720px;font-family:sans-serif} p{font-size:18px;line-height:1.5;margin:6px 0}</style></head><body><h1 data-field="title">第二页 溢出页</h1>${lines}</body></html>`;
  write(root, 'workshop-out/ppthtml-defect/pages/01.html', page1);
  write(root, 'workshop-out/ppthtml-defect/pages/02.html', page2);
  const r = await checkCreativeQuality({ wsRoot: root, kind: 'deck', target: 'workshop-out/ppthtml-defect' });
  assert.equal(r.kind, 'deck');
  assert.equal(r.pages, 2);
  const overflow = r.issues.filter(i => i.code === 'deck_overflow');
  assert.ok(overflow.length >= 1, '应检测到第 2 页溢出');
  assert.ok(overflow.every(i => i.page === 2 && i.file === 'pages/02.html'), '缺陷应定位到第 2 页与 pages/02.html');
  assert.ok(!overflow.some(i => i.page === 1), '第 1 页不应误报溢出');
  assert.ok(r.summary.detection === 'browser' || r.summary.detection === 'static');
  // 演示稿是目录：原版备份必须真的落在「原件」下（中文目标目录不能用会乱码的递归复制）
  const rep = await runAutoFix({
    wsRoot: root, kind: 'deck', target: 'workshop-out/ppthtml-defect',
    check: async () => ({ ok: true, issues: [] }), fixer: () => ({ changed: 0 }), maxRounds: 2, budgetMs: 10_000,
  });
  const backupDir = path.join(root, ...rep.originalPath.split('/'));
  assert.ok(rep.originalPath.startsWith('记忆/运行时/创作质检/原件/'));
  assert.equal(fs.existsSync(backupDir), true, '演示稿原版备份目录应存在');
  assert.equal(fs.existsSync(path.join(backupDir, 'pages', '02.html')), true, '原版页面应在备份里');
});

test('图片检查：空镜/纯色与低分辨率定位到文件', { skip: !haveTool('ffmpeg') || !haveTool('ffprobe') ? '缺 ffmpeg/ffprobe' : false }, async (t) => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, '生成物', '图片'), { recursive: true });
  const blank = path.join(root, '生成物', '图片', 'blank.png');
  const small = path.join(root, '生成物', '图片', 'small.png');
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=black:s=1280x720', '-frames:v', '1', blank], { windowsHide: true });
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=size=200x200', '-frames:v', '1', small], { windowsHide: true });
  let r = await checkCreativeQuality({ wsRoot: root, kind: 'image', target: '生成物/图片/blank.png' });
  assert.equal(r.ok, false);
  const blankIssue = r.issues.find(i => i.code === 'image_blank');
  assert.ok(blankIssue, '纯色图应判空镜');
  assert.equal(blankIssue.file, '生成物/图片/blank.png');
  r = await checkCreativeQuality({ wsRoot: root, kind: 'image', target: '生成物/图片/small.png' });
  assert.ok(r.issues.some(i => i.code === 'image_low_resolution'), '小图应报低分辨率');
});

test('视频检查：黑帧与静音定位到时间点，无字幕明确提示', { skip: !haveTool('ffmpeg') || !haveTool('ffprobe') ? '缺 ffmpeg/ffprobe' : false, timeout: 120000 }, async (t) => {
  const root = fixture(t);
  fs.mkdirSync(path.join(root, '交付'), { recursive: true });
  const file = path.join(root, '交付', 'defect.mp4');
  execFileSync('ffmpeg', [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-f', 'lavfi', '-i', 'testsrc2=duration=4:size=320x180:rate=25',
    '-f', 'lavfi', '-i', 'sine=frequency=440:duration=4',
    '-filter_complex', "[0:v]drawbox=x=0:y=0:w=iw:h=ih:color=black:t=fill:enable='between(t,1,2)'[v];[1:a]volume=enable='between(t,2.5,3.5)':volume=0[a]",
    '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'ultrafast',
    '-c:a', 'aac', '-shortest', file,
  ], { windowsHide: true, stdio: 'ignore', timeout: 60000 });
  const r = await checkCreativeQuality({ wsRoot: root, kind: 'video', target: '交付/defect.mp4' });
  assert.equal(r.kind, 'video');
  assert.equal(r.ok, false);
  const black = r.issues.filter(i => i.code === 'black_frames');
  assert.ok(black.length >= 1, '应检测到黑帧');
  assert.ok(black[0].timeStart != null && black[0].timeStart > 0.5 && black[0].timeStart < 1.5, '黑帧起点约 1s');
  assert.ok(black[0].timeEnd != null && black[0].timeEnd > 1.7 && black[0].timeEnd < 2.4, '黑帧终点约 2s');
  assert.ok(black[0].timepoint && /^00:0/.test(black[0].timepoint), '应带时间点');
  assert.ok(black[0].file === '交付/defect.mp4');
  const silence = r.issues.filter(i => i.code === 'audio_silence');
  assert.ok(silence.length >= 1, '应检测到静音段');
  assert.ok(silence.some(i => i.timeStart != null && i.timeStart >= 2.2 && i.timeStart <= 2.9), '静音起点约 2.5s');
  assert.ok(r.issues.some(i => i.code === 'subtitles_missing' && i.severity === 'warn'), '没有字幕轨/外挂应提示');
  assert.equal(r.summary.hasAudio, true);
  assert.ok(r.summary.blackCount >= 1);
});

test('自动修正硬护栏：maxRounds 传 9 也只跑 2 轮；超预算立即停；原版与前后对比保留', async (t) => {
  const root = fixture(t);
  const rel = 'scripts/target.mjs';
  const abs = write(root, rel, 'export const v = 1\n');
  const originalText = fs.readFileSync(abs, 'utf8');
  let clock = 1_000_000;
  const now = () => clock;
  const issue = { code: 'fake_issue', severity: 'error', message: '测试问题', file: rel };
  const alwaysIssue = async ({ wsRoot, target }) => ({ ok: false, issues: [{ ...issue, file: target }] });

  // 1) 永不修好：maxRounds 9 → 截到 2；原版备份与当前版不同；报告带前后对比
  let calls = 0;
  const r1 = await runAutoFix({
    wsRoot: root, kind: 'code', target: rel, check: alwaysIssue, maxRounds: 9, budgetMs: 1_000_000, now,
    fixer: ({ round }) => { calls++; clock += 10; fs.appendFileSync(abs, `// attempt ${round}\n`); return { changed: 1, summary: `第 ${round} 轮尝试` }; },
  });
  assert.equal(r1.maxRounds, 2);
  assert.equal(r1.rounds.length, 2);
  assert.equal(calls, 2);
  assert.equal(r1.stoppedReason, 'max_rounds');
  assert.equal(r1.comparison.beforeCount, 1);
  assert.equal(r1.comparison.afterCount, 1);
  assert.equal(r1.comparison.rounds.length, 2);
  assert.ok(r1.originalPath.startsWith('记忆/运行时/创作质检/原件/'));
  assert.equal(fs.readFileSync(path.join(root, ...r1.originalPath.split('/')), 'utf8'), originalText, '原版内容未被修改');
  assert.equal(fs.readFileSync(abs, 'utf8'), originalText + '// attempt 1\n// attempt 2\n', '当前版保留两轮修改');
  assert.equal(fs.existsSync(path.join(root, '记忆', '运行时', '创作质检', `${r1.id}.json`)), true);

  // 2) 预算在修正过程中耗尽：第 1 轮后立即停，不再开第 2 轮
  write(root, rel, 'export const v = 2\n');
  clock = 5_000_000; calls = 0;
  const r2 = await runAutoFix({
    wsRoot: root, kind: 'code', target: rel, check: alwaysIssue, maxRounds: 2, budgetMs: 50, now,
    fixer: () => { calls++; clock += 100; fs.appendFileSync(abs, '// slow fix\n'); return { changed: 1, summary: '超时的一轮' }; },
  });
  assert.equal(calls, 1);
  assert.equal(r2.rounds.length, 1);
  assert.equal(r2.stoppedReason, 'budget');
  assert.equal(r2.status, 'stopped_budget');
  assert.ok(fs.existsSync(path.join(root, ...r2.originalPath.split('/'))), '超预算也保留原版');

  // 3) 预算为 0：一轮都不准跑
  clock = 9_000_000; let ran = 0;
  const r3 = await runAutoFix({
    wsRoot: root, kind: 'code', target: rel, check: alwaysIssue, maxRounds: 2, budgetMs: 0, now,
    fixer: () => { ran++; return { changed: 1 }; },
  });
  assert.equal(ran, 0);
  assert.equal(r3.rounds.length, 0);
  assert.equal(r3.stoppedReason, 'budget');
  assert.ok(r3.originalPath);

  // 4) 一轮修好：正常结束，对比记录修正前 1 → 修正后 0
  write(root, rel, 'export const v = 3\n');
  clock = 20_000_000; let fixed = false;
  const r4 = await runAutoFix({
    wsRoot: root, kind: 'code', target: rel, maxRounds: 2, budgetMs: 1_000_000, now,
    check: async ({ target }) => ({ ok: fixed, issues: fixed ? [] : [{ ...issue, file: target }] }),
    fixer: () => { fixed = true; fs.appendFileSync(abs, '// FIXED\n'); return { changed: 1, summary: '修好了' }; },
  });
  assert.equal(r4.ok, true);
  assert.equal(r4.stoppedReason, 'passed');
  assert.equal(r4.rounds.length, 1);
  assert.equal(r4.comparison.beforeCount, 1);
  assert.equal(r4.comparison.afterCount, 0);
  assert.equal(r4.after.issues.length, 0);

  // 5) 报告保存到工作区，最近报告可读
  const listed = listQualityReports(root, { limit: 10 });
  assert.ok(listed.reports.length >= 4);
  assert.ok(listed.reports.some(r => r.id === r1.id));
});

test('API 路由：检查/报告可走通；非演示稿不支持内置自动修正（保留原版与报告）', async (t) => {
  const root = fixture(t);
  write(root, 'scripts/good.mjs', 'export const x = 1\n');
  write(root, 'scripts/bad.mjs', 'const x = ;\n');
  const routes = createCreativeQualityRoutes({
    wsRoot: root, json: (res, status, body) => { res.status = status; res.body = body; },
    readBody: async req => req.body || {}, now: () => new Date('2026-12-19T00:00:00Z'),
  });
  async function call(method, pathname, body = {}) {
    for (const [m, pattern, handler] of routes) {
      if (m !== method) continue;
      const match = typeof pattern === 'string' ? (pattern === pathname ? [] : null) : pattern.exec(pathname);
      if (!match) continue;
      const res = {};
      await handler(res, { body }, { searchParams: new URLSearchParams() }, match);
      return { status: res.status, body: res.body };
    }
    throw new Error(`no route ${method} ${pathname}`);
  }
  let r = await call('POST', '/api/creative-quality/check', { kind: 'code', target: 'scripts/bad.mjs' });
  assert.equal(r.status, 200);
  assert.equal(r.body.report.ok, false);
  assert.ok(r.body.report.issues.some(i => i.code === 'code_syntax' && i.line === 1));
  r = await call('GET', '/api/creative-quality/reports');
  assert.equal(r.status, 200);
  assert.ok(r.body.reports.some(x => x.target === 'scripts/bad.mjs'));
  r = await call('POST', '/api/creative-quality/autofix', { kind: 'video', target: '交付/x.mp4' });
  assert.equal(r.status, 400);
  assert.match(r.body.error, /只有演示稿溢出有内置自动修正器/);
});

test('接线契约：服务端/前端接入质检；视频/演示稿/图片/代码检查与定位入口存在', () => {
  const read = rel => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
  const server = read('../../server.mjs');
  assert.ok(server.includes('createCreativeQualityRoutes') && server.includes('API_ROUTES.push(...createCreativeQualityRoutes('));
  const mod = read('../../engine/creative-quality.mjs');
  for (const s of ['blackdetect', 'freezedetect', 'silencedetect', 'subtitles_missing', 'image_blank', 'code_syntax', 'deck_overflow', 'AUTO_FIX_MAX_ROUNDS = 2', '原件', 'stoppedReason', "stoppedReason = 'budget'"]) assert.ok(mod.includes(s), s);
  const ui = read('../../frontend/src/components/views/QualityPanel.tsx');
  for (const s of ['时间点', '第 ${issue.page} 页', '文件 ${issue.file}', '自动修正溢出（最多 2 轮）', '原版保留', '修正前', '修正后', '预算']) assert.ok(ui.includes(s), s);
  const workshop = read('../../frontend/src/pages/Workshop.tsx');
  assert.ok(workshop.includes("'quality'") && workshop.includes('QualityPanel'));
  const api = read('../../frontend/src/api.ts');
  assert.ok(api.includes('export const CreativeQualityApi') && api.includes('/api/creative-quality/check'));
});
