// cua_run_code 结果里的「操作步骤」解析（2026-12-25，Phase 4 操作行）：
// 后端在工具文本中按固定区块输出，前端把它拆成可折叠的步骤行；程序日志/返回值仍保留在原始区。
export function parseCuaSteps(output = '') {
  const raw = String(output || '');
  const marker = '── 操作步骤 ──';
  const start = raw.indexOf(marker);
  if (start < 0) return { steps: [], rest: raw };
  const after = start + marker.length;
  const tail = raw.slice(after).replace(/^\s*\n/, '');
  const next = tail.search(/\n── /);
  const block = next >= 0 ? tail.slice(0, next) : tail;
  const rest = (raw.slice(0, start) + (next >= 0 ? tail.slice(next) : '')).trim();
  const steps = [];
  for (const line of block.split(/\r?\n/)) {
    const m = line.match(/^\s*(\d+)\.\s+(.*)$/);
    if (!m) continue;
    const text = m[2].trim();
    const sp = text.indexOf(' ');
    const action = sp >= 0 ? text.slice(0, sp) : text;
    const jsonPart = sp >= 0 ? text.slice(sp + 1).trim() : '';
    let args = null;
    try { args = jsonPart ? JSON.parse(jsonPart.replace(/…$/, '')) : null; } catch { args = null; }
    steps.push({ index: Number(m[1]), action, raw: text, ...describeStep(action, args, jsonPart) });
  }
  return { steps, rest };
}

export function describeStep(action, args, fallback = '') {
  const a = args && typeof args === 'object' ? args : {};
  switch (action) {
    case 'windows': return { label: '列出窗口', detail: fallback };
    case 'observe': {
      const mode = a.mode === 'screen' ? '截图观察' : '读取控件树';
      return { label: mode, detail: a.window ? `窗口 ${a.window}` : (fallback || '前台窗口') };
    }
    case 'click': {
      const btn = a.button === 'right' ? '右键' : a.button === 'middle' ? '中键' : '左键';
      const kind = a.double ? '双击' : '点击';
      const hold = a.holdMs > 0 ? ` 按住 ${a.holdMs}ms` : '';
      return { label: `${btn}${kind}`, detail: `${a.relative ? '相对 ' : ''}(${a.x}, ${a.y})${hold}` };
    }
    case 'type': return { label: '输入文本', detail: a.text ? `长度 ${a.text}` : (fallback || '') };
    case 'scroll': return { label: '滚动', detail: `${a.direction || ''}${a.amount ? ` ${a.amount}` : ''}`.trim() || fallback };
    case 'move': return { label: '移动鼠标', detail: `(${a.x}, ${a.y})` };
    case 'drag': return { label: '拖动', detail: `${a.relative ? '相对 ' : ''}(${a.x1 ?? a.x}, ${a.y1 ?? a.y}) → (${a.x2}, ${a.y2})` };
    case 'key': return { label: '按键', detail: a.keys || fallback };
    case 'drive': return { label: '连续驾驶', detail: a.goal || fallback };
    case 'stop': return { label: '停止授权', detail: '' };
    case 'status': return { label: '查看状态', detail: '' };
    default: return { label: action || '操作', detail: fallback };
  }
}
