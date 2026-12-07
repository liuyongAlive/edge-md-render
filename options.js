(function () {
  'use strict';

  const DEFAULT_SETTINGS = {
    enabled: true,
    autoRender: true,
    patterns: ['http://10.126.126.1:3000/attachments/*'],
    theme: 'light',
    forceInline: false,
    highlightCode: true,
    renderMermaid: true
  };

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
    fill(Object.assign({}, DEFAULT_SETTINGS, data.settings || {}));
  }

  els.save.addEventListener('click', async function () {
    const settings = collect();
    if (!settings.patterns.length) {
      setStatus('请至少填写一个匹配地址');
      return;
    }
    await chrome.storage.sync.set({ settings: settings });
    setStatus('已保存');
  });

  els.reset.addEventListener('click', async function () {
    await chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
    fill(DEFAULT_SETTINGS);
    setStatus('已恢复默认');
  });

  load();
})();
