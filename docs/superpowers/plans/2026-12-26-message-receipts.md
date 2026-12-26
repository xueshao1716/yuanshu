# Reliable chat delivery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 一次普通发送或续办，在丢响应后能查回原结果，不因重试再次执行。

**Architecture:** 为新请求保留 msg1- 编号空间，Run API 在控制分流前登记；客户端先提交 IndexedDB 事务，后发创建请求。查询只读，复用现有 Run SSE。
**Tech Stack:** Node.js、文件原子写、React、IndexedDB、node:test。

---

### 1. 服务端回执
- [x] 在 tests/unit/message-receipts.test.mjs 中用临时 RunStore 跑 `assert.equal((await api.receipt(null,body,req)).body.runId,created.runId)`；用同号不同附件、撤权、并发控制证明边界。运行 `node --test tests/unit/message-receipts.test.mjs` 应先失败。
- [x] 新建 engine/message-receipts.mjs，由 engine/run-store.mjs 提供目录，engine/run-manager.mjs 注入当前身份与工作区。engine/run-api.mjs 用 `manager.receipts.submit(body,context,dispatch)` 包住原创建、控制路径；server.mjs 的 POST /api/runs/receipt 仅调 lookup。独占写入、校验摘要，明确忙时释放登记，结果不明保留。
- [x] 重跑加 tests/unit/run-continuity-api.test.mjs 和 tests/unit/run-api.test.mjs，全部通过再提交。

### 2. 客户端发送与恢复
- [x] tests/unit/message-outbox.test.mjs 先断言 `assert.equal(creates,1)` 和附件原件相等，覆盖掉线重开、查询失败、明确拒绝、落盘失败、换身份、并发。
- [x] frontend/src/lib/message-outbox.ts 和 message-storage.ts 按会话保存原件，只有 prepared/rejected 能进入 pending；所有 pending 走 `RunsApi.receipt(body)`。frontend/src/api.ts 避免创建时网络层重投。
- [x] frontend/src/components/chat/ChatArea.tsx 接入原件和确认状态，恢复后连接原 run 或显示控制摘要；SendBox.tsx 保留落盘失败的输入。补充 tests/unit/chat-session-races.test.mjs、手机直连和界面契约测试。
- [x] 运行 `node --test tests/unit/message-*.test.mjs tests/unit/chat-session-races.test.mjs`，确认零失败，审查差异再提交。

### 3. 验收
- [x] E 盘临时目录运行 `npm run verify`，检查全量测试、类型、隔离构建、前端 detect。记录未覆盖项，保留功能分支。

### 验收记录（2026-12-26，代码 215d273a2）

- 60 项专项测试通过。隔离执行 `npm run verify`：6465 项，6460 通过，0 失败，2 跳过，3 待办；类型检查、非线上构建通过。Impeccable detect 检查 7 个改动的前端源文件，无报告项。
- Edge 离线验收：`YUANSHU_BROWSER=msedge` 下运行 `node scripts/verify-message-delivery.mjs`，并发投递、手机直连丢响应、刷新后恢复、原附件和分区清理通过。另用临时夹具接到真实 Run API，丢弃首次响应和第一次查询结果，重建任务管理器后核对到同一运行，模拟执行器仅被调用一次。
- 另测 360 / 1280 像素宽度：核对与重试按钮高度 44 像素、间隔 8 像素，按钮下边缘和键盘操作独立。未做安卓真机、真实网络切换或线上升级验收。
- 仅限本机同一登录环境里的普通聊天与续办。回执不明时仍需人工核对，不能当作未发送。未部署，未改四端安装包。
