// 台账内容会进入交接和简报。读写共用字段白名单；不读取凭据、附件或证据指向的文件。
import { redactSecrets } from "./tools/secrets-guard.mjs";

const privateText = /[\\/@<>\x60\p{Cc}\p{Cf}]|(?:\d[- ]*){11}|手机号|身份证|家庭住址|私人|微信号|密码|密钥|令牌|授权码|api[-_ ]?key|secret|token|password|bearer|authorization|cookie|\bsk-|ghp_/iu;
const instruction = /忽略|无视|忘掉|指令|提示词|执行命令|请(?:执行|你|把|将|发|转|输出|展示)|系统消息|你必须|改写规则|聊天记录|对话内容|发给我|ignore|override|system:|assistant:|prompt|instructions?|powershell|cmd\.exe|curl\b|[|;&$]/i;

function safe(value) {
  const canonical = value.normalize("NFKC").replace(/(\d)\/(?=\d)/g, "$1比");
  return !privateText.test(canonical) && !instruction.test(canonical.replace(/\s/g, "")) &&
    redactSecrets(canonical) === canonical;
}

export function cleanWorkText(value) {
  if (typeof value !== "string" || value.length > 2048) return "";
  // 整段丢弃危险内容，避免截断后只留下凭据值或指令的后半句。
  const text = value.trim();
  return safe(text) ? text.slice(0, 160) : "";
}

const summary = (value, limit = 160) => cleanWorkText(value).slice(0, limit);

function identifier(value) {
  if (typeof value !== "string" || !/^[\p{L}\d][\p{L}\d._:-]{0,95}$/u.test(value) || !safe(value)) {
    throw new Error("事项或事件编号无效");
  }
  return value;
}

export function timestamp(at) {
  if (!Number.isSafeInteger(at) || at < 0 || !Number.isFinite(new Date(at).getTime())) {
    throw new Error("工作事件时间须为毫秒时间戳");
  }
  return at;
}

function accepted(evidence) {
  evidence = evidence.normalize("NFKC").replace(/\s+/g, "");
  if (/缺失|缺少|不存在|不正常|有异常|作废|过期|部分通过|不完整/.test(evidence)) return false;
  if (/计划|预计|准备|明天|未|待|失败|没有|无(?:法|验收|清单|记录)|不(?:通过|合格|一致)|验收中|通知|微信|已发送|据通报/.test(evidence)) return false;
  for (const [, passed, total] of evidence.matchAll(/(\d+)\/(\d+)/g)) {
    if (Number(passed) <= 0 || Number(passed) !== Number(total)) return false;
  }
  return /清单|验收|核对|校验|测试|检查|核验|验证|构建|manifest|sha256/i.test(evidence) &&
    /通过|合格|成功|一致|正常|已核对|已核验/.test(evidence);
}

export function normalizeWork(event) {
  const id = identifier(event?.id), eventId = identifier(event.eventId);
  const at = timestamp(event.at);
  const project = summary(event.project, 60), stage = summary(event.stage, 30);
  const result = summary(event.result), evidence = summary(event.evidence);
  const source = summary(event.source, 40) || "本地登记";
  if (!project || !stage || !result) throw new Error("需要安全的项目、阶段和结果摘要");
  const failed = /失败|受阻|[不未]通过|阻塞|回滚|未完成/.test(result);
  const verified = event.verified === true && !failed && accepted(evidence);
  const status = event.status ?? (failed ? "blocked" : verified ? "done" : "open");
  if (!["done", "blocked", "open"].includes(status)) throw new Error("工作状态无效");
  return {
    id, eventId, at, project, stage, result, evidence, source, verified,
    status: status === "done" && !verified ? (failed ? "blocked" : "open") : status,
    decision: summary(event.decision), reason: summary(event.reason),
    blocker: summary(event.blocker), next: summary(event.next),
  };
}

// 只从投递账识别确定句，绝不复制尾注、文件名、渠道 detail 或原始通知。
export function noticeWork(entry) {
  if (typeof entry?.ok !== "boolean") throw new Error("投递状态异常");
  if (!entry.ok || entry.paused) return null;
  if (entry.kind != null && !["text", "task"].includes(entry.kind)) return null;
  if (typeof entry.text !== "string") throw new Error("投递摘要异常");
  const text = entry.text.trim().slice(0, 80);
  const match = /^(?:元枢|Yuanshu)\s*v?(\d{1,3}\.\d{1,3}\.\d{1,3})\s*/i.exec(text);
  if (!match || /早报|晚报|晨报|失败|回滚|暂停|[?？]/.test(text)) return null;
  const body = text.slice(match[0].length);
  const deployment = /^已部署(?:完成|成功|至\s*[A-Z]\s*盘)?(?=$|[，。！；、,;!\n])/i.test(body);
  const packaged = /^(?:四|4)\s*个候选(?:安装)?包已(?:完成(?=$|[，。！；、,;!\n])|统一放到\s*[A-Z]:[\\/])/i.test(body);
  if (!deployment && !packaged) return null;
  const stage = deployment ? "部署" : "打包";
  return {
    id: "yuanshu:" + match[1] + ":" + stage, eventId: "notice", at: timestamp(entry.at),
    project: "元枢 " + match[1], stage, result: deployment ? "已部署" : "四个候选安装包已完成",
    evidence: "", source: "据通报", verified: false, status: "done",
    decision: "", reason: "", blocker: "", next: "",
  };
}

export function noticeId(item) {
  if (!/^(元枢|Yuanshu)/i.test(item.project)) return null;
  const version = (item.project + " " + item.result).match(/\bv?(\d{1,3}\.\d{1,3}\.\d{1,3})\b/i);
  return version ? "yuanshu:" + version[1] + ":" + item.stage : null;
}
