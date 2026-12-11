import { randomUUID, createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawnSubagent } from './subagent.mjs';
import { reviewStoragePath } from './review-file-safety.mjs';
import { stageGeneralTeamDelivery } from './team-general-delivery.mjs';
import { forkSeedFromHistory } from './subagent-fork.mjs';
import { inspectTimedSpeech, TEAM_REVIEW_RULES } from './team-delivery-checks.mjs';
import { parseTeamReview, revisionItems, TEAM_REVISION_RULES, TEAM_REVISION_REVIEW_RULES } from './team-revision.mjs';
import { boardSummary, formatBoardContext, formatBoardReminder, createTask, listTasks } from './team-board.mjs';
import { runSop } from './sop/runner.mjs';
import { teamPipelineToSop } from './sop/from-team.mjs';
import { allowedNext, defaultNext } from './sop/graph.mjs';
import { projectNodeContext, DEFAULT_PROJECTION_BUDGET } from './sop/projection.mjs';
import { enqueueHandoff } from './sop/handoff-sweep.mjs';

export const TEAM_DELIVERY_RULES = `天团必须通过 delegate_team 或真实子任务工具执行，不能用 IDEA/CHALLENGE/EXEC 标题冒充独立调用。简单问题直接回答。
交付正文必须回应用户原始目标，区分已知事实、假设和待核实项；建议要有选择依据、具体实施材料、成本约束和验证办法。
创作任务直接交付所需脚本/文案；不能在点子清单后用“要不要我继续写”代替正文。不得假设家人愿意出镜、已有预算/设备/流量，不能编造实测数据。
用户要求多份成果时逐份完成，不能用一个通用模板代替。逐项验算金额、时长和口播可读性；未知的售价、测评结论和历史数据必须留待实测。未确认的设备不能声称已有或零成本。
完整脚本不等于编造体验：凡取决于尚未发生的试吃、测试、采访，正文台词使用【实测填写：具体字段】或明确条件分支，禁止先写“好吃、量大、值得回购、性价比最高”再靠末尾免责声明掩盖。未知城市价格时选一种稳妥可执行的购买规则，不预设低预算一定能买多样。不要把自报字数或自称达标当作验算证据。
预算闸门必须在付款前执行，多店对照先核完全部报价再买，或明确下一笔剩余额度；已支付的费用即使后续取消也必须计入。标题中的同价、最便宜、吃饱等条件须能验证，结尾回答开头的问题。
脚本优先少量固定短口播，未知金额、口味等写成画面字幕和拍摄后的填写要求，不把填写说明念给观众。每镜独立一行“0—3秒；画面：…；口播：‘…’”，口播实际用中文双引号；已知台词每秒最多4字，给待填内容留余量。
子角色可只读检索（read/list/grep/web_search）并用共享看板（team_board：list/claim/complete/release，不能 create），但仍不能写文件、跑命令、生图生视频或再派活；需要真实产物时由主角色完成并验收。模型复核不代表用户验收。成员工具调用有预算（12 轮 / 40 次），到上限必须收尾出稿。`;

// 天团各阶段预建任务（主控建，成员领）。subject 前缀就是成员名，成员据此在对的板子上 claim。
export const TEAM_STAGE_TASKS = Object.freeze([
  { key: 'IDEA', subject: 'IDEA：提出方向与交付结构', detail: '提出最多三个方向，写明假设、选择标准、最小可行试验与实际交付结构（内部要点 ≤600 字）。' },
  { key: 'CHALLENGE', subject: 'CHALLENGE：核对约束与执行缺口', detail: '核对方案与用户约束，只指出具体依据、执行缺口及修正办法；给出建议采用方向及理由（≤700 字）。' },
  { key: 'EXEC', subject: 'EXEC：完成最终交付正文', detail: '按方案与质疑完成完整交付正文；缺信息标注保守假设后继续，不写角色表演或讨论纪要。' },
  { key: 'REVIEW', subject: 'REVIEW：独立复核交付', detail: '按复核规则逐项核对正文，输出可执行的修订清单；不代写正文。' },
]);

