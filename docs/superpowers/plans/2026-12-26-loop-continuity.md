# 元枢任务续办 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在同一原始运行内找回进度并安全接续。
**Architecture:** 以运行记录为唯一状态源。服务端先匹配再校验、入队；模型只在下一轮请求边界换路。设计见 ../specs/2026-12-26-loop-continuity-design.md。
**Tech Stack:** Node.js、node:test、React TypeScript、PowerShell。仅使用 E 盘隔离分支，TEMP 和 TMP 均指向 E:/YuanshuLocal/LoopValidationTmp。

---

### Task 1: 任务目录和指令

范围：engine/run-continuity.mjs。只读元数据；同主体、工作区和名称过滤在分页前；普通任务按编号定位。对 26 条、同名、否定、相对日期、待真机记录和跨主体做断言。

- [ ] 在 tests/unit/run-continuity.test.mjs 写回归用例，核心断言：
```js
assert.equal(parseControl("继续昨天的四端打包").name, "四端打包")
```
- [ ] 跑 `node --test tests/unit/run-continuity.test.mjs`，先观察缺失行为导致断言失败。
- [ ] 按上述范围实现，核心边界：
```js
const page = matches.slice((number - 1) * 20, number * 20)
```
- [ ] 重跑 `node --test tests/unit/run-continuity.test.mjs`，要求零失败。
- [ ] `git add -- engine/run-continuity.mjs tests/unit/run-continuity.test.mjs`，审阅暂存差异后 `git commit -m "feat: 任务目录和指令"`。

### Task 2: 原任务接续及聊天回显

范围：engine/run-manager.mjs engine/run-store.mjs engine/run-api.mjs engine/run-recovery.mjs server.mjs frontend/src/api.ts frontend/src/components/chat/ChatArea.tsx。创建时从 Bearer 校验主体；命令先于新建处理。复用恢复的快照、回执和范围检查，分别核对主体、忙、取消、审批和版本。重复请求不得增加 attempt。响应只在当前页面显示摘要，不串流原会话。

- [ ] 在 tests/unit/run-continuity-api.test.mjs 写回归用例，核心断言：
```js
assert.equal(manager.get(id).checkpoint.attempt, 1)
```
- [ ] 跑 `node --test tests/unit/run-continuity-api.test.mjs`，先观察缺失行为导致断言失败。
- [ ] 按上述范围实现，核心边界：
```js
const queued = manager.resume(run.id, { ...context, expectedAttempt: run.checkpoint.attempt })
```
- [ ] 重跑 `node --test tests/unit/run-continuity-api.test.mjs`，要求零失败。
- [ ] `git add -- engine/run-manager.mjs engine/run-store.mjs engine/run-api.mjs engine/run-recovery.mjs server.mjs frontend/src/api.ts frontend/src/components/chat/ChatArea.tsx tests/unit/run-continuity-api.test.mjs`，审阅暂存差异后 `git commit -m "feat: 原任务接续及聊天回显"`。

### Task 3: 工具完成后单次请求重试

范围：engine/model/round-retry.mjs engine/unified-chat.mjs engine/run-manager.mjs engine/run-recovery.mjs。在已配对工具结果后的 HTTP 发出点接管重试，持久记录轮号、摘要、次数和通道。仅同一授权端点兼容模型，限流换模型，网络退避；拒绝、已输出、锁定、停止、超额、无回执不重放。禁用嵌套重试及对冲。

- [ ] 在 tests/unit/round-retry.test.mjs 写回归用例，核心断言：
```js
assert.deepEqual(calls, ["a", "b"])
```
- [ ] 跑 `node --test tests/unit/round-retry.test.mjs`，先观察缺失行为导致断言失败。
- [ ] 按上述范围实现，核心边界：
```js
const delay = attempt === 1 ? 1000 : 3000
```
- [ ] 重跑 `node --test tests/unit/round-retry.test.mjs`，要求零失败。
- [ ] `git add -- engine/model/round-retry.mjs engine/unified-chat.mjs engine/run-manager.mjs engine/run-recovery.mjs tests/unit/round-retry.test.mjs`，审阅暂存差异后 `git commit -m "feat: 工具完成后单次请求重试"`。

### 验收

- [ ] `npm run verify`，要求隔离全测零失败、类型与非线上构建成功。对变更前端文件跑 Impeccable detect。
- [ ] `git diff --check 3a4c484ab HEAD`；复核旧任务、权限和验收规则，保留本地分支，不发布。
