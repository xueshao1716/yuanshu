#!/usr/bin/env node
// 用法：node scripts/record-work.mjs --root <工作区绝对路径>，从 stdin 接收单条 UTF-8 JSON。
// 必填 id、eventId、at（毫秒）、project、stage、result；补充验收时保留 id，换 eventId。
import fs from "node:fs";
import path from "node:path";
import { recordWork } from "../engine/work-ledger.mjs";

const [, , flag, root] = process.argv;
if (flag !== "--root" || !root || !path.isAbsolute(root) || process.argv.length !== 4) {
  console.error("用法：node scripts/record-work.mjs --root <工作区绝对路径>，从标准输入读取 JSON");
  process.exitCode = 2;
} else {
  try {
    const event = JSON.parse(fs.readFileSync(0, "utf8").replace(/^\uFEFF/, ""));
    const { id, eventId, status, verified } = recordWork(root, event);
    console.log(JSON.stringify({ id, eventId, status, verified }));
  } catch {
    // 解析错误可能包含原始输入，系统错误可能携带绝对路径。
    console.error("工作登记失败，请检查工作区、事件字段和写入权限。");
    process.exitCode = 1;
  }
}
