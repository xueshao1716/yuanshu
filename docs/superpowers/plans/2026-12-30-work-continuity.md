# 元枢工作连续性 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** 交付、交接、早晚报共用当天有证据的事项，不再将内部状态当微信已读。

**Architecture:** 本地不可变事件 + 只读日视图，自动跟进按输入指纹串行同步。早晚报直接重算同一视图，不依赖上次刷新或旧提示词。

**Tech Stack:** Node ESM、node:test、临时目录、Git 独立工作树。

---

### 1. 独立工作事件
- [x] tests/unit/work-ledger.test.mjs：临时 root，写重复部署和候选包，断言 `assert.equal(readWorkLedger(root,{day,now}).items.length,2)`。运行 `node --test tests/unit/work-ledger.test.mjs` 先失败。
- [x] engine/work-ledger.mjs、scripts/record-work.mjs：`recordWork(root,event)` 校验、去敏、原子按 id/eventId 登记；`readWorkLedger(root,{day,now})` 合并历史成功通报，返回 items、warnings。用同一命令验证重复、跨日、损坏和降级，再提交。
### 2. 统一日视图和消息状态
- [x] tests/unit/work-continuity.test.mjs 先复现 `assert.doesNotMatch(text,/没人看/)` 和审计不变时新通报漏记，运行 `node --test tests/unit/work-continuity.test.mjs`。
- [x] engine/work-day.mjs 汇总 ledger、tasks、待汇报及失败；engine/proactive-manager.mjs 使用 `if (r.ackedAt || r.acked === true) continue`，说明内部未汇报。复跑到绿。
### 3. 持久化和健康检查
- [x] tests/unit/work-continuity.test.mjs 测试 `assert.equal(fs.readFileSync(archive,'utf8'),manual)`、标记损坏、15 分钟告警恢复、并发及跨日。运行 `node --test tests/unit/work-continuity.test.mjs tests/unit/daily-followup.test.mjs`。
- [x] engine/daily-followup.mjs、engine/work-handoff.mjs 和 server.mjs：按工作区串行、独立备份、原子替换、输入指纹最后落账。健康检查不依赖生成回调，接入待处理。复跑到绿后提交。
### 4. 早晚报贯通
- [x] tests/unit/work-brief.test.mjs 复现 `assert.match(result,/部署/)`、旧提示、漏报、次日早报、快照。运行 `node --test tests/unit/work-brief.test.mjs`。
- [x] engine/work-brief.mjs、engine/time-task-run.mjs、engine/morning-brief.mjs、server.mjs：注入只读事实，遗漏或冲突时保守回退，保持发送次数。复跑并提交。
### 5. 发布门槛
- [x] AGENTS.md 和 docs/升级与发布规范.md 加入登记示例、隔离用例和升级检查；按规范迭代版本。各提交均先 `git diff --cached --check` 和 `node scripts/check-secrets.mjs --staged`。
- [ ] `node scripts/release-integrity.mjs`、`npm run verify`，记录失败、跳过和待办。源码推送、部署及分发不混为同一步。
