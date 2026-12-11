(function (global) {
  'use strict';

  // 以中文原文为 key 的轻量词典：英文 / 日文。
  // 找不到的 key 会原样回退中文，保证不会出现空白文案。
  var EN = {
    // ── 弹窗 ──────────────────────────────────────────────
    'Markdown 工具': 'Markdown Tools',
    '编辑当前页面': 'Edit current page',
    '在当前标签页打开 Markdown 编辑器': 'Open the Markdown editor in this tab',
    '打开本地 .md 文件': 'Open local .md file',
    '从电脑选择文件，在新标签页编辑': 'Pick a file from your computer and edit it in a new tab',
    '打开本地目录': 'Open local folder',
    '在编辑器左侧浏览目录，快速切换文件查看和编辑': 'Browse a folder in the editor sidebar and switch files quickly',
    '将当前站点加入规则': 'Add current site to rules',
    '设置': 'Settings',

    // ── 设置页 ────────────────────────────────────────────
    'Forgejo Markdown 自动渲染': 'Forgejo Markdown Auto Render',
    '打开匹配的纯文本页面时，自动按 Markdown 渲染。工具栏可随时切回源码。': 'Automatically render matched plain-text pages as Markdown. Use the toolbar to switch back to source.',
    '启用扩展': 'Enable extension',
    '自动渲染（关闭时显示手动按钮）': 'Auto render (show manual button when off)',
    '强制内联显示（附件被下载而不是打开时开启）': 'Force inline display (enable when attachments download instead of open)',
    '代码语法高亮': 'Code syntax highlighting',
    'Mermaid 图表渲染（mermaid 代码块）': 'Mermaid diagram rendering (mermaid code blocks)',
    '匹配地址': 'Match patterns',
    '每行一个，支持 * 通配符。示例：http://127.0.0.1:3000/attachments/*、file:///*.md。本地 file:// 页面需在扩展详情里开启「允许访问文件 URL」。': 'One per line, * wildcard supported. Examples: http://127.0.0.1:3000/attachments/*, file:///*.md. For local file:// pages, enable "Allow access to file URLs" in the extension details.',
    '渲染主题': 'Theme',
    '浅色': 'Light',
    '深色': 'Dark',
    '跟随系统': 'Follow system',
    '保存': 'Save',
    '恢复默认': 'Reset to defaults',
    '请至少填写一个匹配地址': 'Please enter at least one match pattern',
    '已保存': 'Saved',
    '已恢复默认': 'Defaults restored',

    // ── 工具栏 ────────────────────────────────────────────
    '查看源码': 'View source',
    '渲染为 Markdown': 'Render as Markdown',
    '另存为': 'Save as',
    '转 HTML': 'Export HTML',
    '导出为自包含 HTML 文件': 'Export as a self-contained HTML file',
    '复制源码': 'Copy source',
    '已复制': 'Copied',
    '复制失败': 'Copy failed',
    '编辑 Markdown': 'Edit Markdown',

    // ── 编辑器 ────────────────────────────────────────────
    '另存为 .md': 'Save as .md',
    '恢复草稿': 'Restore draft',
    '完成并渲染': 'Done and render',
    '取消': 'Cancel',
    '查找替换 (Ctrl+H)': 'Find & replace (Ctrl+H)',
    '查找替换': 'Find & replace',
    '查找…': 'Find…',
    '替换为…': 'Replace with…',
    '上一个': 'Previous',
    '下一个': 'Next',
    '替换': 'Replace',
    '全部替换': 'Replace all',
    '关闭': 'Close',
    '无序列表': 'Bullet list',
    '• 列表': '• List',
    '有序列表': 'Numbered list',
    '1. 序号': '1. Numbered',
    '一级标题': 'Heading 1',
    '二级标题': 'Heading 2',
    '三级标题': 'Heading 3',
    '加粗 (Ctrl+B)': 'Bold (Ctrl+B)',
    '加粗': 'Bold',
    '插入表格': 'Insert table',
    '▦ 表格': '▦ Table',
    '插入 Mermaid 图表': 'Insert Mermaid diagram',
    '插入 SVG 图形': 'Insert SVG graphic',
    '插入 Canvas 绘图': 'Insert Canvas drawing',
    '插入图形': 'Insert graphic',
    '插入绘图': 'Insert drawing',
    '选择目录': 'Choose folder',
    '↑ 上级': '↑ Up',
    '↻ 刷新': '↻ Refresh',
    '📁 目录': '📁 Folder',
    '在此编辑 Markdown 源码…': 'Edit Markdown source here…',
    '输入自动暂存到浏览器 · Ctrl+S 保存文件 · Esc 取消': 'Auto-saved in browser · Ctrl+S to save · Esc to cancel',
    '加粗文字': 'Bold text',
    '🔍 查找替换': '🔍 Find & replace',
    '正在打开编辑器…': 'Opening editor…',

    // ── 模板名称 ──────────────────────────────────────────
    '流程图 flowchart': 'Flowchart',
    '时序图 sequence': 'Sequence diagram',
    '甘特图 gantt': 'Gantt chart',
    '思维导图 mindmap': 'Mindmap',
    '状态图 state': 'State diagram',
    '类图 class': 'Class diagram',
    'ER 图 erDiagram': 'ER diagram',
    '饼图 pie': 'Pie chart',
    '基础图形': 'Basic shapes',
    '箭头流程': 'Arrow flow',
    '简易图标': 'Simple icon',
    '柱状图': 'Bar chart',
    '折线图': 'Line chart',
    '饼图': 'Pie chart',

    // ── 弹窗/对话框 ───────────────────────────────────────
    '列数': 'Columns',
    '数据行数': 'Data rows',
    '插入图表': 'Insert diagram',
    '图表内容不能为空': 'Diagram content cannot be empty',
    '内容不能为空': 'Content cannot be empty',
    'SVG 内容需要以 <svg 开头': 'SVG content must start with <svg',
    '表头': 'Header',
    '列': 'Column',
    '行': 'Row',
    '处': 'matches',
    '已替换': 'Replaced',

    // ── 提示 / 错误 ───────────────────────────────────────
    '没有该文件的写入权限': 'No write permission for this file',
    '已保存到': 'Saved to',
    '已下载': 'Downloaded',
    '正在渲染图表…': 'Rendering diagram…',
    '正在生成 HTML…': 'Generating HTML…',
    '已导出': 'Exported',
    '已恢复草稿': 'Draft restored',
    '没有草稿': 'No draft',
    '保存失败：': 'Save failed: ',
    '导出失败：': 'Export failed: ',
    '导出 HTML 失败：': 'HTML export failed: ',
    '渲染失败：': 'Render failed: ',
    '打开文件失败：': 'Failed to open file: ',
    '读取文件失败': 'Failed to read file',
    '打开编辑器失败：': 'Failed to open editor: ',
    '找不到当前标签页': 'Current tab not found',
    '当前页面不是 Markdown 附件页': 'This page is not a Markdown attachment page',
    '无法在此页面编辑（扩展未在此页运行）': 'Cannot edit here (extension is not running on this page)',
    '此页面不支持添加规则': 'This page does not support adding rules',
    '无法识别当前地址': 'Cannot recognize the current address',
    '规则已存在：': 'Rule already exists: ',
    '已添加：': 'Added: ',
    '，刷新页面生效': ', refresh the page to apply',
    '，当前页面已生效': ', applied to this page',
    '添加失败：': 'Failed to add: ',
    '当前页面没有可编辑的 Markdown': 'No editable Markdown on this page',
    '文件超过 5MB，未载入：': 'File exceeds 5 MB, not loaded: ',
    '没有该文件读写权限': 'No read/write permission for this file',
    '没有目录读取权限': 'No folder read permission',
    '此目录为空': 'This folder is empty',
    '读取目录失败：': 'Failed to read folder: ',
    '文件过多，仅显示前 ': 'Too many files, showing first ',
    '项': ' items',
    '选择目录失败：': 'Failed to choose folder: ',
    '当前页面不支持目录选择，请在独立编辑器页使用': 'Folder selection is not supported here; use the standalone editor page',
    '已打开': 'Opened',
    '（Ctrl+S 写回原文件）': ' (Ctrl+S writes back to the original file)',
    '点击「选择目录」浏览本地文件': 'Click "Choose folder" to browse local files',
    '编辑已取消': 'Editing cancelled',
    '文件内容仍保留在本地草稿中。': 'The content is still kept in the local draft.',
    '重新编辑': 'Resume editing',
    '关闭标签页': 'Close tab',
    'Canvas 绘图': 'Canvas drawing',
    '[Mermaid 渲染失败]': '[Mermaid render failed]',
    '[Canvas 运行页加载失败，显示源码]': '[Canvas runner failed to load; showing source]',
    '[Mermaid 未加载，显示源码]': '[Mermaid not loaded; showing source]',
    '[Canvas 快照未生成，已显示源码]': '[Canvas snapshot not generated; showing source]',
    '图片加载失败': 'Image failed to load',
    'Markdown 文档': 'Markdown document',
    'HTML 文档': 'HTML document',
    '新建文档': 'New document',
    '开始编辑…': 'Start editing…',

    // ── 独立目录页 ────────────────────────────────────────
    '本地目录': 'Local folder',
    '📁 本地目录': '📁 Local folder',
    '选择目录…': 'Choose folder…',
    '尚未选择目录': 'No folder selected',
    '点击 .md / .txt 等文本文件即可在新标签页打开编辑器（带实时预览）。': 'Click a .md / .txt text file to open it in a new tab with live preview.',
    '当前浏览器不支持目录选择（需桌面版 Edge/Chrome 86+）。': 'This browser does not support folder selection (desktop Edge/Chrome 86+ required).',
    '打开目录失败：': 'Failed to open folder: ',
    '没有文件读取权限': 'No file read permission',
    '文件超过 5MB，未载入编辑器：': 'File exceeds 5 MB, not loaded into the editor: ',
    'Markdown 编辑器': 'Markdown Editor',
    '浏览本地目录': 'Browse local folder',
    'Forgejo Markdown 渲染 · 设置': 'Forgejo Markdown Renderer · Settings'
  };

  var JA = {
    'Markdown 工具': 'Markdown ツール',
    '编辑当前页面': '現在のページを編集',
    '在当前标签页打开 Markdown 编辑器': '現在のタブで Markdown エディタを開く',
    '打开本地 .md 文件': 'ローカルの .md ファイルを開く',
    '从电脑选择文件，在新标签页编辑': 'パソコンからファイルを選び、新しいタブで編集',
    '打开本地目录': 'ローカルフォルダを開く',
    '在编辑器左侧浏览目录，快速切换文件查看和编辑': 'エディタ左側でフォルダを閲覧し、ファイルを素早く切り替え',
    '将当前站点加入规则': '現在のサイトをルールに追加',
    '设置': '設定',

    'Forgejo Markdown 自动渲染': 'Forgejo Markdown 自動レンダリング',
    '打开匹配的纯文本页面时，自动按 Markdown 渲染。工具栏可随时切回源码。': '一致するプレーンテキストページを Markdown として自動レンダリングします。ツールバーでいつでもソースに戻れます。',
    '启用扩展': '拡張機能を有効にする',
    '自动渲染（关闭时显示手动按钮）': '自動レンダリング（オフ時は手動ボタンを表示）',
    '强制内联显示（附件被下载而不是打开时开启）': '強制インライン表示（添付ファイルが開かずダウンロードされる場合に有効化）',
    '代码语法高亮': 'コードのシンタックスハイライト',
    'Mermaid 图表渲染（mermaid 代码块）': 'Mermaid 図のレンダリング（mermaid コードブロック）',
    '匹配地址': '一致するアドレス',
    '每行一个，支持 * 通配符。示例：http://127.0.0.1:3000/attachments/*、file:///*.md。本地 file:// 页面需在扩展详情里开启「允许访问文件 URL」。': '1 行に 1 つ、* ワイルドカード対応。例：http://127.0.0.1:3000/attachments/*、file:///*.md。ローカルの file:// ページは拡張機能の詳細で「ファイル URL へのアクセスを許可」を有効にしてください。',
    '渲染主题': 'テーマ',
    '浅色': 'ライト',
    '深色': 'ダーク',
    '跟随系统': 'システムに従う',
    '保存': '保存',
    '恢复默认': '既定に戻す',
    '请至少填写一个匹配地址': '一致するアドレスを 1 つ以上入力してください',
    '已保存': '保存しました',
    '已恢复默认': '既定に戻しました',

    '查看源码': 'ソースを表示',
    '渲染为 Markdown': 'Markdown として表示',
    '另存为': '名前を付けて保存',
    '转 HTML': 'HTML に変換',
    '导出为自包含 HTML 文件': '自己完結型 HTML ファイルとしてエクスポート',
    '复制源码': 'ソースをコピー',
    '已复制': 'コピーしました',
    '复制失败': 'コピーに失敗',
    '编辑 Markdown': 'Markdown を編集',

    '另存为 .md': '.md として保存',
    '恢复草稿': '下書きを復元',
    '完成并渲染': '完了してレンダリング',
    '取消': 'キャンセル',
    '查找替换 (Ctrl+H)': '検索と置換 (Ctrl+H)',
    '查找替换': '検索と置換',
    '查找…': '検索…',
    '替换为…': '置換後…',
    '上一个': '前へ',
    '下一个': '次へ',
    '替换': '置換',
    '全部替换': 'すべて置換',
    '关闭': '閉じる',
    '无序列表': '箇条書き',
    '• 列表': '• リスト',
    '有序列表': '番号付きリスト',
    '1. 序号': '1. 番号付き',
    '一级标题': '見出し 1',
    '二级标题': '見出し 2',
    '三级标题': '見出し 3',
    '加粗 (Ctrl+B)': '太字 (Ctrl+B)',
    '加粗': '太字',
    '插入表格': '表を挿入',
    '▦ 表格': '▦ 表',
    '插入 Mermaid 图表': 'Mermaid 図を挿入',
    '插入 SVG 图形': 'SVG 図形を挿入',
    '插入 Canvas 绘图': 'Canvas 描画を挿入',
    '插入图形': '図形を挿入',
    '插入绘图': '描画を挿入',
    '选择目录': 'フォルダを選択',
    '↑ 上级': '↑ 上へ',
    '↻ 刷新': '↻ 更新',
    '📁 目录': '📁 フォルダ',
    '在此编辑 Markdown 源码…': 'ここで Markdown ソースを編集…',
    '输入自动暂存到浏览器 · Ctrl+S 保存文件 · Esc 取消': '入力はブラウザに自動保存 · Ctrl+S で保存 · Esc でキャンセル',
    '加粗文字': '太字テキスト',
    '🔍 查找替换': '🔍 検索と置換',
    '正在打开编辑器…': 'エディタを開いています…',

    '流程图 flowchart': 'フローチャート',
    '时序图 sequence': 'シーケンス図',
    '甘特图 gantt': 'ガントチャート',
    '思维导图 mindmap': 'マインドマップ',
    '状态图 state': '状態図',
    '类图 class': 'クラス図',
    'ER 图 erDiagram': 'ER 図',
    '饼图 pie': '円グラフ',
    '基础图形': '基本図形',
    '箭头流程': '矢印フロー',
    '简易图标': 'シンプルアイコン',
    '柱状图': '棒グラフ',
    '折线图': '折れ線グラフ',
    '饼图': '円グラフ',

    '列数': '列数',
    '数据行数': 'データ行数',
    '插入图表': '図を挿入',
    '图表内容不能为空': '図の内容を空にできません',
    '内容不能为空': '内容を空にできません',
    'SVG 内容需要以 <svg 开头': 'SVG の内容は <svg で始まる必要があります',
    '表头': 'ヘッダー',
    '列': '列',
    '行': '行',
    '处': '件',
    '已替换': '置換しました',

    '没有该文件的写入权限': 'このファイルへの書き込み権限がありません',
    '已保存到': '保存先',
    '已下载': 'ダウンロードしました',
    '正在渲染图表…': '図をレンダリング中…',
    '正在生成 HTML…': 'HTML を生成中…',
    '已导出': 'エクスポートしました',
    '已恢复草稿': '下書きを復元しました',
    '没有草稿': '下書きがありません',
    '保存失败：': '保存に失敗：',
    '导出失败：': 'エクスポートに失敗：',
    '导出 HTML 失败：': 'HTML エクスポートに失敗：',
    '渲染失败：': 'レンダリングに失敗：',
    '打开文件失败：': 'ファイルを開けません：',
    '读取文件失败': 'ファイルの読み取りに失敗',
    '打开编辑器失败：': 'エディタを開けません：',
    '找不到当前标签页': '現在のタブが見つかりません',
    '当前页面不是 Markdown 附件页': 'このページは Markdown 添付ファイルではありません',
    '无法在此页面编辑（扩展未在此页运行）': 'このページでは編集できません（拡張機能が実行されていません）',
    '此页面不支持添加规则': 'このページではルールを追加できません',
    '无法识别当前地址': '現在のアドレスを認識できません',
    '规则已存在：': 'ルールは既に存在します：',
    '已添加：': '追加しました：',
    '，刷新页面生效': '、ページを更新すると反映されます',
    '，当前页面已生效': '、このページに反映されました',
    '添加失败：': '追加に失敗：',
    '当前页面没有可编辑的 Markdown': 'このページに編集可能な Markdown はありません',
    '文件超过 5MB，未载入：': 'ファイルが 5MB を超えるため読み込めません：',
    '没有该文件读写权限': 'このファイルの読み書き権限がありません',
    '没有目录读取权限': 'フォルダの読み取り権限がありません',
    '此目录为空': 'このフォルダは空です',
    '读取目录失败：': 'フォルダの読み取りに失敗：',
    '文件过多，仅显示前 ': 'ファイルが多すぎます。先頭のみ表示：',
    '项': ' 件',
    '选择目录失败：': 'フォルダの選択に失敗：',
    '当前页面不支持目录选择，请在独立编辑器页使用': 'このページではフォルダ選択をサポートしていません。独立したエディタページを使用してください',
    '已打开': '開きました',
    '（Ctrl+S 写回原文件）': '（Ctrl+S で元ファイルに書き戻し）',
    '点击「选择目录」浏览本地文件': '「フォルダを選択」をクリックしてローカルファイルを閲覧',
    '编辑已取消': '編集をキャンセルしました',
    '文件内容仍保留在本地草稿中。': '内容はローカルの下書きに残っています。',
    '重新编辑': '編集を再開',
    '关闭标签页': 'タブを閉じる',
    'Canvas 绘图': 'Canvas 描画',
    '[Mermaid 渲染失败]': '[Mermaid のレンダリングに失敗]',
    '[Canvas 运行页加载失败，显示源码]': '[Canvas 実行ページの読み込みに失敗。ソースを表示]',
    '[Mermaid 未加载，显示源码]': '[Mermaid が読み込まれていません。ソースを表示]',
    '[Canvas 快照未生成，已显示源码]': '[Canvas スナップショット未生成。ソースを表示]',
    '图片加载失败': '画像の読み込みに失敗',
    'Markdown 文档': 'Markdown ドキュメント',
    'HTML 文档': 'HTML ドキュメント',
    '新建文档': '新規ドキュメント',
    '开始编辑…': '編集を開始…',

    '本地目录': 'ローカルフォルダ',
    '📁 本地目录': '📁 ローカルフォルダ',
    '选择目录…': 'フォルダを選択…',
    '尚未选择目录': 'フォルダが選択されていません',
    '点击 .md / .txt 等文本文件即可在新标签页打开编辑器（带实时预览）。': '.md / .txt などのテキストファイルをクリックすると、新しいタブでエディタが開きます（ライブプレビュー付き）。',
    '当前浏览器不支持目录选择（需桌面版 Edge/Chrome 86+）。': 'このブラウザはフォルダ選択に対応していません（デスクトップ版 Edge/Chrome 86 以上が必要）。',
    '打开目录失败：': 'フォルダを開けません：',
    '没有文件读取权限': 'ファイルの読み取り権限がありません',
    '文件超过 5MB，未载入编辑器：': 'ファイルが 5MB を超えるためエディタに読み込めません：',
    'Markdown 编辑器': 'Markdown エディタ',
    '浏览本地目录': 'ローカルフォルダを閲覧',
    'Forgejo Markdown 渲染 · 设置': 'Forgejo Markdown レンダラー · 設定'
  };

  function detectLang() {
    var ui = '';
    try {
      ui = (global.chrome && chrome.i18n && chrome.i18n.getUILanguage && chrome.i18n.getUILanguage()) || '';
    } catch (e) {
      ui = '';
    }
    if (!ui) {
      ui = (global.navigator && global.navigator.language) || 'zh';
    }
    if (/^ja/i.test(ui)) return 'ja';
    if (/^zh/i.test(ui)) return 'zh';
    return 'en';
  }

  var lang = detectLang();
  var dict = lang === 'ja' ? JA : (lang === 'en' ? EN : null);

  // 同步 <html lang>，便于读屏与浏览器翻译行为保持一致
  try {
    var root = global.document && global.document.documentElement;
    if (root) root.setAttribute('lang', lang === 'zh' ? 'zh-CN' : lang === 'ja' ? 'ja' : 'en');
  } catch (e) {}

  function t(zh) {
    if (!dict) return zh;
    return Object.prototype.hasOwnProperty.call(dict, zh) ? dict[zh] : zh;
  }

  // 保留文本节点两侧空白，只翻译中间的中文原文
  function translateValue(value) {
    if (!dict || !value) return value;
    var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(value);
    if (!m) return value;
    var core = m[2];
    if (!core || !Object.prototype.hasOwnProperty.call(dict, core)) return value;
    return m[1] + dict[core] + m[3];
  }

  function localizeDom(root) {
    if (!dict || !root) return;
    var doc = root.ownerDocument || global.document;
    if (!doc || !doc.createTreeWalker) return;
    var walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      var v = node.nodeValue;
      if (v && /[\u4e00-\u9fa5]/.test(v)) {
        var nv = translateValue(v);
        if (nv !== v) node.nodeValue = nv;
      }
    }
    if (!root.querySelectorAll) return;
    var els = root.querySelectorAll('[title],[placeholder],[aria-label]');
    for (var i = 0; i < els.length; i++) {
      var attrs = ['title', 'placeholder', 'aria-label'];
      for (var j = 0; j < attrs.length; j++) {
        var val = els[i].getAttribute(attrs[j]);
        if (val) {
          var nv2 = translateValue(val);
          if (nv2 !== val) els[i].setAttribute(attrs[j], nv2);
        }
      }
    }
  }

  global.__mdI18n = { t: t, localizeDom: localizeDom, lang: lang };
})(typeof window !== 'undefined' ? window : self);
