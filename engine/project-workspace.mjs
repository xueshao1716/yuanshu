// engine/project-workspace.mjs —— 项目工作空间（2.246.0）
//
// 用项目 ID 关联现有会话、目标、资产、版本、决定、下一步与反馈；同名项目互不混用。
// - 数据存 WS_ROOT/记忆/项目.json（单文件、原子替换、rev 做乐观并发）。
// - 只存引用/元数据，不复制会话、目标、资产内容：
//   sessions -> 会话 id；goals -> 长期目标 id；assets/versions -> 工作空间相对路径。
// - 每次读取详情都现场核对引用是否还在；缺失的素材/会话/目标明确返回，不假装存在。
// - 2.246.0 验收：一个月前的任务在新会话里能按项目 brief 重建：当前保留版本、上次反馈（带时间点）、
//   下一步、决定、关联目标待处理洞察、缺失素材；继续时从保留版本出发，不覆盖其他版本。
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const PROJECTS_REL = path.join('记忆', '项目.json');
export const PROJECT_STATUSES = ['active', 'paused', 'done'];
export const PROJECT_ITEM_TYPES = ['session', 'goal', 'asset', 'version', 'decision', 'nextStep', 'feedback'];
const TYPE_KEY = {
  session: 'sessions', goal: 'goals', asset: 'assets', version: 'versions',
  decision: 'decisions', nextStep: 'nextSteps', feedback: 'feedback',
};
const DECISION_STATUSES = ['pending', 'chosen', 'skipped'];
const MAX_NAME = 120, MAX_DESC = 2000, MAX_TEXT = 2000, MAX_NOTE = 600, MAX_PATH = 500;

