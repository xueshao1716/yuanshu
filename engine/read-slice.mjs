// 大文件读取切片（纯函数）：read 工具默认只回前 50000 字符，但不能静默截断。
// 事故：晚报读 10MB 动作审计.jsonl 只拿到前 50000 字符（停在 10-30 的旧记录），
// 模型据此误判“动作审计停在 10-30”。现在超过上限一定带截断提示，并支持按行读末尾/区间。

export const READ_MAX_CHARS = 50000;

function posInt(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

/**
 * @param {string} content 文件全文
 * @param {{offset?: number, limit?: number, tail?: number}} [opts]
 *   offset/limit 按 1 起始行号；tail = 最后 N 行（优先）。
 * @param {number} [maxChars]
 * @returns {{text: string, truncated: boolean, totalChars: number, totalLines: number, mode: string}}
 */
export function readSlice(content, { offset, limit, tail } = {}, maxChars = READ_MAX_CHARS) {
  const raw = String(content ?? "");
  const totalLines = raw.length ? raw.split(/\r?\n/).length : 0;
  const totalChars = raw.length;
  const tailN = posInt(tail), off = posInt(offset), lim = posInt(limit);
  if (!tailN && !off && !lim && raw.length <= maxChars) {
    return { text: raw, truncated: false, totalChars, totalLines, mode: "full" };
  }
  const lines = totalChars ? raw.split(/\r?\n/) : [];
  let selected = raw, mode = "full";
  let fromTail = false;
  if (tailN) {
    const start = Math.max(0, lines.length - tailN);
    selected = lines.slice(start).join("\n");
    mode = `last ${Math.min(tailN, lines.length)} lines`;
    fromTail = true;
  } else if (off || lim) {
    const start = Math.max(0, (off || 1) - 1);
    const end = lim ? Math.min(lines.length, start + lim) : lines.length;
    selected = lines.slice(start, end).join("\n");
    mode = lim ? `lines ${start + 1}-${end}` : `from line ${start + 1}`;
  }
  const cap = Math.max(1, Number(maxChars) || READ_MAX_CHARS);
  if (selected.length <= cap) {
    return { text: selected, truncated: false, totalChars, totalLines, mode };
  }
  const kept = fromTail ? selected.slice(-cap) : selected.slice(0, cap);
  const hint = `\n…[已截断：仅显示${fromTail ? "末尾" : "开头"} ${cap} 字符（本次范围 ${selected.length} 字符）。文件共 ${totalChars} 字符、${totalLines} 行。读取更多请用 read 的 tail（末尾行数）或 offset/limit（按行号），也可用 bash tail -n 40 查看末尾。]`;
  return { text: kept + hint, truncated: true, totalChars, totalLines, mode };
}
