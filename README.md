# DeepSeek Chat Demo

> Rebuilt with SolidJS + ew-solid-ui.

[English](README.md) · [中文](README.zh-CN.md)

A replica of the official DeepSeek Chat Demo built with **Vite + TypeScript + SolidJS**. Layout, data flow, and protocols specific to chat are implemented in the business layer, while all generic capabilities — buttons, icons, modals, dropdowns, inputs, Markdown, toasts, and the cross-module state container — come from **ew-solid-ui 0.0.10**.

## Live demo

- Custom domain: <https://ds-chat.eveningwater.com>
- GitHub Pages: <https://eveningwater.github.io/ew-solid-ui-deepseek-chat-demo/>

## Features

- Streaming replies, deep thinking, web search, continue generating, regenerate, edit prompt
- Message branching and version switching
- Markdown / code blocks / math (KaTeX) / Mermaid / citation superscripts
- Image and document attachments, drag-and-drop upload, paste upload, retry on failure
- Voice input, read aloud, voice settings
- Session list, rename, delete, history import/export (ZIP)
- Light/dark theme, Chinese/English, mobile safe-area adaptation

## Tech stack

| Concern | Choice |
| --- | --- |
| Build / language | Vite 6 + TypeScript 5.7 |
| Framework | SolidJS 1.9 (fine-grained reactivity, no virtual DOM) |
| Component library | ew-solid-ui 0.0.10 |
| State | `createMemoryStore` (`ew-solid-ui/headless`) |
| Local storage | IndexedDB (sessions/attachments) + localStorage (settings) |
| Streaming protocol | Hand-written SSE parser |
| Content rendering | ew-solid-ui Markdown + KaTeX + Mermaid + Prism |

## Getting started

```bash
pnpm install
pnpm dev        # http://localhost:8090
```

On first launch, enter your DeepSeek API Key in Settings. The API origin is injected through `__API_ORIGIN__` in `vite.config.ts` and defaults to `https://api.deepseek.com`.

Other scripts:

```bash
pnpm typecheck
pnpm build
```

## Project structure

```text
src/
├── app/            # page shell: App, theme, viewport, global styles
├── components/     # chat input, messages, Markdown, attachments, search, settings, sider
├── i18n/           # Chinese and English copy
├── services/       # api / chat / markdown / speech, settings and attachments
└── utils/          # formatting, IDs, URLs, toast helpers
```

## Where the library ends

- **Generic UI and state**: buttons, icons (including the `upload-picture` illustration), Tooltip, Dropdown, Modal, Select, inputs, Toast, Popover, Markdown (with math and citation hooks), `createMemoryStore`.
- **Business implementation**: the chat input area, message timeline, attachment cards, SSE, persistence, voice recording and read aloud.

The goal is to avoid reimplementing primitives without forcing chat-specific logic into generic components.