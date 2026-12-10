(function () {
  'use strict';

  var T = (window.__mdI18n && window.__mdI18n.t) || function (s) { return s; };
  var localizeDom = (window.__mdI18n && window.__mdI18n.localizeDom) || function () {};
  localizeDom(document.body);
  document.title = T('Forgejo Markdown 渲染 · 设置');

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

  const els = {
    enabled: document.getElementById('enabled'),
    autoRender: document.getElementById('autoRender'),
    forceInline: document.getElementById('forceInline'),
    highlightCode: document.getElementById('highlightCode'),
    renderMermaid: document.getElementById('renderMermaid'),
    patterns: document.getElementById('patterns'),
    theme: document.getElementById('theme'),
    save: document.getElementById('save'),
    reset: document.getElementById('reset'),
    status: document.getElementById('status')
  };

  function setStatus(message) {
    els.status.textContent = message;
    setTimeout(function () {
      if (els.status.textContent === message) els.status.textContent = '';
    }, 2500);
  }

  function fill(settings) {
    els.enabled.checked = settings.enabled !== false;
    els.autoRender.checked = settings.autoRender !== false;
    els.forceInline.checked = settings.forceInline === true;
    els.highlightCode.checked = settings.highlightCode !== false;
    els.renderMermaid.checked = settings.renderMermaid !== false;
    els.patterns.value = (settings.patterns || []).join('\n');
    els.theme.value = settings.theme || 'light';
  }

  function collect() {
    return {
      enabled: els.enabled.checked,
      autoRender: els.autoRender.checked,
      forceInline: els.forceInline.checked,
      highlightCode: els.highlightCode.checked,
      renderMermaid: els.renderMermaid.checked,
      patterns: els.patterns.value.split('\n').map(function (line) {
        return line.trim();
      }).filter(Boolean),
      theme: els.theme.value
    };
  }

  async function load() {
    const data = await chrome.storage.sync.get('settings');
    const merged = normalizeSettings(data.settings);
    fill(merged);
    // 旧版单条默认规则迁移后写回，避免每次打开都重新计算
    if (data.settings && JSON.stringify(merged.patterns) !== JSON.stringify(data.settings.patterns)) {
      await chrome.storage.sync.set({ settings: merged });
    }
  }

  els.save.addEventListener('click', async function () {
    const settings = collect();
    if (!settings.patterns.length) {
      setStatus(T('请至少填写一个匹配地址'));
      return;
    }
    await chrome.storage.sync.set({ settings: settings });
    setStatus(T('已保存'));
  });

  els.reset.addEventListener('click', async function () {
    await chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
    fill(DEFAULT_SETTINGS);
    setStatus(T('已恢复默认'));
  });

  load().catch(function () {});
})();
