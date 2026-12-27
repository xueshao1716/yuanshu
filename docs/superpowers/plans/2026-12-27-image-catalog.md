# 元枢出图目录失配修复 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 修复已确认的后台出图方案中失效模型仍被派发、动态缺少失败原因的问题。

**Architecture:** 复用 discoverCustomModels 对目录来源的通用绘图模型做同账号只读检查。仅自动选择且确定未发出时跳过已消失的候选；指定型号不换。保留原有手填和专用协议，动态只用受控文案。

**Tech Stack:** Node.js、SQLite、node:test、本地 HTTP 夹具。

---

### 1 派发前检查

- [x] 在 tests/unit/image-catalog.test.mjs 用临时 HTTP 服务记录 GET/POST，目录缺失时断言 `assert.equal(posts.length,0)`；空目录、超时、并发、手填、恢复也要覆盖。执行 `node --test tests/unit/image-catalog.test.mjs`，确认旧版误发 POST。
- [x] engine/media/api.mjs 在通用绘图 POST 前调用 engine/media/image-catalog.mjs 的 `await checkImageCatalog({provider,modelId,model,baseUrl,key})`；目录不可查和明确缺失分开。engine/media/routing.mjs 仅为明确缺失增加可跳过条件。engine/media/image-batches.mjs、engine/media/image-queue.mjs 记录自动候选和实际选中型号，原请求重放不新购。
- [x] 重跑同一命令，确认目录失配无生成请求、并发查询合并、指定不换与自动跳过。检查 diff 后提交。

### 2 动态错误

- [x] 在 tests/unit/image-batches.test.mjs 模拟 HTTP 502，断言 `assert.match(events[0].body,/上游服务异常.*502/)`，运行 `node --test tests/unit/image-batches.test.mjs` 确认原文案失败。
- [x] engine/media/observations.mjs 复用状态分类，engine/media/image-queue.mjs 区分未发送、被拒和结果不明；不透传原始错误。检查旧任务、取消和错误脱敏。
- [x] 重跑单测与 scripts/verification-runner.mjs 隔离全量测试、类型和构建。复核 diff，提交修复。已获准的 Agnes 单张和并发各只提交一次，回放动态不重发。

### 验收记录

- 隔离全量五组：6529 通过，0 失败，2 跳过，3 待办；其中定向回归 47 项通过。类型、隔离构建、Impeccable 和 1280/390 出图页面回归通过。
- 本机 HTTP 夹具：三张并发，失效目录与可用目录各查一次，只向可用通道发三次模拟请求；原编号重放仍为同一批次。已发送或恢复的批次固定实际型号，不自动改选。
- 运行版 Agnes 实测 1/1、3/3 均完成。新增拦截逻辑仅在隔离环境验收，未追加付费请求。
