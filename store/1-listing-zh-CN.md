# Edge 加载项商店文案（zh-CN）

> 提交位置：Partner Center → Store listings → Details for 中文(简体)
> 注意：`Extension name` 来自 manifest 的 `name`，`Short description` 来自 manifest 的 `description`，两者在商店页只读；改这两项要改 manifest 并重新上传 zip。Edge 没有标准的 `short_description` manifest 字段。长描述 `Description` 在 Partner Center 的 Store listings 表单中单独填写（250–10,000 字符）。

## Extension name（来自 manifest，建议 45 字符内）

Markdown 渲染助手 — Forgejo 文本附件

## Short description（来自 manifest `description`，建议 ≤132 字符）

打开纯文本自动渲染 Markdown，支持代码高亮、Mermaid 图表、源码编辑、另存为 .md 与导出独立 HTML。

## Description（≥250 字符，必填）

把纯文本页面变成排版清晰的 Markdown 文档。

访问自托管 Forgejo / Gitea 的附件链接，或其他以纯文本形式返回的 .md 文件时，浏览器通常只显示未经格式化的原始文本。本扩展会在匹配的页面上自动把文本渲染成带样式的文档，让你直接阅读标题、列表、表格、链接和图片，无需下载再打开编辑器。

主要功能：
• 自动渲染：匹配地址打开后即时渲染，右上角工具栏可随时切回源码。
• 代码高亮：内置 highlight.js，支持 JavaScript、TypeScript、Python、Java、Go、Rust、SQL、YAML、JSON、Bash 等常见语言，浅色/深色主题自适应。
• Mermaid 图表：识别 mermaid 代码块并渲染为 SVG 流程图、时序图等，本地打包、按需加载，不访问外部服务。
• 编辑与另存：在页面内直接编辑 Markdown，右侧实时预览，支持 Ctrl+S 另存为 .md 文件，编辑内容自动暂存到浏览器。
• 导出独立 HTML：点「转 HTML」即可把当前文档生成一个自带样式的单文件 HTML，标题、表格、提示块、代码高亮与图表全部内嵌，可直接分享或离线打开，不依赖扩展或网络。
• 可配置：匹配地址、自动渲染、主题、代码高亮、图表渲染均可在选项页开关。

隐私说明：所有文本解析与渲染都在你的浏览器本地完成；扩展不上传文档内容、不收集个人信息、不连接任何第三方服务器。Mermaid 与 highlight.js 均为扩展包内置的开源库。

## Search terms（最多 7 个，每个 ≤30 字符，总 ≤21 词）

markdown 渲染 forgejo gitea 纯文本 代码高亮 mermaid 编辑器

## Category 建议

Developer Tools（开发工具）或 Productivity（效率工具）

## 截图建议（640×480 或 1280×800，最多 6 张）

1. 原始文本附件页：未渲染时的样子
2. 渲染后：标题、列表、表格排版效果
3. 代码高亮：带语言标签的代码块
4. Mermaid 图表：流程图渲染结果
5. 编辑模式：左侧编辑、右侧实时预览
6. 转 HTML：点工具栏「转 HTML」，展示导出的独立文件在浏览器中的排版效果（也可补一张选项页截图）
