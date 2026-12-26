# 元枢客户端交付：受信宿主接入

适用范围：后台聊天运行的客户端打包阶段。默认关闭外部执行。没有构建器、检查器或所需证据时任务暂停，不能据此宣称已生成安装包、已修复闪退或已发布。

## 部署前

仅在专用构建机上配置。运行账号只应能访问已批准的源码快照、工具链和输出目录。适配器是受信代码，固定指纹不等于进程隔离；勿从聊天、普通工作区或可上传目录载入适配器、检查脚本或第三方模块。不要把签名私钥放进聊天、参数、回执或日志。

| 进程环境变量 | 由部署者设置 |
| --- | --- |
| YUANSHU_CLIENT_OUTPUT | 已存在的绝对目录，例如 E:\YuanshuBuilds\Candidates，不使用链接或发布目录。 |
| YUANSHU_CLIENT_ADAPTER | 审核过的独立 Node ESM 脚本绝对路径，最多 12000 字节。 |
| YUANSHU_CLIENT_ADAPTER_SHA256 | 上述脚本确切字节的 SHA-256，小写十六进制。审核后固定，禁止启动时自动信任新文件。 |
| YUANSHU_APK_SIGNER_SHA256 | 独立确认的正式签名证书指纹，64 位十六进制。不得从待测 APK 推导。 |

安卓检查还需要 Windows PowerShell、Java、Android SDK build-tools、受保护的元枢源码与测试依赖。TEMP 和 TMP 指向 E 盘仓库之外的专用临时目录。部署后先用无发布权限的账号测试。停用时移除前三项配置；已有包和回执不自动清除。配置变更不触发新任务。

## 调用约定

宿主按顺序启动独立 Node 进程，工作目录为输出目录。脚本从 `JSON.parse(process.argv[1])` 读取一个工作项，标准输出只写一个 JSON 对象或 `null`，不附加日志（输出上限 64 KiB）。单次最多 30 分钟且不超过任务剩余预算。适配器应同步等待自己的子进程并负责超时清理，不派生脱管构建。

工作项固定为 `{runId, action, attempt, id, file, version, baseline, digest}`。id 只允许 win-shell、win-full、linux、android。file 由宿主按运行号和平台命名，不接收聊天提供的路径。version 来自与受信源码匹配的 version.json；baseline 是验收基线的摘要。适配器必须从独立的构建记录、成品或设备记录核对这些字段，不可把输入原样当作结果。

- **build**：仅创建当前工作项指定的新文件，拒绝旧包、替换和覆盖。输入 digest 为 null。返回匹配的工作项字段、实际 arch 和本次成品的小写 SHA-256 digest。宿主重新读取文件核对。每个平台只启动一次，异常退出作结果不确定处理。
- **inspect**：只读成品。回执还须带 checks 对象，实际逐项通过才可置 true。Windows 两个版本和 Linux 的最低要求见 engine/client-contract.mjs 中的 packages。必须解析安装程序、负载清单和实际程序架构，不能只看文件名或退出码。一般缺项最多检查三次，签名不通过不再试。
- **android / inspect**：适配器应核对包名、版本、架构、签名和接口。宿主另行调用 scripts/verify-android-apk.ps1（不允许 Unsigned），并运行 mobile-continuity、app-update-download、auto-update、app-release 四个测试文件。检查脚本或证书缺失不能通过。
- **android / device**：只能查已获授权的实验室记录，不能触发安装、清数据或操作手机。回执还需 source 为 device-lab、model、os、与目标版本相同的 workbench、coldStarts 至少为 3，及 deviceChecks 中每项结果。原始记录必须绑定本次 APK 摘要。缺记录返回 null，待人工补齐后手动恢复。普通对话回复不能替代真机记录。

没有预装生产适配器。仓库的打包脚本有自己的输出、缓存、签名及部署前提，不能直接当作上述协议的适配器。接入时先独立审计各脚本和检查器，尤其禁止在此流程里发布、替换在用安装包或更新运行服务。此版本不从普通聊天导入机主验收结果，不自动授权手机。

## 验收与故障处理

在仓库外设置临时目录后，运行 `node --test tests/unit/client-*.test.mjs tests/unit/task-stage-*.test.mjs`。这些测试用隔离文件和模拟设备数据；不产生可分发安装包。完整验证使用 `npm run verify`。

若换包或回执不匹配，仅该平台及其依赖不能沿用旧结果；核对原因后重新建任务。构建异常先查构建机，不要直接重放。缺设备时只补真机记录，无须重做已通过的包。任务终态以后台复核为准，打包不包含发布。
