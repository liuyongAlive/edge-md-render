# 上架材料包（尚未提交）

本目录包含把扩展提交到 Microsoft Edge Add-ons 所需的全部文案和素材。**当前状态：只准备好了材料，没有提交商店。**

## 目录内容

| 文件 | 用途 | 提交到哪里 |
|---|---|---|
| `0-README.md` | 本清单 | — |
| `1-listing-zh-CN.md` | 商店名称、简短描述、详细描述、搜索词、截图建议 | Partner Center → Store listings |
| `2-permission-justifications.md` | 每项权限的英文/中文理由、远程代码声明 | Partner Center → Privacy |
| `3-privacy-policy.md` | 隐私政策正文，需托管为公开 URL | 填到 Privacy Policy URL |
| `privacy-policy.html` | 上面正文的静态网页版，可直接托管到 GitHub Pages / Gist / 任意静态空间 | 托管后把 URL 填到 Privacy Policy URL |
| `4-certification-notes.md` | 给审核员的测试步骤（解决内网无法访问的问题） | 提交页 Notes for certification |
| `icon-300.png` | 最终版扩展 logo（1:1，300×300）：黑底白色大写 `{MD}` 格式化、右上角 ✎ 可编辑、下方 ⬇ 下载保存；已手工去杂色 | Store listings → Extension logo |
| `icon-128.png` | 最终版 manifest 图标，由 `icon-300.png` 等比缩小生成 | 随 zip 上传 |
| `gen-icon.js` | 从 `icon-300.png` 缩放生成 `icon-128.png`（`node store/gen-icon.js`）；改 300 版后重跑即可同步 128 版 | — |
| `edge-md-render-v1.1.2.zip` | 最新发布包（2026-12-11 重新打包，含中/英/日界面、新默认规则、快捷加规则、文件名 UTF-8 修复、erDiagram 等图类型渲染，23 个文件，约 838 KB） | Partner Center → 上传扩展包 |

> 图标缓存：Edge 会按文件路径缓存扩展图标。若以后再改图标内容，需换新文件名（如 `icon-300.png` → `icon-300-v5.png`）并同步更新 `manifest.json` 的 `icons`，再在 `edge://extensions` 点「重新加载」才会生效。当前这两个是最终文件，勿轻易改名。

> 打包时必须包含根目录的 `canvas-runner.html` / `canvas-runner.js`（`sandbox.pages` 渲染 ` ```canvas ` 代码块）和 `export.css`（「转 HTML」按钮生成独立 HTML 时读取，已加入 `web_accessible_resources`）。它们随扩展根目录一起压缩即可，不需要放进 `store/`。

## 提交前还需要你做的 3 件事

1. **托管隐私政策**：把 `privacy-policy.html`（或 `3-privacy-policy.md`）发布成一个公开可访问的 HTTPS URL（GitHub Pages / Gist / 个人站点），填进 Privacy Policy URL 字段。**这是唯一无法代劳的硬性要求**——必须有真实公开链接，审核会点开检查。
2. **建议准备截图（官方为非必填，但推荐）**：按 `1-listing-zh-CN.md` 第 6 节的描述截 3–6 张图（640×480 或 1280×800，最多 6 张）。本材料包不含截图，因为需要真实浏览器里操作。
3. **决定公开范围**：Public（所有人可搜到）或 Hidden（只有拿到链接的人能装）。内网专用场景建议 Hidden。

## 一个必须注意的问题

默认匹配地址包含本地 `http://127.0.0.1:3000/attachments/*`、内网 `http://10.126.126.1:3000/attachments/*`，以及本地文件 `file:///*.md`、`file://wsl$*.md`。审核服务器访问不到内网地址。审核说明（`4-certification-notes.md`）里已经写了解决办法：让审核员在选项页加一条公开匹配模式 `https://raw.githubusercontent.com/*`，用公开的 .md 文件测试。这是合规的——扩展本来就支持用户自定义匹配地址。

如果你希望上架版本**开箱即用**给公网用户，可以考虑把 manifest 和 `content.js` / `background.js` / `options.js` 里的默认 `patterns` 改成通用规则，例如：

