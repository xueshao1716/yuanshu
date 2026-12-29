# 小语对话与晚报可靠性 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 问候能解释、聊天不夹带修复账；晚报按外发证据补投一次。

**Architecture:** 两组独立提交。复用作息统计、主动台账和现有提示入口；晚报以调度历史为准，保存尝试后走受限的通知渠道，复用原正文，不调用生成器。

**Tech Stack:** Node.js ESM、node:test、临时目录、模拟通知。

---

### 1. 问候与专注
- [x] 新建 tests/unit/companion-evidence.test.mjs；断言相同时段不同随机数结果相同、同次离开不重复、窗外静默、来源不可冒认、承诺与修复分开。
```js
assert.equal(first.textId, second.textId)
assert.equal(repeat.reason, 'same_absence')
assert.doesNotMatch(chat, /系统判定/)
```
- [x] 隔离环境运行 node --test tests/unit/companion-evidence.test.mjs，确认旧策略失败。
- [x] engine/proactive-policy.mjs、engine/companion-nudge.mjs 和 engine/proactive-journal.mjs 按时段和间隔选新版本，作息用 readActivityRhythm，保留旧编号含义。engine/self-model.mjs 修正统计和情绪描述。engine/unified-chat.mjs 与 server.mjs 共用本人来源核对和个人承诺过滤。
```js
if (!force && rhythm?.nowInWindow === false) return { ok:false, reason:'outside_window' }
pendingPromiseText(cwd, { now, includeFixes:false })
```
- [x] 复跑新增用例与 companion-nudge、proactive-policy、self-model、promises 单测，预期零失败；git diff --cached --check 后 git commit -m "fix: 让问候可核对，分离系统修复与个人承诺"。

### 2. 晚报补投
- [x] 新建 tests/unit/evening-recovery.test.mjs 并修订 tests/unit/reliability-244-13.test.mjs 的旧约定：模拟全部失败、部分成功、未知、跨日、暂停、截断、重复与重启。
```js
assert.deepEqual(sent.map(x => x.body), [original])
assert.equal(abCompare(before, after, { task:'晚报补发兜底' }).verdict, 'no_worse')
```
- [x] 隔离运行 node --test tests/unit/evening-recovery.test.mjs，预期原逻辑重新执行或误判慢跑。
- [x] engine/time-engine.mjs 与 engine/evening-recovery.mjs 按任务、当地日期、原 queueId 决策，先持久化占位再核验，未知静默；server.mjs、engine/notifier.mjs 限原渠道。engine/harness-probe.mjs 仅目标任务用中位数，保留失败率与尾部数据。
```js
const metric = task === '晚报补发兜底' ? 'medianMs' : 'avgMs'
if (channels.includes('sent')) return 'sent'
```
- [x] 复跑新增用例及 time-engine、reliability-244-13、harness-probe、notifier 测试，预期零失败。git diff --cached --check 后 git commit -m "fix: 按晚报回执补投并隔离单次慢跑"。
- [x] 检查 scripts/verify-workbench.mjs，在临时用户目录中运行 node scripts/verify-workbench.mjs。记录通过数、失败原因与运行区未部署状态。

### 2026-12-29 隔离验收记录

- 本地分支 fix/companion-evidence-1229，基线 f57baaef0；实现提交 32cfb7729、609683523、3fa83c70f。
- 针对性测试 207/207 通过。模拟渠道联测：一次生成，首次明确拒绝，并发检查后仅再投一次，原文一致，两次回执独立留存。
- verify-workbench：6621 项，6616 通过，0 失败，2 跳过，3 TODO；类型检查和临时目录构建通过。验收指纹与源文件匹配。
- 未修改前端。独立的全前端 Impeccable detect 报告既有 1 条警告和 53 条建议（退出码 2）。
- 仅本地开发与模拟验证，未调用真实渠道，未部署、重启、补发历史消息或修改真实台账。
