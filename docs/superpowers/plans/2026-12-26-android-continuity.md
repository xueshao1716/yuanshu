# 元枢 Android 升级保功能 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 每次换壳、升级依赖或打包，都必须能从上一版覆盖安装，保留小语操作手机、应用更新和原来的常用功能。

**Architecture:** 安卓壳负责原生授权、指令和安装，工作台负责页面和版本接口，两边必须配套验收。旧壳和新壳共用原生实现，构建及发布脚本检查最终 APK。源码、编译、文件检查都不能替代手机真测。

**Tech Stack:** Kotlin / Java、Tauri、Gradle、Node.js、React、Android SDK、PowerShell。

---

基线：3.14.0（57def47ec）。候选：3.15.0，com.yuanshu.app，versionCode 3015000，arm64-v8a。以下命令在 E:\ys3150\source 运行。只在隔离副本操作，禁止把该副本的 origin 当成公网仓库推送。真实手机操作、切换服务、公开发布均需机主确认。

### Task 1: 固定升级前的功能清单

**Files:** `tests/unit/mobile-continuity.test.mjs`、`tests/unit/app-update-download.test.mjs`、`scripts/verify-android-apk.ps1`、`app/run-android-build.ps1`、`scripts/publish-release.mjs`。

- [x] 先用旧版做负样本。下面第一条应非零退出，明确列出手机控制和更新接口缺失；第二条应通过。不能因为旧包有历史缺陷就放宽门槛。

```powershell
$env:YUANSHU_APK_SIGNER_SHA256='794311754e7420551ff205eef390facea93b051e40b0d58c220512a5ad7bfe33'
./scripts/verify-android-apk.ps1 -Apk 'E:/元枢/安装包/元枢-v3.14.0-arm64.apk' -Version 3.14.0
./scripts/verify-android-apk.ps1 -Apk 'E:/元枢/安装包/元枢-v3.15.0-arm64.apk' -Version 3.15.0
```

- [x] 保留测试：`node --test tests/unit/mobile-continuity.test.mjs tests/unit/app-update-download.test.mjs tests/unit/auto-update.test.mjs tests/unit/app-release.test.mjs`。预期 14 项通过，包括查包后换包会返回 409。
- [ ] 下次添加功能时，先在上述测试中为新入口加入失败断言，再在成品检查中登记对应原生接口或组件，最后改代码。未经机主明确同意，不删除任何旧断言。若只改名，保留旧接口兼容测试。
- [ ] 每次发布按顺序运行 `npm run verify`、`./app/run-android-build.ps1`、独立签名和上面的签名成品检查。仅在签名前允许 -Unsigned。新副本应使用独立 PI_WORKSPACE 构建缓存，防止跨目录复用导致 TauriActivity 未生成；必须保留根目录 android/，不可单拷 app/ 打包。签名指纹取自可信旧包，不从待测包反推。

### Task 2: 真机升级验收（未执行，必须由机主配合）

**Files:** `app/src-tauri/gen/android/app/build.gradle.kts`、`app/src-tauri/gen/android/app/src/main/AndroidManifest.xml`、`app/src-tauri/gen/android/app/src/main/java/com/yuanshu/app/PhoneConsent.kt`、`frontend/src/components/panels/PhoneControlPanel.tsx`。

- [ ] 记录机型、Android 版本、旧版本、当前工作台地址，不记录令牌。保留数据覆盖安装 3.14.0 → 3.15.0；若系统提示签名冲突，停止，不卸载。2.x 为另一包名，不做覆盖承诺。
- [ ] 冷启动三次，拒绝通知一次，切后台再切回。应不闪退、已有登录可用，输入框与键盘、下载、指纹、语音、桌面挂件能正常使用。
- [ ] 在「授权中心 → 手机控制」核对打开应用、剪贴板、通知、定位、日历、闹钟、联系人、电话、发短信、读短信、屏幕共 11 项，初次均关闭。只打开应用这一项，先取消本机确认，应仍为关闭；再次允许，电脑应显示对应设备及能力。
- [ ] 对小语说“在我的手机上打开计算器”。验证只启动计算器。让机主按需开启屏幕控制，允许本次任务并在计算器上测试 1+1。点停止后旧任务不能继续，关闭开关、退出登录和切换账号后分别复测。禁止用真实支付、发送或删除操作测试。

### Task 3: 更新和回退验收

**Files:** `engine/app-release.mjs`、`server.mjs`、`frontend/src/components/shell/AppUpdateNotice.tsx`、`frontend/src/components/shell/MobileMoreMenu.tsx`、`android/app/src/main/java/com/pixinyu/app/YuanshuUpdate.java`。

- [ ] 在获准的测试工作台部署同一提交的前端和后端。默认同时比较 E:/元枢/安装包 与工作区安装包目录；要隔离候选包则仅设置 YUANSHU_APK_DIR 指向专用目录。检查 /api/app/latest 返回的 android.version 和实际 APK 的 versionName 相同，不返回磁盘路径。
- [ ] 手机「更多」中点击检查更新，依次验证无包、断网、同版本和新版本。检查失败不能说已是最新；小升级不自动弹窗；有新包时入口改为“安装新版 App”。
- [ ] 用下一个真实同签名高版本测试下载，核对版本和安装进度。分别测取消系统安装再重试、错误签名、错误包名、低版本、检查后换包、下载中换账号。上述异常不得装入，也不要伪造版本号进行升级。
- [ ] 记录最终 commit、安装包 SHA-256、签名摘要、机型、系统、每项实测结果。全部通过后再申请切换与发布。任一失败停发，隔离不合格包，恢复原服务器及前端快照；安卓已升级的设备优先同签名更高版本修复，不强行降级，不清数据。
- [ ] 首次验证成功后只预览：`node scripts/publish-release.mjs 3.15.0`。预期签名检查通过并列出版本；不加 --publish。调试证书仅用于本机原渠道兼容，不作正式商店签名。