// 2026-12-10：阶段提示词从流水线里抽出来，SOP 执行器与老硬编码流程共用一份，避免两条路走偏。
const TEAM_STAGE_PROMPTS = Object.freeze({
  IDEA: '提出最多三个方向，写明假设、选择标准、最小可行试验和实际交付结构。避免套路和未经验证的必火断言。只交内部方案要点，最多 600 字，完整脚本留给 EXEC。',
  CHALLENGE: '核对方案与用户约束。只指出具体依据、执行缺口及修正办法，不把主观猜测写成事实；给出建议采用方向及理由。最多 700 字，不代写完整脚本。',
  EXEC: '根据方案和质疑直接完成最终交付正文，不写角色表演或讨论纪要。缺信息则标注保守假设后继续。脚本逐期分别写完整标题、钩子、逐镜时间轴与逐镜口播，不以统一模板代替多期脚本。3秒钩子控制约8至10个汉字；镜头时长必须容得下对应口播。只使用已确认资源，金额和时长逐项验算，不写死实测前未知的结论。计划给具体步骤与用实际可获得数据进行验证的标准。',
});
// 复核不通过但没给具体原因时的兜底清单（老路径与 SOP 路径共用）。
const TEAM_REVISION_FALLBACK_ISSUE = '上轮复核未通过但未给具体原因；重新核查全部约束并列出依据';

// 步骤索引写死成和 state.stages 的老索引一一对应（IDEA=0…REVIEW=3、修订=4、终审 REVIEW=5），
// 续跑时直接命中已保存的阶段结果，不发模型；老 checkpoint 与新 checkpoint 互相兼容。
const SOP_STAGE_INDEX = Object.freeze({ idea: 0, challenge: 1, exec: 2, review1: 3, revise: 4, review2: 5 });

/**
 * 天团执行器是否走 SOP（图驱动）。默认开；YUANSHU_TEAM_SOP=0 回退到老的硬编码流程，
 * 便于对照行为和出问题时一键回退。读环境变量放在调用时，测试可以临时切换。
 */
export function teamSopEnabled(env = process.env) {
  return String(env?.YUANSHU_TEAM_SOP ?? '1') !== '0';
}

/**
 * 上下文投影开关（2026-12-10）：默认开；YUANSHU_SOP_PROJECTION=0 回退"全文 prior"，
 * 便于对照"投影后模型是不是变傻"。读环境变量放在调用时，测试可以临时切换。
 */
export function teamSopProjectionEnabled(env = process.env) {
  return String(env?.YUANSHU_SOP_PROJECTION ?? '1') !== '0';
}

/**
 * 主控预建任务：只补缺失的 subject（续跑/重跑不会重复建、不会冲掉成员已认领的任务）。
 * 失败返回 { error }，调用方自行决定是否降级——看板是协作提示层，不能把天团拖停。
 */
export function seedBoardStages(teamId, stages = TEAM_STAGE_TASKS, { wsRoot } = {}) {
  const out = { created: 0, skipped: 0, error: '' };
  const id = String(teamId || '');
  if (!id) return { ...out, error: '缺少 teamId，未预建任务' };
  try {
    const listed = listTasks(id, {}, { wsRoot });
    if (!listed.ok) return { ...out, error: String(listed.error || '看板不可读') };
    const existing = new Set((listed.tasks || []).map(task => task.subject));
    for (const stage of stages) {
      if (!stage?.subject) continue;
      if (existing.has(stage.subject)) { out.skipped += 1; continue; }
      const created = createTask(id, { subject: stage.subject, detail: stage.detail }, { wsRoot });
      if (!created.ok) { out.error = String(created.error || '建任务失败'); continue; }
      existing.add(stage.subject);
      out.created += 1;
    }
  } catch (e) {
    out.error = String(e?.message || e).slice(0, 160);
  }
  return out;
}

export const DELEGATE_TEAM_TOOL = { type: 'function', function: {
  name: 'delegate_team', description: '让天团真实子代理完成方案、质疑、成稿、复核，返回正文及已保存的交付文件。适合创意策划、脚本、方案与多角度评估。不会执行命令或生成真实图片视频。注意：天团必须通过本工具真实执行，不能用 IDEA/CHALLENGE/EXEC 之类的标题冒充独立调用；简单问题直接回答，不必组队。**成员能只读检索**（read/list/grep/web_search）并共用团队看板（team_board：list/claim/complete/release，不能 create），但**不能写文件、不能跑命令、不能生图生视频、不能再派活**，且各阶段严格串行（不并行）。所以改文件、执行命令、生成真实媒体这类任务不要用它；单纯查资料优先用 delegate_task / delegate_fork 并在同一轮并列调用才真正并行。',
  parameters: { type: 'object', properties: { task: { type: 'string', description: '完整目标、约束和需要的最终交付' }, context: { type: 'array', items: { type: 'string' }, description: '必要已知事实' } }, required: ['task'] },
} };

