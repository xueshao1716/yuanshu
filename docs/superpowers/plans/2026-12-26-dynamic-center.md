# 元枢 3.16.0 动态中心 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 通知能辨明发生了什么，点击打开当次记录，关闭后还能找到。

**Architecture:** notifier 扇出前保存脱敏快照；按已认证身份在独立历史中分页和标读；同一工作台与事件编号贯穿 SSE、原生意图和 React 详情。只读查询原件，分析仅起草。

**Tech Stack:** Node.js / node:test、React TypeScript、Android Kotlin/Java，沿用现有 Tauri 壳。

### 1. 历史与接口

- [ ] 在 tests/unit/dynamic-center.test.mjs 构造两次执行、旧告警、重启和撤权。先运行 node --test tests/unit/dynamic-center.test.mjs 确认失败。
- [ ] 新建 engine/dynamic-snapshot.mjs、dynamic-center.mjs、dynamic-routes.mjs。在 server.mjs、engine/notifier.mjs 接入。使用 taskId + queueId、incidentId；无法精确定位只返回摘要。按时间和数量清理，读状态按 actor 隔离。
- [ ] 重跑专项，验证迁移幂等、快照边界、脱敏、写入失败仍送达。检查 diff，提交。

### 2. 动态界面与网页点击

- [ ] tests/unit/dynamic-ui.test.mjs 先断言点击绑定、工作台校验、先取详情后标读；运行确认红灯。
- [ ] frontend/src 下增加 DynamicCenter、接入 AppLayout、api.ts、lib/notify.ts。筛选、返回、重试、分组、待处理和草稿分离。检查 tsc 和交互再提交。

### 3. 原生适配

- [ ] 扩展契约测试覆盖两套 Android 通知独立点击与消费。修改 PushListener、YuanshuBridge、PushService、两套 MainActivity，保留会话与助理。核实桌面后端；不支持时在应用内提供入口。
- [ ] 运行专项及旧手机能力检查，记录设备限制，检查 diff 提交。

### 4. 版本与验收

- [ ] node scripts/bump-version.mjs minor，核对 3.16.0 / 3016000 与 CHANGELOG。运行 npm run verify、detect 和 360/1280 隔离浏览器验收，逐项记录结果。
- [ ] 保留开发分支。原生构建、真机冷暖启动、双推与运行版部署另行验收。
