# 元枢后台出图 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 按 ../specs/2026-12-27-image-wait-design.md，让出图不阻塞普通聊天，跨端查询同一批成品。

**Architecture:** 复用宿主媒体调用、作品落盘和动态中心。SQLite 按工作台记录批次，派发前写入状态；客户端只读快照、显式提交或取消，不重放有副作用的请求。

**Tech Stack:** Node.js、SQLite、React、TypeScript、CSS、node:test。

---

### 1 服务端状态机

- [ ] 在 tests/unit/image-queue.test.mjs 写入 `assert.equal(calls.length, 3)`、`assert.equal(q.get(id).items[0].state, 'unknown')`，覆盖四槽乱序、重复冲突、排队/运行停止、重启、迟到与通知异常。
- [ ] 执行 `node --test tests/unit/image-queue.test.mjs`，确认未实现时失败。所有用例用临时目录，通道由测试注入。
- [ ] 新增 engine/media/image-queue.mjs：`createImageQueue({file,generate,notify})`，对外提供 submit(actor,input)、get(id)、list()、cancel(id,slot)、close()；以事务落库并限制三槽，未知不重发。
- [ ] 重跑到通过，检查 diff，提交 feat: 持久化后台出图队列。

### 2 媒体和消息接入

- [ ] 在 tests/unit/image-batches.test.mjs 断言 `assert.equal(status,403)`、`assert.equal(receipt.media,undefined)`；执行 `node --test tests/unit/image-batches.test.mjs` 看见拒绝路径与回执失败。
- [ ] 在 engine/media/image-batches.mjs、server.mjs 接入 GET/POST /api/image-batches 和 POST /cancel，按工作台、查看和写入权限检查。generateImage 传 signal，保存本地后核验尺寸和空白。整批一次动态，引用批次编号。
- [ ] engine/media/channels.mjs 接收明确的聊天上下文 `ctx.enqueueImage`，仅普通对话返回已受理回执，保留依赖 URL 的旧接口和关闭开关。
- [ ] 运行隔离的媒体、动态和新测试，检查 diff，提交 feat: 接通出图任务及动态。

### 3 显影卡及回归

- [ ] tests/unit/image-wait-ui.test.mjs 按行检查 `lines.some(l=>l.includes('<ImageBatch'))` 和减少动效、无重试等契约，执行 `node --test tests/unit/image-wait-ui.test.mjs`，确认失败。
- [ ] frontend/src/api.ts、components/ImageBatch.tsx 及配套样式实现单一轮询、真实计时、解码、单张/整批取消、全局入口与明确重试。
- [ ] frontend/src 下 components/panels/GeneratePanel.tsx、pages/Canvas.tsx、components/cards/CanvasNodeCard.tsx、components/chat/ChatArea.tsx、components/DynamicCenter.tsx 接入共享卡，校验原消息与节点版本；旧图保留。
- [ ] 运行隔离 verificationSteps 的 unit、types、build 和 Impeccable detect，检查 diff 后提交 feat: 显影等待与原位查看。单列未做的真机和真实模型验证，不发布。
