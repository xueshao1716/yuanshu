---
name: 元枢工作台概览
description: 工作台概览的平面布局，配色随全局主题。
colors:
  board-bg: "#0b1625"
  board-line: "#344c5e"
  board-text: "#edf5f7"
  board-muted: "#b1c3ce"
  board-mint: "#b0e7df"
  primary-ink: "#09201f"
  hover-surface: "#213c4c"
typography:
  headline:
    fontSize: "clamp(22px, 2.2vw, 30px)"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "-.02em"
  row:
    fontSize: "13px"
    fontWeight: 500
  body:
    fontSize: "14px"
    lineHeight: 1.6
  label:
    fontSize: "12px"
rounded:
  surface: "var(--pi-r-lg)"
  button: "8px"
spacing:
  actions: "10px"
  row: "12px"
  panels: "32px"
  mobile-panels: "12px"
  mobile-sections: "24px"
components:
  button-primary:
    backgroundColor: "{colors.board-mint}"
    textColor: "{colors.primary-ink}"
    rounded: "{rounded.button}"
    padding: "10px 18px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.board-text}"
    rounded: "{rounded.button}"
    padding: "10px 18px"
---

# Design System: 元枢工作台概览

## Overview

已批准的方向是深蓝底色、薄荷青强调与安静的工作界面。本文件描述已实现的概览主区域，不设定新的品牌隐喻，不替代全局主题、聊天界面、改动验收或天团的视觉约定。

依据同目录样式与组件、`../../pages/Board.tsx` 和首页设计说明提取。实现以会话、当前执行和最近交付为首屏内容；工作记录与用量默认折叠。未发现 PRODUCT.md；本记录来自源码，不代表像素级视觉验收。

## Colors

背景、正文、分隔线和强调色继承当前主题令牌。深蓝与薄荷色保留为局部回退值。主按钮字色跟随主题的对比色。

## Typography

字体继承全局 `body` 的 `var(--pi-font-sans)`，本区域未指定新字体。默认全局栈为 `-apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`，主题可以覆盖，因此不把默认栈固化为局部字体规则。

最近会话名直接作为欢迎标题。加载、错误和空态各自使用简短标题。面板标题和操作文字为 14px、字重 550；行标题为 13px、字重 500；行内说明为 12px。会话预览最多两行；行标题单行省略；会话名称允许断行。

## Layout

页面容器最大宽度 1080px。概览主区域内边距 `clamp(18px, 3vw, 32px)`，桌面网格为 `minmax(0, 1.7fr) minmax(220px, 1fr)`：欢迎在左，快捷入口在右，两块状态面板在下一行。区域行列间距分别为 22px、32px。状态区等宽双列，与上方用细线分隔。「昨夜」有数据时占一整行。

视口宽度不超过 640px 时改为单列，视觉和文档顺序均为欢迎、状态面板、快捷入口；状态面板依次为正在执行、最近交付。快捷入口移除左侧边线，状态区与快捷入口改用横线分隔。

工作台视图切换沿用外围样式：低于 `md` 断点使用原生选择框，桌面使用分段按钮；这与概览内部的 640px 断点不同。

## Elevation & Depth

概览使用一层主题底色。执行和交付与概览共用背景，用间距与分隔线区分。

## Shapes

概览和按钮使用 surface、button 圆角。运行点为直径 6px 的圆形，颜色随主题强调色。

## Components

- 欢迎与会话：按有效更新时间选择最近会话，缺失或无效时回退创建时间。有会话时主操作为继续会话，新建对话为次操作；无会话时只保留主操作新建对话。新建会清空当前会话选择再进入聊天。读取中、空结果和错误分别显示；更新失败而有缓存时明确提示上次读取的记录。
- 正在执行：合并当前会话运行、实际运行中的定时任务以及 running/active/waiting 子代理记录。历史工作说明不作为运行证据。无关联会话的运行行禁用；子代理行进入天团，定时任务行进入任务页。部分读取失败明确提示，已有记录仍可展示；仅在数据齐全且无记录时显示空闲状态。
- 最近交付：按交付时间降序，最多显示四项。有可打开路径时在新窗口打开文件，无路径时进入资产页。加载、错误与空态分别呈现；缓存伴随错误说明，空态提供去创作入口。
- 快捷入口：创作、任务、天团协作、模型配置四项。入口仅显示短标签，最小高度 44px，运行及交付行最小高度 66px，主次按钮最小高度 46px，面板文字链接最小高度 44px。
- 交互状态：键盘焦点使用主题强调色 2px 轮廓并向外偏移 4px。只有支持悬停的设备启用 hover；禁用按钮透明度为 .65，使用默认光标。错误提示使用 alert，运行和交付加载提示使用 status。

## Do's and Don'ts

- Do 保留区域内的颜色作用域，并继承用户的全局字体选择。
- Do 区分加载、失败、缓存和真实空结果，保留可用的下一步入口。
- Do 在手机端保持欢迎、状态面板、快捷入口的顺序与可触达尺寸。
- Don't 把历史记录或请求失败呈现为当前执行状态或成功空结果。
- Don't 在本记录中追加未实现的透明材质、字体、动画或品牌隐喻。
