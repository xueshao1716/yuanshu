# 元枢外部反馈

可以单独启用专用邮箱或 Cloudflare Workers + D1，也可以同时启用。电脑关机时，已接通的邮箱和 D1 仍可收件。电脑开机后需要运行同步程序。它将报告写入工作空间的 feedback/intake.sqlite，元枢工作台 2.244.12 及以上版本会每 30 秒尝试导入 10 条。在「反馈与建议 → 产品质量中心」查看。

解压后保留 engine 和 deploy 的相对位置。安装 Node.js 24.10 以上版本，进入 deploy/feedback。日常同步执行 npm ci --omit=dev 即可。要运行测试或部署 Worker，请用 npm ci，再运行 npm test。Windows 的 TLS 模拟测试使用 Git for Windows 附带的 OpenSSL，找不到时仅跳过该项。

## Windows 连接专用邮箱

使用全新的 QQ、163 或 126 专用邮箱，开启 IMAP 并生成客户端授权码。首次同步会从收件箱最早的邮件开始，包含已读邮件，不要使用私人邮箱。在 PowerShell 中运行以下命令，将示例工作空间换成工作台当前使用的目录。

~~~powershell
.\windows.ps1 mail
.\windows.ps1 once -Workspace 'D:\pi-workspace'
.\windows.ps1 status -Workspace 'D:\pi-workspace'
~~~

按提示输入邮箱地址和授权码。密码字段由 Windows DPAPI 加密保存在当前用户的 LocalAppData\Yuanshu\Feedback 目录，地址以明文保存。不要将该目录、授权码或云端同步密钥发给他人。更新凭据时重复运行对应的配置命令。脚本会把凭据传给本地同步子进程，主服务与客户端均无需配置这些凭据。

用 once 做一次同步，watch 在前台每 5 分钟同步一轮，退出后停止。只需运行一个同步进程，无需同时运行独立 HTTP 接收端。此工具不会自行注册开机任务。status 展示是否保存配置和上轮结果，配置存在不代表已经连接。每个通道每轮最多处理 10 条。同步数包含重复回执，实际新增数以工作台为准。

~~~powershell
.\windows.ps1 watch -Workspace 'D:\pi-workspace'
~~~

### Windows 自动恢复

使用仓库版 Windows 看门狗的机器可运行以下命令。示例路径需要与看门狗传给 recover 的工作空间一致。enable 仅在当前用户配置目录中记录允许恢复的工作空间。现有看门狗下次检查时会尝试恢复，无需再注册任务。其他部署可用同一 Windows 用户在登录时调用 recover。

~~~powershell
.\windows.ps1 enable -Workspace 'D:\pi-workspace'
.\windows.ps1 recover -Workspace 'D:\pi-workspace'
.\windows.ps1 status -Workspace 'D:\pi-workspace'
~~~

每个工作空间只应有一个同步进程。已有进程会被保留。状态中的 stale=True 表示超过 15 分钟没有同步结果，ok=False 表示上次同步失败。检查网络、工作空间权限和当前用户的授权码。自动恢复只处理进程退出，不会强制终止卡住的同步，也不会开启客户端自动上报。

运行 .\windows.ps1 disable 可关闭自动恢复，正在运行的同步进程可单独退出。

只读 IMAP 使用 TLS 993，不会标为已读、删除或自动回信。按邮箱、UIDVALIDITY 和 UID 记录进度，入队成功后推进。工单标题带「[邮件]」，咨询额外标注并归在建议类。保留发件地址和正文文本，正文最多约 7400 字符。适合反馈的主题示例为「安卓打开黑屏」「建议 增加导出按钮」「咨询 如何切换设备」。

整封信超过 2 MiB 时仅生成查看原信的提醒。小邮件只提取 diagnostics.json 或 yuanshu-diagnostics.json 中的版本、系统、提交号和退出码，诊断附件限 32 KiB。图片、录屏及其他附件保留在邮箱。大文件可附受限网盘分享链接，工具仅保留文字，不会访问链接或执行附件。请先移除日志中的账号、密钥和对话内容。

## 部署自动上报入口

需要 Cloudflare 账号和创建 Workers、D1 的权限。使用账号提供的 workers.dev 子域即可先试用。检查该地址在实际使用网络中的可达性与账号额度。以下命令在 deploy/feedback 中执行。登录后创建一个独立数据库。

~~~powershell
npx wrangler login
npx wrangler d1 create yuanshu-feedback
Copy-Item wrangler.toml wrangler.local.toml
~~~

将返回的 database_id 填入 wrangler.local.toml，替换全零占位符。执行远程建表前核对 Cloudflare 账号和数据库。以下命令会部署公网服务。未设置密钥时公开入口和管理入口均返回 503。

~~~powershell
npx wrangler d1 migrations apply yuanshu-feedback --remote --config wrangler.local.toml
npx wrangler deploy --config wrangler.local.toml
npx wrangler secret put SYNC_TOKEN --config wrangler.local.toml
.\windows.ps1 cloud
.\windows.ps1 once -Workspace 'D:\pi-workspace'
~~~

用密码管理器生成至少 32 字节随机值，编码为 64 位十六进制字符串。两次提示均使用同一个密钥。cloud 命令还需输入 Worker 的 HTTPS 根地址，不含路径。更换密钥会使去重指纹和来源限频重新计算。密钥仅供运营端使用，切勿发给安装用户。

在参与测试的安装机上，将 YUANSHU_FEEDBACK_URL 设为 Worker 根地址加 /api/public/feedback。重启该安装机的元枢服务，由用户在产品质量中心核对接收方并主动开启。现有已分发客户端需要更新代码后才能获得本次离线补报功能。没配置接收端或用户未同意时不会自动外发。开发工作台保留本机采集模式。原有手动反馈仍提交到所连接的工作台。

## 数据边界

- 安装机将脱敏后的正文、设备和工单编号暂存于 telemetry-state.json。启动 5 分钟后首次检查，此后每小时检查。每次最多发送一份，每日最多成功 3 份。离线队列上限 21 份，超过 7 天的报告在下次有效检查时清理。关闭上报或同意新地址时清空旧队列。设备编号可用于关联同一安装的不同报告。
- Worker 只接受不超过 64 KiB 的报告。每个来源 12 小时最多提交 8 条新报告，D1 最多 10000 条记录，含已确认回执。限频使用带密钥的地址摘要。私有拉取和确认请求需要同步密钥。运营端收到本地 SQLite 的持久回执后才向云端确认，随后云端清空正文。已确认记录在收件满七天后于下次提交时清理。未确认报告继续保留，应定期检查积压和服务额度。
- 本机工作台入箱后清空 SQLite 中的正文。工作台收件箱最多 500 条，全部待处理时会暂停入箱。同步成功只表示本地队列已接收，需留意工作台导入状态。可执行只读查询 SELECT count(*) FROM intake WHERE payload IS NOT NULL 查看积压。不要让配置了转交地址的独立接收端共用此工作空间。
- 其他平台可单独给同步进程设置 YUANSHU_CWD 和所需的环境变量。邮件使用 YUANSHU_FEEDBACK_MAIL_USER、YUANSHU_FEEDBACK_MAIL_PASS，其他域名需加 YUANSHU_FEEDBACK_MAIL_HOST。云端使用 YUANSHU_FEEDBACK_CLOUD_URL 和 YUANSHU_FEEDBACK_SYNC_TOKEN。运行 node sync.mjs 或 node sync.mjs --watch。请使用受保护的本机凭据存储，避免在命令历史或仓库中留下密钥。
