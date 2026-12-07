# 权限理由（Partner Center → Privacy → Permission justification）

> 原则：只声明 manifest 里实际存在的权限，逐项填写，措辞与扩展行为一致。

## storage

**理由（可直接使用）：**
The extension uses the `storage` API to save the user's own preferences (matched URL patterns, theme, auto-render toggle, syntax highlighting and Mermaid toggles) in `storage.sync`, so settings persist across browser restarts. No document content or personal data is stored in extension storage; edited drafts are kept only in the page's `localStorage`.

**中文对照：**
扩展使用 storage API 把用户的个人设置（匹配地址、主题、自动渲染开关、代码高亮与 Mermaid 开关）保存到 storage.sync，使设置在浏览器重启后仍然保留。扩展存储不保存文档内容或个人数据；编辑草稿只保存在页面的 localStorage 中。

## declarativeNetRequest

**理由（可直接使用）：**
Used only when the user enables the optional "force inline" setting. A dynamic rule sets the `Content-Disposition` response header to `inline` for the user-configured text-attachment URLs, so the browser displays the text instead of downloading it. The rule applies only to `main_frame` requests matching the user's patterns; downloads (`download=1`) are excluded. The rule is removed as soon as the setting is turned off.

**中文对照：**
仅在用户开启可选的"强制内联显示"时使用。动态规则把用户配置的文本附件 URL 的 `Content-Disposition` 响应头设为 `inline`，让浏览器直接显示文本而不是下载。规则只作用于与用户匹配模式一致的 `main_frame` 请求，并排除下载链接（`download=1`）。关闭该设置后规则立即移除。

## scripting

**理由（可直接使用）：**
`chrome.scripting.executeScript` injects the locally bundled Mermaid library (`lib/mermaid.min.js`) into the current tab **only when** a `mermaid` code block is detected in the rendered document. The library ships inside the extension package — it is not fetched from a remote server. Lazy injection avoids loading a 2.5 MB library on pages that do not contain diagrams. No arbitrary code from the web is ever executed.

**中文对照：**
只有当渲染后的文档中存在 `mermaid` 代码块时，才使用 `chrome.scripting.executeScript` 把扩展包内置的 Mermaid 库（`lib/mermaid.min.js`）注入到当前标签页。该库随扩展一起打包，不从远程服务器获取。按需注入可避免在没有图表的页面加载 2.5 MB 的库。扩展从不执行来自网络的任意代码。

## host_permissions: <all_urls>

**理由（可直接使用）：**
The extension must read the raw text of the page the user is currently viewing in order to render Markdown. Because users can configure arbitrary host patterns (self-hosted Forgejo/Gitea instances on private IPs, or any other site serving plain-text Markdown), the permission is declared as `<all_urls>`. The content script does nothing on pages that do not match the user's configured patterns. No page content is transmitted anywhere — all parsing, highlighting and rendering happen locally in the browser.

**中文对照：**
扩展需要读取用户当前所查看页面的原始文本才能渲染 Markdown。由于用户可以配置任意主机模式（例如私有 IP 上的自托管 Forgejo/Gitea 实例，或任何返回纯文本 Markdown 的站点），因此声明为 `<all_urls>`。内容脚本在不匹配用户配置模式的页面上不会执行任何操作。页面内容不会被发送到任何地方——解析、高亮和渲染全部在浏览器本地完成。

## Remote code 声明

选择：**No, I am not using remote code**

说明：marked、DOMPurify、highlight.js、Mermaid 全部作为静态文件打包在扩展内（`lib/`），运行时不加载任何远程脚本、样式或代码。Manifest V3 不允许远程代码。

补充：编辑器支持插入 `svg` 与 `canvas` 代码块。两者的源码都由用户在本地 Markdown 中自行编写，扩展不会从网络获取代码。`svg` 代码块经过 DOMPurify 净化后作为内联 SVG 显示；`canvas` 代码块只在 manifest `sandbox` 声明的隔离页（`canvas-runner.html`，opaque origin，无扩展 API 权限）中执行绘图，结果仅绘制到 canvas，不访问宿主页面或扩展数据。
