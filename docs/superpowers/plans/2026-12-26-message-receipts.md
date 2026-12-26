# Reliable chat delivery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 一次普通发送或续办，在丢响应后能查回原结果，不因重试再次执行。

**Architecture:** 为新请求保留 msg1- 编号空间，Run API 在控制分流前登记；客户端先提交 IndexedDB 事务，后发创建请求。查询只读，复用现有 Run SSE。
**Tech Stack:** Node.js、文件原子写、React、IndexedDB、node:test。

---

### 1. 服务端回执
- [ ] 在 tests/unit/message-receipts.test.mjs 中用临时 RunStore 跑 `assert.equal((await api.receipt(null,body,req)).body.runId,created.runId)`；用同号不同附件、撤权、并发控制证明边界。运行 `node --test tests/unit/message-receipts.test.mjs` 应先失败。
- [ ] 新建 engine/message-receipts.mjs，由 engine/run-store.mjs 提供目录，engine/run-manager.mjs 注入当前身份与工作区。engine/run-api.mjs 用 `manager.receipts.submit(body,context,dispatch)` 包住原创建、控制路径；server.mjs 的 POST /api/runs/receipt 仅调 lookup。独占写入、校验摘要，明确忙时释放登记，结果不明保留。
- [ ] 重跑加 tests/unit/run-continuity-api.test.mjs 和 tests/unit/run-api.test.mjs，全部通过再提交。

### 2. 客户端发送与恢复
- [ ] tests/unit/message-outbox.test.mjs 先断言 `assert.equal(creates,1)` 和附件原件相等，覆盖掉线重开、查询失败、明确拒绝、落盘失败、换身份、并发。
- [ ] frontend/src/lib/message-outbox.ts 和 message-storage.ts 按会话保存原件，只有 prepared/rejected 能进入 pending；所有 pending 走 `RunsApi.receipt(body)`。frontend/src/api.ts 避免创建时网络层重投。
- [ ] frontend/src/components/chat/ChatArea.tsx 接入原件和确认状态，恢复后连接原 run 或显示控制摘要；SendBox.tsx 保留落盘失败的输入。补充 tests/unit/chat-session-races.test.mjs、手机直连和界面契约测试。
- [ ] 运行 `node --test tests/unit/message-*.test.mjs tests/unit/chat-session-races.test.mjs`，确认零失败，审查差异再提交。

### 3. 验收
- [ ] E 盘临时目录运行 `npm run verify`，检查全量测试、类型、隔离构建、前端 detect。记录未覆盖项，保留功能分支。
