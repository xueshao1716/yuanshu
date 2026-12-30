// 定时原文提醒不走模型。alarmAt 仅兼容旧任务，不能作为机主授权。
const clock = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

export function reminderError({ type, at, reminderText, alarmAt }) {
  if (reminderText === undefined && alarmAt === undefined) return "";
  if (typeof reminderText !== "string" || !reminderText.trim() || reminderText.length > 2000)
    return "reminderText 需要 1–2000 字的微信原文";
  if (!["once","daily","weekly"].includes(type) || typeof at !== "string" || !clock.test(at))
    return "原文提醒需要有效的日期类型和时间 HH:MM";
  if (alarmAt !== undefined && (type !== "once" || typeof alarmAt !== "string" || !clock.test(alarmAt) || alarmAt <= at))
    return "alarmAt 只支持一次性提醒当天晚于提醒的时间。请在手机上另行设置闹钟。";
  return "";
}

export function reminderOf(task) {
  if (task.reminderText !== undefined || task.alarmAt !== undefined) {
    const error = reminderError(task);
    return error ? { error } : { text:task.reminderText, alarmAt:task.alarmAt };
  }
  // 兼容旧的「叫起床」模板。仅接受完整、无条件的固定格式；有其它指令则保留原流程。
  if (task.notify !== true || task.type !== "once" || !/^(?:\d{1,2}:\d{2}\s*)?叫起床$/.test(task.label)) return null;
  const prompt = String(task.prompt || "").trim()
    .replace(/^到点了：该叫[\p{L}\d]{1,16}起床了。/u, "")
    .replace(/完成后照常汇报。$/, "");
  const match = /^发通知提醒[他她我]「([^「」\r\n]{1,200})」(?:——简短一句，别啰嗦，别加额外内容)?。?([^\r\n]*)$/.exec(prompt);
  if (!match || !match[1].trim()) return null;
  if (!match[2]) return { text:match[1] };
  const phoneCheck = /^同时检查一下手机有没有连上（phone status 或看设备状态）(?:——如果手机在线，可以用 phone 的 alarm_set 试试帮[他她我]设个闹钟提醒（若失败就只发通知，不用反复试）)?。?$/;
  return phoneCheck.test(match[2]) ? { text:match[1], checkPhone:true } : null;
}

const result = (reminderStatus, detail = "") => ({
  reminderStatus, text: "微信提醒已发送。" + detail,
});
const skipped = reason => result("仅提醒已发", reason + "，闹钟未设。");

export async function runReminder(spec, task, signal, deps) {
  if (spec.error) throw new Error(spec.error);
  signal.throwIfAborted();
  const sent = await deps.send(spec.text);
  if (!sent?.ok) throw new Error(sent?.paused ? "外发已暂停，微信提醒未发送" : "微信提醒发送未确认，请检查微信登录和通知开关");
  if (!spec.alarmAt && !spec.checkPhone) return result("提醒已发");
  signal.throwIfAborted();
  let devices;
  try { devices = deps.devices(); } catch { return skipped("无法读取手机状态"); }
  if (!devices?.length) return skipped("手机离线");
  if (!spec.alarmAt) return skipped("手机在线，未指定未来时间");
  if (task.trigger !== "schedule") return skipped("手动执行不设置闹钟");
  if (devices.length !== 1) return skipped("多台手机在线，无法确定目标");
  const [device] = devices;
  if (!device.id || device.id.startsWith("adb:") || !device.caps?.includes("alarm")) return skipped("未开启手机闹钟权限");
  // Android 时钟只接收时分。过期、跨日及即将跨分钟的请求可能落到明天。
  const now = new Date();
  const alarm = new Date(task.date + "T" + spec.alarmAt + ":00");
  if (!(alarm - now > 30_000) || alarm.toDateString() !== now.toDateString())
    return skipped("预定时间已过或不足 30 秒");
  // 设备能力不等于机主授权；Android 后台通知点击时也不能保证闹钟仍有效。
  return skipped("手机在线，缺少独立的机主授权和手机端过期校验，请在手机上另行设置");
}
