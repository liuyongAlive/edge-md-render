# 隐私政策（Privacy Policy）

> 用途：提交商店时填写 `Privacy Policy URL`。这份文本需要托管在一个可公开访问的稳定 URL 上（例如 GitHub Pages、Gist 或你自己的站点），然后把这个 URL 填进 Partner Center。
> 语言：中文正文 + 英文摘要；如只填一个 URL，建议用英文版本或中英双语页面。

---

## Markdown 渲染助手 — Forgejo 文本附件（隐私政策）

生效日期：2026-11-23

本扩展用于把纯文本页面（例如自托管 Forgejo/Gitea 的 Markdown 附件）渲染为带格式的文档，并提供代码高亮、Mermaid 图表、源码编辑与另存为 .md 的功能。

### 数据收集

**我们不收集、不上传、不共享任何用户数据。**

- 扩展没有后端服务，不向任何服务器发送页面内容、文件内容、网址或使用统计。
- 扩展不包含任何分析、广告或遥测 SDK。
- 扩展不读取与当前匹配页面无关的浏览历史、Cookie 或其他网站内容。

### 本地存储的数据

| 数据 | 存储位置 | 用途 | 是否离开设备 |
|---|---|---|---|
| 用户设置（匹配地址、主题、自动渲染、高亮、Mermaid 开关） | Chrome/Edge `storage.sync` | 记住偏好设置 | 仅通过浏览器账号同步到用户自己的其他设备 |
| 编辑中的草稿 | 当前页面的 `localStorage` | 刷新页面后恢复未保存的编辑 | 否 |
| 已另存的文件 | 用户通过文件选择器或下载指定的本地路径 | 保存编辑结果 | 否 |

### 权限说明

- `storage`：保存上述设置。
- `declarativeNetRequest`：仅在用户开启"强制内联显示"时，修改匹配附件 URL 的响应头，使浏览器显示文本而非下载。
- `scripting`：仅在检测到 Mermaid 代码块时，注入扩展包自带的 Mermaid 库。该库随扩展分发，不来自远程服务器。
- `host_permissions: <all_urls>`：读取用户正在查看的页面文本以便渲染；仅在用户配置的匹配页面上生效。

### 第三方库

以下开源库随扩展一起打包，运行时不从外部加载：
marked（Markdown 解析）、DOMPurify（HTML 净化）、highlight.js（代码高亮）、Mermaid（图表渲染）。

### 数据处理方式

所有解析、净化、高亮与渲染都在用户浏览器本地完成。渲染后的内容仅显示在当前页面中。

### 联系我们

如有隐私相关问题，请在商店列表页提供的支持联系方式处联系开发者。

---

## English summary

**Privacy Policy — Markdown Renderer for Forgejo Text Attachments**

Effective date: 2026-11-23

This extension renders plain-text pages (such as Markdown attachments on self-hosted Forgejo/Gitea instances) into formatted documents, with syntax highlighting, Mermaid diagrams, source editing and "Save as .md".

**We do not collect, upload, or share any user data.** The extension has no backend, contains no analytics/advertising/telemetry SDK, and never transmits page content to any server.

Data stored locally: user preferences in `storage.sync` (synced only to the user's own browser account); edit drafts in the current page's `localStorage`; saved files at a path chosen by the user. All parsing and rendering happen locally in the browser. marked, DOMPurify, highlight.js and Mermaid are bundled with the extension and are never fetched remotely.
