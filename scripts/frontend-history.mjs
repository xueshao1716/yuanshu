import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const root = path.resolve(import.meta.dirname, '..');
// 独立固定批准过的清单；不能从目录枚举推断支持列表，或拿候选资源给自己盖章。
const pins = {
  '3.16.0': '522781c7a0eb4230d8d4fc85b0dfca7b4fc195461e3ac8c533ed0e7e67e85751',
  '3.18.6': 'dc1f56083f5fa5e6e6b745022a3c4391916af5d4a8261555680f6795b92ceb5c',
};
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function read(dir, name, files) {
  const file = path.join(dir, name);
  if ((files && !files.has(name)) || !fs.lstatSync(file, { throwIfNoEntry: false })?.isFile())
    throw Error('历史资源缺失或未入清单：' + name);
  return fs.readFileSync(file);
}

function loadHistory(repo, files) {
  const assets = new Map();
  for (const [version, pin] of Object.entries(pins)) {
    const file = 'scripts/frontend-history/' + version + '.json';
    const manifest = JSON.parse(read(repo, file, files));
    if (hash(JSON.stringify(manifest)) !== pin || manifest.version !== version)
      throw Error('历史资源基准变更：' + file);
    for (const [name, digest] of Object.entries(manifest.sha256)) {
      if (assets.has(name) && assets.get(name) !== digest) throw Error('历史资源同名冲突：' + name);
      assets.set(name, digest);
    }
  }
  return assets;
}

function checkAssets(assets, dir, prefix = '', files) {
  for (const [name, digest] of assets) {
    const bytes = read(dir, prefix + name, files);
    // 仅非指纹文本允许 Git 平台换行转换。指纹文件和图片一律核对原始字节。
    const content = /\.(svg|webmanifest)$/.test(name) || name === 'boot-check.js'
      ? bytes.toString('utf8').replaceAll('\r\n', '\n') : bytes;
    if (hash(content) !== digest) throw Error('历史资源摘要不符：' + prefix + name);
  }
}

export function checkHistoryDist(distDir) {
  const assets = loadHistory(root);
  checkAssets(assets, distDir);
  return assets.keys();
}

export function assertHistoryBundle(repo, files, { client = false } = {}) {
  const assets = loadHistory(repo, files);
  checkAssets(assets, repo, 'frontend/dist/', files);
  if (client) checkAssets(assets, repo, 'app/dist/', files);
  // /static/ 由 public 单独提供，不进入客户端 dist。
  const companion = 'public/portraits/companion.png';
  if (hash(read(repo, companion, files)) !== '875d55972aff92b2629147025eeed02a4499fb12fcb7fce6955ebe5ebaa1f986')
    throw Error('历史资源摘要不符：' + companion);
}
