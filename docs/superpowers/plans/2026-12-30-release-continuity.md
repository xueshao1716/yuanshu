# 元枢 3.18.1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 阻止不完整更新，恢复 Android 保活连续性。

**Architecture:** 单一 PushService 按授权状态分离生命周期与连接。打包与升级入口失败即停，保留人工回滚路径。

**Tech Stack:** Java/Kotlin、Tauri、Node、Git、Vite。

---

- [ ] 手机：在 tests/unit/mobile-continuity.test.mjs 覆盖空配置分支不得 stopSelf、注销必须 stopService、前台可恢复。先运行 node --test tests/unit/mobile-continuity.test.mjs 观察失败；修改共享 PushService.java 与 Tauri MainActivity.kt，再跑 mobile-release 和 mobile-continuity，要求零失败，单独提交。
- [ ] 更新：给 tests/unit/online-update.test.mjs 与 install-update 测试添加脏树、分叉和依赖失败断言。先红后绿，修改 engine/online-update.mjs、install-update.mjs；用 node --test tests/unit/*update*.test.mjs 验证不再重置源码树，失败不盖章。
- [ ] 安装包：tests/unit/release-integrity.test.mjs 对缺失的相对模块及错误版本断言 assert.throws；在 installer/build.mjs 接入清单校验，CI 用 node scripts/release-integrity.mjs 对 Git 清单验收。
- [ ] 版本：node scripts/bump-version.mjs 3.18.1，同步 CHANGELOG 和前端 dist。npm.cmd run verify 必须通过。检查 APK 签名与版本，未取得真机回执不得正式分发。
- [ ] 复审提交边界，GitHub 与 Gitee 分别快进并用 git ls-remote 校验同一提交。保留原运行区及未提交的其他工作。
