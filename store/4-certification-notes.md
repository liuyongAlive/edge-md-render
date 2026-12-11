# Notes for certification（提交审核时填写）

把下面英文段落复制到 Partner Center 的 `Notes for certification` 输入框。

> NOTE: This extension is designed for self-hosted Forgejo/Gitea instances on private networks, which certification servers cannot reach. However, the extension works on ANY plain-text page once a matching URL pattern is added in Options. Please test with a public plain-text Markdown URL as described below.

## How to test

1. Install the extension and open the toolbar icon → Options.
2. The default match patterns include local and private-network addresses (a private test server), which certification servers cannot reach. **Add this public pattern to test:**
   `https://raw.githubusercontent.com/*`
   Then click Save. (Alternative: open any page and click the toolbar icon → `将当前站点加入规则` / "Add current site to rules" to whitelist that site in one click.)
3. Open a public plain-text Markdown file, for example:
   `https://raw.githubusercontent.com/markedjs/marked/master/readme.md`
   Expected: the raw text is automatically rendered as a formatted document. A floating toolbar appears in the top-right corner.
4. Toolbar checks:
   - `查看源码` ("View source") shows the original Markdown text; `渲染为 Markdown` renders it again.
   - `🖊` (Edit) opens a split editor with the source on the left and a live preview on the right. Typing updates the preview.
   - `另存为` ("Save as") downloads the current Markdown as a `.md` file (or opens the Save dialog on browsers that support `showSaveFilePicker`).
   - `转 HTML` ("Export HTML") generates a single self-contained `.html` file with all CSS, code highlighting and diagrams inlined. Open the downloaded file in a browser (the extension is not needed): headings, tables, admonition boxes, highlighted code and SVG graphics must render correctly offline. Mermaid diagrams are converted to inline SVG and Canvas drawings to embedded PNG; no network request or extension resource is required by the exported file.
   - `复制源码` ("Copy source") copies the Markdown to the clipboard.
5. Optional features (all can be toggled in Options):
   - Syntax highlighting: open a Markdown file containing a fenced `js` / `python` code block; tokens should be colored.
   - Mermaid: open a Markdown file containing a `mermaid` code block, or a diagram-type block such as `erDiagram`, `flowchart`, `gantt` or `pie`; an SVG diagram should be rendered. The Mermaid library is bundled in the extension and injected on demand — no network request is made.
   - SVG / Canvas: open a Markdown file containing an inline `<svg>...</svg>` element or a fenced `svg` block; the vector graphic renders inline. A fenced `canvas` block (JavaScript drawing code using the provided `canvas` / `ctx` variables) renders in an isolated sandboxed iframe. The editor toolbar also offers `◇ SVG` and `▤ Canvas` templates.
   - Force inline: enable it in Options if the target server sends attachments as downloads. It only changes `Content-Disposition` for matching URLs.

## Notes

- The UI is localized into Chinese, English and Japanese, chosen automatically from the browser UI language (`chrome.i18n.getUILanguage`). On an English browser the toolbar reads `View source` / `Save as` / `Export HTML`; the Chinese labels quoted above are only for reference.
- The `.md` save dialog reuses the attachment's file name decoded as UTF-8, so non-ASCII names are preserved.
- No login, account, or test credentials are required.
- No network service is operated by the developer; no data is collected.
- The extension does nothing on pages that do not match the configured patterns.
- All parsing, sanitization, highlighting and rendering run locally in the browser.

## 中文对照（备查）

本扩展面向私有网络上的自托管 Forgejo/Gitea，审核服务器无法访问该内网地址。但在选项页添加匹配模式后，扩展可用于任意纯文本页面。请按上述步骤用公开的纯文本 Markdown 地址测试：在选项页添加 `https://raw.githubusercontent.com/*`，然后打开公开的 .md 文件即可看到自动渲染。无需账号或测试凭据，开发者不运营任何服务，也不收集数据。