const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
const clip = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const newId = prefix => `${prefix}_${Date.now().toString(36)}${crypto.randomBytes(3).toString('hex')}`;
const iso = d => {
  const t = d instanceof Date ? d : new Date(d ?? Date.now());
  return Number.isNaN(t.getTime()) ? new Date().toISOString() : t.toISOString();
};
const fmt = v => {
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

function cleanAssetPath(raw) {
  const s = String(raw ?? '').trim().replace(/\\/g, '/');
  if (!s) return '';
  if (s.length > MAX_PATH || s.includes('\0') || s.startsWith('/') || /^[A-Za-z]:/.test(s)) throw bad('素材路径必须是工作空间内的相对路径（如 交付/xxx-v3.mp4）');
  const parts = s.split('/');
  if (parts.some(p => p === '' || p === '.' || p === '..')) throw bad('素材路径不能包含 ../ 或空路径段');
  return parts.join('/');
}
function kindOfPath(p) {
  const ext = path.extname(String(p || '')).toLowerCase();
  if (/^\.(png|jpe?g|gif|webp|bmp|svg)$/.test(ext)) return 'image';
  if (/^\.(mp4|mov|webm|mkv|avi)$/.test(ext)) return 'video';
  if (/^\.(mp3|wav|m4a|flac|ogg|aac)$/.test(ext)) return 'audio';
  if (/^\.(md|txt|docx?|pdf|pptx?|xlsx?|csv)$/.test(ext)) return 'doc';
  return 'file';
}

export function projectsFile(wsRoot) { return path.join(String(wsRoot || ''), PROJECTS_REL); }

function loadState(root) {
  const file = projectsFile(root);
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { projects: Array.isArray(raw?.projects) ? raw.projects : [] };
  } catch (e) {
    if (e?.code === 'ENOENT') return { projects: [] };
    throw bad('项目数据读取失败（原文件已保留，未覆盖）', 500);
  }
}
function saveState(root, state) {
  const file = projectsFile(root);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${Date.now()}`;
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmp, file);
}

function fileExists(root, rel) {
  if (!rel || !root) return false;
  try {
    const fp = path.join(root, ...String(rel).split('/'));
    return fs.existsSync(fp) && fs.statSync(fp).isFile();
  } catch { return false; }
}
const byAtDesc = (a, b) => String(b?.at || '').localeCompare(String(a?.at || ''));

function buildResumePrompt(project, d) {
  const lines = [];
  lines.push(`继续项目「${project.name}」（项目 ID：${project.id}）。${project.description ? `项目说明：${project.description}` : ''}`.trim());
  lines.push(`项目创建于 ${fmt(project.createdAt)}；最近更新 ${fmt(project.updatedAt)}（距现在约 ${d.briefDays} 天）。`);
  if (d.latestSession) {
    const s = d.latestSession;
    lines.push(`上次会话：${s.name || s.id}（更新于 ${fmt(s.updatedAt)}）${s.preview ? `，上次说到：${String(s.preview).slice(0, 160)}` : ''}。`);
  } else lines.push('还没有关联会话。');
  if (d.currentVersion) {
    const v = d.currentVersion;
    lines.push(`当前保留版本：${v.label}${v.assetPath ? `（${v.assetPath}，${v.exists ? '文件可用' : '文件缺失'}）` : '（未记录文件）'}；后续从它继续。`);
  } else lines.push('还没有版本记录。');
  if (d.latestFeedback) {
    const f = d.latestFeedback;
    lines.push(`上次反馈${f.at ? `（${fmt(f.at)}）` : ''}：${f.versionLabel ? `针对 ${f.versionLabel}` : '未指定版本'}${f.timepoint ? `，位置/时间点 ${f.timepoint}` : ''} —— ${f.text}`);
  } else lines.push('还没有反馈记录。');
  const versions = d.versions || [];
  if (versions.length) lines.push(`全部版本（保留可追溯）：${versions.map(v => `${v.label}${v.isCurrent ? '[当前]' : ''} → ${v.assetPath || '无文件'}${v.assetPath && !v.exists ? '[缺失]' : ''}`).join('；')}`);
  if (d.openNextSteps.length) lines.push(`下一步：${d.openNextSteps.map(n => n.text).join('；')}`);
  if (d.pendingDecisions.length) lines.push(`待决定事项：${d.pendingDecisions.map(x => x.text).join('；')}`);
  if (d.pendingGoalInsights.length) lines.push(`关联目标的待处理想法：${d.pendingGoalInsights.map(x => `${x.goalTitle}：${x.insight.problem}`).join('；')}`);
  if (d.decisions.filter(x => x.status === 'chosen').length) lines.push(`已经确定：${d.decisions.filter(x => x.status === 'chosen').map(x => x.text).join('；')}`);
  if (d.missingAssets.length) lines.push(`缺失素材（需要伙伴补充/确认，不要编造）：${d.missingAssets.map(x => `${x.path}${x.kind === 'version' ? `（${x.label}）` : ''}`).join('；')}`);
  else lines.push('缺失素材：无');
  if (d.missingRefs.sessions.length || d.missingRefs.goals.length) lines.push(`找不到的原引用：${[...d.missingRefs.sessions.map(x => `会话 ${x}`), ...d.missingRefs.goals.map(x => `目标 ${x}`)].join('、')}`);
  lines.push(`请从「${d.currentVersion?.label || '当前保留版本'}」继续；先复述你要接着做的内容和依据，缺少的素材列出来问伙伴，不要编造。不要与其他同名项目混用数据（以项目 ID ${project.id} 为准）；对外发布前单独确认。`);
  return lines.join('\n');
}

function resolveDetail(project, ctx) {
  const root = ctx.root();
  const now = new Date(ctx.now());
  const sessionRefs = (project.sessions || []).map(ref => {
    let s = null;
    try { s = ctx.sessionResolver(ref.id); } catch { s = null; }
    return {
      id: ref.id, addedAt: ref.addedAt || '', exists: !!s, missing: !s,
      name: s?.name || '', updatedAt: s?.updatedAt || '', createdAt: s?.createdAt || '', preview: s?.preview || '',
    };
  });
  let allGoals = [];
  try { allGoals = Array.isArray(ctx.goalReader()) ? ctx.goalReader() : []; } catch { allGoals = []; }
  const goalRefs = (project.goals || []).map(ref => {
    const g = allGoals.find(x => x && x.id === ref.id);
    const pending = (Array.isArray(g?.insights) ? g.insights : []).filter(i => i?.status === 'pending').map(i => ({ id: i.id, at: i.at || '', problem: String(i.problem || '').slice(0, 500) }));
    return { id: ref.id, addedAt: ref.addedAt || '', exists: !!g, missing: !g, title: g?.title || '', status: g?.status || '', pendingInsights: pending, pendingCount: pending.length };
  });
  const versions = (project.versions || []).map(v => {
    const ok = v.assetPath ? fileExists(root, v.assetPath) : false;
    return {
      ...v, exists: ok, missing: !!v.assetPath && !ok,
      url: v.assetPath && ok ? `/api/ws/file?path=${encodeURIComponent(v.assetPath)}` : '',
      isCurrent: v.id === project.currentVersionId, feedback: [],
    };
  });
  const feedback = (project.feedback || []).map(f => {
    const v = versions.find(x => x.id === f.versionId);
    return { ...f, versionLabel: v?.label || '', versionExists: v ? v.exists : null };
  }).sort(byAtDesc);
  for (const v of versions) v.feedback = feedback.filter(f => f.versionId === v.id);
  const assets = (project.assets || []).map(a => {
    const ok = a.path ? fileExists(root, a.path) : false;
    return { ...a, kind: a.kind || kindOfPath(a.path), exists: ok, missing: !ok, url: ok ? `/api/ws/file?path=${encodeURIComponent(a.path)}` : '' };
  });
  const decisions = (project.decisions || []).map(x => ({ ...x }));
  const nextSteps = (project.nextSteps || []).map(x => ({ ...x }));
  const missingAssets = [
    ...versions.filter(v => v.missing).map(v => ({ kind: 'version', id: v.id, label: v.label, path: v.assetPath })),
    ...assets.filter(a => a.missing).map(a => ({ kind: 'asset', id: a.id, label: a.name || a.path, path: a.path })),
  ];
  const missingRefs = {
    sessions: sessionRefs.filter(s => s.missing).map(s => s.id),
    goals: goalRefs.filter(g => g.missing).map(g => g.id),
  };
  const latestSession = sessionRefs.filter(s => s.exists).sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))[0] || null;
  const currentVersion = versions.find(v => v.isCurrent) || [...versions].sort(byAtDesc)[0] || null;
  const latestFeedback = feedback[0] || null;
  const pendingDecisions = decisions.filter(x => x.status === 'pending');
  const pendingGoalInsights = goalRefs.flatMap(g => g.pendingInsights.map(i => ({ goalId: g.id, goalTitle: g.title, insight: i })));
  const openNextSteps = nextSteps.filter(n => !n.done);
  const updatedAt = project.updatedAt || project.createdAt || now.toISOString();
  const briefDays = Math.max(0, Math.floor((now.getTime() - new Date(updatedAt).getTime()) / 86400000)) || 0;
  const d = {
    latestSession, currentVersion, latestFeedback, versions, decisions, nextSteps, openNextSteps,
    pendingDecisions, pendingGoalInsights, missingAssets, missingRefs, briefDays,
  };
  const brief = {
    generatedAt: iso(now), daysSinceUpdate: briefDays, resumePrompt: buildResumePrompt(project, d),
    currentVersion: currentVersion ? { id: currentVersion.id, label: currentVersion.label, assetPath: currentVersion.assetPath || '', exists: !!currentVersion.exists } : null,
    latestSession: latestSession ? { id: latestSession.id, name: latestSession.name, updatedAt: latestSession.updatedAt, preview: latestSession.preview } : null,
    latestFeedback, missingAssets, missingRefs,
    pendingDecisions: pendingDecisions.map(x => ({ id: x.id, text: x.text })),
    pendingGoalInsights, openNextSteps: openNextSteps.map(x => ({ id: x.id, text: x.text })),
  };
  return { ...project, sessions: sessionRefs, goals: goalRefs, assets, versions, decisions, nextSteps, feedback, latestSession, currentVersion, latestFeedback, missingAssets, missingRefs, brief };
}

function summarize(project) {
  const versions = Array.isArray(project.versions) ? project.versions : [];
  const current = versions.find(v => v.id === project.currentVersionId) || [...versions].sort(byAtDesc)[0] || null;
  const feedback = [...(project.feedback || [])].sort(byAtDesc);
  return {
    id: project.id, name: project.name || '', description: project.description || '', status: project.status || 'active',
    createdAt: project.createdAt || '', updatedAt: project.updatedAt || '', rev: Number(project.rev) || 0,
    currentVersion: current ? { id: current.id, label: current.label, assetPath: current.assetPath || '', exists: current.assetPath ? undefined : false } : null,
    counts: {
      sessions: (project.sessions || []).length, goals: (project.goals || []).length, assets: (project.assets || []).length,
      versions: versions.length, decisions: (project.decisions || []).length, nextSteps: (project.nextSteps || []).length,
      feedback: feedback.length,
      openNextSteps: (project.nextSteps || []).filter(x => !x.done).length,
      pendingDecisions: (project.decisions || []).filter(x => x.status === 'pending').length,
    },
    latestFeedbackAt: feedback[0]?.at || '', latestFeedbackText: feedback[0]?.text || '',
  };
}

/**
 * @param {{wsRoot?: string | (() => string), now?: () => Date | string | number,
 *   sessionResolver?: (id: string) => object | null, goalReader?: () => object[]}} options
 */
export function createProjectStore({ wsRoot = '', now = () => new Date(), sessionResolver = () => null, goalReader = () => [] } = {}) {
  const root = () => path.resolve(String(typeof wsRoot === 'function' ? wsRoot() : wsRoot || ''));
  const ctx = () => ({ root, now, sessionResolver, goalReader });
  const stamp = () => iso(now());

  const find = (state, id) => {
    const want = String(id || '').trim();
    if (!want) throw bad('缺少项目 ID', 400);
    // 只按项目 ID 匹配，不按名字：同名项目的数据不会混用。
    const p = state.projects.find(x => x && x.id === want);
    if (!p) throw bad('项目不存在', 404);
    return p;
  };
  const touch = p => { p.updatedAt = stamp(); p.rev = (Number(p.rev) || 0) + 1; };

  function listProjects() {
    const state = loadState(root());
    return state.projects.map(summarize).sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));
  }
  function getProject(id) {
    const state = loadState(root());
    const p = state.projects.find(x => x && x.id === String(id || '').trim());
    return p ? resolveDetail(p, ctx()) : null;
  }
  function createProject(input = {}) {
    const name = clip(input.name, MAX_NAME);
    if (!name) throw bad('项目名不能为空');
    const at = stamp();
    const p = {
      id: newId('p'), name, description: clip(input.description, MAX_DESC), status: 'active',
      createdAt: at, updatedAt: at, rev: 1, currentVersionId: '',
      sessions: [], goals: [], assets: [], versions: [], decisions: [], nextSteps: [], feedback: [],
    };
    const state = loadState(root());
    state.projects.push(p);
    saveState(root(), state);
    return resolveDetail(p, ctx());
  }
  function updateProject(id, patch = {}) {
    const state = loadState(root());
    const p = find(state, id);
    if (patch && patch.rev !== undefined && patch.rev !== null && Number(patch.rev) !== (Number(p.rev) || 0)) throw bad('项目已被其他操作更新，请刷新后重试', 409);
    if (patch.name !== undefined) { const name = clip(patch.name, MAX_NAME); if (!name) throw bad('项目名不能为空'); p.name = name; }
    if (patch.description !== undefined) p.description = clip(patch.description, MAX_DESC);
    if (patch.status !== undefined) { if (!PROJECT_STATUSES.includes(patch.status)) throw bad('项目状态不对'); p.status = patch.status; }
    if (patch.currentVersionId !== undefined) {
      const v = String(patch.currentVersionId || '').trim();
      if (v && !(p.versions || []).some(x => x.id === v)) throw bad('要保留的版本不存在', 400);
      p.currentVersionId = v;
    }
    touch(p);
    saveState(root(), state);
    return resolveDetail(p, ctx());
  }
  function addItem(id, type, input = {}) {
    if (!PROJECT_ITEM_TYPES.includes(type)) throw bad('不支持的项目条目类型');
    const state = loadState(root());
    const p = find(state, id);
    const list = p[TYPE_KEY[type]] = Array.isArray(p[TYPE_KEY[type]]) ? p[TYPE_KEY[type]] : [];
    const at = stamp();
    let item;
    if (type === 'session') {
      const sid = clip(input.id, 200);
      if (!sid) throw bad('缺少会话 ID');
      if (list.some(x => x.id === sid)) return resolveDetail(p, ctx());
      let s = null; try { s = sessionResolver(sid); } catch { s = null; }
      if (!s) throw bad('会话不存在', 404);
      item = { id: sid, addedAt: at };
    } else if (type === 'goal') {
      const gid = clip(input.id, 200);
      if (!gid) throw bad('缺少目标 ID');
      if (list.some(x => x.id === gid)) return resolveDetail(p, ctx());
      let goals = []; try { goals = Array.isArray(goalReader()) ? goalReader() : []; } catch { goals = []; }
      if (!goals.some(g => g && g.id === gid)) throw bad('目标不存在', 404);
      item = { id: gid, addedAt: at };
    } else if (type === 'asset') {
      const rel = cleanAssetPath(input.path);
      if (!rel) throw bad('缺少素材路径');
      if (list.some(x => x.path === rel)) return resolveDetail(p, ctx());
      item = { id: newId('a'), path: rel, name: clip(input.name, 120) || path.basename(rel), kind: clip(input.kind, 20) || kindOfPath(rel), addedAt: at };
    } else if (type === 'version') {
      const label = clip(input.label, 60) || `第${list.length + 1}版`;
      const assetPath = input.assetPath ? cleanAssetPath(input.assetPath) : '';
      item = { id: newId('v'), label, at: input.at ? iso(input.at) : at, assetPath, note: clip(input.note, MAX_NOTE) };
    } else if (type === 'decision') {
      const text = clip(input.text, MAX_TEXT);
      if (!text) throw bad('决定内容不能为空');
      const status = DECISION_STATUSES.includes(input.status) ? input.status : 'pending';
      item = { id: newId('d'), at: input.at ? iso(input.at) : at, text, status, ...(input.sourceGoalId ? { sourceGoalId: clip(input.sourceGoalId, 200) } : {}), ...(input.sourceInsightId ? { sourceInsightId: clip(input.sourceInsightId, 200) } : {}) };
    } else if (type === 'nextStep') {
      const text = clip(input.text, MAX_TEXT);
      if (!text) throw bad('下一步内容不能为空');
      item = { id: newId('n'), at, text, done: false, doneAt: '' };
    } else if (type === 'feedback') {
      const text = clip(input.text, MAX_TEXT);
      if (!text) throw bad('反馈内容不能为空');
      const versionId = clip(input.versionId, 200);
      if (versionId && !(p.versions || []).some(v => v.id === versionId)) throw bad('反馈指向的版本不存在', 400);
      item = { id: newId('f'), at: input.at ? iso(input.at) : at, text, ...(versionId ? { versionId } : {}), ...(input.timepoint ? { timepoint: clip(input.timepoint, 60) } : {}), ...(input.author ? { author: clip(input.author, 60) } : {}) };
    }
    list.push(item);
    touch(p);
    saveState(root(), state);
    return resolveDetail(p, ctx());
  }
  function updateItem(id, type, itemId, patch = {}) {
    if (!PROJECT_ITEM_TYPES.includes(type)) throw bad('不支持的项目条目类型');
    const state = loadState(root());
    const p = find(state, id);
    const list = p[TYPE_KEY[type]] || [];
    const item = list.find(x => x && x.id === itemId);
    if (!item) throw bad('项目条目不存在', 404);
    if (type === 'session' || type === 'goal') throw bad('这种关联不支持修改');
    if (type === 'asset') {
      if (patch.path !== undefined) { const rel = cleanAssetPath(patch.path); if (!rel) throw bad('缺少素材路径'); item.path = rel; }
      if (patch.name !== undefined) item.name = clip(patch.name, 120);
      if (patch.kind !== undefined) item.kind = clip(patch.kind, 20) || kindOfPath(item.path);
    } else if (type === 'version') {
      if (patch.label !== undefined) { const label = clip(patch.label, 60); if (!label) throw bad('版本名不能为空'); item.label = label; }
      if (patch.assetPath !== undefined) item.assetPath = patch.assetPath ? cleanAssetPath(patch.assetPath) : '';
      if (patch.note !== undefined) item.note = clip(patch.note, MAX_NOTE);
    } else if (type === 'decision') {
      if (patch.text !== undefined) { const text = clip(patch.text, MAX_TEXT); if (!text) throw bad('决定内容不能为空'); item.text = text; }
      if (patch.status !== undefined) { if (!DECISION_STATUSES.includes(patch.status)) throw bad('决定状态不对'); item.status = patch.status; }
    } else if (type === 'nextStep') {
      if (patch.text !== undefined) { const text = clip(patch.text, MAX_TEXT); if (!text) throw bad('下一步内容不能为空'); item.text = text; }
      if (patch.done !== undefined) { item.done = patch.done === true; item.doneAt = item.done ? stamp() : ''; }
    } else if (type === 'feedback') {
      if (patch.text !== undefined) { const text = clip(patch.text, MAX_TEXT); if (!text) throw bad('反馈内容不能为空'); item.text = text; }
      if (patch.versionId !== undefined) {
        const vid = clip(patch.versionId, 200);
        if (vid && !(p.versions || []).some(v => v.id === vid)) throw bad('反馈指向的版本不存在', 400);
        item.versionId = vid;
      }
      if (patch.timepoint !== undefined) item.timepoint = clip(patch.timepoint, 60);
      if (patch.author !== undefined) item.author = clip(patch.author, 60);
    }
    touch(p);
    saveState(root(), state);
    return resolveDetail(p, ctx());
  }
  function removeItem(id, type, itemId) {
    if (!PROJECT_ITEM_TYPES.includes(type)) throw bad('不支持的项目条目类型');
    const state = loadState(root());
    const p = find(state, id);
    const key = TYPE_KEY[type];
    const list = p[key] || [];
    const idx = list.findIndex(x => x && x.id === itemId);
    if (idx < 0) throw bad('项目条目不存在', 404);
    if (type === 'version' && (p.feedback || []).some(f => f.versionId === itemId)) throw bad('该版本已有关联反馈，不能删除（先处理或删除反馈）');
    list.splice(idx, 1);
    if (type === 'version' && p.currentVersionId === itemId) p.currentVersionId = '';
    touch(p);
    saveState(root(), state);
    return resolveDetail(p, ctx());
  }
  return { listProjects, getProject, createProject, updateProject, addItem, updateItem, removeItem, projectsFile: () => projectsFile(root()) };
}
