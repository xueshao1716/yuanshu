// engine/sop/from-team.mjs —— 把天团那条写死的六步流水线导出成 SOP 数据（2026-12-10）
//
// 目的：先把老流程变成**数据**，验证"图 + 校验 + 默认出口"这套能不能表达现有行为，
// 再谈自然语言生成与画布。顺序反了的话，会在没有对照物的前提下设计 schema。
//
// 老流程（engine/team-subagents.mjs）：
//   IDEA → CHALLENGE → EXEC → REVIEW ─┬─(pass)──────────────────→ 结束
//                                     └─(不 pass) → EXEC修订 → REVIEW(再复核) → 结束
// 复核最多一轮修订（代码里是一次 if，不是循环），所以导出成固定的两个 REVIEW 节点，
// 而不是自环——自环会让"是否再修"完全依赖模型，与原行为不符。

import { TEAM_STAGE_TASKS } from "../team-subagents.mjs";

// 2026-12-10：查表改成函数内惰性建。team-subagents.mjs 现在会 import 本模块（执行器接线），
// 两个模块成环；顶层读 TEAM_STAGE_TASKS 会撞上 TDZ（Cannot access before initialization），
// 所以只在真正导出 SOP 时读它。
const stageText = (key) => {
  const s = TEAM_STAGE_TASKS.find((x) => x.key === key);
  return s ? `${s.subject}\n${s.detail}` : key;
};

/**
 * 导出天团流水线为 SOP。
 * @param {{ sopId?: string, name?: string, version?: string }} opts
 */
export function teamPipelineToSop(opts = {}) {
  return {
    sopId: opts.sopId || "team-general-pipeline",
    name: opts.name || "天团写作流水线",
    version: opts.version || "1.0.0",
    intent: ["写方案", "写文案", "写脚本", "多角度评估"],
    goal: "产出用户要求的正文交付，并经过独立复核；复核不通过时修订一轮再复核。",
    startId: "idea",
    endIds: ["done"],
    nodes: [
      { id: "idea", kind: "decide", name: "IDEA", instruction: stageText("IDEA"), actions: ["continue"] },
      { id: "challenge", kind: "decide", name: "CHALLENGE", instruction: stageText("CHALLENGE"), actions: ["continue"] },
      { id: "exec", kind: "act", name: "EXEC", instruction: stageText("EXEC"), actions: ["continue", "submit"] },
      { id: "review1", kind: "decide", name: "REVIEW", instruction: `${stageText("REVIEW")}\n判定：正文是否满足用户目标、是否可交付。`, actions: ["continue"] },
      { id: "revise", kind: "act", name: "EXEC修订", instruction: `按复核给出的修订清单重写正文（只改被点名的部分）。\n${stageText("EXEC")}`, actions: ["continue", "submit"] },
      { id: "review2", kind: "decide", name: "REVIEW", instruction: `${stageText("REVIEW")}\n这是修订后的最终复核：给出 pass 或具体缺陷。`, actions: ["continue"] },
      { id: "done", kind: "reply", name: "交付", instruction: "输出最终正文给用户，附一句复核结论。", actions: ["reply"] },
    ],
    edges: [
      { from: "idea", to: "challenge", when: "", priority: 0, label: "方向已定" },
      { from: "challenge", to: "exec", when: "", priority: 0, label: "质疑已核对" },
      { from: "exec", to: "review1", when: "", priority: 0, label: "初稿完成" },
      { from: "review1", to: "done", when: "复核通过", priority: 0, label: "通过" },
      { from: "review1", to: "revise", when: "复核不通过且存在可执行修订项", priority: 1, label: "修订" },
      { from: "revise", to: "review2", when: "", priority: 0, label: "修订稿完成" },
      { from: "review2", to: "done", when: "最终复核结束", priority: 0, label: "收尾" },
    ],
    rules: [
      "成员只做文本：不读文件、不跑命令、不生成真实媒体。",
      "缺信息时标注保守假设后继续，不要停在反问。",
      "复核只列可执行缺陷，不代写正文。",
    ],
    interruption: {
      related_question: "可以临时回答，答完回到当前流程。",
      user_wants_human: "直接转人工。",
    },
  };
}
