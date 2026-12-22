// engine/data-guard.mjs —— 数据保障（2.250.0）
//
// 本地加密增量备份 + 可选网盘镜像 + 存储用量 + 迁移演练/恢复。
//  - 备份源：工作区的项目/记忆/偏好/技能/公仔/任务 + 会话目录 + agent 的 time-tasks.json。
//  - 绝不备份：.token、设备令牌、配对日志、auth/models 凭据、指纹/设备标识、记忆/运行时（黄金事实白名单除外）。
//  - 内容寻址对象（sha256）+ 加密 AES-256-GCM；密钥用 scrypt 从口令/本机密钥文件派生（密钥文件不在备份内）。
//  - 增量：同 sha256 的对象只存一次；manifest 加密存 snapshots/<id>.enc；index.json 只存非敏感元数据。
//  - 恢复只写入空目录（默认拒绝覆盖非空目标）；恢复后目标不会出现凭据/设备授权/指纹。
//  - 迁移演练：把最新快照恢复进全新临时目录，核对七类数据、文件数、完整性、以及「不照搬」检查后清理。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { PROJECT_INDEX, projectRefs, permittedProjectFile, statWithoutLinks, checkProjectRefs, readProjectIndex, workspacePathKey } from './data-guard-projects.mjs';

export const BACKUP_CATEGORIES = Object.freeze([
  { key: 'projects', label: '项目' }, { key: 'memory', label: '记忆' }, { key: 'sessions', label: '会话' },
  { key: 'preferences', label: '偏好' }, { key: 'skills', label: '技能' }, { key: 'companion', label: '公仔' },
  { key: 'tasks', label: '任务' },
]);
export const REQUIRED_CATEGORIES = BACKUP_CATEGORIES.map(c => c.key);
export const BACKUP_ALG = 'aes-256-gcm';
const KDF = Object.freeze({ N: 16384, r: 8, p: 1 });
const MAGIC = Buffer.from('YSDG1');
const CHECK_PLAIN = 'yuanshu-data-guard-key-check-v1';
const MAX_FILE_BYTES = 100 * 1024 * 1024;
const DEFAULT_RETAIN = 30;
const bad = (msg, status = 400) => Object.assign(new Error(msg), { status });
const iso = d => { const t = d instanceof Date ? d : new Date(d ?? Date.now()); return Number.isNaN(t.getTime()) ? new Date().toISOString() : t.toISOString(); };
const normalize = p => String(p || '').replace(/\\/g, '/');

// 这些名字绝不进入备份/恢复；命中时直接跳过（不写入 manifest）。
const FORBIDDEN_NAME = /(^|[._-])(token|secret|secrets|credential|credentials|auth|cookie|cookies|fingerprint|device|pairing|pair|key|keys)([._-]|$)|设备令牌|配对日志|指纹|^models(?:-store)?\.json$/i;

