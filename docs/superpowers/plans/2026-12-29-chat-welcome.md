# 新对话与天气城市 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在场景空对话中显示时间、可选城市天气、温柔问候和四个只填草稿的话题。

**Architecture:** 服务端只读既有回忆索引生成待选城市，显式查询及确认后复用工作区配置。开场与灵魂页共用城市缓存，天气依地点隔离，经典模式保留默认地点语义。详见 docs/superpowers/specs/2026-12-29-chat-welcome-design.md。

**Tech Stack:** Node ESM, node:test, React, TypeScript, SWR, Open-Meteo.

---

### Task 1: 城市服务
- [x] 在 tests/unit/weather-place.test.mjs 用临时目录及模拟 fetch 写红测：
```js
assert.deepEqual(citySuggestions([{role:'assistant',text:'我住在兰州'}]), [])
assert.equal(readPlace(root), null)
assert.deepEqual(await readWeather(root, {configuredOnly:true}), {configured:false})
```
- [x] 运行 `node --test tests/unit/weather-place.test.mjs`，预期缺少模块。
- [x] 创建 engine/weather-place.mjs，读写位置、筛选本人明确居住陈述、通过固定地址检索并校验城市。engine/recall-api.mjs 暴露只读候选，server.mjs 接入受保护接口。engine/weather.mjs 保留默认调用，增加明确配置模式及缓存检查：
```js
const saved = readPlace(wsRoot)
if (configuredOnly && !saved) return {configured:false}
const place = saved || DEFAULT_PLACE
```
- [x] 重跑城市测试，确认无配置不联网、旧配置兼容、无效写入不覆盖、清除及切换城市后旧天气不回填。执行 `git commit -m "feat: 管理天气城市并按需从回忆提取候选"`（仅暂存上述文件）。

### Task 2: 配置、开场和交互
- [x] tests/unit/chat-welcome.test.mjs 先测 frontend/src/components/chat/welcome.mjs 的时间与天气规则及设置页、聊天入口契约：
```js
assert.equal(freshWeather({temp:0,text:'晴',at:new Date(0).toISOString()}, 1800001), false)
assert.ok(greeting(23, null).includes('夜深'))
```
- [x] `node --test tests/unit/chat-welcome.test.mjs` 预期缺模块。新增 welcome.d.mts、ChatWelcome.tsx 和 welcome.css，修改 ChatArea.tsx 仅接场景分支：
```tsx
<ChatWelcome insert={text=>insertSupplement.current?.(text)} />
```
- [x] 在 frontend/src/api.ts 接入城市及天气请求，在 frontend/src/soul/HerView.tsx 挂载 WeatherCity.tsx，复用 soul.css；只在点击时查候选，核对后保存，失效旧缓存。开场仅在配置有效时拉取天气，分钟校准，离开清理。
- [x] 运行 `node --test tests/unit/chat-welcome.test.mjs tests/unit/scene-shell.test.mjs tests/unit/weather-place.test.mjs`，预期全绿。仅提交以上前端和测试：`git commit -m "feat: 新对话展示小语问候与可配置的当地天气"`。

### Task 3: 验收
- [x] 在独立临时环境跑 `node scripts/verify-workbench.mjs`，核对测试、类型和构建；运行 Impeccable detect 检查变更文件。
- [x] 用模拟城市、回忆和天气检查桌面及手机，验证草稿保护、换城、清除、无天气、窄屏，确认 `git status --short` 无意外改动。不得部署、改真实位置或真实聊天。

验收记录：首次串行验证的单测、类型检查和构建分别通过，因期间调整市名处理和窄屏间距，入口的初始指纹已过期。最终源码按相同隔离环境、预载和单测集合分六组复测，合计 6623 通过、2 跳过、3 待办、0 失败。类型检查及非线上构建在源码调整后完成。界面检测仅提示 HerView 原有三处字号。隔离浏览器覆盖桌面、手机、短屏滚动、草稿、经典模式、城市核对与清除；另测手动选择和天气服务不可用时继续输入。
