# 元枢 3.16.0 动态中心 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 通知能辨明发生了什么，点击打开当次记录，关闭后还能找到。

**Architecture:** notifier 扇出前保存脱敏快照；按已认证身份在独立历史中分页和标读；同一工作台与事件编号贯穿 SSE、原生意图和 React 详情。只读查询原件，分析仅起草。

**Tech Stack:** Node.js / node:test、React TypeScript、Android Kotlin/Java，沿用现有 Tauri 壳。

### 1. 历史与接口

- [x] 在 tests/unit/dynamic-center.test.mjs 构造两次执行、旧告警、重启和撤权。先运行 node --test tests/unit/dynamic-center.test.mjs 确认失败。
- [x] 新建 engine/dynamic-snapshot.mjs、dynamic-center.mjs、dynamic-routes.mjs。在 server.mjs、engine/notifier.mjs 接入。使用 taskId + queueId、incidentId；无法精确定位只返回摘要。按时间和数量清理，读状态按 actor 隔离。
- [x] 重跑专项，验证迁移幂等、快照边界、脱敏、写入失败仍送达。检查 diff，提交。

### 2. 动态界面与网页点击

- [x] tests/unit/dynamic-ui.test.mjs 先断言点击绑定、工作台校验、先取详情后标读；运行确认红灯。
- [x] frontend/src 下增加 DynamicCenter、接入 AppLayout、api.ts、lib/notify.ts。筛选、返回、重试、分组、待处理和草稿分离。检查 tsc 和交互再提交。

### 3. 原生适配

- [x] 扩展契约测试覆盖两套 Android 通知独立点击与消费。修改 PushListener、YuanshuBridge、PushService、两套 MainActivity，保留会话与助理。核实桌面后端；不支持时在应用内提供入口。
- [x] 运行专项及旧手机能力检查，记录设备限制，检查 diff 提交。

### 4. 版本与验收

- [x] node scripts/bump-version.mjs minor，核对 3.16.0 / 3016000 与 CHANGELOG。运行 npm run verify、detect 和 360/1280 隔离浏览器验收，逐项记录结果。
- [x] 保留开发分支。原生构建、真机冷暖启动、双推与运行版部署另行验收。

### 开发验收记录 · 2026-12-26

- E 盘隔离运行 `npm run verify`：单元测试 6,492 项，6,487 通过，0 失败，2 跳过（Linux 大小写与文件符号链接权限），3 TODO；类型检查及构建通过。核对源码指纹状态为 passed。构建仍有分块超过 500 kB 提示。改动前端文件的 Impeccable detect 返回空数组。
- Edge 360 / 1280 像素：`node scripts/verify-dynamic-center.mjs` 通过。真实组件配模拟数据和通知，覆盖空列表、长中文、筛选、返回位置、倒序点击两条不同提醒、离线重试、已读操作失败重试与新消息保护、分析只填草稿。消息投递、连续补充和附件保护的浏览器回归通过。
- Windows：离线锁定依赖的 cargo check 通过，dynamic::tests 通过 1 项；回执只清除匹配的点击。尚未用系统通知实点。
- Android：手机操作、检查更新和原生接口契约回归通过。用本机 Android 36 SDK、已有依赖及当前助理资源单独编译兼容壳 Java、Tauri 通知与入口 Kotlin 及共享 Java，通过。不是完整 Gradle 打包或设备测试。
- 版本声明及锁文件核对为 3.16.0，Android versionCode 3016000。保留 feat/dynamic-center 分支和工作树，未合并、推送、安装或重启。

### 发布前仍需实测

- [ ] 生成并核对 E 盘试装包、版本、签名和安装路径。Windows 两个版本、Linux 编译和系统通知后台唤起实测，核对连续两条倒序点击。
- [ ] Android ARM64 覆盖安装、冷启动和前后台通知点击；检查闪退、重复弹窗、串记录、快捷助理、手机操作和更新入口。
- [ ] 发布获准后备份运行版与数据，核对实际历史迁移统计、运行接口版本和回退路径。
