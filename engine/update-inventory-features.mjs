import path from 'node:path';

// 这些导出和 HTTP 路由是静态契约，不执行候选代码，不代替发布时的端到端验收。
const contracts = {
  'unified-chat': ['handleUnifiedChat'],
  'wechat/bridge': ['createWechatBridge'],
  'time-engine': ['createTimeEngine'],
  'memory': ['autoMemorize'],
  'work-ledger': ['recordWork', 'readWorkLedger'],
  'work-brief': ['workBrief'],
  'workshop': ['handleWorkshopPpt'],
  'mcp-server': ['handleMcp'],
  'auto-update': ['createAutoUpdater'],
  'online-update': ['createUpdateHandler'],
  'update-rollback': ['createRollbackHandler'],
  'install-update': ['updateInstalledApp'],
};

// 仅检查字面量形式的相对模块；拼接路径和动态运行结果仍需发布时集成验收。
async function checkImports({ files, read }) {
  const modules = [...files.keys()].filter(file =>
    file === 'server.mjs' || /^(engine|lib|mcp-server)\/.*\.mjs$/.test(file));
  for (let i = 0; i < modules.length; i += 8) {
    await Promise.all(modules.slice(i, i + 8).map(async file => {
      const source = await read(file);
      const imports = /(?:\bfrom\s*|\bimport\s*(?:\(\s*)?|\brequire\s*\(\s*)["'](\.\.?\/[^'"\r\n]+)['"]/g;
      for (const [, ref] of source.matchAll(imports)) {
        const dep = path.posix.join(path.posix.dirname(file), ref.split(/[?#]/)[0]);
        if (!files.has(dep)) throw Error('模块依赖缺失：' + dep + '（' + file + '）');
      }
    }));
  }
}

export async function capabilities({ files, read }) {
  const result = new Set();
  await checkImports({ files, read });
  for (const file of files.keys()) {
    if (/^skills\/[^/]+\/SKILL\.md$/.test(file)) {
      await read(file);
      result.add(file);
    }
  }
  const server = await read('server.mjs');
  await read('mcp-server/index.mjs');
  for (const match of server.matchAll(/\[\s*['"](GET|POST|PUT|DELETE|PATCH)['"]\s*,\s*['"](\/(?:api\/[^'"]+|mcp))['"]/g)) {
    result.add(match[1] + ' ' + match[2]);
  }
  for (const [module, names] of Object.entries(contracts)) {
    const file = 'engine/' + module + '.mjs';
    if (!files.has(file)) continue;
    const src = await read(file);
    for (const name of names) {
      const declaration = new RegExp('^\\s*export\\s+(?:async\\s+)?(?:function|const)\\s+' + name + '\\b', 'm');
      const reexport = new RegExp('^\\s*export\\s*\\{[^}]*\\b' + name + '\\b', 'm');
      if (!declaration.test(src) && !reexport.test(src)) throw Error('核心功能缺失：' + file + ' / ' + name);
      result.add(file + ':' + name);
    }
  }
  return result;
}

const index = 'frontend/dist/index.html';
const base = path.posix.dirname(index);

// Vite 除相对导入外，还会用裸文件名 + import.meta.url 加载录音模块及图片。
// 只认静态本地引用，排除 data:、外站、片段和运行时拼接。
export function* frontendReferences(file, text) {
  if (file.endsWith('.js')) {
    for (const [, ref] of text.matchAll(/["'\x60](\/(?:assets|branding|icons)\/[\w./-]+\.(?:webp|png|svg|jpe?g|gif|avif|woff2?)(?:[?#][^"'\x60]*)?)["'\x60]/g))
      yield ref;
    for (const [, ref] of text.matchAll(/["'\x60]((?:\.\.?\/|\/assets\/)[\w./-]+\.(?:js|css)(?:[?#][^"'\x60]*)?)["'\x60]/g))
      yield ref;
    for (const [, , ref] of text.matchAll(/\bnew\s+URL\(\s*(["'\x60])((?!\/\/)[\w./-]+\.\w+(?:[?#][^"'\x60]*)?)\1\s*,\s*import\.meta\.url\s*\)/g))
      yield ref;
  } else if (file.endsWith('.css')) {
    for (const [, , ref] of text.matchAll(/\burl\(\s*(["']?)((?!\/\/)[\w./-]+\.\w+(?:[?#][^"')\s]*)?)\1\s*\)/gi))
      yield ref;
  } else if (file.endsWith('.webmanifest')) {
    for (const { src } of JSON.parse(text).icons ?? [])
      if (src && !/^(?:[a-z]+:|\/\/|#)/i.test(src)) yield src;
  }
}

export async function frontend({ files, read }, version, deep) {
  const html = await read(index), assets = new Set();
  function include(ref, from) {
    const name = ref.split(/[?#]/)[0];
    const file = name.startsWith('/') ? path.posix.join(base, name) : path.posix.join(path.posix.dirname(from), name);
    if (!file.startsWith(base + '/') || !files.has(file)) throw Error('前端资源缺失：' + file);
    assets.add(file);
    return file;
  }

  let entry;
  for (const [, tag, ref] of html.matchAll(/<(script|link)\b[^>]*?\s(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
    if (/^(?:[a-z]+:|\/\/|#)/i.test(ref)) continue;
    const file = include(ref, index);
    if (tag.toLowerCase() === 'script' && /\/assets\/index-[\w-]+\.js$/.test(file)) entry = file;
  }
  if (!entry) throw Error('前端缺少主入口：' + index);
  const src = await read(entry);
  if (![...src.matchAll(/["'\x60](\d+\.\d+\.\d+)["'\x60]/g)].some(m => m[1] === version))
    throw Error('前端入口版本不符：' + version);

  // Vite 主包的预加载表也包括懒加载 CSS。检出后再递归核对可达资源，忽略不再引用的历史包。
  for (const file of assets) {
    if (!/\.(js|css|webmanifest)$/.test(file) || (!deep && file !== entry)) continue;
    const text = file === entry ? src : await read(file);
    for (const ref of frontendReferences(file, text)) include(ref, file);
  }
  return { entry, assets };
}
