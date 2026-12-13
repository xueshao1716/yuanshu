// 工具参数按声明的 JSON Schema 校验（FC 层）：拦住模型编造的参数，把可操作的错误回给模型自纠。
// 刻意宽松：只查 required / type / enum，允许多余字段；数字、布尔接受字符串形式；
// 遇到 anyOf/oneOf/allOf/$ref 的节点直接放行，避免对复杂 MCP schema 误杀。

const MAX_ERRORS = 5;

function typeOk(type, v) {
  switch (type) {
    case "string": return typeof v === "string";
    case "number": return typeof v === "number" ? Number.isFinite(v) : typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v));
    case "integer": return typeof v === "number" ? Number.isInteger(v) : typeof v === "string" && /^-?\d+$/.test(v.trim());
    case "boolean": return typeof v === "boolean" || v === "true" || v === "false";
    case "array": return Array.isArray(v);
    case "object": return v !== null && typeof v === "object" && !Array.isArray(v);
    case "null": return v === null;
    default: return true;
  }
}

function describe(v) {
  if (v === null) return "null";
  if (Array.isArray(v)) return "array";
  return typeof v;
}

// 必填字段显式传 null 且 schema 允许 null（如 asset:{anyOf:[{type:'null'},…]}）是合法的“已声明为空”，不能当成缺失。
function allowsNull(sub) {
  if (!sub || typeof sub !== "object") return false;
  if ([].concat(sub.type || []).includes("null")) return true;
  return ["anyOf", "oneOf"].some((k) => Array.isArray(sub[k]) && sub[k].some(allowsNull));
}

function walk(schema, value, path, errors) {
  if (errors.length >= MAX_ERRORS || !schema || typeof schema !== "object") return;
  if (schema.anyOf || schema.oneOf || schema.allOf || schema.$ref) return;
  const types = schema.type ? [].concat(schema.type) : null;
  if (types && !types.some((t) => typeOk(t, value))) {
    errors.push(`${path} 应为 ${types.join("|")}，实际是 ${describe(value)}`);
    return;
  }
  if (Array.isArray(schema.enum) && !schema.enum.some((e) => e === value || String(e) === String(value))) {
    errors.push(`${path} 必须是 ${schema.enum.map((e) => JSON.stringify(e)).join("、")} 之一`);
    return;
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const key of Array.isArray(schema.required) ? schema.required : []) {
      if (value[key] === undefined || (value[key] === null && !allowsNull(schema.properties?.[key]))) errors.push(`${path === "参数" ? "" : path + "."}${key} 为必填`);
    }
    for (const [key, sub] of Object.entries(schema.properties || {})) {
      if (value[key] !== undefined && value[key] !== null) walk(sub, value[key], `${path === "参数" ? "" : path + "."}${key}`, errors);
    }
  } else if (Array.isArray(value) && schema.items) {
    value.slice(0, 20).forEach((item, i) => walk(schema.items, item, `${path}[${i}]`, errors));
  }
}

/**
 * 把 schema 压成一句人话：必填字段 + 类型、可选字段。
 * 2026-12-13：模型改参数时最需要知道的是"这个工具到底要什么"，
 * 只告诉它"参数 path 为必填"不够——它不知道还有哪些字段、各是什么类型。
 */
export function summarizeSchema(schema) {
  if (!schema || typeof schema !== "object") return "";
  const props = schema.properties && typeof schema.properties === "object" ? schema.properties : {};
  const required = Array.isArray(schema.required) ? schema.required : [];
  const typeOf = (s) => {
    const t = s?.type;
    if (Array.isArray(t)) return t.join("|");
    if (t) return String(t);
    if (s?.enum) return "enum";
    return "any";
  };
  const req = required.map((k) => `${k}(${typeOf(props[k])})`);
  const opt = Object.keys(props).filter((k) => !required.includes(k)).map((k) => `${k}(${typeOf(props[k])})`);
  const parts = [];
  if (req.length) parts.push(`必填：${req.join("、")}`);
  if (opt.length) parts.push(`可选：${opt.join("、")}`);
  return parts.join("；");
}

export function validateToolArgs(schema, args) {
  if (!schema || typeof schema !== "object") return { ok: true, errors: [] };
  const errors = [];
  const subject = args && typeof args === "object" && !Array.isArray(args) ? args : {};
  walk({ ...schema, type: schema.type || "object" }, subject, "参数", errors);
  return { ok: errors.length === 0, errors };
}

export function toolSchemaIndex(toolDefs) {
  const index = new Map();
  for (const def of Array.isArray(toolDefs) ? toolDefs : []) {
    const fn = def?.function || def;
    if (fn?.name && fn.parameters && typeof fn.parameters === "object") index.set(fn.name, fn.parameters);
  }
  return index;
}

/** 全部工具名（含没有 parameters 的），用于"未知工具"时给出可用清单。 */
export function toolNameList(toolDefs) {
  const names = [];
  for (const def of Array.isArray(toolDefs) ? toolDefs : []) {
    const fn = def?.function || def;
    if (fn?.name) names.push(String(fn.name));
  }
  return names;
}

export function argsErrorText(name, errors, schema = null) {
  const shape = summarizeSchema(schema);
  const hint = shape ? `该工具的参数形状：${shape}。` : "";
  return `[参数校验] 工具 ${name} 的参数不合法：${errors.join("；")}。${hint}请只重发这一个调用并按定义修正参数；不要编造参数，也不要改调别的工具。`;
}

/** 未知工具名的回灌文案：告诉它"可用的工具是这些"，不算失败。 */
export function unknownToolText(name, names = []) {
  const shown = names.slice(0, 20).join("、");
  const more = names.length > 20 ? ` 等共 ${names.length} 个` : "";
  return `[未知工具] 没有名为 ${name} 的工具。当前可用的是：${shown}${more}。请从这些名字里选一个重发调用，不要自造工具名。`;
}