export function isForbiddenName(rel) {
  const parts = normalize(rel).split('/');
  return parts.some(x => FORBIDDEN_NAME.test(x) || /^(?:\.env(?:\..*)?|settings\.json|\.npmrc|\.ssh|id_rsa|id_ed25519)$|\.(?:pem|pfx|p12)$/i.test(x));
}
function safeRelPath(p) {
  const s = normalize(p);
  if (!s || s.startsWith('/') || /^[A-Za-z]:/.test(s) || s.includes('\0')) throw bad('备份里有非法路径');
  const parts = s.split('/');
  if (parts.some(x => !x || x === '.' || x === '..')) throw bad('备份里有越界路径');
  return parts.join('/');
}
const sha256 = buf => crypto.createHash('sha256').update(buf).digest('hex');
function writeAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}-${crypto.randomBytes(3).toString('hex')}`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, file);
}
const readJson = (file, fallback = null) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; } };
const writeJson = (file, obj) => writeAtomic(file, JSON.stringify(obj, null, 2));

function resolveKeyFile(keyFile) {
  return path.resolve(String(keyFile || process.env.YUANSHU_BACKUP_KEY_FILE || path.join(os.homedir(), '.yuanshu', 'backup.key')));
}
function resolvePassphrase({ passphrase, keyFile, create = false } = {}) {
  if (passphrase && String(passphrase).trim()) return String(passphrase);
  if (process.env.YUANSHU_BACKUP_PASSPHRASE) return String(process.env.YUANSHU_BACKUP_PASSPHRASE);
  const kf = resolveKeyFile(keyFile);
  try {
    const raw = fs.readFileSync(kf, 'utf8').trim();
    if (raw) return raw;
  } catch {}
  if (!create) throw bad('缺少备份口令或本机密钥文件，无法解密备份', 400);
  fs.mkdirSync(path.dirname(kf), { recursive: true });
  const key = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(kf, key + '\n', { encoding: 'utf8', mode: 0o600 });
  try { fs.chmodSync(kf, 0o600); } catch {}
  return key;
}
function deriveKey(passphrase, salt) {
  return crypto.scryptSync(String(passphrase), salt, 32, { ...KDF, maxmem: 64 * 1024 * 1024 });
}
export function encryptBuf(plain, key) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv(BACKUP_ALG, key, iv);
  const data = Buffer.concat([c.update(Buffer.isBuffer(plain) ? plain : Buffer.from(plain)), c.final()]);
  const tag = c.getAuthTag();
  return Buffer.concat([MAGIC, iv, tag, data]);
}
export function decryptBuf(enc, key) {
  try {
    const buf = Buffer.isBuffer(enc) ? enc : Buffer.from(enc);
    if (buf.length < MAGIC.length + 28 || !buf.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error('bad-magic');
    const iv = buf.subarray(MAGIC.length, MAGIC.length + 12);
    const tag = buf.subarray(MAGIC.length + 12, MAGIC.length + 28);
    const data = buf.subarray(MAGIC.length + 28);
    const d = crypto.createDecipheriv(BACKUP_ALG, key, iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(data), d.final()]);
  } catch { throw bad('备份解密失败（口令/密钥不对或数据损坏）', 422); }
}

function openRepo({ backupRoot, keyFile, passphrase, create = false, now = new Date() } = {}) {
  const root = path.resolve(String(backupRoot || path.join(os.homedir(), '.yuanshu', 'backups')));
  const repoFile = path.join(root, 'repo.json');
  const indexFile = path.join(root, 'index.json');
  fs.mkdirSync(root, { recursive: true });
  fs.mkdirSync(path.join(root, 'objects'), { recursive: true });
  fs.mkdirSync(path.join(root, 'snapshots'), { recursive: true });
  let repo = readJson(repoFile);
  let key;
  if (!repo) {
    if (!create) throw bad('还没有备份仓库，请先做一次备份', 404);
    const p = resolvePassphrase({ passphrase, keyFile, create: true });
    const salt = crypto.randomBytes(16);
    key = deriveKey(p, salt);
    repo = {
      version: 1, algorithm: BACKUP_ALG, kdf: 'scrypt', kdfParams: { ...KDF },
      salt: salt.toString('base64'), check: encryptBuf(Buffer.from(CHECK_PLAIN), key).toString('base64'),
      createdAt: iso(now),
    };
    writeJson(repoFile, repo);
  } else {
    const p = resolvePassphrase({ passphrase, keyFile, create: false });
    key = deriveKey(p, Buffer.from(repo.salt || '', 'base64'));
    let ok = false;
    try { ok = decryptBuf(Buffer.from(repo.check || '', 'base64'), key).toString('utf8') === CHECK_PLAIN; } catch { ok = false; }
    if (!ok) throw bad('备份口令或密钥不对，无法解密备份', 400);
  }
  if (!fs.existsSync(indexFile)) writeJson(indexFile, { version: 1, updatedAt: iso(now), snapshots: [] });
  return { root, key, repo, repoFile, indexFile };
}
function readIndex(backupRoot) {
  const root = path.resolve(String(backupRoot || ''));
  const idx = readJson(path.join(root, 'index.json'));
  return idx && Array.isArray(idx.snapshots) ? idx : { version: 1, updatedAt: null, snapshots: [] };
}
function readConfig(backupRoot) {
  return readJson(path.join(path.resolve(String(backupRoot || '')), 'config.json'), {}) || {};
}
function writeConfig(backupRoot, patch) {
  const root = path.resolve(String(backupRoot || ''));
  fs.mkdirSync(root, { recursive: true });
  const next = { ...readConfig(root), ...patch };
  writeJson(path.join(root, 'config.json'), next);
  return next;
}

// ── 源文件收集：按类别白名单；绝不扫描/收集凭据/设备授权/指纹 ──────────────
const SKIP_DIRS = new Set(['node_modules', '.git', '__pycache__', '.cache', '.venv', '.tmp', 'tmp', '快照', '归档', '备份', '.memgit']);
const WORKSPACE_PREF_FILES = ['记忆/她眼中的你.json', '记忆/人格定义.json', '记忆/外观.md', '记忆/运行时/黄金事实.json', '宪法.json', '人格.md'];
const TASK_FILES = ['记忆/承诺兑现.json', '记忆/跟进.json', '记忆/长期目标.json'];

export function categoryForWorkspace(rel) {
  const p = safeRelPath(rel);
  if (p === '.yuanshu/companion.json' || p.startsWith('.yuanshu/portraits/')) return 'companion';
  if (p === PROJECT_INDEX || p.startsWith('项目/')) return 'projects';
  if (WORKSPACE_PREF_FILES.includes(p)) return 'preferences';
  if (TASK_FILES.includes(p) || p.startsWith('记忆/流程/')) return 'tasks';
  if (p === '记忆.md' || p.startsWith('记忆/')) return 'memory';
  if (p.startsWith('技能/') || p.startsWith('skills/')) return 'skills';
  return null;
}
function walkFiles(baseDir, { skipDirs = SKIP_DIRS, maxDepth = 14 } = {}) {
  const out = [];
  const base = path.resolve(String(baseDir || ''));
  const walk = (dir, prefix, depth) => {
    if (depth > maxDepth) return;
    let ents = [];
    try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const ent of ents) {
      const abs = path.join(dir, ent.name), rel = prefix ? `${prefix}/${ent.name}` : ent.name;
      if (ent.isSymbolicLink()) continue;
      if (ent.isDirectory()) {
        if (skipDirs.has(ent.name) || ent.name === '.trash') continue;
        walk(abs, rel, depth + 1);
      } else if (ent.isFile()) {
        try { const st = fs.statSync(abs); out.push({ rel: normalize(rel), abs, size: st.size, mtimeMs: st.mtimeMs }); } catch {}
      }
    }
  };
  try { if (fs.lstatSync(base).isDirectory()) walk(base, '', 0); } catch {}
  return out;
}

export function collectCandidates({ workspaceRoot, sessionsDir, agentDir, categories = null } = {}) {
  const ws = path.resolve(String(workspaceRoot || ''));
  const want = Array.isArray(categories) && categories.length ? new Set(categories.filter(c => REQUIRED_CATEGORIES.includes(c))) : null;
  const list = new Map();
  let forbiddenSkipped = 0;
  const add = (scope, rel, category, abs, size, mtimeMs) => {
    if (!category || (want && !want.has(category))) return;
    if (isForbiddenName(rel)) { forbiddenSkipped++; return; }
    const key = `${scope}:${scope === 'workspace' ? workspacePathKey(rel) : rel}`;
    if (list.has(key)) return;
    list.set(key, { scope, rel, category, abs, size: Number(size) || 0, mtimeMs: Number(mtimeMs) || 0 });
  };
  const addSingle = (scope, base, rel, category) => {
    const safe = safeRelPath(rel);
    const abs = path.join(base, ...safe.split('/'));
    try { const st = statWithoutLinks(base, safe); if (st?.isFile()) add(scope, safe, category, abs, st.size, st.mtimeMs); } catch {}
  };
  // 工作区：只扫白名单位置（不扫整个工作区，避免把缓存/构建/媒体/密钥卷进来）
  const { refs, index } = !want || want.has('projects') ? readProjectIndex(ws, MAX_FILE_BYTES) : { refs: projectRefs() };
  if (index) list.set('workspace:' + PROJECT_INDEX, { scope: 'workspace', rel: PROJECT_INDEX, category: 'projects', ...index });
  for (const rel of WORKSPACE_PREF_FILES) addSingle('workspace', ws, rel, 'preferences');
  for (const rel of TASK_FILES) addSingle('workspace', ws, rel, 'tasks');
  addSingle('workspace', ws, '记忆.md', 'memory');
  addSingle('workspace', ws, '.yuanshu/companion.json', 'companion');
  for (const dir of ['.yuanshu/portraits', '项目', '技能', 'skills']) {
    const base = path.join(ws, ...dir.split('/'));
    try { if (!statWithoutLinks(ws, dir)?.isDirectory()) continue; } catch { continue; }
    for (const f of walkFiles(base)) {
      const rel = `${dir}/${f.rel}`;
      const cat = categoryForWorkspace(rel);
      add('workspace', rel, cat, f.abs, f.size, f.mtimeMs);
    }
  }
  for (const f of walkFiles(path.join(ws, '记忆'), { skipDirs: new Set([...SKIP_DIRS, '运行时']) })) {
    const rel = `记忆/${f.rel}`;
    if (workspacePathKey(rel) === PROJECT_INDEX) continue;
    add('workspace', rel, categoryForWorkspace(rel), f.abs, f.size, f.mtimeMs);
  }
  // 已按原类别扫描到的文件优先保留磁盘大小写；只为未收录的项目引用补查白名单路径。
  for (const [key, rel] of refs.paths) {
    if (list.has('workspace:' + key)) continue;
    if (isForbiddenName(rel)) { forbiddenSkipped++; continue; }
    if (permittedProjectFile(rel, SKIP_DIRS)) addSingle('workspace', ws, rel, 'projects');
  }
  // 会话：只收 .jsonl；目录下的 token 等其他文件不收
  if (sessionsDir && fs.existsSync(sessionsDir)) {
    for (const f of walkFiles(sessionsDir, { skipDirs: new Set(['.trash', 'node_modules', '.git']) })) {
      if (!f.rel.endsWith('.jsonl')) continue;
      add('sessions', f.rel, 'sessions', f.abs, f.size, f.mtimeMs);
    }
  }
  // agent：只收定时任务这个白名单文件；auth/models/设备令牌/指纹等一概不收
  if (agentDir) addSingle('agent', agentDir, 'time-tasks.json', 'tasks');
  return { entries: [...list.values()].sort((a, b) => (a.scope + a.rel).localeCompare(b.scope + b.rel)), forbiddenSkipped, refs };
}

export function dataUsage({ workspaceRoot, sessionsDir, agentDir, backupRoot } = {}) {
  const { entries, forbiddenSkipped } = collectCandidates({ workspaceRoot, sessionsDir, agentDir });
  const cats = Object.fromEntries(REQUIRED_CATEGORIES.map(k => [k, { files: 0, bytes: 0 }]));
  let sourceFiles = 0, sourceBytes = 0;
  for (const e of entries) { cats[e.category].files++; cats[e.category].bytes += e.size; sourceFiles++; sourceBytes += e.size; }
  let backupFiles = 0, backupBytes = 0;
  if (backupRoot && fs.existsSync(backupRoot)) {
    for (const f of walkFiles(backupRoot, { skipDirs: new Set() })) { backupFiles++; backupBytes += f.size; }
  }
  return {
    at: new Date().toISOString(), categories: BACKUP_CATEGORIES.map(c => ({ ...c, files: cats[c.key].files, bytes: cats[c.key].bytes })),
    source: { files: sourceFiles, bytes: sourceBytes },
    backup: { files: backupFiles, bytes: backupBytes, snapshots: readIndex(backupRoot).snapshots.length },
    excludedForbiddenSeen: forbiddenSkipped,
  };
}

export function listSnapshots(backupRoot, { limit = 30 } = {}) {
  const idx = readIndex(backupRoot);
  return idx.snapshots.slice().reverse().slice(0, Math.max(1, Math.min(200, Number(limit) || 30)));
}

export function dataGuardStatus({ workspaceRoot, sessionsDir, agentDir, backupRoot, keyFile } = {}) {
  const root = path.resolve(String(backupRoot || path.join(os.homedir(), '.yuanshu', 'backups')));
  const repo = readJson(path.join(root, 'repo.json'));
  const cfg = readConfig(root);
  const kf = resolveKeyFile(keyFile);
  return {
    at: new Date().toISOString(),
    paths: { workspace: path.resolve(String(workspaceRoot || '')), sessions: path.resolve(String(sessionsDir || '')), agent: path.resolve(String(agentDir || '')), backupRoot: root, keyFile: kf },
    repo: repo ? { exists: true, algorithm: repo.algorithm, kdf: repo.kdf, kdfParams: repo.kdfParams, createdAt: repo.createdAt } : { exists: false, algorithm: BACKUP_ALG, kdf: 'scrypt' },
    keyFile: { exists: fs.existsSync(kf), path: kf },
    settings: { mirrorDir: cfg.mirrorDir || '' },
    snapshots: listSnapshots(root, { limit: 30 }),
    usage: dataUsage({ workspaceRoot, sessionsDir, agentDir, backupRoot: root }),
    lastDrill: cfg.lastDrill || null,
    categories: BACKUP_CATEGORIES,
    excluded: ['凭据/token', '设备授权（设备令牌/配对日志）', '指纹/设备标识', 'auth/models 配置', '记忆/运行时（黄金事实白名单除外）'],
    encryption: { algorithm: BACKUP_ALG, kdf: 'scrypt', keyLocation: '本机密钥文件或你提供的口令；密钥不在备份/网盘镜像里' },
  };
}

export function setMirrorDir({ backupRoot, mirrorDir } = {}) {
  const dir = String(mirrorDir || '').trim();
  if (dir && (dir.includes('\0') || dir.length > 500)) throw bad('网盘/镜像目录不合法');
  const cfg = writeConfig(backupRoot, { mirrorDir: dir ? path.resolve(dir) : '' });
  return { mirrorDir: cfg.mirrorDir || '' };
}

function gcObjects(root, key, index, repo) {
  const refs = new Set();
  for (const snap of index.snapshots) {
    try {
      const buf = fs.readFileSync(path.join(root, snap.manifest || `snapshots/${snap.id}.enc`));
      const m = JSON.parse(decryptBuf(buf, key).toString('utf8'));
      for (const e of m.entries || []) if (e.object) refs.add(normalize(e.object));
    } catch { return { skipped: true }; }
  }
  let removed = 0, freed = 0;
  for (const f of walkFiles(path.join(root, 'objects'), { skipDirs: new Set() })) {
    const rel = `objects/${f.rel}`;
    if (!refs.has(rel)) { try { fs.unlinkSync(f.abs); removed++; freed += f.size; } catch {} }
  }
  // 清理已不在 index 的快照加密文件
  const ids = new Set(index.snapshots.map(s => s.id));
  try {
    for (const n of fs.readdirSync(path.join(root, 'snapshots'))) {
      if (n.endsWith('.enc') && !ids.has(n.replace(/\.enc$/, ''))) { try { fs.unlinkSync(path.join(root, 'snapshots', n)); } catch {} }
    }
  } catch {}
  return { removedObjects: removed, freedBytes: freed };
}

function mirrorRepo(root, mirrorDir, newObjectRels, snapshotId) {
  if (!mirrorDir) return null;
  const dest = path.resolve(mirrorDir);
  if (dest === root || dest.startsWith(root + path.sep)) return { ok: false, dir: dest, error: '镜像目录不能在备份仓库内部' };
  try {
    const copied = [];
    fs.mkdirSync(path.join(dest, 'objects'), { recursive: true });
    fs.mkdirSync(path.join(dest, 'snapshots'), { recursive: true });
    // 补齐镜像里尚未有的全部密文对象与快照（首次开启镜像或中途启用时也能得到完整可恢复副本）
    for (const f of walkFiles(path.join(root, 'objects'), { skipDirs: new Set() })) {
      const rel = `objects/${f.rel}`;
      const dst = path.join(dest, ...rel.split('/'));
      if (!fs.existsSync(dst)) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(f.abs, dst); copied.push(rel); }
    }
    let copiedSnapshots = 0;
    for (const f of walkFiles(path.join(root, 'snapshots'), { skipDirs: new Set() })) {
      if (!f.rel.endsWith('.enc')) continue;
      const rel = `snapshots/${f.rel}`;
      const dst = path.join(dest, ...rel.split('/'));
      if (!fs.existsSync(dst)) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(f.abs, dst); copiedSnapshots++; }
    }
    for (const rel of ['index.json', 'repo.json']) {
      const src = path.join(root, rel); if (!fs.existsSync(src)) continue;
      const dst = path.join(dest, rel); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst);
    }
    return { ok: true, dir: dest, copiedObjects: copied.length, copiedSnapshots };
  } catch (e) { return { ok: false, dir: dest, error: String(e?.message || e).slice(0, 200) }; }
}

export async function backupNow({
  workspaceRoot, sessionsDir, agentDir, backupRoot, keyFile, passphrase,
  label = '', categories = null, retain = DEFAULT_RETAIN, now = new Date(),
} = {}) {
  const opened = openRepo({ backupRoot, keyFile, passphrase, create: true, now });
  const root = opened.root, key = opened.key;
  const at = iso(now);
  const stamp = at.replace(/[-:]/g, '').replace(/\..*$/, '').replace('T', '-').slice(0, 15);
  const id = `bk_${stamp}-${crypto.randomBytes(2).toString('hex')}`;
  const { entries: cands, forbiddenSkipped, refs } = collectCandidates({ workspaceRoot, sessionsDir, agentDir, categories });
  const entries = [];
  const counts = Object.fromEntries(REQUIRED_CATEGORIES.map(k => [k, 0]));
  const bytesByCat = Object.fromEntries(REQUIRED_CATEGORIES.map(k => [k, 0]));
  const newObjectRels = [];
  let newObjects = 0, reusedObjects = 0, bytesAdded = 0, totalBytes = 0, skippedLarge = 0;
  const warnings = [];
  for (const c of cands) {
    if (c.size > MAX_FILE_BYTES) { skippedLarge++; warnings.push(`文件超过单文件上限，已跳过：${c.scope}:${c.rel}`); continue; }
    let content;
    if (c.scope === 'workspace' && refs.paths.has(workspacePathKey(c.rel)) && c.rel !== PROJECT_INDEX) {
      // 收集与读取之间可能隔着许多大文件，重新核对链接及大小。失效引用统一在下方统计。
      try {
        const stat = statWithoutLinks(path.resolve(workspaceRoot || ''), c.rel);
        if (!stat?.isFile()) continue;
        if (stat.size > MAX_FILE_BYTES) { skippedLarge++; continue; }
        content = fs.readFileSync(c.abs);
        c.size = content.length;
      } catch { continue; }
    } else content = c.content ?? fs.readFileSync(c.abs);
    const hash = sha256(content);
    const objRel = `objects/${hash.slice(0, 2)}/${hash}.bin`;
    const objAbs = path.join(root, ...objRel.split('/'));
    if (!fs.existsSync(objAbs)) {
      writeAtomic(objAbs, encryptBuf(content, key));
      newObjects++; bytesAdded += content.length; newObjectRels.push(objRel);
    } else reusedObjects++;
    entries.push({ scope: c.scope, path: c.rel, category: c.category, size: c.size, mtimeMs: c.mtimeMs, sha256: hash, object: objRel });
    counts[c.category] = (counts[c.category] || 0) + 1;
    bytesByCat[c.category] = (bytesByCat[c.category] || 0) + c.size;
    totalBytes += c.size;
  }
  const projectFiles = checkProjectRefs(refs, new Set(entries.filter(e => e.scope === 'workspace').map(e => workspacePathKey(e.path))), warnings);
  const complete = !skippedLarge && !projectFiles.missing && !projectFiles.invalidIndex;
  const manifest = {
    projectFiles,
    version: 1, id, createdAt: at, label: String(label || '').slice(0, 120) || `自动备份 ${at.slice(0, 16).replace('T', ' ')}`,
    encryption: { algorithm: BACKUP_ALG, kdf: 'scrypt' }, entries,
    categories: Object.fromEntries(BACKUP_CATEGORIES.map(c => [c.key, { count: counts[c.key], bytes: bytesByCat[c.key] }])),
    totals: { files: entries.length, bytes: totalBytes, newObjects, reusedObjects, bytesAdded, skippedLarge, forbiddenSkipped },
  };
  const manifestEnc = encryptBuf(Buffer.from(JSON.stringify(manifest), 'utf8'), key);
  writeAtomic(path.join(root, 'snapshots', `${id}.enc`), manifestEnc);
  const idx = readIndex(root);
  const snap = {
    id, createdAt: at, label: manifest.label, fileCount: entries.length, bytes: totalBytes, complete,
    newObjects, reusedObjects, bytesAdded, categories: counts, manifest: `snapshots/${id}.enc`,
  };
  idx.snapshots.push(snap); idx.updatedAt = at;
  const keep = Math.max(1, Math.min(200, Number(retain) || DEFAULT_RETAIN));
  let gc = null;
  if (idx.snapshots.length > keep) {
    const removed = idx.snapshots.splice(0, idx.snapshots.length - keep);
    for (const r of removed) { try { fs.unlinkSync(path.join(root, 'snapshots', `${r.id}.enc`)); } catch {} }
    idx.snapshots.filter(s => !removed.includes(s));
    gc = gcObjects(root, key, idx, opened.repo);
  }
  writeJson(path.join(root, 'index.json'), idx);
  const cfg = readConfig(root);
  const mirror = mirrorRepo(root, cfg.mirrorDir || '', newObjectRels, id);
  return {
    ok: complete,
    backup: {
      complete, projectFiles,
      id, createdAt: at, label: manifest.label, fileCount: entries.length, totalBytes,
      newObjects, reusedObjects, bytesAdded, skippedLarge, forbiddenSkipped,
      categories: manifest.categories, manifest: snap.manifest, backupRoot: root,
    },
    mirror, gc, warnings,
  };
}

function findSnapshot(backupRoot, snapshotId) {
  const idx = readIndex(backupRoot);
  if (!idx.snapshots.length) throw bad('还没有可恢复的备份', 404);
  if (!snapshotId) return idx.snapshots[idx.snapshots.length - 1];
  const hit = idx.snapshots.find(s => s.id === snapshotId);
  if (!hit) throw bad('指定的备份快照不存在', 404);
  return hit;
}

// 在创建目录或写文件前从盘根逐段核对；覆盖授权只适用于普通文件，不跟随链接。
function checkRestorePath(absolute, isFile = false) {
  const root = path.parse(absolute).root;
  let current = root;
  for (const part of absolute.slice(root.length).split(path.sep)) {
    current = path.join(current, part);
    const stat = fs.lstatSync(current, { throwIfNoEntry: false });
    if (!stat) return;
    if (stat.isSymbolicLink() || (stat.isFile() && stat.nlink > 1)) throw bad('恢复路径含链接，已中止', 409);
    const file = isFile && current === absolute;
    if (file ? !stat.isFile() : !stat.isDirectory()) throw bad('恢复目标类型不安全，已中止', 409);
  }
}

/** 恢复：默认只允许空目标目录；绝不恢复凭据/设备授权/指纹。 */
export async function restoreBackup({
  backupRoot, keyFile, passphrase, snapshotId = null, targetWorkspace, targetSessionsDir, targetAgentDir,
  allowOverwrite = false, now = new Date(),
} = {}) {
  if (!targetWorkspace || !targetSessionsDir || !targetAgentDir) throw bad('恢复需要目标工作区、会话目录和 agent 目录');
  const opened = openRepo({ backupRoot, keyFile, passphrase, create: false, now });
  const root = opened.root, key = opened.key;
  const snap = findSnapshot(root, snapshotId);
  const manifest = JSON.parse(decryptBuf(fs.readFileSync(path.join(root, ...String(snap.manifest || `snapshots/${snap.id}.enc`).split('/')), ), key).toString('utf8'));
  const targets = { workspace: path.resolve(targetWorkspace), sessions: path.resolve(targetSessionsDir), agent: path.resolve(targetAgentDir) };
  for (const [k, dir] of Object.entries(targets)) {
    checkRestorePath(dir);
    fs.mkdirSync(dir, { recursive: true });
    if (!allowOverwrite && fs.readdirSync(dir).length) throw bad(`恢复目标「${k}」不是空目录，已中止（避免覆盖现有数据）`, 409);
  }
  const counts = Object.fromEntries(REQUIRED_CATEGORIES.map(k => [k, 0]));
  let restoredFiles = 0, restoredBytes = 0, verifiedHashes = 0, skippedForbidden = 0;
  const written = new Set();
  let refs = projectRefs();
  for (const e of manifest.entries || []) {
    const rel = safeRelPath(e.path);
    if (isForbiddenName(rel)) { skippedForbidden++; continue; } // 双保险：即使 manifest 被篡改也不写凭据
    if (!Object.hasOwn(targets, e.scope)) throw bad('恢复范围无效', 400);
    const targetRoot = targets[e.scope];
    if (rel.split('/').some(p => /:|[. ]$/.test(p))) throw bad('恢复路径不安全', 400);
    const dest = path.join(targetRoot, ...rel.split('/'));
    if (!(dest === targetRoot || dest.startsWith(targetRoot + path.sep))) throw bad('恢复路径越界', 400);
    const objRel = safeRelPath(e.object);
    const enc = fs.readFileSync(path.join(root, ...objRel.split('/')));
    const plain = decryptBuf(enc, key);
    if (sha256(plain) !== e.sha256) throw bad(`备份对象校验失败：${rel}`, 422);
    checkRestorePath(dest, true);
    if (allowOverwrite) writeAtomic(dest, plain);
    else {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, plain, { flag: 'wx' });
    }
    if (e.scope === 'workspace') {
      written.add(workspacePathKey(rel));
      if (workspacePathKey(rel) === PROJECT_INDEX) refs = projectRefs(plain);
    }
    verifiedHashes++;
    restoredFiles++; restoredBytes += plain.length;
    if (e.category && counts[e.category] !== undefined) counts[e.category]++;
  }
  // 迁移检查：目标里不得出现凭据/设备授权/指纹类路径
  const forbiddenTargetPaths = ['.token', 'auth.json', 'models.json', 'models-store.json', '记忆/运行时/设备令牌.json', '记忆/运行时/配对日志.log', '.yuanshu/device-fingerprint.json'];
  const presentForbidden = [
    ...forbiddenTargetPaths.filter(p => fs.existsSync(path.join(targets.workspace, ...p.split('/')))),
    ...['device-tokens.json', 'fingerprint.json', 'auth.json', 'models.json', '.token'].filter(p => fs.existsSync(path.join(targets.sessions, p))).map(p => `sessions/${p}`),
    ...['auth.json', 'models.json', 'models-store.json', 'device-tokens.json', 'fingerprint.json', 'settings.json'].filter(p => fs.existsSync(path.join(targets.agent, p))).map(p => `agent/${p}`),
  ];
  const checks = {
    credentialsCopied: presentForbidden.some(p => /(^|\/)(\.token|auth[^/]*\.json|models(?:-store)?\.json|settings\.json)/i.test(p)),
    deviceAuthorizationCopied: presentForbidden.some(p => /设备令牌|device-tokens|配对日志/i.test(p)),
    fingerprintCopied: presentForbidden.some(p => /fingerprint|指纹/i.test(p)),
    verifiedAbsent: presentForbidden, skippedForbidden,
    note: '凭据、设备授权与指纹不在备份范围；恢复后不会照搬到新电脑。',
  };
  if (manifest.projectFiles?.invalidIndex) refs.invalidIndex = true;
  const projectFiles = checkProjectRefs(refs, written);
  const skippedLarge = manifest.totals?.skippedLarge || 0;
  return {
    ok: !skippedLarge && !skippedForbidden && !projectFiles.missing && !projectFiles.invalidIndex,
    projectFiles, skippedLarge, snapshotId: snap.id, createdAt: snap.createdAt, label: snap.label,
    restoredFiles, restoredBytes, verifiedHashes, skippedForbidden, categories: counts,
    target: targets, checks,
  };
}

/** 读取（解密）某个快照的 manifest，供检查/诊断；不返回明文内容。 */
export function readSnapshotManifest({ backupRoot, keyFile, passphrase, snapshotId = null, now = new Date() } = {}) {
  const opened = openRepo({ backupRoot, keyFile, passphrase, create: false, now });
  const snap = findSnapshot(opened.root, snapshotId);
  const enc = fs.readFileSync(path.join(opened.root, ...String(snap.manifest || `snapshots/${snap.id}.enc`).split('/')));
  return JSON.parse(decryptBuf(enc, opened.key).toString('utf8'));
}

export async function runMigrationDrill({ backupRoot, keyFile, passphrase, snapshotId = null, now = new Date() } = {}) {
  const root = path.resolve(String(backupRoot || path.join(os.homedir(), '.yuanshu', 'backups')));
  const opened = openRepo({ backupRoot: root, keyFile, passphrase, create: false, now });
  const snap = findSnapshot(root, snapshotId);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-drill-'));
  const targets = { workspace: path.join(tmp, 'workspace'), sessions: path.join(tmp, 'sessions'), agent: path.join(tmp, 'agent') };
  let restored;
  try {
    restored = await restoreBackup({
      backupRoot: root, keyFile, passphrase, snapshotId: snap.id,
      targetWorkspace: targets.workspace, targetSessionsDir: targets.sessions, targetAgentDir: targets.agent, now,
    });
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {} }
  const expected = BACKUP_CATEGORIES.filter(c => Number(snap.categories?.[c.key] || 0) > 0).map(c => c.key);
  const missingCategories = REQUIRED_CATEGORIES.filter(k => !(Number(snap.categories?.[k] || 0) > 0));
  const countsMatch = BACKUP_CATEGORIES.every(c => Number(restored.categories[c.key] || 0) === Number(snap.categories?.[c.key] || 0));
  const integrityOk = restored.verifiedHashes === (snap.fileCount || 0) && restored.restoredFiles === (snap.fileCount || 0);
  const zeroForbidden = restored.checks.credentialsCopied === false && restored.checks.deviceAuthorizationCopied === false && restored.checks.fingerprintCopied === false && restored.checks.verifiedAbsent.length === 0 && restored.skippedForbidden === 0;
  const report = {
    ok: restored.ok && countsMatch && integrityOk && zeroForbidden,
    projectFiles: restored.projectFiles, skippedLarge: restored.skippedLarge,
    at: iso(now), snapshotId: snap.id, label: snap.label, snapshotCreatedAt: snap.createdAt,
    expectedCategories: expected, missingCategories,
    categories: restored.categories, manifestCounts: Object.fromEntries(BACKUP_CATEGORIES.map(c => [c.key, Number(snap.categories?.[c.key] || 0)])),
    restoredFiles: restored.restoredFiles, restoredBytes: restored.restoredBytes, verifiedHashes: restored.verifiedHashes,
    countsMatch, integrityOk, checks: { ...restored.checks, zeroForbidden, noCredentialCopied: !restored.checks.credentialsCopied, noDeviceAuthCopied: !restored.checks.deviceAuthorizationCopied, noFingerprintCopied: !restored.checks.fingerprintCopied },
    tempCleaned: true, 
  };
  try {
    const drillsDir = path.join(root, 'drills'); fs.mkdirSync(drillsDir, { recursive: true });
    const did = `dr_${iso(now).replace(/[-:.]/g, '').slice(0, 15)}-${crypto.randomBytes(2).toString('hex')}`;
    writeJson(path.join(drillsDir, `${did}.json`), { id: did, ...report });
    writeConfig(root, { lastDrill: { id: did, at: report.at, snapshotId: snap.id, ok: report.ok, restoredFiles: report.restoredFiles, missingCategories, countsMatch, integrityOk, zeroForbidden, summary: report } });
    try { const files = fs.readdirSync(drillsDir).filter(n => n.endsWith('.json')).sort(); for (const old of files.slice(0, Math.max(0, files.length - 20))) fs.unlinkSync(path.join(drillsDir, old)); } catch {}
  } catch {}
  return report;
}
