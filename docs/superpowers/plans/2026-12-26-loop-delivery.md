# 元枢循环交付第一阶段 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让四端或单端打包请求按锁定的交付要求推进，无证据不报成功。

**Architecture:** 在现有 run 和统一循环内使用宿主生成的客户端阶段。版本取自源码 version.json，受信构建器和成品检查器由部署者单独配置，未配置必须明确暂停。运行与检查点分别存要求和进度，异步终检查回执和文件。

**Tech Stack:** Node.js ESM、node:test、现有 run-effects 和沙箱。

---

### Task 1: 识别和持久化
- [ ] 在 tests/unit/client-delivery.test.mjs 用 `assert.equal(taskStageRequirements('那就重新打包四大客户端，上次打包的手机客户端闪退')?.clients.length, 4)` 和否定、问句、子集、版本冲突测试先复现。
- [ ] 运行 `node --test tests/unit/client-delivery.test.mjs`，预期旧版缺 clients。
- [ ] 新建 engine/client-contract.mjs，定义 clientContract(message) 和能力基线。在 engine/task-stage-plan.mjs 原文件规则前用 `const contract = clientContract(message); if (contract) return contract;`。engine/run-store.mjs 在 create 时用原始请求计算 clientContract，禁止采纳外部清单。
- [ ] 复跑上述测试和 `node --test tests/unit/task-stage-execution.test.mjs`，预期均通过。仅暂存上述文件和计划，`git commit -m "feat: 锁定客户端交付范围"`。

### Task 2: 有界执行与独立证据
- [ ] 在 tests/unit/client-delivery.test.mjs 用临时目录和真实 effects，断言 `assert.equal((await stage.check()).complete, false)`，覆盖旧包、跨运行、换包、缺设备、三次失败、取消、恢复不重放。
- [ ] 运行 `node --test tests/unit/client-delivery.test.mjs`，预期阶段没有 advance。
- [ ] 新建 engine/client-evidence.mjs 负责限定目录、流式指纹和能力判定；engine/client-host.mjs 负责固定宿主适配器；engine/client-delivery.mjs 每次 advance 只做一个独立步骤。engine/task-stage-execution.mjs 在普通文件状态之前用 `if (contract) return createClientDelivery({ contract, runId, effects, save, restored, host, note });`。构建不可自动重放，仅安全检查最多三次。
- [ ] 复跑同一文件，预期正例全绿、负例暂停。仅暂存本任务文件，`git commit -m "feat: 用宿主回执推进和复核交付"`。

### Task 3: 聊天和运行终检
- [ ] 在 tests/unit/task-stage-tool-chain.test.mjs 断言 `assert.equal(f.requests.length, 0)`，宿主独立收尾；tests/unit/client-run.test.mjs 断言缺检查点时 `assert.notEqual(run.status, 'completed')`。
- [ ] 运行 `node --test tests/unit/task-stage-tool-chain.test.mjs tests/unit/client-run.test.mjs`，预期未经保护的收尾失败。
- [ ] engine/unified-chat.mjs 在取消与预算检查后调用 `await taskStage.advance(...)`，按宿主结论结束。engine/run-manager.mjs 传递锁定目标、等待终检；server.mjs 对客户端优先调用专用终检，禁止普通审计兜底。恢复检查点不触发高风险重放。
- [ ] 运行 `node --test tests/unit/client-*.test.mjs tests/unit/task-stage-*.test.mjs tests/unit/run-manager*.test.mjs`；在 E 盘隔离环境运行 `npm run verify`，核对单测、类型和构建日志。记录适配器接入和未真测范围，`git diff --cached --check` 后 `git commit -m "feat: 统一循环与后台终检共享交付结论"`。不部署、不发布。
