# DeepSeek Chat Demo

> 用 SolidJS + ew-solid-ui 复刻。

[中文](README.zh-CN.md) · [English](README.md)

用 **Vite + TypeScript + SolidJS** 复刻 DeepSeek 官方 Chat Demo。聊天场景特有的布局、数据流与协议由业务层实现，按钮、图标、弹窗、下拉框、输入框、Markdown、Toast 与跨模块状态容器等通用能力全部来自 **ew-solid-ui 0.0.11**。

## 在线体验

- 自定义域名：<https://ds-chat.eveningwater.com>
- GitHub Pages：<https://eveningwater.github.io/ew-solid-ui-deepseek-chat-demo/>

## 特性

- 流式回复、深度思考、联网搜索、继续生成、重新生成、编辑提问
- 消息分支与版本切换
- Markdown / 代码块 / 公式（KaTeX）/ Mermaid / 引用角标
- 图片与文档附件、拖拽上传、粘贴上传、上传失败重试
- 语音输入、朗读、音色设置
- 会话列表、重命名、删除、历史导入导出（ZIP）
- 深浅色主题、中英文、移动端安全区适配

## 技术栈

| 关注点 | 选型 |
| --- | --- |
| 构建 / 语言 | Vite 6 + TypeScript 5.7 |
| 框架 | SolidJS 1.9（细粒度响应式，无虚拟 DOM） |
| 组件库 | ew-solid-ui 0.0.11 |
| 状态 | `createMemoryStore`（`ew-solid-ui/headless`） |
| 本地存储 | IndexedDB（会话/附件）+ localStorage（设置） |
| 流式协议 | 手写 SSE 解析器 |
| 内容渲染 | ew-solid-ui Markdown + KaTeX + Mermaid + Prism |

## 快速开始

```bash
pnpm install
pnpm dev        # http://localhost:8090
```

首次打开需要在设置里填入 DeepSeek API Key。API 地址通过 `vite.config.ts` 的 `__API_ORIGIN__` 注入，默认是 `https://api.deepseek.com`。

其他脚本：

```bash
pnpm typecheck
pnpm build
```

## 目录结构

```text
src/
├── app/            # 页面壳：App、主题、视口、全局样式
├── components/     # 聊天输入、消息、Markdown、附件、搜索、设置、侧边栏
├── i18n/           # 中英文文案
├── services/       # api / chat / markdown / speech、设置与附件
└── utils/          # 格式化、ID、URL、toast 等小工具
```

## 与组件库的边界

- **通用 UI 与状态**：按钮、图标（含 `upload-picture` 多色插画）、Tooltip、Dropdown、Modal、Select、输入框、Toast、Popover、Markdown（含公式与引用钩子）、`createMemoryStore`。
- **业务实现**：聊天输入区、消息时间线、附件卡片、SSE、持久化、语音录制与朗读。

目标是不重复实现基础组件，也不为了“用组件库”把聊天业务塞进通用组件。