```js
patterns: [
  'https://raw.githubusercontent.com/*',
  'https://gist.githubusercontent.com/*',
  'http*://*/*.md'
]
```

当前交付的版本保留了本地、内网和 `file://` 默认地址，未改成公网通用规则。

## 发布包（最新版已重新打包，可直接上传）

`edge-md-render-v1.1.2.zip`（本目录下，858,658 字节 ≈ 838 KB，对应 manifest v1.1.2）于 **2026-12-11** 重新打包。

相比 1.1.0 新增：

- **界面多语言**：`i18n.js`（161 条词条，英/日全覆盖）。按 `chrome.i18n.getUILanguage()` 判定，`ja*`→日文、`zh*`→中文、其余→英文；找不到的文案原样回退中文，不会出现空字符串。工具栏、弹窗、设置页、编辑器、目录栏、各对话框均已接入，同时同步 `<html lang>`。
- **默认匹配规则改为 4 条**：`http://127.0.0.1:3000/attachments/*`、`http://10.126.126.1:3000/attachments/*`、`file:///*.md`、`file://wsl$*.md`。旧配置若仍是当初那条唯一的 `10.126.126.1` 规则，会自动迁移到新 4 条；用户自己加过的规则不动。
- **快捷加规则**：弹窗新增「将当前站点加入规则」，点击把当前页来源（`origin/*`，本地文件取所在目录）写进规则并立即让当前页按新规则渲染，无需刷新。
- **文件名修复**：`defaultFileName()` 先按 UTF-8 `decodeURIComponent` 解码，只有完整 UUID 才截短为 8 位，普通文件名中的短横线一律保留，不再出现 `%E4%B8%AD` 或 `abc-` 这种截断。

> 2026-12-11 新增：Mermaid 代码块识别扩展到 `erDiagram` / `er` / `flowchart` / `graph` / `sequenceDiagram` / `classDiagram` / `stateDiagram` / `gantt` / `pie` / `journey` / `gitGraph` / `mindmap` / `timeline` / `sankey` / `xychart` / `block` / `packet` / `radar` / `requirementDiagram` / `c4*` 等语言标记；无语言标记时按源码首行关键字兜底；图类型标记但正文缺少关键字时自动补齐。Mermaid 插入对话框新增「ER 图」和「饼图」模板。

> 已核对：ZIP CRC 通过、`manifest.json` 在根目录、23 个文件与磁盘逐字节一致、`i18n.js` 已在 `content_scripts` 首位。

已核对：

- ZIP CRC 校验通过，`manifest.json` 在压缩包根目录，没有多套一层文件夹
- manifest 的 `name` / `description` 已与商店文案同步，上传后 Extension name / Short description 分别为「Markdown 渲染助手 — Forgejo 文本附件」和材料中的短描述
- 共 23 个运行必需文件，全部在包内，无缺失
- ZIP 内每个文件与当前磁盘文件逐字节一致，确为最新代码
- 图标尺寸正确：`store/icon-300.png` 为 300×300，`store/icon-128.png` 为 128×128
- 只含扩展运行必需文件；上架文案、`privacy-policy.html`、`gen-icon.js` 等辅助文件没有打进去

旧版 `edge-md-render-v1.1.1.zip` / `v1.1.0.zip` / `v1.0.0.zip` 已删除，避免误上传。

重新打包：用 Python `zipfile` 按上述 23 个文件的相对路径写入 zip（`manifest.json` 必须在根目录），或先复制必需文件到干净目录再压缩；勿把 `store/*.md`、`store/privacy-policy.html`、`store/gen-icon.js` 打进包里。

## 提交步骤速查

1. 打开 <https://partner.microsoft.com/dashboard> → Edge → Create new extension → 上传 `edge-md-render-v1.1.2.zip`。
2. Availability → Public 或 Hidden。
3. Properties → 填 Category（建议 Developer Tools）。
4. Privacy → 按 `2-permission-justifications.md` 填每项权限理由；远程代码选 No；数据收集据实勾选；贴隐私政策 URL。
5. Store listings → 按 `1-listing-zh-CN.md` 填描述、上传 `icon-300.png` 和截图。
6. Submit → 填 `4-certification-notes.md` → Publish。
7. 等待审核，最多 7 个工作日。
