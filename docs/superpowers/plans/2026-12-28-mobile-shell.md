# Mobile Shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 落地 2026-12-28 已确认的手机体验，输出 E 盘独立 ARM64 测试包及配套工作台前端。
**Architecture:** 保持本地连接页与远端 React 分工；通过现有 Android 桥回放窗口信息。动态常驻一份，菜单只负责打开，保持原 API 和桌面行为。
**Tech Stack:** Tauri / Kotlin / AndroidX / React / TypeScript / node:test / Chromium

---

### 1. 启动
- [ ] 在 tests/unit/mobile-shell-ui.test.mjs 添加 `assert.ok(!connect.includes('setTimeout(enter, 1250)'))` 及首屏检查；运行 `node --test tests/unit/mobile-shell-ui.test.mjs` 见红。
- [ ] app/startup/connect.html、connect.mjs、startup.css：`if (!desktop) enter()`，等待时只留品牌，断网、超时和换址走原有 paused/edit。frontend/src/AppLayout.tsx 在手机检查阶段仅显示品牌，保留认证与桌面探测。
- [ ] `node --test tests/unit/client-startup*.test.mjs tests/unit/mobile-shell-ui.test.mjs`，验证直达/首配/返回，用 git commit 提交启动修改。

### 2. 沉浸系统栏
- [ ] 同一测试文件断言 `assert.ok(activity.includes('WindowInsetsCompat.Type.displayCutout()'))`，检查当前缺失。
- [ ] app/src-tauri/gen/android/app/src/main/java/com/yuanshu/app/{MainActivity,YuanshuBridge}.kt：保留 IME，缓存原生边距并提供 `fun requestInsets()`。frontend/src/{styles.css,lib/viewport.ts}：根级 `--pi-safe-top: max(var(--pi-native-top, 24px), env(safe-area-inset-top, 0px))` 仅壳使用；首页场景向上延展，内容避让。
- [ ] `node --test tests/unit/android-*.test.mjs tests/unit/mobile-shell-ui.test.mjs` 确认，提交状态栏修改。

### 3. 更多与动态
- [ ] 在同一测试文件加 `assert.ok(!nav.includes('{dynamics}'))`；检查未读、通知与菜单，旧实现应失败。
- [ ] frontend/src/AppLayout.tsx、components/shell/MobileMoreMenu.tsx、components/DynamicCenter.tsx、components/dynamic-center.css：菜单 `onOpenDynamics()` 打开全屏，`mobile && target ? choose() : show(false)` 区分两级返回；原生通知不返回菜单。按本地日期分组，保留接口、图片、草稿和任务入口。
- [ ] `node --test tests/unit/mobile-*.test.mjs tests/unit/dynamic-*.test.mjs`，用隔离数据测小屏和桌面、返回、筛选、通知；提交动态修改。

### 4. 交付
- [ ] `npm run verify` 隔离全量测试、类型、构建，执行 detect.mjs。核对 git diff --check 和 git status --short。
- [ ] 在独立打包目录同步 frontend/dist 和 app/startup；`tauri android build --target aarch64 --apk --ci`。使用原签名流程，`scripts/verify-android-apk.ps1 -Apk $apk -Version 3.16.0 -ExpectedSigner $priorSigner` 验证签名与能力，与正式包分目录保存测试版。未授权不装机、不部署、不推送。
