(function () {
  'use strict';

  const T = (window.__mdI18n && window.__mdI18n.t) || function (s) { return s; };
  const localizeDom = (window.__mdI18n && window.__mdI18n.localizeDom) || function () {};

  const DEFAULT_PATTERNS = [
    'http://127.0.0.1:3000/attachments/*',
    'http://10.126.126.1:3000/attachments/*',
    'file:///*.md',
    'file://wsl$*.md'
  ];
  const LEGACY_DEFAULT_PATTERNS = ['http://10.126.126.1:3000/attachments/*'];

  const DEFAULT_SETTINGS = {
    enabled: true,
    autoRender: true,
    patterns: DEFAULT_PATTERNS.slice(),
    theme: 'light',
    forceInline: false,
    highlightCode: true,
    renderMermaid: true
  };

  function normalizeSettings(settings) {
    const cfg = Object.assign({}, DEFAULT_SETTINGS, settings || {});
    if (!Array.isArray(cfg.patterns) || !cfg.patterns.length) {
      cfg.patterns = DEFAULT_PATTERNS.slice();
    } else if (
      cfg.patterns.length === 1 &&
      cfg.patterns[0] === LEGACY_DEFAULT_PATTERNS[0]
    ) {
      cfg.patterns = DEFAULT_PATTERNS.slice();
    }
    return cfg;
  }

  const ROOT_ID = '__forgejo_md_root';
  const BAR_ID = '__forgejo_md_bar';
  const EDITOR_ID = '__forgejo_md_editor';
  const TOAST_ID = '__forgejo_md_toast';
  const DRAFT_PREFIX = '__forgejo_md_draft:';

  const app = {
    raw: '',
    settings: null,
    originalBody: '',
    fileHandle: null,
    fileName: '',
    dirHandle: null,
    dirStack: [],
    filePath: '',
    fileCache: {},
    dirty: false,
    editing: false
  };

  function wildcardToRegExp(pattern) {
    const p = (pattern || '').trim();
    if (!p) return null;
    const escaped = p
      .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
      .replace(/\*/g, '.*');
    return new RegExp('^' + escaped + '$', 'i');
  }

  function urlMatches(url, patterns) {
    return (patterns || []).some(function (p) {
      const re = wildcardToRegExp(p);
      return re && re.test(url);
    });
  }

  function extractText() {
    const pre = document.querySelector('pre');
    if (pre) {
      const preText = pre.textContent || '';
      if (preText.trim()) return preText;
    }
    return document.body
      ? (document.body.textContent || document.body.innerText || '')
      : '';
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function inlineFallback(value) {
    return String(value)
      .replace(/`([^`]+)`/g, function (_, c) { return '<code>' + escapeHtml(c) + '</code>'; })
      .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2">')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  }

  function fallbackParse(md) {
    const lines = String(md).replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let inCode = false;
    let codeLang = '';
    const codeBuf = [];
    let listType = null;
    const listBuf = [];

    function flushList() {
      if (!listBuf.length) return;
      out.push('<' + listType + '>' + listBuf.map(function (x) {
        return '<li>' + inlineFallback(x) + '</li>';
      }).join('') + '</' + listType + '>');
      listBuf.length = 0;
      listType = null;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (/^\s*```/.test(line)) {
        if (!inCode) {
          flushList();
          inCode = true;
          codeLang = line.trim().slice(3);
          codeBuf.length = 0;
        } else {
          out.push('<pre><code class="language-' + escapeHtml(codeLang) + '">' +
            escapeHtml(codeBuf.join('\n')) + '</code></pre>');
          inCode = false;
        }
        continue;
      }
      if (inCode) {
        codeBuf.push(line);
        continue;
      }
      const heading = line.match(/^(#{1,6})\s+(.*)$/);
      if (heading) {
        flushList();
        const n = heading[1].length;
        out.push('<h' + n + '>' + inlineFallback(heading[2]) + '</h' + n + '>');
        continue;
      }
      if (/^\s*(---+|\*\*\*+|___+)\s*$/.test(line)) {
        flushList();
        out.push('<hr>');
        continue;
      }
      const ul = line.match(/^\s*[-*+]\s+(.*)$/);
      const ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (ul || ol) {
        const type = ul ? 'ul' : 'ol';
        if (listType && listType !== type) flushList();
        listType = type;
        listBuf.push((ul || ol)[1]);
        continue;
      }
      const quote = line.match(/^>\s?(.*)$/);
      if (quote) {
        flushList();
        out.push('<blockquote>' + inlineFallback(quote[1]) + '</blockquote>');
        continue;
      }
      if (!line.trim()) {
        flushList();
        continue;
      }
      flushList();
      let para = line.trim();
      while (i + 1 < lines.length && lines[i + 1].trim() &&
        !/^(#{1,6}\s|```|>|\s*[-*+]\s|\s*\d+[.)]\s)/.test(lines[i + 1])) {
        para += ' ' + lines[++i].trim();
      }
      out.push('<p>' + inlineFallback(para) + '</p>');
    }
    flushList();
    if (inCode) {
      out.push('<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>');
    }
    return out.join('\n');
  }

  function parseMarkdown(md) {
    if (typeof marked !== 'undefined' && typeof marked.parse === 'function') {
      try {
        marked.setOptions({ gfm: true, breaks: false });
        return marked.parse(md);
      } catch (e) {
        // 解析失败时走内置降级解析器
      }
    }
    return fallbackParse(md);
  }

  function sanitize(html) {
    if (typeof DOMPurify !== 'undefined' && DOMPurify.sanitize) {
      return DOMPurify.sanitize(html, {
        USE_PROFILES: { html: true, svg: true, svgFilters: true },
        ADD_ATTR: [
          'style', 'class', 'target', 'rel', 'colspan', 'rowspan', 'align',
          'width', 'height', 'viewBox', 'preserveAspectRatio', 'xmlns',
          'gradientUnits', 'gradientTransform', 'stop-color', 'stop-opacity',
          'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin',
          'fill-opacity', 'fill-rule', 'text-anchor', 'dominant-baseline',
          'marker-start', 'marker-mid', 'marker-end', 'clip-path', 'mask',
          'markerWidth', 'markerHeight', 'refX', 'refY', 'orient'
        ]
      });
    }
    const doc = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html');
    doc.querySelectorAll('script,style,iframe,object,embed,form,link,meta').forEach(function (el) {
      el.remove();
    });
    doc.querySelectorAll('*').forEach(function (el) {
      Array.from(el.attributes).forEach(function (attr) {
        const name = attr.name.toLowerCase();
        const value = attr.value.trim().toLowerCase();
        if (name.indexOf('on') === 0 ||
          ((name === 'href' || name === 'src' || name === 'xlink:href') &&
            value.indexOf('javascript:') === 0)) {
          el.removeAttribute(attr.name);
        }
      });
    });
    return doc.body.innerHTML;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        resolve();
      } catch (e) {
        reject(e);
      } finally {
        ta.remove();
      }
    });
  }

  function resolveTheme(theme) {
    if (theme === 'auto') {
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark' : 'light';
    }
    return theme === 'dark' ? 'dark' : 'light';
  }

  function draftKey() {
    // 编辑不同本地文件时用文件名区分草稿，避免切换文件互相覆盖
    if (location.pathname === '/editor.html' && app.fileName) {
      return DRAFT_PREFIX + location.href + '|' + app.fileName;
    }
    return DRAFT_PREFIX + location.href;
  }

  function loadDraft() {
    try {
      return localStorage.getItem(draftKey()) || '';
    } catch (e) {
      return '';
    }
  }

  function saveDraft(text) {
    try {
      localStorage.setItem(draftKey(), text);
    } catch (e) {
      // localStorage 不可用时忽略
    }
  }

  function defaultFileName() {
    // 独立编辑器页没有附件 URL，固定用一个稳定名字，避免回退成 "editor.html.md"
    if (location.pathname === '/editor.html') return 'document.md';
    // 附件页的 <title> 通常就是 Content-Disposition 里的原始文件名（含中文），优先用它；
    // 部分浏览器会把标题写成百分号编码，这里同样按 UTF-8 解码，解码失败则放弃该分支
    let pageTitle = '';
    try {
      pageTitle = decodeURIComponent(String(document.title || '').trim());
    } catch (e) {
      pageTitle = '';
    }
    if (pageTitle && pageTitle.length <= 120 && pageTitle.indexOf('://') === -1 &&
        /\.(md|markdown|mdown|txt)$/i.test(pageTitle) &&
        !/[\\/:*?"<>|\x00-\x1f]/.test(pageTitle)) {
      return pageTitle;
    }
    let seg = location.pathname.split('/').filter(Boolean).pop() || 'document';
    // location.pathname 可能是百分号编码（中文/日文/空格），先按 UTF-8 解码
    try {
      seg = decodeURIComponent(seg);
    } catch (e) {
      // 含非法 % 序列时保留原值
    }
    // 只有完整 UUID（Forgejo 附件名）才截短，普通文件名里的短横线一律保留
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(seg)) {
      seg = seg.slice(0, 8);
    }
    // 去掉已带的 Markdown 扩展名，避免生成 xxx.md.md
    seg = seg.replace(/\.(md|markdown|mdown|txt)$/i, '');
    // 只剔除文件系统不允许的字符，保留中文、日文、空格、连字符等
    seg = seg.replace(/[\\/:*?"<>|\x00-\x1f]/g, '').trim();
    return (seg || 'document') + '.md';
  }

  function toast(message) {
    let el = document.getElementById(TOAST_ID);
    if (!el) {
      el = document.createElement('div');
      el.id = TOAST_ID;
      el.className = 'md-toast';
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () {
      el.classList.remove('show');
    }, 2200);
  }

  async function writeFileTo(handle, text) {
    const writable = await handle.createWritable();
    await writable.write(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
    await writable.close();
  }

  async function saveFile(text, suggestedName) {
    let name = (suggestedName || app.fileName || defaultFileName()).trim();
    if (!/\.(md|markdown|txt)$/i.test(name)) name += '.md';

    // 已有原文件句柄（从目录打开）：确认写权限后直接写回
    if (app.fileHandle) {
      try {
        if (!(await ensureDirPermission(app.fileHandle, true))) {
          toast(T('没有该文件的写入权限'));
          return false;
        }
        await writeFileTo(app.fileHandle, text);
        saveDraft(text);
        toast(T('已保存') + ' ' + app.fileHandle.name);
        return true;
      } catch (err) {
        if (err && err.name === 'NotAllowedError') {
          toast(T('没有该文件的写入权限'));
          return false;
        }
        app.fileHandle = null; // 写回失败则降级为另存
      }
    }

    if (window.showSaveFilePicker) {
      try {
        if (!app.fileHandle) {
          app.fileHandle = await window.showSaveFilePicker({
            suggestedName: name,
            types: [{
              description: T('Markdown 文档'),
              accept: { 'text/markdown': ['.md', '.markdown', '.txt'] }
            }]
          });
          app.fileName = app.fileHandle.name;
        }
        await writeFileTo(app.fileHandle, text);
        saveDraft(text);
        toast(T('已保存到') + ' ' + app.fileHandle.name);
        return true;
      } catch (err) {
        if (err && err.name === 'AbortError') return false;
        app.fileHandle = null;
      }
    }

    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    saveDraft(text);
    toast(T('已下载') + ' ' + name);
    return true;
  }

  function ensureMermaid() {
    if (typeof mermaid !== 'undefined' && mermaid && typeof mermaid.render === 'function') {
      return Promise.resolve(true);
    }
    return new Promise(function (resolve) {
      try {
        chrome.runtime.sendMessage({ type: 'ensure-mermaid' }, function () {
          resolve(typeof mermaid !== 'undefined' && mermaid && typeof mermaid.render === 'function');
        });
      } catch (e) {
        resolve(false);
      }
    });
  }

  // ```mermaid 之外的图类型标记（如 ```erDiagram）也交给 Mermaid 渲染。
  // 值为空串表示源码本身已带图类型关键字，按原文渲染；其它值在源码缺少关键字时自动补上。
  const MERMAID_LANG_KEYWORDS = {
    mermaid: '', mmd: '',
    erdiagram: 'erDiagram', er: 'erDiagram',
    flowchart: 'flowchart', graph: 'flowchart',
    sequencediagram: 'sequenceDiagram', sequence: 'sequenceDiagram',
    classdiagram: 'classDiagram', class: 'classDiagram',
    statediagram: 'stateDiagram-v2', state: 'stateDiagram-v2',
    gantt: 'gantt', pie: 'pie', journey: 'journey',
    gitgraph: 'gitGraph', mindmap: 'mindmap',
    timeline: 'timeline', sankey: 'sankey-beta', 'sankey-beta': 'sankey-beta',
    xychart: 'xychart-beta', 'xychart-beta': 'xychart-beta',
    block: 'block-beta', 'block-beta': 'block-beta',
    packet: 'packet-beta', 'packet-beta': 'packet-beta',
    radar: 'radar-beta', 'radar-beta': 'radar-beta',
    requirement: 'requirementDiagram', requirementsdiagram: 'requirementDiagram',
    c4context: 'c4Context', c4container: 'c4Container', c4component: 'c4Component',
    c4dynamic: 'c4Dynamic', c4deployment: 'c4Deployment'
  };

  // 从源码首行反推图类型；graph 只在带方向（TD/LR/...）时才认，避免误伤 Graphviz
  const MERMAID_SOURCE_KEYWORDS = [
    'erDiagram', 'classDiagram', 'stateDiagram-v2', 'stateDiagram',
    'sequenceDiagram', 'flowchart', 'gantt', 'pie', 'journey',
    'gitGraph', 'mindmap', 'timeline', 'sankey-beta', 'xychart-beta',
    'block-beta', 'packet-beta', 'radar-beta', 'requirementDiagram',
    'c4Context', 'c4Container', 'c4Component', 'c4Dynamic', 'c4Deployment'
  ];

  function mermaidKeywordFromSource(source) {
    const m = /^\s*([A-Za-z][\w-]*)/.exec(source || '');
    if (!m) return '';
    const lower = m[1].toLowerCase();
    for (let i = 0; i < MERMAID_SOURCE_KEYWORDS.length; i++) {
      if (MERMAID_SOURCE_KEYWORDS[i].toLowerCase() === lower) {
        return MERMAID_SOURCE_KEYWORDS[i];
      }
    }
    if (lower === 'graph' && /^\s*graph\s+(?:TD|TB|LR|RL|BT)\b/i.test(source)) return 'graph';
    return '';
  }

  function convertMermaidBlocks(article) {
    const blocks = [];
    Array.from(article.querySelectorAll('pre > code')).forEach(function (code) {
      const classMatch = /(^|\s)language-([\w+#.-]+)/i.exec(code.className || '');
      const lang = classMatch ? classMatch[2].toLowerCase() : '';
      const rawSource = code.textContent || '';

      // null = 不是 Mermaid 代码块；'' = 按原文渲染；其它 = 需要补齐的关键字
      let keyword = null;
      if (lang && Object.prototype.hasOwnProperty.call(MERMAID_LANG_KEYWORDS, lang)) {
        keyword = MERMAID_LANG_KEYWORDS[lang];
      } else if (!lang || /^(text|plaintext|txt)$/i.test(lang)) {
        const detected = mermaidKeywordFromSource(rawSource);
        if (detected) keyword = detected;
      }
      if (keyword === null) return;

      let source = rawSource.trim();
      if (keyword && !mermaidKeywordFromSource(source)) {
        source = keyword + '\n' + source;
      }
      if (!source) return;

      const pre = code.parentNode;
      const wrap = document.createElement('div');
      wrap.className = 'mermaid-block';
      const target = document.createElement('div');
      target.className = 'mermaid';
      target.textContent = T('正在渲染图表…');
      wrap.appendChild(target);
      pre.parentNode.replaceChild(wrap, pre);
      blocks.push({ node: target, source: source });
    });
    return blocks;
  }

  function highlightCodeBlocks(article) {
    if (typeof hljs === 'undefined' || !hljs.highlight) return;
    article.querySelectorAll('pre > code').forEach(function (code) {
      const pre = code.parentNode;
      const classMatch = (code.className || '').match(/language-([\w+#.-]+)/i);
      const lang = classMatch ? classMatch[1].toLowerCase() : '';
      const source = code.textContent || '';
      if (!source.trim() || lang === 'text' || lang === 'plaintext') return;
      try {
        let result;
        if (lang && hljs.getLanguage && hljs.getLanguage(lang)) {
          result = hljs.highlight(source, { language: lang, ignoreIllegals: true });
        } else if (hljs.highlightAuto) {
          result = hljs.highlightAuto(source);
        } else {
          return;
        }
        code.innerHTML = result.value;
        code.classList.add('hljs');
        if (lang) pre.setAttribute('data-lang', lang);
      } catch (e) {
        // 高亮失败时保留原始代码文本
      }
    });
  }

  function renderMermaidBlocks(blocks, theme) {
    if (!blocks.length) return Promise.resolve();
    try {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: theme === 'dark' ? 'dark' : 'default',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
        flowchart: { useMaxWidth: true, htmlLabels: false }
      });
    } catch (e) {
      // 初始化失败时逐块降级为源码
    }

    return blocks.reduce(function (chain, block, index) {
      return chain.then(function () {
        return mermaid.render('md-mermaid-' + Date.now() + '-' + index, block.source);
      }).then(function (result) {
        block.node.innerHTML = result.svg;
        if (typeof result.bindFunctions === 'function') {
          result.bindFunctions(block.node);
        }
      }).catch(function (err) {
        const pre = document.createElement('pre');
        pre.className = 'md-mermaid-error';
        pre.textContent = block.source + '\n\n' + T('[Mermaid 渲染失败]') + ' ' +
          (err && err.message ? err.message : err);
        if (block.node.parentNode) {
          block.node.parentNode.replaceChild(pre, block.node);
        }
      });
    }, Promise.resolve());
  }

  // 把 ```svg 代码块转成内联 SVG（经过 DOMPurify 净化）
  function convertSvgBlocks(article) {
    Array.from(article.querySelectorAll('pre > code')).forEach(function (code) {
      if (!/(^|\s)language-(svg|xml)(\s|$)/i.test(code.className || '')) return;
      const source = (code.textContent || '').trim();
      if (!source || !/^<svg[\s>]/i.test(source)) return;
      const pre = code.parentNode;
      const wrap = document.createElement('div');
      wrap.className = 'md-svg-block';
      wrap.innerHTML = sanitize(source);
      if (!wrap.querySelector('svg')) return; // 净化后为空时保留源码
      pre.parentNode.replaceChild(wrap, pre);
    });
  }

  // 把 ```canvas 代码块交给沙箱 iframe 执行绘图代码
  function convertCanvasBlocks(article, theme) {
    Array.from(article.querySelectorAll('pre > code')).forEach(function (code) {
      if (!/(^|\s)language-(canvas|canvas-js)(\s|$)/i.test(code.className || '')) return;
      const source = code.textContent || '';
      if (!source.trim()) return;
      const pre = code.parentNode;
      const height = 320;
      const width = Math.max(320, Math.min(1200, Math.round(article.clientWidth || 720)));
      let base = 'canvas-runner.html';
      try {
        if (chrome.runtime && chrome.runtime.getURL) {
          base = chrome.runtime.getURL('canvas-runner.html');
        }
      } catch (e) { /* 非扩展环境用相对路径 */ }
      const url = base + '#' + encodeURIComponent(JSON.stringify({
        code: source, width: width, height: height, theme: theme
      }));

      const wrap = document.createElement('div');
      wrap.className = 'md-canvas-block';
      wrap.setAttribute('data-code', source); // 导出 HTML 时用于降级显示源码
      const frame = document.createElement('iframe');
      frame.className = 'md-canvas-frame';
      frame.title = T('Canvas 绘图');
      frame.setAttribute('scrolling', 'no');
      frame.style.aspectRatio = width + ' / ' + height;
      frame.style.height = 'auto';
      frame.src = url;
      frame.addEventListener('error', function () {
        const p = document.createElement('pre');
        p.className = 'md-canvas-error';
        p.textContent = source + '\n\n' + T('[Canvas 运行页加载失败，显示源码]');
        if (wrap.parentNode) wrap.parentNode.replaceChild(p, wrap);
      });
      wrap.appendChild(frame);
      pre.parentNode.replaceChild(wrap, pre);
    });
  }

  function buildArticle(md, settings, id) {
    const html = sanitize(parseMarkdown(md));
    const root = document.createElement('div');
    if (id) root.id = id;
    root.className = 'md-root theme-' + resolveTheme(settings.theme);

    const article = document.createElement('article');
    article.className = 'md-body theme-' + resolveTheme(settings.theme);
    article.innerHTML = html;

    const mermaidBlocks = settings.renderMermaid ? convertMermaidBlocks(article) : [];
    convertSvgBlocks(article);
    convertCanvasBlocks(article, resolveTheme(settings.theme));
    if (settings.highlightCode) highlightCodeBlocks(article);
    root.appendChild(article);

    article.querySelectorAll('a').forEach(function (a) {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    });
    article.querySelectorAll('table').forEach(function (table) {
      const wrap = document.createElement('div');
      wrap.className = 'md-table-wrap';
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    });
    article.querySelectorAll('img').forEach(function (img) {
      img.addEventListener('error', function () {
        img.style.border = '1px dashed #d0d7de';
        if (!img.alt) img.alt = '图片加载失败';
      });
    });

    return { root: root, article: article, mermaidBlocks: mermaidBlocks };
  }

  async function finishMermaid(blocks, settings) {
    if (!blocks.length) return;
    const ready = await ensureMermaid();
    if (ready) {
      await renderMermaidBlocks(blocks, resolveTheme(settings.theme));
    } else {
      blocks.forEach(function (block) {
        const pre = document.createElement('pre');
        pre.className = 'md-mermaid-error';
        pre.textContent = block.source + '\n\n' + T('[Mermaid 未加载，显示源码]');
        if (block.node.parentNode) {
          block.node.parentNode.replaceChild(pre, block.node);
        }
      });
    }
  }

  function closeEditor(removeRoot) {
    const overlay = document.getElementById(EDITOR_ID);
    if (overlay) overlay.remove();
    if (removeRoot) {
      const root = document.getElementById(ROOT_ID);
      if (root) root.remove();
    }
    // 退出编辑后恢复工具栏
    const bar = document.getElementById(BAR_ID);
    if (bar) bar.style.display = '';
    app.editing = false;

    // 独立编辑器页取消编辑时，显示空状态而不是空白页
    if (location.pathname === '/editor.html' && !removeRoot && !document.getElementById(BAR_ID)) {
      const empty = document.createElement('div');
      empty.className = 'md-editor-empty';
      empty.innerHTML =
        '<h2>编辑已取消</h2>' +
        '<p>文件内容仍保留在本地草稿中。</p>' +
        '<button type="button" id="resumeEdit">重新编辑</button>' +
        '<button type="button" id="closeTab">关闭标签页</button>';
      document.body.appendChild(empty);

      localizeDom(empty);
      empty.querySelector('#resumeEdit').addEventListener('click', function () {
        empty.remove();
        enterEditor();
      });
      empty.querySelector('#closeTab').addEventListener('click', function () {
        window.close();
      });
    }
  }

  // ── 编辑器快捷操作 ────────────────────────────────────────
  function replaceRange(ta, start, end, text, selStart, selEnd) {
    ta.value = ta.value.slice(0, start) + text + ta.value.slice(end);
    ta.focus();
    const a = selStart == null ? start + text.length : selStart;
    const b = selEnd == null ? a : selEnd;
    ta.setSelectionRange(a, b);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function wrapSelection(ta, before, after, placeholder) {
    const s = ta.selectionStart, e = ta.selectionEnd;
    const sel = ta.value.slice(s, e) || placeholder || '';
    replaceRange(ta, s, e, before + sel + after,
      s + before.length, s + before.length + sel.length);
  }

  function toggleLinePrefix(ta, testRe, stripRe, add, numbered) {
    const v = ta.value, s = ta.selectionStart, e = ta.selectionEnd;
    let ls = v.lastIndexOf('\n', s - 1) + 1;
    let le = v.indexOf('\n', e);
    if (le < 0) le = v.length;
    const lines = v.slice(ls, le).split('\n');
    const allMatch = lines.every(function (l) { return testRe.test(l); });
    const out = lines.map(function (line, i) {
      const body = line.replace(stripRe, '');
      return allMatch ? body : (numbered ? (i + 1) + '. ' + body : add + body);
    }).join('\n');
    replaceRange(ta, ls, le, out, ls, ls + out.length);
  }

  function insertBlock(ta, text) {
    const s = ta.selectionStart, e = ta.selectionEnd, v = ta.value;
    const lead = (s === 0 || v.charAt(s - 1) === '\n') ? '' : '\n';
    const rest = v.slice(e);
    const tail = (rest === '' || rest.charAt(0) === '\n') ? '' : '\n';
    replaceRange(ta, s, e, lead + text + tail);
  }

  // 查找替换浮层
  function openFindReplace(ta, overlay) {
    const old = overlay.querySelector('.md-find');
    if (old) { old.remove(); return; }
    const panel = document.createElement('div');
    panel.className = 'md-find';
    panel.innerHTML =
      '<input class="md-find-q" type="text" placeholder="查找…" spellcheck="false">' +
      '<input class="md-find-r" type="text" placeholder="替换为…" spellcheck="false">' +
      '<button type="button" data-f="prev" title="上一个">↑</button>' +
      '<button type="button" data-f="next" title="下一个">↓</button>' +
      '<button type="button" data-f="one">替换</button>' +
      '<button type="button" data-f="all">全部替换</button>' +
      '<button type="button" data-f="close" title="关闭">✕</button>' +
      '<span class="md-find-count"></span>';
    overlay.insertBefore(panel, overlay.querySelector('.md-editor-main'));
    localizeDom(panel);
    const q = panel.querySelector('.md-find-q');
    const r = panel.querySelector('.md-find-r');
    const count = panel.querySelector('.md-find-count');
    let matches = [], idx = -1;

    function scan() {
      const needle = q.value.toLowerCase();
      matches = [];
      if (needle) {
        const hay = ta.value.toLowerCase();
        let from = 0, pos;
        while ((pos = hay.indexOf(needle, from)) !== -1) {
          matches.push({ start: pos, end: pos + needle.length });
          from = pos + Math.max(1, needle.length);
        }
      }
      idx = -1;
      count.textContent = needle ? matches.length + ' ' + T('处') : '';
    }
    function go(step) {
      if (!matches.length) return;
      idx = (idx + step + matches.length) % matches.length;
      const m = matches[idx];
      ta.focus();
      ta.setSelectionRange(m.start, m.end);
      count.textContent = (idx + 1) + '/' + matches.length;
    }
    q.addEventListener('input', function () { scan(); if (matches.length) go(1); });
    panel.addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      const f = b.getAttribute('data-f');
      if (f === 'close') { panel.remove(); return; }
      if (f === 'prev') { go(-1); return; }
      if (f === 'next') { go(1); return; }
      if (f === 'one') {
        if (!matches.length) scan();
        if (!matches.length) return;
        if (idx < 0) go(1);
        const keep = idx, m = matches[keep];
        replaceRange(ta, m.start, m.end, r.value);
        scan();
        if (matches.length) {
          idx = Math.min(keep, matches.length - 1);
          const next = matches[idx];
          ta.focus();
          ta.setSelectionRange(next.start, next.end);
          count.textContent = (idx + 1) + '/' + matches.length;
        }
        return;
      }
      if (f === 'all') {
        if (!q.value) return;
        const needle = q.value.toLowerCase(), hay = ta.value.toLowerCase();
        let out = '', from = 0, pos, n = 0;
        while ((pos = hay.indexOf(needle, from)) !== -1) {
          out += ta.value.slice(from, pos) + r.value;
          from = pos + needle.length; n++;
        }
        out += ta.value.slice(from);
        replaceRange(ta, 0, ta.value.length, out);
        scan();
        count.textContent = T('已替换') + ' ' + n + ' ' + T('处');
      }
    });
    scan();
    q.focus();
  }

  // 表格编辑弹窗
  function openTableDialog(ta, overlay) {
    const panel = document.createElement('div');
    panel.className = 'md-dialog-backdrop';
    panel.innerHTML =
      '<div class="md-dialog">' +
        '<h3>插入表格</h3>' +
        '<div class="md-dialog-row">' +
          '<label>列数 <input class="md-tbl-cols" type="number" min="1" max="10" value="3"></label>' +
          '<label>数据行数 <input class="md-tbl-rows" type="number" min="1" max="30" value="3"></label>' +
        '</div>' +
        '<div class="md-tbl-grid"></div>' +
        '<div class="md-dialog-actions">' +
          '<button type="button" data-d="cancel">取消</button>' +
          '<button type="button" data-d="insert">插入表格</button>' +
        '</div>' +
      '</div>';
    overlay.appendChild(panel);
    localizeDom(panel);
    const cols = panel.querySelector('.md-tbl-cols');
    const rows = panel.querySelector('.md-tbl-rows');
    const grid = panel.querySelector('.md-tbl-grid');

    function buildGrid() {
      const c = Math.max(1, Math.min(10, parseInt(cols.value, 10) || 3));
      const r = Math.max(1, Math.min(30, parseInt(rows.value, 10) || 3));
      let html = '<div class="md-tbl-tag">' + T('表头') + '</div>';
      for (let j = 0; j < c; j++) {
        html += '<div class="md-tbl-cell"><input type="text" data-r="-1" data-c="' + j +
          '" value="' + T('列') + (j + 1) + '"></div>';
      }
      for (let i = 0; i < r; i++) {
        html += '<div class="md-tbl-tag">' + T('行') + (i + 1) + '</div>';
        for (let j = 0; j < c; j++) {
          html += '<div class="md-tbl-cell"><input type="text" data-r="' + i +
            '" data-c="' + j + '" value=""></div>';
        }
      }
      grid.style.gridTemplateColumns = '44px repeat(' + c + ', minmax(80px, 1fr))';
      grid.innerHTML = html;
    }
    cols.addEventListener('input', buildGrid);
    rows.addEventListener('input', buildGrid);
    buildGrid();

    panel.addEventListener('click', function (e) {
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      if (b.getAttribute('data-d') === 'cancel') { panel.remove(); return; }
      const c = Math.max(1, Math.min(10, parseInt(cols.value, 10) || 3));
      const r = Math.max(1, Math.min(30, parseInt(rows.value, 10) || 3));
      const cell = function (i, j) {
        const inp = grid.querySelector('input[data-r="' + i + '"][data-c="' + j + '"]');
        const v = (inp ? inp.value : '').replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
        return v || ' ';
      };
      const lines = [], sep = [];
      let l = '|';
      for (let j = 0; j < c; j++) { l += ' ' + cell(-1, j) + ' |'; sep.push(' --- '); }
      lines.push(l);
      lines.push('|' + sep.join('|') + '|');
      for (let i = 0; i < r; i++) {
        l = '|';
        for (let j = 0; j < c; j++) l += ' ' + cell(i, j) + ' |';
        lines.push(l);
      }
      insertBlock(ta, lines.join('\n'));
      panel.remove();
    });
  }

  // Mermaid 模板弹窗
  const MERMAID_TEMPLATES = {
    '流程图 flowchart': 'graph TD\n  A[开始] --> B{判断}\n  B -->|是| C[处理]\n  B -->|否| D[结束]\n  C --> D',
    '时序图 sequence': 'sequenceDiagram\n  participant U as 用户\n  participant S as 系统\n  U->>S: 发起请求\n  S-->>U: 返回结果',
    '甘特图 gantt': 'gantt\n  title 项目计划\n  dateFormat YYYY-MM-DD\n  section 阶段一\n  需求分析 :a1, 2026-01-01, 3d\n  开发 :a2, after a1, 7d\n  section 阶段二\n  测试 :a3, after a2, 3d',
    '思维导图 mindmap': 'mindmap\n  root((主题))\n    分支一\n      子节点 A\n      子节点 B\n    分支二\n      子节点 C',
    '状态图 state': 'stateDiagram-v2\n  [*] --> 待处理\n  待处理 --> 处理中: 开始\n  处理中 --> 完成: 结束\n  完成 --> [*]',
    '类图 class': 'classDiagram\n  class User {\n    +String name\n    +String email\n    +login()\n  }\n  class Order {\n    +int id\n  }\n  User --> Order',
    'ER 图 erDiagram': 'erDiagram\n  CUSTOMER ||--o{ ORDER : places\n  ORDER ||--|{ LINE-ITEM : contains\n  CUSTOMER {\n    string name\n    string email\n  }\n  ORDER {\n    int id\n    date createdAt\n  }',
    '饼图 pie': 'pie title 时间分配\n  "工作" : 40\n  "学习" : 25\n  "休息" : 35'
  };

  function openMermaidDialog(ta, overlay) {
    const panel = document.createElement('div');
    panel.className = 'md-dialog-backdrop';
    const names = Object.keys(MERMAID_TEMPLATES);
    panel.innerHTML =
      '<div class="md-dialog">' +
        '<h3>插入 Mermaid 图表</h3>' +
        '<div class="md-mermaid-list">' +
          names.map(function (n, i) {
            return '<button type="button" class="md-mermaid-item' + (i === 0 ? ' active' : '') +
              '" data-t="' + escapeHtml(n) + '">' + escapeHtml(n) + '</button>';
          }).join('') +
        '</div>' +
        '<textarea class="md-mermaid-code" spellcheck="false"></textarea>' +
        '<div class="md-dialog-actions">' +
          '<button type="button" data-d="cancel">取消</button>' +
          '<button type="button" data-d="insert">插入图表</button>' +
        '</div>' +
      '</div>';
    overlay.appendChild(panel);
    localizeDom(panel);
    const code = panel.querySelector('.md-mermaid-code');
    code.value = MERMAID_TEMPLATES[names[0]];
    panel.addEventListener('click', function (e) {
      const t = e.target.closest('[data-t]');
      if (t) {
        e.stopPropagation();
        panel.querySelectorAll('.md-mermaid-item').forEach(function (b) { b.classList.remove('active'); });
        t.classList.add('active');
        code.value = MERMAID_TEMPLATES[t.getAttribute('data-t')];
        return;
      }
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      if (b.getAttribute('data-d') === 'cancel') { panel.remove(); return; }
      const v = code.value.trim();
      if (!v) { toast(T('图表内容不能为空')); return; }
      insertBlock(ta, '```mermaid\n' + v + '\n```');
      panel.remove();
    });
  }

  // SVG 模板弹窗
  const SVG_TEMPLATES = {
    '基础图形': '<svg viewBox="0 0 480 220" xmlns="http://www.w3.org/2000/svg">\n' +
      '  <rect x="24" y="24" width="200" height="88" rx="12" fill="#2f81f7"/>\n' +
      '  <circle cx="360" cy="110" r="62" fill="#3fb950"/>\n' +
      '  <text x="124" y="72" fill="#ffffff" text-anchor="middle" font-size="18">矩形</text>\n' +
      '  <text x="360" y="117" fill="#ffffff" text-anchor="middle" font-size="16">圆形</text>\n' +
      '</svg>',
    '箭头流程': '<svg viewBox="0 0 560 180" xmlns="http://www.w3.org/2000/svg">\n' +
      '  <defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">\n' +
      '    <path d="M0,0 L0,6 L9,3 z" fill="#57606a"/>\n' +
      '  </marker></defs>\n' +
      '  <rect x="16" y="56" width="120" height="56" rx="8" fill="#ddf4ff" stroke="#2f81f7"/>\n' +
      '  <rect x="220" y="56" width="120" height="56" rx="8" fill="#ddf4ff" stroke="#2f81f7"/>\n' +
      '  <rect x="424" y="56" width="120" height="56" rx="8" fill="#dafbe1" stroke="#3fb950"/>\n' +
      '  <text x="76" y="90" text-anchor="middle" font-size="15">开始</text>\n' +
      '  <text x="280" y="90" text-anchor="middle" font-size="15">处理</text>\n' +
      '  <text x="484" y="90" text-anchor="middle" font-size="15">完成</text>\n' +
      '  <line x1="136" y1="84" x2="216" y2="84" stroke="#57606a" stroke-width="2" marker-end="url(#arrow)"/>\n' +
      '  <line x1="340" y1="84" x2="420" y2="84" stroke="#57606a" stroke-width="2" marker-end="url(#arrow)"/>\n' +
      '</svg>',
    '简易图标': '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">\n' +
      '  <circle cx="60" cy="60" r="52" fill="#2f81f7"/>\n' +
      '  <path d="M34 62 L52 80 L88 42" fill="none" stroke="#ffffff" stroke-width="10" ' +
        'stroke-linecap="round" stroke-linejoin="round"/>\n' +
      '</svg>'
  };

  // Canvas 模板：代码运行在沙箱 iframe，可用 canvas / ctx / width / height
  const CANVAS_TEMPLATES = {
    '柱状图': 'const data = [12, 28, 18, 36, 24, 42];\n' +
      'const labels = ["一", "二", "三", "四", "五", "六"];\n' +
      'const pad = 36;\n' +
      'const max = Math.max.apply(null, data);\n' +
      'ctx.strokeStyle = "#8b949e";\n' +
      'ctx.beginPath();\n' +
      'ctx.moveTo(pad, height - pad);\n' +
      'ctx.lineTo(width - pad / 2, height - pad);\n' +
      'ctx.stroke();\n' +
      'const bw = (width - pad * 2) / data.length;\n' +
      'data.forEach(function (v, i) {\n' +
      '  const h = (v / max) * (height - pad * 2);\n' +
      '  ctx.fillStyle = "#2f81f7";\n' +
      '  ctx.fillRect(pad + i * bw + 6, height - pad - h, bw - 12, h);\n' +
      '  ctx.fillStyle = "#57606a";\n' +
      '  ctx.font = "12px sans-serif";\n' +
      '  ctx.textAlign = "center";\n' +
      '  ctx.fillText(labels[i], pad + i * bw + bw / 2, height - pad + 16);\n' +
      '});',
    '折线图': 'const data = [32, 18, 45, 27, 38, 22];\n' +
      'const pad = 40;\n' +
      'const max = 50;\n' +
      'const step = (width - pad * 2) / (data.length - 1);\n' +
      'ctx.strokeStyle = "#d0d7de";\n' +
      'for (let i = 0; i <= 5; i++) {\n' +
      '  const y = height - pad - (i / 5) * (height - pad * 2);\n' +
      '  ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(width - pad / 2, y); ctx.stroke();\n' +
      '}\n' +
      'ctx.beginPath();\n' +
      'data.forEach(function (v, i) {\n' +
      '  const x = pad + i * step;\n' +
      '  const y = height - pad - (v / max) * (height - pad * 2);\n' +
      '  if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);\n' +
      '});\n' +
      'ctx.strokeStyle = "#2f81f7"; ctx.lineWidth = 2; ctx.stroke();\n' +
      'data.forEach(function (v, i) {\n' +
      '  const x = pad + i * step;\n' +
      '  const y = height - pad - (v / max) * (height - pad * 2);\n' +
      '  ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2);\n' +
      '  ctx.fillStyle = "#2f81f7"; ctx.fill();\n' +
      '});',
    '饼图': 'const data = [35, 25, 22, 18];\n' +
      'const colors = ["#2f81f7", "#3fb950", "#d29922", "#a371f7"];\n' +
      'const cx = width / 2, cy = height / 2;\n' +
      'const r = Math.min(width, height) / 2 - 24;\n' +
      'const total = data.reduce(function (a, b) { return a + b; }, 0);\n' +
      'let start = -Math.PI / 2;\n' +
      'data.forEach(function (v, i) {\n' +
      '  const end = start + (v / total) * Math.PI * 2;\n' +
      '  ctx.beginPath(); ctx.moveTo(cx, cy);\n' +
      '  ctx.arc(cx, cy, r, start, end); ctx.closePath();\n' +
      '  ctx.fillStyle = colors[i]; ctx.fill();\n' +
      '  start = end;\n' +
      '});'
  };

  function openTemplateDialog(ta, overlay, config) {
    const panel = document.createElement('div');
    panel.className = 'md-dialog-backdrop';
    const names = Object.keys(config.templates);
    panel.innerHTML =
      '<div class="md-dialog">' +
        '<h3>' + escapeHtml(config.title) + '</h3>' +
        '<div class="md-mermaid-list">' +
          names.map(function (n, i) {
            return '<button type="button" class="md-mermaid-item' + (i === 0 ? ' active' : '') +
              '" data-t="' + escapeHtml(n) + '">' + escapeHtml(n) + '</button>';
          }).join('') +
        '</div>' +
        '<textarea class="md-mermaid-code" spellcheck="false"></textarea>' +
        '<div class="md-dialog-actions">' +
          '<button type="button" data-d="cancel">取消</button>' +
          '<button type="button" data-d="insert">插入' + escapeHtml(config.label) + '</button>' +
        '</div>' +
      '</div>';
    overlay.appendChild(panel);
    localizeDom(panel);
    const code = panel.querySelector('.md-mermaid-code');
    code.value = config.templates[names[0]];
    panel.addEventListener('click', function (e) {
      const t = e.target.closest('[data-t]');
      if (t) {
        e.stopPropagation();
        panel.querySelectorAll('.md-mermaid-item').forEach(function (b) { b.classList.remove('active'); });
        t.classList.add('active');
        code.value = config.templates[t.getAttribute('data-t')];
        return;
      }
      const b = e.target.closest('button');
      if (!b) return;
      e.stopPropagation();
      if (b.getAttribute('data-d') === 'cancel') { panel.remove(); return; }
      const v = code.value.trim();
      if (!v) { toast(T('内容不能为空')); return; }
      if (config.lang === 'svg' && !/^<svg[\s>]/i.test(v)) {
        toast(T('SVG 内容需要以 <svg 开头'));
        return;
      }
      insertBlock(ta, '```' + config.lang + '\n' + v + '\n```');
      panel.remove();
    });
  }

  // ── 导出为自包含 HTML ────────────────────────────────────
  function exportFileName(sourceName) {
    let name = String(sourceName || app.fileName || defaultFileName()).trim();
    name = name.replace(/(\.(md|markdown|txt|html|htm))+$/i, '');
    name = name.replace(/[\\/:*?"<>|]/g, '_').trim();
    return (name || 'document') + '.html';
  }

  async function loadExportCss() {
    const fallback =
      'body{margin:0;padding:24px;font-family:sans-serif;line-height:1.7;color:#24292f;background:#fff}' +
      '.container{max-width:900px;margin:0 auto}table{border-collapse:collapse;width:100%}' +
      'th,td{border:1px solid #d0d7de;padding:8px}pre{background:#f6f8fa;padding:12px;overflow:auto}' +
      'img,svg{max-width:100%;height:auto}';
    try {
      const res = await fetch(chrome.runtime.getURL('export.css'));
      return res.ok ? await res.text() : fallback;
    } catch (e) {
      return fallback;
    }
  }

  // 向沙箱 iframe 请求 canvas 的 PNG 快照，导出文件里不再依赖扩展资源
  function snapshotCanvasFrame(frame) {
    return new Promise(function (resolve) {
      const requestId = 'png-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      let settled = false;
      let retry = null;

      function cleanup() {
        settled = true;
        clearTimeout(timer);
        if (retry) clearInterval(retry);
        window.removeEventListener('message', onMessage);
      }
      function onMessage(e) {
        if (e.source !== frame.contentWindow) return;
        const d = e.data;
        if (!d || d.type !== 'export-png-result' || d.requestId !== requestId) return;
        cleanup();
        resolve(typeof d.dataUrl === 'string' ? d.dataUrl : null);
      }
      function send() {
        try {
          frame.contentWindow.postMessage({ type: 'export-png', requestId: requestId }, '*');
        } catch (e) { /* 沙箱页未就绪时忽略 */ }
      }

      window.addEventListener('message', onMessage);
      const timer = setTimeout(function () {
        if (!settled) { cleanup(); resolve(null); }
      }, 2500);
      if (frame.contentDocument && frame.contentDocument.readyState !== 'loading') send();
      else frame.addEventListener('load', send, { once: true });
      retry = setInterval(function () { if (!settled) send(); }, 400);
    });
  }

  async function embedCanvasSnapshots(article) {
    const blocks = Array.from(article.querySelectorAll('.md-canvas-block'));
    if (!blocks.length) return;
    await Promise.all(blocks.map(async function (wrap) {
      const frame = wrap.querySelector('iframe.md-canvas-frame');
      const source = wrap.getAttribute('data-code') || '';
      let img = null;
      if (frame) img = await snapshotCanvasFrame(frame);
      wrap.removeAttribute('data-code');
      if (img) {
        const image = document.createElement('img');
        image.className = 'md-canvas-image';
        image.src = img;
        image.alt = T('Canvas 绘图');
        wrap.replaceChildren(image);
      } else {
        const pre = document.createElement('pre');
        pre.className = 'md-canvas-code';
        pre.textContent = source + '\n\n' + T('[Canvas 快照未生成，已显示源码]');
        wrap.replaceChildren(pre);
      }
    }));
  }

  function buildHtmlDocument(title, bodyHtml, css, theme) {
    return '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n' +
      '  <meta charset="UTF-8">\n' +
      '  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
      '  <title>' + escapeHtml(title || T('Markdown 文档')) + '</title>\n' +
      '  <style>\n' + css + '\n  </style>\n' +
      '</head>\n<body class="theme-' + (theme === 'dark' ? 'dark' : 'light') + '">\n' +
      '  <div class="container">\n' + bodyHtml + '\n  </div>\n' +
      '</body>\n</html>\n';
  }

  async function saveHtmlFile(text, suggestedName) {
    const name = exportFileName(suggestedName);
    if (window.showSaveFilePicker) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: name,
          types: [{ description: T('HTML 文档'), accept: { 'text/html': ['.html', '.htm'] } }]
        });
        const writable = await handle.createWritable();
        await writable.write(new Blob([text], { type: 'text/html;charset=utf-8' }));
        await writable.close();
        toast(T('已导出') + ' ' + handle.name);
        return true;
      } catch (err) {
        if (err && err.name === 'AbortError') return false;
      }
    }
    const blob = new Blob([text], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    toast(T('已下载') + ' ' + name);
    return true;
  }

  async function exportHtml(md) {
    if (!app.settings) return;
    const text = typeof md === 'string' ? md : app.raw;
    const theme = resolveTheme(app.settings.theme);
    toast(T('正在生成 HTML…'));

    const built = buildArticle(text, app.settings, null);
    // 附着到页面（不可见）以确保 Mermaid / Canvas iframe 正常完成渲染
    const holder = document.createElement('div');
    holder.setAttribute('aria-hidden', 'true');
    holder.style.cssText =
      'position:fixed;left:-10000px;top:0;width:900px;visibility:hidden;pointer-events:none;';
    holder.appendChild(built.root);
    document.body.appendChild(holder);

    try {
      await finishMermaid(built.mermaidBlocks, app.settings);
      await embedCanvasSnapshots(built.article);
      const heading = built.article.querySelector('h1');
      const title = ((heading && heading.textContent) || '').trim() ||
        exportFileName(app.fileName).replace(/\.html$/i, '') || T('Markdown 文档');
      const css = await loadExportCss();
      const html = buildHtmlDocument(title, built.article.outerHTML, css, theme);
      await saveHtmlFile(html, app.fileName || title);
    } catch (err) {
      toast(T('导出 HTML 失败：') + ((err && err.message) || err));
    } finally {
      holder.remove();
    }
  }

  const TEXT_EXT = /\.(md|markdown|mdown|txt|text)$/i;
  const DIR_MAX_ENTRIES = 2000;
  const DIR_MAX_BYTES = 5 * 1024 * 1024;

  function dirStatus(overlay, text) {
    const el = overlay.querySelector('.md-files-status');
    if (el) el.textContent = text || '';
  }

  async function ensureDirPermission(handle, write) {
    if (!handle || !handle.queryPermission || !handle.requestPermission) return true;
    const opts = { mode: write ? 'readwrite' : 'read' };
    let state = await handle.queryPermission(opts);
    if (state === 'granted') return true;
    if (state === 'prompt') state = await handle.requestPermission(opts);
    return state === 'granted';
  }

  function filePathOf(name) {
    return app.dirStack.map(function (h) { return h.name; }).join('/') + '/' + name;
  }

  // 切换当前编辑的文件：先缓存旧内容，再载入新文件内容
  async function switchToFile(fileHandle, name, overlay, ta, nameInput, updatePreview) {
    try {
      if (!(await ensureDirPermission(fileHandle, true))) {
        dirStatus(overlay, T('没有该文件读写权限'));
        return;
      }
      if (app.fileName) {
        app.fileCache[app.filePath || app.fileName] = ta.value;
      }
      app.raw = ta.value;
      saveDraft(app.raw);

      const key = filePathOf(name);
      let content;
      if (Object.prototype.hasOwnProperty.call(app.fileCache, key)) {
        content = app.fileCache[key];
      } else {
        const file = await fileHandle.getFile();
        if (file.size > DIR_MAX_BYTES) {
          dirStatus(overlay, T('文件超过 5MB，未载入：') + name);
          return;
        }
        content = await file.text();
      }

      app.fileHandle = fileHandle;
      app.fileName = name;
      app.filePath = key;
      app.raw = content;
      app.dirty = false;
      nameInput.value = name;
      ta.value = content;
      saveDraft(content);
      updatePreview();
      overlay.querySelectorAll('.md-files-row').forEach(function (row) {
        row.classList.toggle('active', row.getAttribute('data-name') === name);
      });
      dirStatus(overlay, T('已打开') + ' ' + name + T('（Ctrl+S 写回原文件）'));
    } catch (err) {
      dirStatus(overlay, T('打开文件失败：') + ((err && err.message) || err));
    }
  }

  async function renderDirPanel(overlay, ta, nameInput, updatePreview) {
    const dir = app.dirStack[app.dirStack.length - 1];
    const list = overlay.querySelector('.md-files-list');
    const crumb = overlay.querySelector('.md-files-crumb');
    const upBtn = overlay.querySelector('[data-file="up"]');
    const refreshBtn = overlay.querySelector('[data-file="refresh"]');
    if (!list) return;

    if (!dir) {
      list.innerHTML = '<div class="md-files-empty">' + T('点击「选择目录」浏览本地文件') + '</div>';
      if (crumb) crumb.textContent = '';
      if (upBtn) upBtn.disabled = true;
      if (refreshBtn) refreshBtn.disabled = true;
      return;
    }
    if (!(await ensureDirPermission(dir, false))) {
      list.innerHTML = '<div class="md-files-empty">' + T('没有目录读取权限') + '</div>';
      return;
    }
    if (crumb) crumb.textContent = app.dirStack.map(function (h) { return h.name; }).join(' / ');
    if (upBtn) upBtn.disabled = app.dirStack.length <= 1;
    if (refreshBtn) refreshBtn.disabled = false;
    list.textContent = '';

    const dirs = [];
    const files = [];
    try {
      let count = 0;
      for await (const [name, handle] of dir.entries()) {
        count++;
        if (count > DIR_MAX_ENTRIES) break;
        if (handle.kind === 'directory') dirs.push({ name: name, handle: handle });
        else files.push({ name: name, handle: handle });
      }
      if (count > DIR_MAX_ENTRIES) dirStatus(overlay, T('文件过多，仅显示前 ') + DIR_MAX_ENTRIES + T('项'));
    } catch (err) {
      list.innerHTML = '<div class="md-files-empty">' + T('读取目录失败：') +
        escapeHtml((err && err.message) || err) + '</div>';
      return;
    }

    dirs.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-CN'); });
    files.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-CN'); });

    function addRow(ico, name, meta, cls, onClick, active) {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'md-files-row ' + cls + (active ? ' active' : '');
      row.setAttribute('data-name', name);
      const i = document.createElement('span');
      i.className = 'md-files-ico';
      i.textContent = ico;
      const n = document.createElement('span');
      n.className = 'md-files-name';
      n.textContent = name;
      row.appendChild(i);
      row.appendChild(n);
      if (meta) {
        const m = document.createElement('span');
        m.className = 'md-files-meta';
        m.textContent = meta;
        row.appendChild(m);
      }
      if (onClick) row.addEventListener('click', onClick);
      else row.disabled = true;
      list.appendChild(row);
    }

    dirs.forEach(function (item) {
      addRow('📁', item.name, '', 'is-dir', function () {
        app.dirStack.push(item.handle);
        renderDirPanel(overlay, ta, nameInput, updatePreview).catch(function () {});
      }, false);
    });
    files.forEach(function (item) {
      const canOpen = TEXT_EXT.test(item.name);
      addRow(canOpen ? '📄' : '📎', item.name, '',
        'is-file' + (canOpen ? ' can-open' : ''),
        canOpen ? function () {
          switchToFile(item.handle, item.name, overlay, ta, nameInput, updatePreview).catch(function () {});
        } : null,
        item.name === app.fileName);
    });
    if (!dirs.length && !files.length) {
      list.innerHTML = '<div class="md-files-empty">' + T('此目录为空') + '</div>';
    }
  }

  function setupDirPanel(overlay, ta, nameInput, updatePreview) {
    const panel = overlay.querySelector('.md-editor-files');
    if (!panel) return;
    panel.addEventListener('click', function (e) {
      const btn = e.target.closest('button[data-file]');
      if (!btn) return;
      const act = btn.getAttribute('data-file');
      if (act === 'pick') {
        if (typeof window.showDirectoryPicker !== 'function') {
          dirStatus(overlay, T('当前页面不支持目录选择，请在独立编辑器页使用'));
          return;
        }
        // 必须在用户手势中直接调用
        window.showDirectoryPicker({ mode: 'readwrite' }).then(function (handle) {
          app.dirStack = [handle];
          return renderDirPanel(overlay, ta, nameInput, updatePreview);
        }).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          dirStatus(overlay, T('选择目录失败：') + ((err && err.message) || err));
        });
      } else if (act === 'up') {
        if (app.dirStack.length > 1) {
          app.dirStack.pop();
          renderDirPanel(overlay, ta, nameInput, updatePreview).catch(function () {});
        }
      } else if (act === 'refresh') {
        renderDirPanel(overlay, ta, nameInput, updatePreview).catch(function () {});
      }
    });
    renderDirPanel(overlay, ta, nameInput, updatePreview).catch(function () {});
  }

  function enterEditor() {
    if (app.editing || !app.settings) return;
    app.editing = true;

    // 编辑模式下隐藏「查看源码 / 另存为 / 🖊」等按钮
    const bar = document.getElementById(BAR_ID);
    if (bar) bar.style.display = 'none';

    const overlay = document.createElement('div');
    overlay.id = EDITOR_ID;
    overlay.className = 'md-editor theme-' + resolveTheme(app.settings.theme);
    overlay.innerHTML =
      '<div class="md-editor-bar">' +
        '<span class="md-editor-title">编辑 Markdown</span>' +
        '<input class="md-editor-name" type="text" spellcheck="false" value="' +
          escapeHtml(app.fileName || defaultFileName()) + '">' +
        '<button type="button" data-act="save">另存为 .md</button>' +
        '<button type="button" data-act="html">转 HTML</button>' +
        '<button type="button" data-act="draft">恢复草稿</button>' +
        '<button type="button" data-act="done">完成并渲染</button>' +
        '<button type="button" data-act="cancel">取消</button>' +
      '</div>' +
      '<div class="md-editor-tools">' +
        '<button type="button" data-tool="find" title="查找替换 (Ctrl+H)">🔍 查找替换</button>' +
        '<span class="md-tool-sep"></span>' +
        '<button type="button" data-tool="ul" title="无序列表">• 列表</button>' +
        '<button type="button" data-tool="ol" title="有序列表">1. 序号</button>' +
        '<span class="md-tool-sep"></span>' +
        '<button type="button" data-tool="h1" title="一级标题">H1</button>' +
        '<button type="button" data-tool="h2" title="二级标题">H2</button>' +
        '<button type="button" data-tool="h3" title="三级标题">H3</button>' +
        '<span class="md-tool-sep"></span>' +
        '<button type="button" data-tool="bold" title="加粗 (Ctrl+B)"><b>B</b> 加粗</button>' +
        '<button type="button" data-tool="table" title="插入表格">▦ 表格</button>' +
        '<button type="button" data-tool="mermaid" title="插入 Mermaid 图表">◇ Mermaid</button>' +
        '<button type="button" data-tool="svg" title="插入 SVG 图形">◇ SVG</button>' +
        '<button type="button" data-tool="canvas" title="插入 Canvas 绘图">▤ Canvas</button>' +
      '</div>' +
      '<div class="md-editor-body">' +
        '<aside class="md-editor-files">' +
          '<div class="md-files-head">' +
            '<span>📁 目录</span>' +
            '<button type="button" data-file="pick">选择目录</button>' +
          '</div>' +
          '<div class="md-files-nav">' +
            '<button type="button" data-file="up" disabled>↑ 上级</button>' +
            '<button type="button" data-file="refresh" disabled>↻ 刷新</button>' +
          '</div>' +
          '<div class="md-files-crumb"></div>' +
          '<div class="md-files-list"></div>' +
          '<div class="md-files-status"></div>' +
        '</aside>' +
        '<div class="md-editor-main">' +
          '<textarea class="md-editor-input" spellcheck="false" ' +
            'placeholder="在此编辑 Markdown 源码…"></textarea>' +
          '<div class="md-editor-preview"><article class="md-body"></article></div>' +
        '</div>' +
      '</div>' +
      '<div class="md-editor-status">输入自动暂存到浏览器 · Ctrl+S 保存文件 · Esc 取消</div>';
    document.body.appendChild(overlay);

    localizeDom(overlay);

    const ta = overlay.querySelector('.md-editor-input');
    const nameInput = overlay.querySelector('.md-editor-name');
    const preview = overlay.querySelector('.md-editor-preview');
    const previewArticle = preview.querySelector('.md-body');
    ta.value = app.raw;

    let timer = null;
    function updatePreview() {
      const built = buildArticle(ta.value, app.settings, null);
      previewArticle.replaceChildren(built.article);
      finishMermaid(built.mermaidBlocks, app.settings).catch(function () {});
    }

    ta.addEventListener('input', function () {
      app.raw = ta.value;
      app.dirty = true;
      saveDraft(app.raw);
      clearTimeout(timer);
      timer = setTimeout(updatePreview, 450);
    });

    // 改名后保存视为另存为新文件；名字不变则写回原文件（来自目录时）
    nameInput.addEventListener('input', function () {
      if (app.fileHandle && nameInput.value.trim() !== app.fileHandle.name) {
        app.fileHandle = null;
      }
    });

    ta.addEventListener('keydown', function (e) {
      const k = (e.key || '').toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'b') {
        e.preventDefault();
        wrapSelection(ta, '**', '**', '加粗文字');
      } else if ((e.ctrlKey || e.metaKey) && k === 'h') {
        e.preventDefault();
        openFindReplace(ta, overlay);
      }
    });

    overlay.addEventListener('click', async function (e) {
      const tool = e.target.closest('[data-tool]');
      if (tool) {
        const t = tool.getAttribute('data-tool');
        if (t === 'find') openFindReplace(ta, overlay);
        else if (t === 'ul') toggleLinePrefix(ta, /^\s*[-*+]\s/, /^\s*(?:[-*+]|\d+\.)\s+/, '- ', false);
        else if (t === 'ol') toggleLinePrefix(ta, /^\s*\d+\.\s/, /^\s*(?:[-*+]|\d+\.)\s+/, '', true);
        else if (t === 'h1') toggleLinePrefix(ta, /^#\s/, /^\s*#{1,6}\s+/, '# ', false);
        else if (t === 'h2') toggleLinePrefix(ta, /^##\s/, /^\s*#{1,6}\s+/, '## ', false);
        else if (t === 'h3') toggleLinePrefix(ta, /^###\s/, /^\s*#{1,6}\s+/, '### ', false);
        else if (t === 'bold') wrapSelection(ta, '**', '**', '加粗文字');
        else if (t === 'table') openTableDialog(ta, overlay);
        else if (t === 'mermaid') openMermaidDialog(ta, overlay);
        else if (t === 'svg') openTemplateDialog(ta, overlay, {
          title: '插入 SVG 图形', label: '图形', lang: 'svg', templates: SVG_TEMPLATES
        });
        else if (t === 'canvas') openTemplateDialog(ta, overlay, {
          title: '插入 Canvas 绘图', label: '绘图', lang: 'canvas', templates: CANVAS_TEMPLATES
        });
        return;
      }
      const btn = e.target.closest('button');
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'save') {
        app.fileName = nameInput.value.trim() || defaultFileName();
        try {
          const ok = await saveFile(ta.value, app.fileName);
          if (ok) app.dirty = false;
        } catch (err) {
          toast(T('保存失败：') + ((err && err.message) || err));
        }
      } else if (act === 'html') {
        app.raw = ta.value;
        app.fileName = nameInput.value.trim() || defaultFileName();
        await exportHtml(ta.value);
      } else if (act === 'draft') {
        const draft = loadDraft();
        if (draft) {
          ta.value = draft;
          app.raw = draft;
          updatePreview();
          toast(T('已恢复草稿'));
        } else {
          toast(T('没有草稿'));
        }
      } else if (act === 'done') {
        clearTimeout(timer);
        app.raw = ta.value;
        app.fileName = nameInput.value.trim() || defaultFileName();
        saveDraft(app.raw);
        closeEditor(true);
        try {
          await doRender();
        } catch (err) {
          toast(T('渲染失败：') + ((err && err.message) || err));
        }
      } else if (act === 'cancel') {
        closeEditor(false);
      }
    });

    setupDirPanel(overlay, ta, nameInput, updatePreview);
    updatePreview();
    ta.focus();
  }

  function showSource() {
    document.body.innerHTML = '';
    const pre = document.createElement('pre');
    pre.className = 'md-source';
    pre.textContent = app.raw;
    document.body.appendChild(pre);
    showToolbar(false);
  }

  function showToolbar(rendered) {
    const old = document.getElementById(BAR_ID);
    if (old) old.remove();

    const bar = document.createElement('div');
    bar.id = BAR_ID;
    bar.className = 'md-bar';
    bar.innerHTML =
      '<button type="button" data-act="toggle">' +
        (rendered ? '查看源码' : '渲染为 Markdown') + '</button>' +
      '<button type="button" data-act="save">另存为</button>' +
      '<button type="button" data-act="html" title="导出为自包含 HTML 文件">转 HTML</button>' +
      (rendered ? '<button type="button" data-act="copy">复制源码</button>' : '') +
      '<button type="button" class="md-edit-icon" data-act="edit" ' +
        'title="编辑 Markdown" aria-label="编辑 Markdown">🖊</button>';

    localizeDom(bar);

    bar.addEventListener('click', function (e) {
      const btn = e.target.closest('button');
      if (!btn) return;
      const act = btn.getAttribute('data-act');
      if (act === 'toggle') {
        if (rendered) {
          showSource();
        } else {
          doRender().catch(function () {});
        }
      } else if (act === 'edit') {
        enterEditor();
      } else if (act === 'save') {
        saveFile(app.raw).catch(function (err) {
          toast(T('保存失败：') + ((err && err.message) || err));
        });
      } else if (act === 'html') {
        exportHtml(app.raw).catch(function (err) {
          toast(T('导出失败：') + ((err && err.message) || err));
        });
      } else if (act === 'copy') {
        copyText(app.raw).then(function () {
          btn.textContent = T('已复制');
          setTimeout(function () { btn.textContent = T('复制源码'); }, 1200);
        }).catch(function () {
          btn.textContent = T('复制失败');
          setTimeout(function () { btn.textContent = T('复制源码'); }, 1200);
        });
      }
    });

    document.body.appendChild(bar);
  }

  async function doRender() {
    if (document.getElementById(ROOT_ID)) return;

    const built = buildArticle(app.raw, app.settings, ROOT_ID);
    document.body.innerHTML = '';
    document.body.appendChild(built.root);

    const firstHeading = built.article.querySelector('h1');
    if (firstHeading) {
      document.title = (firstHeading.textContent || '').trim() + ' · Markdown';
    }

    showToolbar(true);
    await finishMermaid(built.mermaidBlocks, app.settings);
  }

  async function init() {
    let settings;
    try {
      const data = await chrome.storage.sync.get('settings');
      settings = normalizeSettings(data.settings);
    } catch (e) {
      settings = DEFAULT_SETTINGS;
    }

    if (!settings.enabled) return;
    if (!urlMatches(location.href, settings.patterns)) return;

    const contentType = (document.contentType || '').toLowerCase();
    if (contentType && !(
      contentType.indexOf('text/') === 0 ||
      contentType === 'application/octet-stream' ||
      contentType === 'application/x-markdown'
    )) return;

    if (document.getElementById(ROOT_ID)) return;

    const raw = extractText();
    if (!raw || !raw.trim()) return;

    app.raw = raw;
    app.settings = settings;
    app.originalBody = document.body ? document.body.innerHTML : '';
    app.fileName = defaultFileName();

    showToolbar(false);
    if (settings.autoRender) {
      await doRender();
    }
  }

  document.addEventListener('keydown', function (e) {
    if (!app.editing) return;
    const key = (e.key || '').toLowerCase();
    if ((e.ctrlKey || e.metaKey) && key === 's') {
      e.preventDefault();
      const overlay = document.getElementById(EDITOR_ID);
      if (!overlay) return;
      const ta = overlay.querySelector('.md-editor-input');
      const nameInput = overlay.querySelector('.md-editor-name');
      app.fileName = (nameInput && nameInput.value.trim()) || defaultFileName();
      if (ta) {
        saveFile(ta.value, app.fileName).catch(function () {});
      }
    } else if (key === 'escape') {
      e.preventDefault();
      closeEditor(false);
    }
  });

  async function boot() {
    // 独立编辑器页：从 session 读取本地文件内容，直接进入编辑器
    if (location.pathname === '/editor.html') {
      localizeDom(document.body); // 编辑器页 body 只有一行启动提示，可安全本地化
      // URL 参数 name 优先：session 是全局共享的，多个编辑器标签页会争用，
      // 只有 URL 名字与每个标签页一一对应，不会被别的标签页覆盖成随机名。
      let urlName = '';
      let fileKey = '';
      try {
        const params = new URLSearchParams(location.search);
        urlName = params.get('name') || '';
        fileKey = params.get('f') || '';
      } catch (e) {
        urlName = '';
        fileKey = '';
      }
      try {
        const bag = await chrome.storage.session.get(null);
        // 优先用本标签页专属的 key；兼容旧的单 key
        const pending = (fileKey && bag[fileKey]) || bag.pendingFile;
        const name = urlName || (pending && pending.name) || 'document.md';
        if (pending) {
          app.raw = pending.content || '';
          const removeKey = (fileKey && bag[fileKey]) ? fileKey : 'pendingFile';
          await chrome.storage.session.remove(removeKey);
        } else {
          app.raw = '# ' + T('新建文档') + '\n\n' + T('开始编辑…') + '\n';
        }
        app.fileName = name;
        let settings;
        try {
          const s = await chrome.storage.sync.get('settings');
          settings = normalizeSettings(s.settings);
        } catch (e) {
          settings = DEFAULT_SETTINGS;
        }
        app.settings = settings;
        app.originalBody = '';
        document.title = T('Markdown 编辑器');
        const bootEl = document.getElementById('boot');
        if (bootEl) bootEl.remove();
        enterEditor();
      } catch (e) {
        document.body.textContent = T('打开编辑器失败：') + ((e && e.message) || e);
      }
      return;
    }
    await init();
  }

  // 响应工具栏弹窗的「编辑当前页面」
  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (!message || message.type !== 'open-editor') return false;
    if (!app.settings || !app.raw) {
      sendResponse({ ok: false, reason: T('当前页面没有可编辑的 Markdown') });
      return true;
    }
    try {
      enterEditor();
      sendResponse({ ok: true });
    } catch (e) {
      sendResponse({ ok: false, reason: String((e && e.message) || e) });
    }
    return true;
  });

  // 弹窗里「将当前站点加入规则」后立刻重跑一次匹配，省去手动刷新
  chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
    if (!message || message.type !== 're-init') return false;
    init().then(function () {
      sendResponse({ ok: true, rendered: !!document.getElementById(ROOT_ID) });
    }).catch(function (e) {
      sendResponse({ ok: false, reason: String((e && e.message) || e) });
    });
    return true;
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
