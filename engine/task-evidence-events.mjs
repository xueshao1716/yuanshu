import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { reviewStoragePath } from './review-file-safety.mjs';

const MiB = 1024 * 1024;
const relevant = new Set(['delta', 'file', 'artifact_created', 'image', 'media',
  'tool', 'tool_start', 'tool_started', 'tool_end', 'tool_finished', 'subagent_started', 'subagent_finished']);

export function eventStamp(rootDir, id) {
  const file = reviewStoragePath(rootDir, 'events/' + id + '.jsonl');
  return stamp(fs.lstatSync(file, { bigint: true }));
}

function stamp(s) {
  if (!s.isFile() || s.nlink !== 1n || s.size > 128n * 1024n * 1024n) throw new Error('Invalid event file');
  return [s.dev, s.ino, s.size, s.mtimeNs, s.ctimeNs].join(':');
}

// Hash even discarded progress/thinking events. Keep the original raw string
// only within the legacy size limit so existing human review digests survive.
export function readEvidenceEvents(rootDir, id, sessionId) {
  const before = eventStamp(rootDir, id);
  const fd = fs.openSync(reviewStoragePath(rootDir, 'events/' + id + '.jsonl'), 'r');
  try {
    const stat = fs.fstatSync(fd, { bigint: true });
    if (stamp(stat) !== before) throw new Error('Event file replaced');
    const size = Number(stat.size);
    const legacy = size <= 8 * MiB;
    const hash = createHash('sha256');
    const events = [], decoder = new TextDecoder('utf8', { fatal: true, ignoreBOM: true });
    const chunk = Buffer.allocUnsafe(Math.min(size + 1, 128 * 1024));
    let total = 0, retained = 0, count = 0, raw = '', carry = '';
    function consume(line) {
      if (!line) return;
      const bytes = Buffer.byteLength(line);
      if (bytes > 8 * MiB || ++count > 100000) throw new Error('Event limit exceeded');
      const e = JSON.parse(line);
      if (e.runId !== id || e.sessionId !== sessionId || e.seq !== count) throw new Error('Invalid event sequence');
      if (!relevant.has(e.type)) return;
      retained += bytes;
      if (retained > 16 * MiB) throw new Error('Evidence limit exceeded');
      events.push(e);
    }
    for (;;) {
      const n = fs.readSync(fd, chunk, 0, chunk.length, null);
      if (!n) break;
      if ((total += n) > size) throw new Error('Event file grew');
      const part = chunk.subarray(0, n);
      if (!legacy) hash.update(part);
      const text = decoder.decode(part, { stream: true });
      if (legacy) raw += text;
      const lines = text.split('\n');
      lines[0] = carry + lines[0];
      carry = lines.pop();
      if (carry.length > 8 * MiB) throw new Error('Event line too long');
      for (const line of lines) consume(line);
    }
    consume(carry + decoder.decode());
    if (!count || total !== size || stamp(fs.fstatSync(fd, { bigint: true })) !== before ||
        eventStamp(rootDir, id) !== before) throw new Error('Incomplete or changed events');
    return { events, raw: legacy ? raw : { sha256: hash.digest('hex') }, stamp: before, sessionId };
  } finally { fs.closeSync(fd); }
}
