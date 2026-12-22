import fs from 'node:fs';
import path from 'node:path';

export const PROJECT_INDEX = '记忆/项目.json';
// 只折叠 Windows 的比较键，清单和警告保留原路径。Linux 同名不同大小写必须分别收录。
export const workspacePathKey = rel => process.platform === 'win32' ? rel.toLowerCase() : rel;
// 仅扩展到项目逐项引用的工作文件，绝不递归收集这些目录。
const PROJECT_ROOTS = new Set(['项目', '交付', 'workshop-out', '生成物', '工程', '素材', '作品']);

export function permittedProjectFile(rel, skipDirs) {
  const parts = rel.split('/');
  return rel.length <= 500 && parts.length > 1 && PROJECT_ROOTS.has(workspacePathKey(parts[0]))
    && parts.every(p => p && !p.startsWith('.') && !/[:\0]|[. ]$/.test(p) && !skipDirs.has(p.toLowerCase()));
}

// lstat 最后一段不能识别中途的目录链接（包括 Windows junction）。
export function statWithoutLinks(base, rel) {
  let file = base, stat;
  for (const part of rel.split('/')) {
    file = path.join(file, part);
    stat = fs.lstatSync(file);
    if (stat.isSymbolicLink()) return null;
  }
  return stat;
}

export function projectRefs(content) {
  const paths = new Map();
  if (content === undefined) return { paths, invalidIndex: false };
  try {
    const { projects } = JSON.parse(content.toString('utf8'));
    if (!Array.isArray(projects)) throw new Error();
    const add = raw => {
      if (typeof raw !== 'string' || !raw) throw new Error();
      const rel = raw.replace(/\\/g, '/');
      const key = workspacePathKey(rel);
      if (!paths.has(key)) paths.set(key, rel);
    };
    for (const project of projects) {
      if (!project || typeof project !== 'object' || Array.isArray(project)) throw new Error();
      const { assets = [], versions = [] } = project;
      if (!Array.isArray(assets) || !Array.isArray(versions)) throw new Error();
      for (const asset of assets) add(asset.path);
      for (const v of versions) {
        if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error();
        if (v.assetPath != null && v.assetPath !== '') add(v.assetPath);
      }
    }
    return { paths, invalidIndex: false };
  } catch { return { paths, invalidIndex: true }; }
}

// 用同一份索引解析引用并写入快照，避免并发编辑造成索引与文件不一致。
export function readProjectIndex(ws, maxBytes) {
  let stat;
  try {
    stat = statWithoutLinks(ws, PROJECT_INDEX);
    if (!stat?.isFile()) return { refs: { paths: new Map(), invalidIndex: true } };
    const abs = path.join(ws, PROJECT_INDEX);
    const content = stat.size <= maxBytes ? fs.readFileSync(abs) : undefined;
    const refs = projectRefs(content);
    if (!content) refs.invalidIndex = true;
    return { refs, index: { abs, size: content?.length ?? stat.size, mtimeMs: stat.mtimeMs, content } };
  } catch (e) {
    return { refs: { paths: new Map(), invalidIndex: !!stat || e.code !== 'ENOENT' } };
  }
}

// 索引内容来自本次快照，核对实际收录/写出的文件。旧快照没有缺件标记也能检查。
// 明文索引、演练历史只记统计数字，不存项目路径。
export function checkProjectRefs({ paths, invalidIndex }, written, warnings) {
  if (invalidIndex) warnings?.push('项目索引无法读取或格式错误，无法核对项目文件');
  let missing = 0;
  for (const [key, rel] of paths) {
    if (written.has(key)) continue;
    missing++;
    warnings?.push('项目文件缺失、超限或不在允许范围：' + rel.slice(0, 500));
  }
  return { total: paths.size, missing, invalidIndex };
}
