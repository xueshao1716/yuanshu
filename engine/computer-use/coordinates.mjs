// 坐标动作的参数校验（2026-12-15）。
//
// 与 tree 模式（UI Automation 控件树）并存：坐标模式只在用户授权时勾选「允许坐标操作」
// 后才可用，默认关闭。坐标以授权窗口截图左上角为原点，必须是截图范围内的整数，
// 避免模型写负坐标/小数/越界坐标去点到授权窗口之外。
//
// 这里只做纯校验与归一化，不调用任何系统 API；按键白名单也在这里定死，
// PowerShell 侧会再按同一套名字转换成虚拟键码（双重校验）。

export const COORDINATE_ACTIONS = new Set(['click', 'move', 'drag', 'type', 'key']);
const MODIFIERS = { ctrl: 'ctrl', control: 'ctrl', alt: 'alt', shift: 'shift' };
const KEY_ALIASES = {
  return: 'enter', escape: 'esc', del: 'delete', ins: 'insert',
  pgup: 'pageup', pgdn: 'pagedown', arrowup: 'up', arrowdown: 'down',
  arrowleft: 'left', arrowright: 'right', returnkey: 'enter', spacebar: 'space',
};
const NAMED_KEYS = new Set([
  'enter', 'tab', 'esc', 'space', 'backspace', 'delete', 'insert',
  'home', 'end', 'pageup', 'pagedown', 'up', 'down', 'left', 'right',
  'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'f9', 'f10', 'f11', 'f12',
]);

/** 这个调用是否走坐标路径（而不是 elementId 控件树路径）。 */
export function needsCoordinate(args = {}) {
  if (!args || typeof args !== 'object') return false;
  if (args.action === 'move' || args.action === 'drag' || args.action === 'key') return true;
  if (args.action === 'click') return args.x !== undefined || args.y !== undefined;
  if (args.action === 'type') return args.elementId === undefined || args.elementId === null || args.elementId === '';
  return false;
}

/** 归一化并校验按键组合：只支持 ctrl/alt/shift + 单个白名单键（如 ctrl+s、enter）。 */
export function normalizeKeyCombo(raw) {
  if (typeof raw !== 'string') throw new Error('key 需要 keys 字符串，例如 "ctrl+s" 或 "enter"');
  const src = raw.trim().toLowerCase();
  if (!src || src.length > 60) throw new Error('按键组合无效或过长（最多 60 字符）');
  const parts = src.split('+').map(s => s.trim());
  if (parts.some(p => !p)) throw new Error('按键组合格式应为 "ctrl+s" 或 "enter"');
  const mods = new Set();
  for (const part of parts.slice(0, -1)) {
    const mod = MODIFIERS[part];
    if (!mod) throw new Error(`不支持的修饰键 "${part}"：只支持 ctrl/alt/shift，不支持 Win 键或组合多键`);
    mods.add(mod);
  }
  let key = parts[parts.length - 1];
  key = KEY_ALIASES[key] || key;
  if (!NAMED_KEYS.has(key) && !/^[a-z0-9]$/.test(key)) {
    throw new Error(`不支持的按键 "${key}"：可用 ctrl+s / enter / tab / esc / up 等`);
  }
  return [...['ctrl', 'alt', 'shift'].filter(m => mods.has(m)), key].join('+');
}

/**
 * 校验一次坐标动作，返回归一化参数（只含 adapter 需要的字段 + action）。
 * bounds 来自 screen 观察结果：{ x, y, width, height }，坐标相对截图左上角。
 */
export function validateCoordinateAction(args = {}, bounds = null) {
  const action = String(args?.action || '');
  if (!COORDINATE_ACTIONS.has(action)) throw new Error('不支持的坐标操作');
  const width = Number(bounds?.width), height = Number(bounds?.height);
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new Error('截图观察已失效或缺少窗口区域，请重新 observe mode:"screen"');
  }
  const integer = v => typeof v === 'number' && Number.isInteger(v);
  const checkPoint = (x, y, label) => {
    if (!integer(x) || !integer(y) || x < 0 || y < 0 || x >= width || y >= height) {
      throw new Error(`${label}坐标必须是授权窗口截图内的整数（0≤x<${width}，0≤y<${height}），收到 x=${JSON.stringify(x)} y=${JSON.stringify(y)}；坐标以截图左上角为原点`);
    }
  };
  switch (action) {
    case 'click': {
      if (args.elementId !== undefined && (args.x !== undefined || args.y !== undefined)) {
        throw new Error('click 只能二选一：elementId（tree 模式）或 x/y（screen 坐标模式），不要同时给');
      }
      checkPoint(args.x, args.y, '点击');
      return { action: 'click', x: args.x, y: args.y };
    }
    case 'move': {
      checkPoint(args.x, args.y, '移动');
      return { action: 'move', x: args.x, y: args.y };
    }
    case 'drag': {
      const x1 = args.x1 !== undefined ? args.x1 : args.x;
      const y1 = args.y1 !== undefined ? args.y1 : args.y;
      checkPoint(x1, y1, '拖动起点');
      checkPoint(args.x2, args.y2, '拖动终点');
      return { action: 'drag', x1, y1, x2: args.x2, y2: args.y2 };
    }
    case 'type': {
      if (typeof args.text !== 'string' || args.text.length === 0) throw new Error('坐标输入需要 text（1~2000 字）');
      if (args.text.length > 2000 || /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(args.text)) throw new Error('输入文字无效或超过 2000 字符');
      return { action: 'type', text: args.text };
    }
    case 'key': {
      return { action: 'key', keys: normalizeKeyCombo(args.keys) };
    }
    default:
      throw new Error('不支持的坐标操作');
  }
}

/** 写日志用：绝不记录输入正文（可能含密码/隐私），只记长度。 */
export function auditFields(normalized = {}) {
  switch (normalized.action) {
    case 'click':
    case 'move': return { x: normalized.x, y: normalized.y };
    case 'drag': return { x1: normalized.x1, y1: normalized.y1, x2: normalized.x2, y2: normalized.y2 };
    case 'type': return { textLength: normalized.text.length };
    case 'key': return { keys: normalized.keys };
    default: return {};
  }
}

/** 确认卡片上给伙伴看的动作描述（输入文字会完整展示，便于判断后果）。 */
export function describeCoordinate(normalized = {}) {
  switch (normalized.action) {
    case 'click': return `点击：(${normalized.x}, ${normalized.y})`;
    case 'move': return `移动鼠标到：(${normalized.x}, ${normalized.y})`;
    case 'drag': return `拖动：(${normalized.x1}, ${normalized.y1}) → (${normalized.x2}, ${normalized.y2})`;
    case 'type': return `在已聚焦位置输入文字（${normalized.text.length} 字）：\n${normalized.text}`;
    case 'key': return `按键：${normalized.keys}`;
    default: return '坐标操作';
  }
}
