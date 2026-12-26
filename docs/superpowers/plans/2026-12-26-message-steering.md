# 元枢连续补充 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** 工作中连续提交带附件的要求，不丢原件、不串任务、不扩大操作权限。

**Architecture:** 复用创建回执和身份分区；IndexedDB 按序提交，Run 私有记录与模型快照原子更新。变更只允许重新规划。

**Tech Stack:** React、TypeScript、IndexedDB、Node.js 原生测试与 Edge 隔离验证。

### 1. 绑定任务
- [x] 在 tests/unit/chat-steering.test.mjs 重现切换，修改 ChatArea.tsx，运行 node --test tests/unit/chat-steering.test.mjs，确认新任务收到零条，提交。
### 2. 持久化及核对
- [x] 先测试跨设备、跨代、重复、写失败及终态，再接 engine/run-manager.mjs、run-api.mjs、run-store.mjs、server.mjs；定向运行 node --test tests/unit/run-supplements.test.mjs，检查私有记录不外泄后提交。
### 3. 消费和变更
- [x] 用本地模型测试工具配对、快照恢复和变更暂停，接 engine/unified-chat.mjs、chat-history.mjs 及原生入口；运行 node --test tests/unit/run-steer.test.mjs，检查图片、引用、执行器约束和未采用原因，提交。
### 4. 输入及投递
- [x] 覆盖慢保存、断线、多窗口及附件，接 frontend/src/lib、api.ts、SendBox.tsx 和原会话回执；运行 Edge 离线脚本与类型检查，提交。
### 5. 验收
- [x] 运行 npm run verify、Impeccable 和专项，核验指纹及 git diff，记录局限。保留 E 盘分支，不合并或部署。

### 隔离回归记录

- 2026-12-26，代码提交 `1cb72cdd6`：`npm run verify` 复跑共 6480 项，6475 通过、0 失败、0 取消、2 跳过、3 待办。单测、类型检查和隔离构建退出码均为 0，无基线豁免。复核 `createReviewVerification().read()` 状态为 passed，输入指纹 `aa2ba10b546efff25a0ca4932c24f7fec9c99ed9cffea260659e1cd22fb0dd45`。构建仅输出到工作树 `tmp/verification-dist`。

- 复跑入口：`node --test tests/unit/{run-supplements,run-manager,run-api,run-steer,supplement-input,chat-steering,chat-session-races,todo-stale-reminder,tool-vision}.test.mjs`（Bash 展开；PowerShell 请逐个传入文件名）。80/80 通过。首轮全量发现待办提醒和截图路径过滤两处源码接线断言失败；保留原测试，暂停在提醒之前单独返回，模型请求仍剔除补充标识和本机截图路径。
- 浏览器：在 E 盘设置 TEMP、TMP，指定 `YUANSHU_BROWSER=msedge` 后分别用 Node 运行 `scripts/verify-message-delivery.mjs` 和 `scripts/verify-supplement-composer.mjs`。模拟网络和接口，真实 IndexedDB、双标签和 React 组件。核对连发三条只提交三次，丢回执重开只查询；360/1280 两种宽度测试旧回调、附件、目标切换、只读规划草稿和不自动发送。
- 额外演练：载入隔离构建的 CSS，摘要和两项操作均为 44px，无横向溢出；保留旧草稿、未上传本机 PDF、拒绝用插话发送 `/plan accept`。两个本机 Impeccable 检测器对本阶段前端改动均返回空数组。
- 打包演练：只用临时目录、模拟宿主和操作计数。核对实际输出根在 E 盘、安卓验收基线包含手机控制和更新；「安装包放 E 盘」混合「只打电脑端，发布并安装」时整批需确认，未登记或执行任何外部操作。未做真机、真实发布、打包或运行版升级。
- 边界和回退见 [第二阶段设计](../specs/2026-12-26-message-steering-design.md)。只保留本地功能分支；本次没有改变正式版号。
