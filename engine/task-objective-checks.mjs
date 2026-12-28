// Worker only. Never open a path or execute a command taken from a tool log.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ffmpegPath } from './media/stats.mjs';
import { canonicalArtifactPath, evidenceHash } from './task-evidence-artifacts.mjs';

const result = (status, scope, message) => ({ version: 2, status, scope, message });
const formats = { '.png': 'png_pipe', '.jpg': 'jpeg_pipe', '.jpeg': 'jpeg_pipe', '.webp': 'webp_pipe', '.mp4': 'mov' };

function decode(ext, bytes, header) {
  const video = ext === '.mp4';
  const scope = video ? 'video-decode' : 'image-decode';
  const unknown = result('UNVERIFIED', scope, '解码器不可用、资源受限或检查超时');
  if (header.width * header.height > 16777216) return unknown;
  let dir, input;
  try {
    // A moov atom at EOF needs seekable input. Only expose the bounded snapshot.
    if (video) {
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yuanshu-decode-'));
      input = path.join(dir, 'snapshot.mp4');
      fs.writeFileSync(input, bytes, { flag: 'wx', mode: 0o600 });
    }
    const run = spawnSync(ffmpegPath(), ['-nostdin', '-v', 'error', '-xerror', '-max_alloc', '134217728',
      '-protocol_whitelist', video ? 'file' : 'pipe', '-threads', '1', '-max_pixels', '16777216',
      '-err_detect', 'explode', '-f', formats[ext], '-i', input || 'pipe:0', '-map', '0:V:0',
      '-an', '-sn', '-dn', '-threads', '1', '-progress', 'pipe:1', '-f', 'null', '-'],
      { input: video ? undefined : bytes, encoding: 'utf8', timeout: 8000, windowsHide: true, maxBuffer: 65536 });
    if (run.error || run.signal || /(?:unknown|unrecognized) (?:option|decoder|input format)|not found for input stream|decoder .*not found|unsupported codec|not implemented|exceeds specified max|cannot allocate memory|resource temporarily unavailable/i.test(run.stderr)) return unknown;
    if (run.status !== 0 || run.stderr.trim() || !/^frame=\s*[1-9]\d*\s*$/m.test(run.stdout) || !/^progress=end\s*$/m.test(run.stdout))
      return result('FAIL', scope, video ? '视频轨道缺失或解码失败' : '图片像素解码失败');
    return { ...header, ...result('PASS', scope, video ? '视频轨道解码通过，未评价画面或声音' : '图片解码通过，未评价画面') };
  } catch { return unknown; }
  finally {
    if (dir) {
      try { fs.unlinkSync(input); } catch {}
      try { fs.rmdirSync(dir); } catch {}
    }
  }
}

function testReceipt(wsRoot, artifact, events) {
  const calls = new Map();
  let written = false, verdict;
  for (const { type, data: d } of events) {
    if (!d?.id) continue;
    if (['tool', 'tool_start', 'tool_started'].includes(type)) {
      // A test started before write completion cannot attest to the file.
      if (['write', 'edit', 'bash', 'pwsh'].includes(d.name)) {
        if (calls.size) return;
        calls.set(d.id, d);
      }
      continue;
    }
    if (!['tool_end', 'tool_finished'].includes(type)) continue;
    const start = calls.get(d.id);
    if (!start && !['write', 'edit', 'bash', 'pwsh'].includes(d.name)) continue;
    if (!start || start.name !== d.name) return;
    calls.delete(d.id);
    const args = start.args;
    const reliable = !start.reused && !start.uncertain && !d.reused && !d.uncertain && typeof d.isError === 'boolean';
    if (d.name === 'write' || d.name === 'edit') {
      let target;
      try { target = canonicalArtifactPath(wsRoot, args?.path); } catch { continue; }
      if (target !== artifact.path) continue;
      written = reliable && !d.isError && d.name === 'write' && typeof args.content === 'string' && evidenceHash(args.content) === artifact.digest;
      verdict = undefined;
    } else if (written && ['bash', 'pwsh'].includes(d.name)) {
      // Exact delivered test only. A suite name, basename match or node --check
      // is not proof that any particular source file was exercised.
      const m = /^node --test ([\p{L}\p{N}._/-]+\.[cm]?js)$/u.exec(args?.command || '');
      if (!m || m[1] !== artifact.path || args.cwd) { written = false; verdict = undefined; continue; }
      const lines = String(d.output || '').split(/\r?\n/);
      const count = key => {
        const matches = lines.filter(s => s.startsWith('# ' + key + ' ') || s.startsWith('ℹ ' + key + ' '));
        return matches.length === 1 && /^\d+$/.test(matches[0].split(' ')[2]) ? Number(matches[0].split(' ')[2]) : NaN;
      };
      verdict = !reliable ? undefined : d.isError ? 'FAIL' :
        count('pass') > 0 && count('pass') === count('tests') && count('fail') === 0 ? 'PASS' : undefined;
    }
  }
  return calls.size ? undefined : verdict;
}

export function checkDelivery(wsRoot, artifact, bytes, events) {
  const { objective } = artifact;
  if (objective.status === 'FAIL') return objective;
  const ext = path.extname(artifact.path).toLowerCase();
  if (Object.hasOwn(formats, ext)) return decode(ext, bytes, objective);
  const code = ['.js', '.mjs', '.cjs'].includes(ext);
  if (!code && !['.md', '.txt', '.csv'].includes(ext)) return objective;
  let text;
  try { text = new TextDecoder('utf8', { fatal: true }).decode(bytes); } catch {}
  if (!text?.trim() || text.includes('\0')) return result('FAIL', 'text', '文本为空或不是有效 UTF-8 文本');
  if (!code) return result('PASS', 'text', '文本可读，未核对内容');
  const modes = ext === '.js' ? ['module', 'commonjs'] : [ext === '.mjs' ? 'module' : 'commonjs'];
  for (const mode of modes) {
    const run = spawnSync(process.execPath, ['--check', '--input-type=' + mode], {
      input: bytes, env: { ...process.env, NODE_OPTIONS: '' }, timeout: 2000, maxBuffer: 65536, windowsHide: true,
    });
    if (run.error || run.signal) return result('UNVERIFIED', 'node-syntax', '语法检查不可用');
    if (run.status !== 0) continue;
    const verdict = testReceipt(wsRoot, artifact, events);
    return verdict ? result(verdict, 'node-test', verdict === 'PASS' ? '同次运行的该文件测试通过' : '该文件测试执行失败')
      : result('UNVERIFIED', 'node-syntax', '仅语法通过，缺少与当前内容匹配的测试回执');
  }
  return result('FAIL', 'node-syntax', 'Node.js 语法检查失败');
}
