import fs from 'node:fs/promises';
import path from 'node:path';

export async function readJson(read, file) {
  const data = await read(file);
  try { return JSON.parse(data); }
  catch { throw Error('无法读取清单：' + file); }
}

const packageName = /^(?:@[\w.-]+\/)?[\w.-]+$/;
function safeName(name) {
  return packageName.test(name) && !['.', '..'].includes(name.split('/').at(-1));
}

// 直接依赖/命令是能力下限；传递依赖允许随锁文件增减、换版本和调整提升位置。
export async function dependencies({ kind, read, files }, version) {
  const packages = new Map(), commands = new Map(), features = new Set();
  for (const dir of kind === 'source' ? ['', 'frontend/', 'mcp-server/'] : ['', 'mcp-server/']) {
    const pkg = await readJson(read, dir + 'package.json');
    const lock = await readJson(read, dir + 'package-lock.json');
    const entries = lock?.packages;
    if (pkg?.version !== version || !entries?.[''] || (lock.version && lock.version !== version))
      throw Error('版本或依赖锁文件异常：' + dir + 'package-lock.json');

    for (const [name, file] of Object.entries(pkg.bin ?? {})) {
      if (!files.has(dir + file)) throw Error('缺少命令入口：' + dir + file);
      features.add(dir + 'bin:' + name);
    }
    for (const script of ['start', 'build', 'verify', 'build:frontend', 'typecheck']) {
      if (pkg.scripts?.[script]) features.add(dir + 'npm:' + script);
    }
    for (const group of kind === 'source' ? ['dependencies', 'devDependencies'] : ['dependencies']) {
      for (const [name, spec] of Object.entries(pkg[group] ?? {})) {
        if (Object.hasOwn(pkg.optionalDependencies ?? {}, name)) continue;
        const key = 'node_modules/' + name;
        const entry = entries[key];
        if (!safeName(name) || entries[''][group]?.[name] !== spec || !entry?.version ||
            entry.optional || (kind === 'install' && (entry.dev || entry.devOptional)))
          throw Error('依赖与锁文件不符：' + dir + key);
        features.add(dir + group + ':' + name);
        for (const [command, script] of Object.entries(entry.bin ?? {})) {
          if (!safeName(command) || command.includes('/') || typeof script !== 'string' ||
              path.isAbsolute(script) || script.split(/[\\/]/).includes('..'))
            throw Error('命令清单异常：' + command);
          const bin = dir + 'node_modules/.bin/' + command;
          commands.set(bin, dir + key + '/' + script);
          features.add(bin);
        }
      }
    }

    for (const [key, entry] of Object.entries(entries)) {
      if (!key || entry.optional || (kind === 'install' && (entry.dev || entry.devOptional))) continue;
      const names = key.slice('node_modules/'.length).split('/node_modules/');
      if (!key.startsWith('node_modules/') || !names.every(safeName) || !entry.version)
        throw Error('依赖路径或版本异常：' + dir + key);
      packages.set(dir + key, { name: entry.name ?? names.at(-1), version: entry.version });
    }
  }
  return { packages, commands, features };
}

// 不执行待更新的脚本。Windows 的 npm 命令是 .cmd，POSIX 下通常是可执行符号链接。
async function usable(file) {
  try {
    const stat = await fs.stat(file);
    return stat.isFile() && stat.size > 0 && (process.platform === 'win32' || (stat.mode & 0o111) !== 0);
  } catch { return false; }
}

export async function checkInstalled(root, { packages, commands }) {
  const pending = [], entries = [...packages];
  for (let i = 0; i < entries.length; i += 24) {
    await Promise.all(entries.slice(i, i + 24).map(async ([dir, expected]) => {
      let pkg;
      try { pkg = JSON.parse(await fs.readFile(path.join(root, dir, 'package.json'), 'utf8')); }
      catch { /* 未装、损坏和错版都需要修复 */ }
      if (pkg?.name !== expected.name || pkg?.version !== expected.version)
        pending.push(dir + '@' + expected.version);
    }));
  }
  for (const [command, script] of commands) {
    const shim = process.platform === 'win32' ? command + '.cmd' : command;
    if (!await usable(path.join(root, shim))) pending.push(shim);
    if (!await usable(path.join(root, script))) pending.push(script);
  }
  return pending;
}
