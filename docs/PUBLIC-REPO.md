# 公开仓库的边界：什么该进、什么不该进

> 这份文档定一条线：**机制、技能、默认模板**进公开仓库；**个人运行记忆、个人身份**留在本机工作区。
> 新装用户靠公开仓库开箱能用；你自己的成长记录不外泄。

## 进公开仓库（能力）

| 内容 | 位置 | 说明 |
|---|---|---|
| 代码与测试 | `engine/`、`server.mjs`、`frontend/`、`tests/` | 机制本身 |
| 内置技能 | `skills/<name>/SKILL.md` | 每条技能一个目录，frontmatter 写 `name` + `description`；正文建议含「何时用 / 怎么做 / 边界 / 完成前验证」四节（`skill-author.mjs` 的校验格式） |
| 默认人格与外观 | `installer/template/workspace/记忆/人格定义.json`、`记忆/外观.md` | 中性默认值，不含原主人私事 |
| 默认行为准则 | `installer/template/workspace/宪法.json` | 通用安全条款；提示词里的「硬边界」段从它渲染（`harness-components.mjs:guardrailsText`） |
| 默认工作协议 | `engine/yuanshu-protocol.mjs` | 工作区没有 `记忆/harness/system.md` 时的回退 |
| 架构/机制文档 | `docs/` | 原则、契约、验收记录 |

## 留在本机工作区（个人状态）

这些默认被 `.gitignore` 排除或只存在于工作区，**不要提交**：

- `记忆/自我.md`、`记忆/运行时/`、`记忆/做梦/`、`记忆/知识/`
- 工作区 `宪法.json`、`记忆/人格定义.json`、`记忆/关系记忆.md`、`记忆/工作记忆.md`
- `记忆/harness/system.md`（每个人可改的本地工作协议）、`~/.pi/agent/APPEND_SYSTEM.md`
- 记忆库、经验库、心情日记、承诺、会话记录、截图、产物
- 任何密钥/token：`auth.json`、`.token`、`*.env`

判断法：**这条内容换一个人/换一台机器还有意义吗？** 有 → 可以公开（机制、模板、技能）；没有 → 留本地（记忆、关系、个人偏好）。

## 搬技能进公开仓库之前

1. 先脱敏：去掉个人姓名、本机绝对路径、API key、私有项目名。
2. 自检：`node -e "..."` 或直接看 frontmatter，确保有 `name`、`description`。
3. 第三方来源的技能（带 LICENSE / 作者名 / 仓库地址的）先确认许可证允许再搬，不要整包搬。
4. 跑一遍密钥扫描（见下）。

## 提交前：密钥/隐私扫描

```bash
npm run check:secrets              # 扫已跟踪文件
node scripts/check-secrets.mjs --staged   # 只扫暂存区（pre-commit 用）
node scripts/check-secrets.mjs --all      # 连未跟踪文件一起扫
```

- **SECRET（退出码 1）**：`sk-` 密钥、GitHub/Slack token、AWS key、私钥块、`*_API_KEY=…`、Bearer token——出现在非测试文件就拦。
- **WARN（退出码 0）**：本机用户路径、邮箱、手机号、测试夹具里的假 key——提示看一眼。
- 测试/fixtures 里的假 key 会自动降级为警告，不会把正常测试卡住。

## 想把个人经验/记忆带到别的机器

走后端本地的导出/备份能力（工作区 `记忆/` 下），或只搬运脱敏后的模板。**不要**为了跨机器同步把私人记忆提交进公开仓库。
