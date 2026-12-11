# Markdown 渲染助手 — Forgejo 文本附件

一个 Microsoft Edge / Chrome 扩展（Manifest V3）：把纯文本页面（自托管 Forgejo / Gitea 的附件、本地 `.md` 文件）按 Markdown 渲染成排版清晰的文档。

> 界面支持 **中文 / English / 日本語**，跟随浏览器界面语言自动切换。

## 功能

| 功能 | 说明 |
|---|---|
| 自动渲染 | 命中匹配规则的纯文本页面直接渲染，右上角工具栏可随时「查看源码」 |
| 代码高亮 | 内置 highlight.js，覆盖 JS/TS/Python/Java/Go/Rust/SQL/YAML/JSON/Bash 等，浅深色主题 |
| Mermaid 图表 | `mermaid` 代码块及 `erDiagram` / `flowchart` / `gantt` / `pie` 等图类型标记均渲染为 SVG，库随包内置、按需加载 |
| SVG / Canvas | `svg` 代码块与内联 `<svg>` 直接渲染；`canvas` 代码块在沙箱 iframe 中运行绘图代码 |
| 编辑与另存 | 页面内分栏编辑 + 实时预览，`Ctrl+S` 另存为 `.md`，草稿自动暂存 |
| 导出 HTML | 生成单文件自包含 HTML，样式、高亮、图表全部内嵌，离线可开 |
| 本地目录 | 独立编辑器页左侧可浏览本地目录，切换文件查看与编辑 |
| 快捷规则 | 弹窗里点「将当前站点加入规则」，当前站点立刻纳入渲染范围 |

## 安装（开发者模式）

1. 下载仓库代码（或 `store/edge-md-render-v1.1.1.zip` 并解压）。
2. 打开 `edge://extensions`（Chrome 为 `chrome://extensions`），开启「开发人员模式」。
3. 点「加载解压缩的扩展」，选择包含 `manifest.json` 的目录。
4. 若需渲染本地文件，在扩展详情里开启「允许访问文件 URL」。

## 默认匹配规则

```
http://127.0.0.1:3000/attachments/*
http://10.126.126.1:3000/attachments/*
file:///*.md
file://wsl$*.md
```

在选项页可增删（每行一条，支持 `*` 通配符），也可用弹窗的「将当前站点加入规则」一键添加。旧配置若只有 `http://10.126.126.1:3000/attachments/*` 一条，会自动迁移为上面 4 条。

## 目录结构

```
manifest.json        扩展清单（MV3）
background.js        默认设置、动态规则同步、按需注入 Mermaid
content.js           核心：匹配判定、渲染、工具栏、编辑器、导出
i18n.js              轻量词典（中/英/日），以中文原文为 key
styles.css           渲染样式与界面样式
popup.html/js/css    工具栏弹窗
options.html/js      选项页
editor.html          独立编辑器页（含左侧目录栏入口）
files.html/js/css    本地目录浏览（File System Access API）
canvas-runner.html   沙箱页，运行 ```canvas 代码
export.css           导出 HTML 时内联的样式
lib/                 marked / DOMPurify / highlight.js / mermaid
docs/                GitHub Pages 用隐私政策
store/               上架文案、图标与发布包（不参与扩展运行）
```

## 隐私

扩展不收集、不上传任何文档内容或个人数据，所有解析与渲染都在浏览器本地完成，不连接任何第三方服务器。

隐私政策：<https://liuyongAlive.github.io/edge-md-render/privacy-policy.html>

## 上架材料

`store/` 目录内含商店文案、权限理由、审核说明、图标与可直接上传的 zip 包，详见 [`store/0-README.md`](store/0-README.md)。
