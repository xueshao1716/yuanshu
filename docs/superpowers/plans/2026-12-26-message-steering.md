# 元枢连续补充 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** 工作中连续提交带附件的要求，不丢原件、不串任务、不扩大操作权限。

**Architecture:** 复用创建回执和身份分区；IndexedDB 按序提交，Run 私有记录与模型快照原子更新。变更只允许重新规划。

**Tech Stack:** React、TypeScript、IndexedDB、Node.js 原生测试与 Edge 隔离验证。

### 1. 绑定任务
- [ ] 在 tests/unit/chat-steering.test.mjs 重现切换，修改 ChatArea.tsx，运行 node --test tests/unit/chat-steering.test.mjs，确认新任务收到零条，提交。
### 2. 持久化及核对
- [ ] 先测试跨设备、跨代、重复、写失败及终态，再接 engine/run-manager.mjs、run-api.mjs、run-store.mjs、server.mjs；定向运行 node --test tests/unit/run-supplements.test.mjs，检查私有记录不外泄后提交。
### 3. 消费和变更
- [ ] 用本地模型测试工具配对、快照恢复和变更暂停，接 engine/unified-chat.mjs、chat-history.mjs 及原生入口；运行 node --test tests/unit/run-steer.test.mjs，检查图片、引用、执行器约束和未采用原因，提交。
### 4. 输入及投递
- [ ] 覆盖慢保存、断线、多窗口及附件，接 frontend/src/lib、api.ts、SendBox.tsx 和原会话回执；运行 Edge 离线脚本与类型检查，提交。
### 5. 验收
- [ ] 运行 npm run verify、Impeccable 和专项，核验指纹及 git diff，记录局限。保留 E 盘分支，不合并或部署。