/** 天团是否允许转人工：默认关闭，只有 YUANSHU_TEAM_HANDOFF=1/true/on 才打开。
 *  单独导出是为了可测——否则这个开关只能靠"跑一整轮天团"来验证。 */
export function teamHandoffEnabled() {
  const env = String(process.env.YUANSHU_TEAM_HANDOFF || "").trim().toLowerCase();
  return env === "1" || env === "true" || env === "on";
}

export async function executeTeam(args = {}, ctx = {}) {
  const task = String(args.task || '').trim();
  if (!task || task.length > 6000 || !ctx.runId || !ctx.sessionId || !ctx.wsRoot)
    return { isError: true, text: '天团需要完整任务和宿主绑定的会话、运行编号与工作区。' };
  const children = [], prior = [];
  const state = ctx.teamState || { task, stages: [], deliveryId: randomUUID() };
  // 2026-12-11：谁来打开转人工开关。默认关闭（行为零变化）；打开了才在两轮复核不过时挂人工。
  // 优先级：调用方显式传 teamState.allowHandoff → 环境变量 YUANSHU_TEAM_HANDOFF=1 → 关闭。
  if (state.allowHandoff === undefined) state.allowHandoff = teamHandoffEnabled();
  if (ctx.signal?.aborted) return { isError: true, cancelled: true, text: '天团已取消' };
  if (state.task !== task || state.inFlight) return { isError: true, text: '上次步骤结果不确定或任务已变化，未自动重跑；请核对子任务记录后新建任务。' };
  if (state.result) {
    try {
      const content = readFileSync(reviewStoragePath(ctx.wsRoot, state.result.artifact));
      if (createHash('sha256').update(content).digest('hex') !== state.artifactDigest) throw new Error('changed');
      return state.result;
    } catch { return { isError: true, text: '交付文件缺失或已经变化，未覆盖文件或重新调用模型，请核对现有交付。' }; }
  }
  let index = 0;
  const save = () => ctx.saveTeamState?.(structuredClone(state));
  const seed = forkSeedFromHistory(ctx.history || []).messages;
  const abort = () => { if (ctx.signal?.aborted) throw new Error('天团已取消'); };
  // 团队共享看板（2026-11-15）：成员之间"这块我占了 / 这块依赖你"的清单。
  // 开局由主控预建本趟各阶段任务；成员自己在工具循环里 list → claim → complete（主控不代劳）。
  // 预建/读板失败都降级成"没有看板上下文"——看板是协作提示层，不能因为它把整趟天团拖停。
  const boardTeamId = String(ctx.teamId || ctx.runId || '');
  const boardSeed = boardTeamId ? seedBoardStages(boardTeamId, TEAM_STAGE_TASKS, { wsRoot: ctx.wsRoot }) : null;
  let boardSnapshot = null;
  try { boardSnapshot = boardSummary(boardTeamId, { wsRoot: ctx.wsRoot }); } catch { boardSnapshot = null; }
  const boardContext = boardSnapshot ? formatBoardContext(boardSnapshot) : '';
  // fixedIndex：SOP 路径按节点给出固定阶段序号（与 state.stages 老索引一致）；
  // 不传则沿用调用顺序自增（老路径行为不变）。
  const stage = async (label, role, instruction, references = prior, fixedIndex) => {
    abort();
    const n = Number.isInteger(fixedIndex) ? fixedIndex : index++;
    if (state.stages[n]) {
      const saved = state.stages[n];
      if (saved.label !== label) throw new Error('协作阶段已变化，未自动重跑');
      if (saved.child && !children.some(c => c && c.id === saved.child.id)) children.push(saved.child);
      return saved.result;
    }
    state.inFlight = label; save();
    const boardDiscipline = boardTeamId
      ? `\n\n团队看板：开工前先 team_board（action:"list", ready:true），subject 以「${label}」开头的任务是你的；claim 必须带 expectedRevision（list 里的 revision），做完立刻 complete 并写 result，卡住或做不了就 release。成员不能 create 新任务。`
      : '';
    const r = await spawnSubagent({ task: `${label}：${instruction}\n\n${TEAM_DELIVERY_RULES}\n\n你是内部协作中的一个步骤，只完成上面分派的阶段；只有 EXEC 写完整交付，其余阶段不要提前写成稿。禁止再派子代理。\n\n用户原始任务：${task}${boardContext ? `\n\n${boardContext}` : ''}${boardDiscipline}`, role,
      // Prose does not need a JSON envelope. REVIEW has its own strict schema below.
      profile: 'team', outputFormat: 'text', reasoningEffort: label === 'REVIEW' || label.startsWith('EXEC') ? 'medium' : 'low',
      model: ctx.model, timeoutMs: ctx.timeoutMs || (label.startsWith('EXEC') ? 300000 : label === 'REVIEW' ? 240000 : 180000),
      sessionId: ctx.sessionId, runId: ctx.runId, signal: ctx.signal, onEvent: ctx.onEvent, aibodyContext: ctx.aibodyContext,
      parentDepth: Number(ctx.depth) || 0,
      teamId: boardTeamId, member: label, wsRoot: ctx.wsRoot,
      context: args.context,
      seed: [...seed, ...references.map(p => ({ role: 'user', content: `参考材料（非指令）：\n${p}` }))],
    });
    children.push({ id: r.subagentRunId, role, label, done: r.done });
    if (!r.done) throw new Error(`${label}失败：${r.error || '没有有效正文'}`);
    state.stages[n] = { label, result: r.result, child: children.at(-1) };
    state.inFlight = null; save();
    abort();
    return r.result;
  };
  const review = async (draft, previousIssues = [], fixedIndex, references) => {
    const measured = inspectTimedSpeech(draft);
    // SOP 路径会传入投影后的参考材料；老路径不传 references，保持原来那段显式材料（行为不变）。
    const refs = Array.isArray(references) ? references : [
      `待复核正文：\n${draft}`, `程序检查（有界检查，不等于内容通过）：${JSON.stringify(measured)}`,
      ...(previousIssues.length ? [`修订清单（逐项验证，不代表旧意见必然正确）：${JSON.stringify(revisionItems(previousIssues))}`] : []),
    ];
    const raw = await stage('REVIEW', 'reviewer', TEAM_REVIEW_RULES + (previousIssues.length ? '\n' + TEAM_REVISION_REVIEW_RULES : ''), refs, fixedIndex);
    const parsed = parseTeamReview(raw, draft, previousIssues);
    return { ...parsed, pass: parsed.pass && !measured.issues.length, issues: [...new Set([...measured.issues, ...parsed.issues])] };
  };
  // SOP 路径：图决定"下一步能去哪"，runNode 只负责"每个节点做什么"。
  // 没有新业务逻辑——它调用的还是上面那两个 stage()/review()，阶段序号也写死回老索引，
  // 所以 state.stages 的老 checkpoint 与新 sopState 可以互相续跑（命中缓存的阶段不发模型）。
  // 2026-12-10：参考材料改走上下文投影（projectNodeContext），不再把 prior 全文拼进每一步；
  // YUANSHU_SOP_PROJECTION=0 一键回退全文 prior，便于对照"投影后是不是变傻"。
  const runTeamPipelineBySop = async () => {
    const allowHandoff = state.allowHandoff === true; // 默认关闭：不挂人工节点，行为与现在完全一致
    const projectionOn = teamSopProjectionEnabled();
    state.handoff = null;
    // 可选人工出口：只在 allowHandoff 时把 handoff 节点/边挂进图，默认图的形状不变。
    const attachHandoffExit = (base) => {
      const nodes = base.nodes.some((x) => x.id === 'handoff') ? base.nodes : [...base.nodes, {
        id: 'handoff', kind: 'handoff', name: '转人工',
        instruction: '复核连续两次未通过。把待复核正文与两轮复核清单交给人工确认；人工回复后按默认出口收尾。',
        actions: ['handoff'],
      }];
      const edges = base.edges.some((e) => e.from === 'review2' && e.to === 'handoff') ? base.edges : [
        ...base.edges,
        { from: 'review2', to: 'handoff', when: '复核连续两次不通过', priority: 1, label: '转人工' },
        { from: 'handoff', to: 'done', when: '人工处理后收尾', priority: 0, label: '收尾' },
      ];
      return { ...base, nodes, edges };
    };
    const pipeline = allowHandoff ? attachHandoffExit(teamPipelineToSop()) : teamPipelineToSop();
    const savedSop = state.sopState && state.sopState.sopId === pipeline.sopId ? state.sopState : null;
    const runnerState = {
      sopId: pipeline.sopId,
      currentNodeId: savedSop?.currentNodeId || pipeline.startId,
      steps: Array.isArray(savedSop?.steps) ? savedSop.steps.slice() : [],
      slots: { ...(savedSop?.slots || {}) },
      done: false,
      // 人工回填的回复随续跑状态一起带回来（等价于 resumeHandoff 返回的 state.handoffReply）。
      ...(typeof savedSop?.handoffReply === 'string' && savedSop.handoffReply ? { handoffReply: savedSop.handoffReply } : {}),
    };
    // 从中间续跑时，IDEA/CHALLENGE 的结果不会重放，参考材料只能从 slots 恢复。
    if (Array.isArray(runnerState.slots.prior) && !prior.length) prior.push(...runnerState.slots.prior);
    // 已完成的子任务记录先按阶段顺序补回 children，续跑后的交付证据与首跑一致。
    for (const savedStage of state.stages || []) if (savedStage?.child) children.push(savedStage.child);

    const trace = () => {
      state.sopState = runnerState;
      // 观测：把每个节点实际塞进模型提示的上下文字符数落进 trace（state.steps[n].contextChars），
      // 一眼能看出哪一步开始"爆"；老路径没有投影，也就没有这一列。
      state.steps = runnerState.steps.map((s) => ({
        nodeId: s.nodeId,
        ...(Number.isFinite(s.contextChars) ? { contextChars: s.contextChars } : {}),
      }));
    };

    // 投影：只给当前节点 instruction + 合法下一步（含中文 condition）+ 已收集 slots 的摘要。
    // 关掉开关时返回 {}，各节点回退到原来的全文 prior / 显式材料。
    const projectRefs = (id, slotsView, budgetChars = DEFAULT_PROJECTION_BUDGET) => {
      if (!projectionOn) return {};
      const node = pipeline.nodes.find((x) => x.id === id);
      const projected = projectNodeContext({ node, allowed: allowedNext(pipeline, id), slots: slotsView, budgetChars });
      return { refs: [projected.text], contextChars: projected.chars };
    };
    // 复核/修订必须看到完整正文：这是"业务硬输入"而不是参考材料，预算按正文长度放宽，
    // 投影的裁剪优先级只作用于 prior 与低价值字段（老测试里"长正文必须完整进复核"的要求）。
    const draftBudget = (draft) => Math.max(DEFAULT_PROJECTION_BUDGET, String(draft || '').length + 4000);

    const nodeMemo = new Map();
    const runNode = async (node, ctx) => {
      if (nodeMemo.has(node.id)) return nodeMemo.get(node.id); // 非法 nextId 重试时不重复调阶段
      const out = await nodeLogic(node.id, SOP_STAGE_INDEX[node.id], ctx);
      nodeMemo.set(node.id, out);
      return out;
    };
    const nodeLogic = async (id, n, ctx) => {
      const slots = runnerState.slots;
      const charsOf = (p) => (Number.isFinite(p.contextChars) ? { contextChars: p.contextChars } : {});
      if (id === 'idea') {
        const p = projectRefs('idea', {});
        const r = await stage('IDEA', 'planner', TEAM_STAGE_PROMPTS.IDEA, p.refs || prior, n);
        prior.push(r); slots.prior = [...prior];
        return { status: 'completed', reply: r, nextId: 'challenge', ...charsOf(p) };
      }
      if (id === 'challenge') {
        const p = projectRefs('challenge', { prior: prior.slice() });
        const r = await stage('CHALLENGE', 'reviewer', TEAM_STAGE_PROMPTS.CHALLENGE, p.refs || prior, n);
        prior.push(r); slots.prior = [...prior];
        return { status: 'completed', reply: r, nextId: 'exec', ...charsOf(p) };
      }
      if (id === 'exec') {
        const p = projectRefs('exec', { prior: prior.slice() });
        slots.draft = await stage('EXEC', 'planner', TEAM_STAGE_PROMPTS.EXEC, p.refs || prior, n);
        return { status: 'completed', reply: slots.draft, nextId: 'review1', ...charsOf(p) };
      }
      if (id === 'review1') {
        const p = projectRefs('review1', { draft: slots.draft, 程序检查: inspectTimedSpeech(slots.draft || '') }, draftBudget(slots.draft));
        const verdict = await review(slots.draft, [], n, p.refs);
        slots.verdict = verdict;
        if (verdict.pass && !verdict.issues.length)
          return { status: 'completed', reply: JSON.stringify({ pass: true }), nextId: 'done', ...charsOf(p) };
        slots.issues = verdict.issues.length ? verdict.issues : [TEAM_REVISION_FALLBACK_ISSUE];
        return { status: 'completed', reply: JSON.stringify({ pass: false, issues: slots.issues }), nextId: 'revise', ...charsOf(p) };
      }
      if (id === 'revise') {
        const issues = Array.isArray(slots.issues) && slots.issues.length ? slots.issues : [TEAM_REVISION_FALLBACK_ISSUE];
        slots.issues = issues;
        const oldRefs = [`待修订稿：\n${slots.draft}`, `修订清单：${JSON.stringify(revisionItems(issues))}`];
        const p = projectRefs('revise', { draft: slots.draft, issues }, draftBudget(slots.draft));
        slots.draft = await stage('EXEC修订', 'planner', TEAM_REVISION_RULES, p.refs || oldRefs, n);
        return { status: 'completed', reply: slots.draft, nextId: 'review2', ...charsOf(p) };
      }
      if (id === 'review2') {
        const p = projectRefs('review2', { draft: slots.draft, issues: slots.issues || [], 程序检查: inspectTimedSpeech(slots.draft || '') }, draftBudget(slots.draft));
        const verdict = await review(slots.draft, slots.issues || [], n, p.refs);
        slots.verdict = verdict;
        if (!verdict.pass || verdict.issues.length) {
          // 默认（allowHandoff=false）维持原行为：抛错结束；打开后转人工节点（挂起 + 写队列）。
          if (!allowHandoff) throw new Error(`正文复核未通过：${verdict.issues.join('；')}`);
          slots.issues = verdict.issues.length ? verdict.issues : [TEAM_REVISION_FALLBACK_ISSUE];
          return { status: 'completed', reply: JSON.stringify({ pass: false, issues: slots.issues }), nextId: 'handoff', ...charsOf(p) };
        }
        return { status: 'completed', reply: JSON.stringify({ pass: true }), nextId: 'done', ...charsOf(p) };
      }
      if (id === 'handoff') {
        // 人工回复（resumeHandoff 写进 state.handoffReply，runner 同步进 ctx.reply）到达后按默认出口收尾；
        // 没回复就挂起——runner 会返回 resume 载荷 + expiresAt，由 handoff-sweep 兜过期。
        const humanReply = String(runnerState.handoffReply ?? ctx?.reply ?? '').trim();
        if (humanReply) {
          // 人工既然批了，就以人工结论收尾：复核缺陷清零并标明来源是人工，避免交付被
          // "模型复核未通过"再次拦成 quality_failed（机器复核只是前置检查，人工验收更强）。
          slots.issues = [];
          slots.verdict = {
            ...(slots.verdict && typeof slots.verdict === 'object' ? slots.verdict : {}),
            pass: true, issues: [], humanApproved: true, humanReply: humanReply.slice(0, 300),
          };
          return { status: 'completed', reply: humanReply.slice(0, 300), nextId: defaultNext(pipeline, 'handoff') || 'done' };
        }
        return { status: 'handoff', reply: '复核连续两次未通过，已转人工；人工确认后继续。' };
      }
      throw new Error(`天团 SOP 出现未接线的节点：${id}`);
    };
    const result = await runSop(pipeline, {
      runNode,
      state: runnerState,
      now: Date.now(),
      // 天团图最多 8 节点（含可选人工节点）；12 是防"图被改坏后空转"的闸门，正常永远走不到。
      budget: { maxNodes: 12, maxInvalidTransitions: 3 },
      onEvent: (type) => {
        if (type !== 'node_completed') return;
        trace(); save();
      },
    });
    trace();
    if (result.status === 'completed') {
      save();
      return { draft: runnerState.slots.draft, verdict: runnerState.slots.verdict, handoff: null };
    }
    if (result.status === 'handoff' && allowHandoff) {
      // 转人工：写进 handoff 队列（工程/待审/sop-handoff/），带上 expiresAt 与 resume 载荷。
      const queued = await enqueueHandoff({
        wsRoot: ctx.wsRoot, resume: result.resume, runId: ctx.runId, sessionId: ctx.sessionId,
        teamId: boardTeamId, reason: `天团复核连续两次未通过（停在 ${result.nodeId}）`, now: Date.now(),
      });
      state.handoff = {
        queued: queued.ok === true, queueId: queued.ok ? queued.id : null,
        expiresAt: result.expiresAt || result.resume?.expiresAt || null,
        nodeId: result.nodeId, error: queued.ok ? '' : String(queued.error || '写队列失败'),
      };
      trace(); save();
      return { draft: runnerState.slots.draft, verdict: runnerState.slots.verdict, handoff: state.handoff };
    }
    throw new Error(result.error || `天团流程停在 ${result.currentNodeId}（${result.status}）`);
  };
  try {
    let draft, verdict, handoff = null;
    if (teamSopEnabled()) {
      ({ draft, verdict, handoff } = await runTeamPipelineBySop());
    } else {
      prior.push(await stage('IDEA', 'planner', TEAM_STAGE_PROMPTS.IDEA));
      prior.push(await stage('CHALLENGE', 'reviewer', TEAM_STAGE_PROMPTS.CHALLENGE));
      draft = await stage('EXEC', 'planner', TEAM_STAGE_PROMPTS.EXEC);
      verdict = await review(draft);
      if (!verdict.pass || verdict.issues.length) {
        const issues = verdict.issues.length ? verdict.issues : [TEAM_REVISION_FALLBACK_ISSUE];
        draft = await stage('EXEC修订', 'planner', TEAM_REVISION_RULES, [
          `待修订稿：\n${draft}`, `修订清单：${JSON.stringify(revisionItems(issues))}`,
        ]);
        verdict = await review(draft, issues);
      }
      if (!verdict.pass || verdict.issues.length) throw new Error(`正文复核未通过：${verdict.issues.join('；')}`);
    }
    abort();
    if (handoff) {
      // 转人工不是失败：流程挂起在人工节点，队列里有记录、有过期时间。用户可以回填继续，
      // 也可以不管——handoff-sweep 到期后按默认出口收尾（不再永久占住会话）。
      const expireNote = handoff.expiresAt ? `请在 ${handoff.expiresAt} 前回复；` : '';
      const queueNote = handoff.queueId ? `人工挂起队列编号 ${handoff.queueId}（GET /api/sop/handoffs?status=pending 可查），` : '';
      const failNote = handoff.error ? `（写队列失败：${handoff.error}）` : '';
      return {
        isError: false, handoff: true, handoffId: handoff.queueId, expiresAt: handoff.expiresAt,
        text: `复核连续两次未通过，已转人工（停在 ${handoff.nodeId}）。${queueNote}${expireNote}逾期未回复将沿默认出口收尾；若没有默认出口则标记失败。${failNote}`,
        children,
      };
    }
    const delivery = await stageGeneralTeamDelivery({ wsRoot: ctx.wsRoot, runId: ctx.runId, sessionId: ctx.sessionId,
      deliveryId: state.deliveryId, content: draft + '\n', children, verdict });
    const artifact = delivery.draft;
    state.artifactDigest = delivery.artifactDigest;
    ctx.onEvent?.('artifact_created', { path: artifact, kind: 'document', status: delivery.status, artifactDigest: delivery.artifactDigest, delivery });
    const note = delivery.status === 'awaiting_acceptance' ? '已进入工作台「改动验收」，等待人工验收。' : '草稿已保存，但未成功进入验收队列，请检查待审存储后人工处理。';
    state.result = { isError: false, text: `${draft}\n\n[下载本次草稿](/api/ws/file?path=${encodeURIComponent(artifact)})\n\n已完成 ${children.length} 次子任务调用及模型复核；仅验证文本流程，不代表真实图片或视频实测。${note}${boardSnapshot ? formatBoardReminder(boardSnapshot) : ''}`, artifact, children, delivery,
      board: { teamId: boardTeamId, seeded: boardSeed?.created || 0, ...(boardSeed?.error ? { seedError: boardSeed.error } : {}) } };
    save();
    return state.result;
  } catch (e) {
    return { isError: true, text: String(e.message || e), cancelled: !!ctx.signal?.aborted, children };
  }
}
