# dsh-status-bar · 一眼看清你的 agent 正在做什么

> **✅ 已适配 DSH 桌面版 —— DSH `0.4.0-alpha.1`。**
> **`0.4.x` 版本线面向 DSH 0.4 桌面版运行时：请把它安装到 `desktop` profile（应用内「插件」页，或 `dsh plugin --profile desktop add …`）。**
> **`0.3.x` 版本线面向 DSH 0.3；`0.2.x` 面向 DSH 0.2；已停止维护的 `0.1.x` 无法在 0.2+ 桌面版上加载。**

[![DSH](https://img.shields.io/badge/DSH-0.4.0--alpha.1-blue)](https://github.com/deepseek-ai/deepseek-harness) [![version](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fapi.github.com%2Frepos%2FStarlight-bananice%2Fdsh-status-bar%2Ftags&query=%24%5B0%5D.name&label=version&color=green)](https://github.com/Starlight-bananice/dsh-status-bar/releases) [![npm](https://img.shields.io/npm/v/@bananiceee/dsh-status-bar)](https://www.npmjs.com/package/@bananiceee/dsh-status-bar) [![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE) [![topic](https://img.shields.io/badge/topic-dsh--plugin-orange)](https://github.com/topics/dsh-plugin) [![Awesome DSH Plugin](https://awesome-dsh-plugin.com/badge.svg)](https://awesome-dsh-plugin.com)

[English](README.md) · [中文](README.zh.md)

---

## Overview（概览）

**问题所在：** DSH 原生底部状态栏是一条超长的固定统计行——内容一多就会溢出，窗口一窄还会有部分内容被**截断**。你看不到当前模型、上下文窗口占用多少、Token 流式生成有多快、这个会话花了多少钱，也没法按自己的工作习惯排列这些信息。

**适合谁：** 每天使用 DSH 桌面版的用户——希望不离开输入栏就能掌握会话实时状态，又不想额外开一个监视器的重度用户与团队。

**核心能力：**

- **桌面版原生，而非外挂** —— **针对 DSH 桌面版运行时构建**（`@deepseek-ai/dsh-*@0.4.0-alpha.1`）：会话事实来自桌面版自身的 Chat / 会话 / 输入框服务，后台任务来自其任务服务，实时吞吐数字来自其自身的流式事件窗口。没有兼容垫片，也不保留旧版兼容路径。
- **接近原生体验，且完全由你掌控** —— 16 个可开关的信息段（上下文圆环固定在底栏右侧，其余 15 个可排序）：状态点、模型、标题、工作区、轮次与步数、模型/工具耗时、TTFT 与解码速度、缓存命中率、Token、上下文占用、实时 TPS、AI 运行用时、费用估算、任务、队列、错误
- **实时吞吐（TPS）** —— 底栏在浏览器内直接折叠本会话自己的实时流，流式生成期间速度随分块逐块刷新，无论流以多细的粒度送达都能反映真实生成速率；无需轮询、无需 host 往返，也无需外部 live-stats 插件
- **费用估算 + 用户维护的模型价格手册** —— 每个模型独立的价格与峰/谷时段，**每条消息/每一步都按实际产出它的模型计价**（输入、缓存命中、缓存写入、输出四类分别按该步发生时刻取价）；「用量与费用」弹窗内置堆叠费用趋势图（日 / 周 / 月）、分页的逐步用量历史（含独立的缓存命中列）与总成本展示
- **跟得上 DeepSeek 反复调整的峰谷规则** —— 不再是把时段写死成一组 `HH:MM`：改为「工作日 / 周末 / 法定节假日」三类日判定，节假日与调休日历一键拉取并缓存在本地、可手动增删例外日期；DeepSeek 之后无论是改时段、改周末规则、还是新增节假日与调休安排，你只需刷新一次日历或改一个时段，不必重配整个价格表
- **零配置开箱即用** —— 13 个信息段默认开启，其余勾选即得
- **多项实用选项** —— 多行换行显示（内容再多也不会被截断省略）、逐模型费用估算（支持峰谷计价）、币种切换（CNY / USD）、齿轮快捷开关菜单，以及带一键重置的专属设置页
- **官方上下文圆环内置** —— 把输入框原生的上下文圆环做进底栏：由 `contextPressure` 驱动的右侧圆环 + 百分比，以及原生的点击展开面板（系统提示词 / 工具 / 对话构成，来自 `contextBreakdown`）。关闭上下文段即可把圆环交还给 DSH 原生组件
- **24 小时制时段输入** —— 峰谷时段用 24 小时制文本框（`09:00`），不再受浏览器区域设置影响显示成 AM/PM
- **干净的接管机制，可随时切回原生** —— 插件底栏以低优先级接管内置的两个输入框统计条目（`activity` 与 `usage`）：加载期间由其渲染，卸载后两个内置控件原样恢复。设置页与齿轮菜单里的**使用原生底栏**开关会立即释放两个接管，无需重启即可恢复 DSH 自带底栏与上下文圆环。插件内置的圆环会替代原生圆环；关闭上下文段或切回原生模式时，原生圆环保留。若底栏自身渲染失败，同一套释放逻辑会把原生底栏放回来，而不是让输入框下方一片空白
- **双语界面** —— 客户端文案内置英文与中文，遵循 DSH locale 体系

## Screenshots（界面预览）

以接近原生的底栏替换内置统计行，实时呈现会话状态（状态 · 模型 · 轮次 · 上下文 · 缓存 · TPS · AI 运行用时 · 任务 · 队列 · 错误），并由专属设置页统一管理——含逐模型价格手册与节假日日历（支持峰谷计价）：

![状态栏实时显示](assets/screenshot-status-bar-zh.png)

![设置页与模型价格手册](assets/screenshot-settings-page-zh.png)

| 随时开关与排序（信息段列表） | 用量与费用弹窗（趋势图 · 统计卡 · 历史） |
|---|---|
| ![信息段列表](assets/screenshot-settings-segments.png) | ![用量与费用弹窗](assets/screenshot-usage-cost-dialog.png) |

## Compatibility（兼容性）

| 项目 | 说明 |
|---|---|
| **DSH 桌面版** | **`0.4.0-alpha.1`——本版本线适配的目标；最后验证于 2026-12-23** |
| **插件版本线** | **`0.4.x` 面向 DSH 0.4 桌面版运行时（`engines.dsh`：`^0.4.0-alpha.1`）。需要 DSH 0.3 时请留在 `0.3.x`；`0.2.x` 面向 DSH 0.2；`0.1.x` 已停止维护。** |
| DSH profile | 打包桌面应用使用 `desktop` · 自建 `dsh web` 使用 `web` · CLI 运行时使用 `headless` |
| 运行环境 | Node ≥ 24.22.3（host，随 DSH 运行时）+ React 19 客户端；无外部服务依赖 |
| 共存关系 | 与任何其他状态栏/TPS 插件互不干扰：实时速率在客户端折叠本会话自己的事件窗口，**不读取任何对等插件的投影**；本插件自有的 `sessionModel` / `sessionUsage` 两个键命名空间独立，任何对等插件的键名、`stateVersion` 或注册先后都无法顶掉底栏的 TPS |

### 桌面版移植改了什么（0.2.0）

DSH 0.2.0 移除了 `@deepseek-ai/dsh-client-runtime`，并把旧 Conversation 快照承载的数据拆到了不同位置。本版本线即针对该结构完成移植：

- **会话数据搬家。** 消息节点、轮次时间、流式 partial 与运行中的工具调用现在来自 Chat 目标（`useChat`），生命周期事实（`running`、`lastAgentError`）来自会话快照（`useSession`），排队消息数来自输入框收件箱（`useInput`）。
- **后台任务来自一个已被移除的字段。** `SessionListState.jobsBySession` 已不存在；任务段现在读取客户端任务花名册（`ctx.jobs`），与桌面版自身的会话头部任务列表同源。
- **实时 TPS 移入浏览器。** 0.2.0 不再有持久化的 `assistant/chunk` 事件，原先提供速率的 host 投影不再收到输入。底栏改为在客户端折叠本会话自己的实时流——估算器不变，测速改用滑动窗口，不再依赖流的送达粒度。
- **`agent preset` 段已下线**（`SessionSummary.agentPreset` 不再存在；0.2.0 仅把预设暴露给新会话的 Hero 芯片）。该段本来就是默认关闭；已保存的配置中若仍列有它，会在加载时被过滤掉。
- **构建不再需要 DSH 源码检出。** 插件编译所依赖的 DSH 包以 `0.2.0-rc.2` 精确钉为 devDependencies；`pnpm install && pnpm run build` 就是全部。

### 0.2.1 改了什么

DSH 0.2.1 把输入框统计拆成了两个 `conversation.composer.dock` 条目——`activity`（order 0）与 `usage`（order 1）。原来单一的 `stats` id 不再能替换任何内置条目，于是底栏与内置胶囊并排重复渲染。本版本同时接管两个 id，并把原生风格的上下文圆环直接渲染在底栏右侧；圆环显示期间隐藏原生组件。

### 0.2.2 / NEXT 2.0.23 改了什么

`@deepseek-ai/dsh-client-ui-primitives` 不再导出 `useAnchoredPosition`——这是本插件用来给上下文圆环面板定位的宿主内部 hook。import 照样能编译通过，于是在这些版本上，圆环的首帧渲染会在 `conversation.composer.dock` 条目**内部**抛出 `TypeError: … useAnchoredPosition is not a function`。宿主会把这个条目判为崩溃并跳过，而本插件又以更低优先级遮蔽了 `activity` / `usage` 两个原生条目，原生底栏同样回不来——整条状态栏直接消失（issue #4，最初报告于 NEXT `2.0.23-next`）。

从 `0.3.2` 起，底栏需要的能力由插件自己持有：

- **定位与外部点击关闭的 hook 改为插件本地实现。** `src/client/host.ts` 自己实现了锚点定位与外部点击关闭（从被替换掉的 0.2.0 API 移植），宿主再怎么调整也删不掉它们。
- **其余宿主 primitive 一律防御式读取。** 宿主不再导出的符号会降级成本地替身——例如 `Tooltip` 缺失只损失悬浮气泡、不会毁掉整行——而不是在首帧抛错。
- **即便仍然渲染失败，也会回落到原生底栏。** dock 条目现在包在错误边界里：首帧渲染失败即释放接管，DSH 自己的 `activity` / `usage` 与上下文计量器回归，插件的其余部分（齿轮菜单、设置页、用量对话框）继续可用；下一次修改设置会重试接管。
- **`scripts/smoke-client.mjs` 把这份契约固定下来。** `pnpm run smoke`（也是 CI 的一步）会按 shell 的方式加载 `lib/client.js`，逐个校验模块请求与它读取的每个 primitive 是否落在本版本线支持的宿主面上，并在开启上下文圆环的情况下渲染 dock 条目。

### 0.3.0 改了什么

本插件在 DSH `0.3.0-rc.1` 上无需界面层改动（槽位、`Menu`、CSS 令牌、原生计量器的 aria-label 都没变），需要跟的只有三处宿主契约：

- **投影注册改为可等待的句柄。** `ctx.sessionProjections.register()` 从 `0.2.1-rc.2` 起返回 `Promise<ProjectionHandle>`，不再是可调用的 disposer；`ctx.effect(() => register(...))` 会把一个非 disposer 交给 cordis（被判 `Invalid effect` 并静默释放该 effect）。注册本身绑定插件 fiber、无需手动释放，现在直接 `void register(...)`。
- **`wire.summary: false`。** 0.3 的会话列表摘要会携带每个未标记的客户端可见投影；`sessionUsage` 的逐条 ledger 会随会话线性增长，因此两个投影都只出现在已打开会话的完整快照里。
- **构建基准上移。** devDependencies 钉到 `@deepseek-ai/dsh-*@0.3.0-rc.1`、`@deepseek-ai/cordis@~4.2.0`、`react`/`react-dom@^19.3.1`；`zod` 对齐 DSH 自身的 `4.6.6`（两份 zod 声明会让投影的 `stateSchema` 类型不兼容）。`SessionProjectionStateMap` 增补已删除——0.3 不再有这个接口。

### 0.4.0 改了什么

DSH `0.4.0-alpha.1` 移除了 Chat 的兼容快照，本版本按新的 `ChatSnapshot` 契约重写了相关读取路径：

- **不再读取 `ChatSnapshot.legacy`。** `useChat` 现在返回完整的 Chat 目标快照：用 `snapshot.order` 与 `snapshot.nodes.get(key)` 遍历可见行，用 `snapshot.timeline.turns` 读取轮次边界。
  - 状态段直接检查可见的 `assistant-step`（`status === 'running'`）和尚未结算的 `tool-call`，不再读取已移除的 `partial` / `runningCalls`。
  - AI 运行用时改为累加 `timeline.turns` 中每个 `turn.start.time` 到 `turn.end.time` 的跨度。
  - 逐步用量历史改为从已结算的 `assistant-step.data.finalNode` 读取 `seq` / `time` / provider 用量，并保留 `sessionUsage` 的逐模型、逐时段计价。
  - 错误计数仍统计 `turn-error` / `turn-max-tokens`，模型重试则按其 `attempts` 链的实际尝试次数计数。
- **活动统计只依赖 `sessionStats` 投影。** 按 DSH 升级指南，移除了从旧可见窗口回退折叠耗时、TTFT 和解码速度的逻辑；缺少该投影时这些段自动隐藏，Token 与缓存命中仍由 `tokenUsage` 提供。
- **构建基准上移。** devDependencies 钉到 `@deepseek-ai/dsh-*@0.4.0-alpha.1` 与 `@deepseek-ai/cordis@~4.2.2-alpha.3`，`engines.dsh` 收窄为 `^0.4.0-alpha.1`。已保存的本地配置与价格手册无需迁移。

## Install（安装）

下面每条安装路径都作用于一个 DSH profile。打包的桌面版应用运行名为 **`desktop`** 的 profile；自建的 `dsh web` 通常运行 `web`。

### 桌面版应用 —— 应用内安装（最简单）

1. 打开左侧边栏的 **「插件」** 页面。
2. 点击 **「添加插件」**，填入包名 `@bananiceee/dsh-status-bar`，然后点 **「安装」** 确认。
3. 安装完成后点击 **「立即启用」**。
4. 若对话框提示「更改将在下次启动生效」，重启应用即可。

在应用内安装与用终端命令安装写入的是同一个 profile，因此下面两条路径可以互换。

### 桌面版应用 —— 终端安装

```sh
# 桌面版线的最新发布版
dsh plugin --profile desktop add @bananiceee/dsh-status-bar

# 或钉住确切版本
dsh plugin --profile desktop add @bananiceee/dsh-status-bar@0.4.0
```

### 自建 Web / CLI

```sh
dsh plugin --profile web add @bananiceee/dsh-status-bar@0.4.0
```

### 其他来源

```sh
# 从本地目录装配（profile 级）
dsh plugin --profile desktop add ../dsh-status-bar

# 从 GitHub 仓库安装
dsh plugin --profile desktop add github:Starlight-bananice/dsh-status-bar

# 或安装固定版本的 release tgz —— 不可变且带版本号（随每个 GitHub
# release 附带；适合不便直连 git 仓库的场景）
dsh plugin --profile desktop add https://github.com/Starlight-bananice/dsh-status-bar/releases/download/v0.4.0/bananiceee-dsh-status-bar-0.4.0.tgz
```

> **提示：** pnpm 11 对刚发布的包强制 24 小时 `minimumReleaseAge`——若某个当天发布的版本被拒绝，在 `dsh plugin add` 命令后追加 `--config.minimumReleaseAge=0`。

> **提示：** pnpm 从 `codeload.github.com` 获取 GitHub 上的包，且不读取你的 git 代理配置。若安装卡住或因网络错误失败（如 `error (23)`），请先导出 HTTP(S) 代理再重试：`export HTTPS_PROXY=http://127.0.0.1:7890 HTTP_PROXY=http://127.0.0.1:7890`。

> **自 v0.1.5 起：** 构建产物 `lib/` 已随仓库提交——git 安装后开箱即用，**无需任何构建步骤**。添加插件、重启应用，即可使用。

### 升级

```sh
# npm 安装：直接更新到 registry 上的最新版本
dsh plugin --profile desktop update @bananiceee/dsh-status-bar

# 或重新 add 钉住的版本（应用内页面暂不支持自动更新：
# 请先卸载，再安装新版本）
dsh plugin --profile desktop add @bananiceee/dsh-status-bar@0.4.0

# github: 安装——pnpm 会把不带 ref 的 github: 依赖钉在首次安装时解析到
# 的 commit，`dsh plugin update github:...` 只会提示 "Already up to date"
# 并保留旧构建。升级请用重新 add：
dsh plugin --profile desktop remove @bananiceee/dsh-status-bar
dsh plugin --profile desktop add github:Starlight-bananice/dsh-status-bar#v0.4.0
```

### 禁用

- **切换回原生底栏** —— 在 设置 → 状态栏 或输入栏齿轮菜单中勾选**使用原生底栏**，插件会立即释放两个 dock 条目，恢复 DSH 自带底栏（含上下文圆环）；取消勾选即可切回插件底栏。
- **只隐藏插件底栏** —— 客户端总开关（设置 → 状态栏，或输入栏的齿轮菜单）可立即关闭插件底栏；host 侧投影与用量账本仍在继续运行。
- **完全停止插件** —— 在应用内「插件」页面禁用它（或从 profile 的 `bundles` 列表中移除）；重新启用即可恢复。

### 卸载

```sh
dsh plugin --profile desktop remove @bananiceee/dsh-status-bar
```

卸载后内置的 activity 与 usage 统计控件自动恢复（两个遮蔽单元格均被释放）。**数据残留说明：** 浏览器 `localStorage`（`dsh.statusBar.v1`）与 host 侧用量文件（见 [权限与数据](#permissions--data权限与数据)）不会自动删除——需要彻底清除时请手动删除。

## Quick start（快速上手）

1. 先按上文安装；若安装程序要求，重启应用。
2. 开始一个会话——底栏默认显示：状态 · 模型 · 轮次 · 耗时 · 速度 · 缓存命中 · Token · 上下文 · TPS · AI 运行用时 · 任务 · 队列 · 错误。
3. 打开 **设置 → 状态栏**（设置导航中独立的分区，名称为 `Status Bar`），开关/排序信息段、开启换行、切换原生底栏，或一键重置。
4. 想要费用估算？把你在用的模型加入**模型价格手册**：

   ```sh
   # 在 设置 → 状态栏 → 模型价格手册 中：
   # 模型 "deepseek-flash" → 输入 2 / 缓存命中 0.04 / 缓存写入 0 / 输出 8（每 1M tokens，CNY）
   # 一键「套用 DeepSeek 官方规则」：北京时间工作日 09:00–12:00、14:00–18:00 为峰时，
   # 其余时段（含周末、法定节假日、调休休息日全天）为谷时，谷时价为峰时价的一半
   ```

   底栏随即显示如 `≈¥0.0123` 的当前会话费用；该数字是各模型用量 × 该模型自身价格之和（会话中途切换模型时，每一部分都按各自的费率计价）。点击齿轮旁的图表按钮可打开「用量与费用」弹窗（统计卡、费率卡、分页的用量历史——每页 20 条、最多 10 页——含输入 / 缓存命中 / 输出 / 费用列，以及带 ‹ › 周期翻页的逐模型费用趋势图）。

## Configuration（配置）

全部配置都在客户端，存于浏览器 `localStorage` 的 **`dsh.statusBar.v1`** 键下，通过设置页或输入栏齿轮菜单修改。

| 配置项 | 默认值 | 含义 |
|---|---|---|
| `enabled` | `true` | 总开关；`false` 时整条底栏隐藏 |
| `wrap` | `true` | 允许底栏在输入卡片宽度内换行多行显示，而非截断省略（两种模式下底栏都不会超出输入框边界） |
| `segments` | 13 开 / 3 关（见下） | 已启用的信息段有序列表 |
| `cost.currency` | `CNY` | 费用显示币种（`CNY` / `USD`） |
| `cost.models` | `{}` | 用户维护的模型价格手册（模型 id → 价格 + 时段） |
| `calendar.dayRules` | `true` | 按工作日/节假日区分峰谷；关闭后仅按时钟时段判断（旧版行为） |
| `calendar.autoFetch` | `true` | 自动向 host 路由拉取并缓存节假日日历 |
| `calendar.overrides` | `[]` | 手动例外日期（`{date, kind: off/work/auto, label}`），优先级高于已发布的日历 |

**默认信息段状态：** 开启——状态、模型、轮次、耗时、速度、缓存命中、Token、上下文、TPS、AI 运行用时、任务、队列、错误；关闭——标题、工作区、费用。

**模型价格手册条目**（新增模型时填入的默认值，即 DeepSeek 官方现价，每 1M tokens）：峰时输入 `2` / 缓存命中 `0.04` / 输出 `8`，谷时输入 `1` / 缓存命中 `0.02` / 输出 `4`，缓存写入 `0`；峰谷计价默认开启，时区默认 `Asia/Shanghai`（DeepSeek 的规则以北京时间为准），峰时时段为工作日 `09:00–12:00`、`14:00–18:00`，周末与法定节假日/调休休息日全天按谷时。已有配置不会被覆盖，但旧版（v1）配置会被补齐为新字段：原时段保留原有「所有日期都生效」的行为，周末与节假日全天谷时开关默认打开——如需完全保持旧行为，把「按工作日/节假日区分峰谷」关掉即可。

**节假日日历**：DeepSeek 按中国法定节假日与国务院调休安排判定工作日，这些日期每年重新公布，因此插件不写死日期。点击「刷新日历」会请求插件自身的 host 路由 `/status-bar/api/holidays`，由 host 拉取公开数据源（holiday-cn，转录自国务院通知）并缓存到 `<DSH_HOME>/dsh-status-bar/holidays.json`；日历或某一年不可用时自动回退为「仅按星期判断」，设置页会显示原因，也可在下方手动添加例外日期。

**环境变量：** `DSH_HOME`（host 侧）——插件本地数据的基准目录（默认 `~/.dsh`）。无其他环境变量，无密钥，无 Token。

**信息段速查**（全部 16 个均可开关；上下文圆环固定在右侧，其余可排序）：

| 段 | 内容 | 数据源 |
|---|---|---|
| 状态 | ● 运行中 / 空闲 / 出错状态点 | 会话快照 `running` / `lastAgentError` + chat `assistant-step` / `tool-call` 的运行态 |
| 模型 | 最近一次响应的模型 | `sessionModel` 投影（host 折叠 assistant/message 事件） |
| 标题 | 会话标题（超长截断） | `SessionSummary.displayTitle` |
| 工作区 | 工作区目录名 | `SessionSummary.cwd` |
| 轮次与步数 | N 轮 · M 步 | `sessionStats` 投影（无投影时隐藏） |
| 模型与工具耗时 | LLM 耗时 · 工具调用耗时 | `sessionStats` |
| TTFT 与解码 | 平均首 Token · tok/s | `sessionStats` |
| 缓存命中 | 提示词缓存命中占比（两位小数，上限 99.99%） | `tokenUsage` |
| Token | 计费输入/输出总量 | `tokenUsage` |
| 上下文圆环 | 右侧圆环 + 点击展开构成面板 | `contextPressure`、`contextBreakdown` |
| 实时 TPS | 当前生成速率（默认开启） | 客户端折叠会话事件窗口（`assistant/live-chunk`）；分块感知的 token 估算（约 4 字符/token + 块/角色框架开销，`block-end` 时按整块重新计价），在 1.5 秒滑动窗口内测速，因此该数值不受流的送达粒度影响；provider 上报的精确用量到达后切换为上报速率，会话未在生成时显示 0 |
| AI 运行用时 | 各轮处理时长之和，轮次之间的空闲不计入；运行时每秒走动 | chat `timeline.turns` 的 `start` / `end` 时间 |
| 费用估算 | ≈¥0.0123（默认关闭） | `sessionUsage` 投影——每个模型的用量 × 其自身生效价格；峰谷由「工作日/周末/节假日 + 时段」规则在该步发生时刻判定，跨模型求和 |
| 后台任务 | 运行中的后台任务 | `ctx.jobs` 花名册（与桌面版自身的会话头部任务列表同源） |
| 队列 | 排队中的消息 | 输入框收件箱（`useInput` → `queue`） |
| 错误 | 失败/重试/超限计数（仅 >0 时显示；重试按尝试次数计） | chat 可见节点折叠 |

## Permissions & data（权限与数据）

| 类别 | 插件会触及什么 |
|---|---|
| 文件 | host 侧把用量账本写入 `<DSH_HOME>/dsh-status-bar/usage.jsonl`（默认 `~/.dsh/dsh-status-bar/usage.jsonl`；每条 assistant 消息一条记录：时间戳、模型、input/cacheRead/cacheWrite/output token 数）。内存中的历史为 120 天滚动窗口。 |
| 网络 | 客户端只访问插件自身的本地 webserver 路由（与 DSH Web UI 同源，`127.0.0.1`）：`/status-bar/api/usage` 提供图表分桶数据，`/status-bar/api/holidays` 提供节假日日历。仅在你点击「刷新日历」或缓存过期（12 小时）时，host 才会向公开数据源 `cdn.jsdelivr.net`（holiday-cn 数据集）发起一次 GET 以更新日历——关掉「自动获取」即完全不出站。 |
| 凭据 | **无。** 插件从不读取、存储或传输 API 密钥、Token 或 Cookie。 |
| 用户数据 | 客户端：`localStorage["dsh.statusBar.v1"]`（底栏配置 + 价格手册 + 节假日例外）、`localStorage["dsh.statusBar.holidays.v1"]`（节假日日历缓存）——不含任何对话内容。host 侧：用量账本（仅 token 计数）与 `holidays.json` 日历缓存；均不含提示词、消息、文件内容。 |

## Troubleshooting（故障排查）

| 现象 | 原因与处理 |
|---|---|
| 底栏不显示 | 总开关被关闭，或当前处于原生底栏模式 → 在 设置 → 状态栏 或齿轮菜单中启用插件底栏 / 取消勾选**使用原生底栏**。`localStorage` 被清空？配置会重置为默认值。全新安装后请重启一次应用。 |
| 从 0.1.x 升级后什么都加载不出来 | 属于预期现象——`0.1.x` 版本线无法在 0.2.x 桌面版上运行。先卸载它，再把 `0.2.x` 安装到 `desktop` profile。 |
| TPS 段为 0 / 空白 | 本会话尚未开始流式输出，或流已经结束（没有活跃生成时按设计显示 0）。每次重试都会重启测量窗口。 |
| TPS 与其他插件冲突 | 设计上不存在——本插件**不注册任何共享投影键**。实时速率在客户端折叠本会话自己的事件窗口，因此其他状态栏/TPS 插件无法顶掉或遮蔽它。 |
| 费用估算缺失 | 会话所用的模型都不在价格手册中（或价格全为 0）→ 在 设置 → 状态栏 → 模型价格手册 中添加。费用按手册费率估算（逐模型、平峰或峰谷），并非 provider 账单。 |
| 费用比账单偏高/偏低 | 先看价格手册里该模型的时段徽标（峰时/谷时及其原因）：若是「非峰时时段」但实际应为峰时，检查时段是否填成了 24 小时制 `09:00`（本插件按 24 小时制解析）；若是周末/节假日判错，点「刷新日历」更新节假日日历，或手动添加例外日期。 |
| 节假日日历获取失败 | 设置页会显示失败原因并回退为「仅按星期判断」（周末仍按谷时，调休上班日会判成谷时）。可稍后重试，或手动添加例外日期；也可关闭「自动获取」以避免任何出站请求。 |
| 用量图表为空 | 该时段内还没有带 provider 用量上报的 assistant 消息，或 `DSH_HOME` 指向了别处（核对上面 `usage.jsonl` 的位置）。 |
| 升级后界面异常 | 硬刷新窗口（客户端 bundle 可能过期），并在应用内「插件」页面核对插件版本。 |
| 不确定当前装的是哪个版本 | 在终端（macOS/Linux）执行：`node -p "require(process.env.HOME + '/.dsh/profiles/desktop/node_modules/@bananiceee/dsh-status-bar/package.json').version"`——自建 web profile 时把 `desktop` 换成 `web`。 |

**日志：** 插件自身不写任何日志文件——host 侧诊断信息出现在 DSH host 进程输出中，客户端问题见浏览器 devtools 控制台。

**回滚：** 设置页提供一键**重置**（恢复全部默认值）。插件本体：卸载 → 用 `dsh plugin --profile desktop add <pkg>@<version>` 重新添加旧版本；移除插件后内置统计控件始终自动恢复。

## Development（开发）

```sh
pnpm install            # devDependencies：typescript / tsdown / react / @types，以及本插件编译所依赖的 DSH 包（精确钉在 @deepseek-ai/*@0.4.0-alpha.1）
pnpm run build          # host tsc → lib/，客户端声明 → lib/types/client，tsdown → lib/client.js
pnpm run typecheck:client   # 仅做客户端类型检查
pnpm run verify         # 重新构建，并在提交的 lib/ 与 src/ 不一致时报错
```

`lib/` 下的构建产物**已提交入库**（自 v0.1.5 起），因此普通 git 安装无需任何构建步骤；上面的命令用于在发版前刷新产物。如今这里的任何一步都不再需要 DeepSeek Harness 源码检出：插件编译所依赖的每一个 `@deepseek-ai/*` 包都是精确钉住的 devDependency，从本包自己的 `node_modules` 解析。host 侧源码为纯 TypeScript（Cordis 插件），客户端源码为 React + DSH client UI slots。

**保持 `lib/` 与源码同步：** 执行 `pnpm install --frozen-lockfile`（可复现的重建使用 `pnpm-lock.yaml` 钉住的精确工具链），推送前执行 `pnpm run verify`（`scripts/verify.sh` 会重建 host + client，并在提交的 `lib/` 与 `src/` 出现漂移时报错）。仓库还附带一个 pre-push hook，只要 push 触及 `src/` 或构建配置就会自动运行它——启用一次即可：

```sh
git config core.hooksPath .githooks
```

`lib-sync` GitHub Actions 工作流在 CI 中强制同一约束：每次 push/PR 跑一次快速的产物完整性检查，触及 `src/` 的 PR 与手动触发时再跑一次完整的「重建 vs `lib/`」漂移检查。

**贡献方式：** fork 本仓库，从 `main` 开分支并提交 PR——欢迎小而聚焦、描述清晰的改动。Bug 请通过 Issues 反馈，附上 DSH 版本（含桌面版应用版本）、浏览器与最小复现步骤。

## License & security（许可证与安全）

- **许可证：** [MIT](LICENSE)（© 2026 Starlight-bananice）。
- **安全：** 本插件不持有任何凭据、不发起任何网络调用，攻击面就是 DSH host 进程本身。如需私下报告安全问题，请使用本仓库的 GitHub **Security Advisories**（https://github.com/Starlight-bananice/dsh-status-bar/security/advisories/new）——漏洞请勿提公开 Issue。
