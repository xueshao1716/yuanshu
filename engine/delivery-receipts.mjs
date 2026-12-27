import path from 'node:path';
import { createHash } from 'node:crypto';

// Compute identities before redaction/truncation. Never persist source, needles or command text here.
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0,24);
const absolute = (cwd, file) => path.resolve(cwd, process.platform === 'win32'
  ? file.replace(/^\/([a-z])\//i,'$1:/') : file);
export function fileId(cwd, file) {
  const full = absolute(cwd, file.replace(/\\/g,'/'));
  return digest(process.platform === 'win32' ? full.toLowerCase() : full);
}

// A failed attempt to fetch a JSON count is not a counterexample. Only map a
// simple equality count, never an arbitrary command with a user-supplied target.
function countFallback(raw, expected, root) {
  if (!/^\d+$/.test(expected)) return;
  const {command,cwd} = inDirectory(raw.trim(),root);
  const source = command.match(/^python3? -c "import json(?:,io)?;\s*(\w+)=json\.load\((?:io\.)?open\('([^'\r\n$]+\.json)'(?:,\s*encoding='utf-8')?\)\);\s*(.+)"$/);
  if (!source) return;
  const unwrap = source[3].match(/^(\w+)=(\w+)\['items'\] if isinstance\(\2,dict\) else \2;\s*/);
  if (unwrap && unwrap[2] !== source[1]) return;
  const count = source[3].slice(unwrap?.[0].length || 0)
    .match(/^print\(sum\(1 for (\w+) in (\w+) if \1\.get\('(\w+)'\)\s*==\s*'([\w-]+)'\)\)$/);
  if (!count || count[2] !== (unwrap?.[1] || source[1])) return;
  return digest(['COUNT',fileId(cwd,source[2]),expected,'"'+count[3]+'": "'+count[4]+'"','==','']);
}

export function claimReceipts(args, cwd) {
  const claims = Array.isArray(args?.claims) ? args.claims : args?.claim ? [args.claim] : [];
  return claims.slice(0,8).map(c=>{
    const kind = String(c?.kind || '').trim().toUpperCase();
    const command = c?.command != null;
    const target = String(c?.target || '').trim();
    const id = command ? digest(['command',c.command]) : target ? fileId(cwd,target) : '';
    const expected = String(c?.expected ?? '');
    const key = digest([kind,id,expected,String(c?.match ?? ''),c?.op || '==',String(c?.line ?? c?.lineNo ?? '')]);
    const fallback = command && kind === 'CONTAINS' ? countFallback(String(c.command),expected,cwd) : undefined;
    return {kind:/^(?:NOT_EXISTS|EXISTS|COUNT|CONTAINS|LINE_EQ|LINE_INCLUDES|SIZE_EQ|SIZE_GT)$/.test(kind) ? kind : 'claim',
      key, fallback, target:!command && kind !== 'NOT_EXISTS' ? id : undefined};
  });
}

// Recognize only a literal directory prefix. No shell evaluation or expansion.
function inDirectory(command,cwd) {
  const cd = command.match(/^cd\s+("[^"]+"|'[^']+'|[^\s;&|]+)\s*&&\s*/i);
  if (!cd) return {command,cwd};
  return {command:command.slice(cd[0].length),cwd:absolute(cwd,cd[1].replace(/^['"]|['"]$/g,''))};
}

function readProbe(command,cwd) {
  const body = command.match(/^python3? - <<'(\w+)'\r?\n([\s\S]+?)\r?\n\1$/)?.[2]
    || command.match(/^python3? -c "([^"]+)"$/)?.[1];
  if (!body || !/^\s*import json(?:,os|,io)?\s*[;\n]/.test(body)) return;
  const read = body.match(/json\.load\((?:io\.)?open\((?:os\.path\.expanduser\()?['"]([^'"]+\.json)['"]\)?\s*(?:,\s*encoding=['"]utf-8['"])?\s*\)\)/);
  if (!read || !body.includes('print(')) return;
  const rest = body.replace(/^\s*import json(?:,os|,io)?/,'').replace(read[0],'data');
  if (/\b(?:raise|assert|exec|eval|open|exit|subprocess|os|__\w+__)\b/.test(rest)
    || [...rest.matchAll(/\b(\w+)\s*\(/g)].some(m=>!['print','get','len','list','keys','items','type','isinstance','sum','Counter','values','str','sorted','enumerate','range','dumps'].includes(m[1]))) return;
  return 'json:'+fileId(cwd,read[1]);
}

export function shellReceipt(raw, root) {
  const {command,cwd} = inDirectory(String(raw || '').trim(),root);
  if (/^(?:npm\s+(?:run\s+)?(?:test|build|lint|check|verify)|(?:npx\s+)?(?:vitest|jest|tsc)|pytest|python3?\s+-m\s+pytest|go\s+test|cargo\s+(?:test|check))(?=\s|$)/i.test(command)
    && !/[;&|\r\n\x60$]/.test(command)) {
    return {kind:'suite',keys:[digest([cwd,command])]};
  }
  const exitMarker = /;\s*echo "exit=\$\?"$/;
  const node = command.replace(exitMarker,'').match(/^node\s+(?:(--check)\s+)?("[^"]+"|'[^']+'|[^\s;&|<>]+)(?:\s*&&\s*([\s\S]+))?$/);
  const target = node?.[2].replace(/^['"]|['"]$/g,'');
  if (target && !/^[-]|[$*?\x60%]/.test(target)) {
    const id = fileId(cwd,target);
    const tail = node[3];
    if (node[1]) {
      if (exitMarker.test(command)) return;
      // Only an AND chain can preserve a failing exit status. Quoted Python
      // snippets may contain semicolons and newlines.
      if (tail && /[;|&\r\n\x60#]/.test(tail.replace(/"[^"]*"|'[^']*'/g,'').replace(/&&/g,''))) return;
      return {kind:'syntax',target:id,keys:[tail ? digest([cwd,command]) : 'syntax:'+id]};
    }
    const probe = tail && readProbe(tail,cwd);
    if (!tail || probe) return {kind:'script',exitMarker:exitMarker.test(command),keys:['script:'+id,...(probe ? [probe] : [])]};
  }
  const probe = readProbe(command,cwd);
  if (probe) return {kind:'probe',keys:[probe]};
}
