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

const BASE_RULE_ID = 100;

function patternToUrlFilter(pattern) {
  const p = (pattern || '').trim();
  if (!p) return null;
  try {
    const u = new URL(p);
    let path = u.pathname + u.search;
    if (path === '/') path = '/*';
    return '||' + u.host + path;
  } catch (e) {
    return p.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  }
}

function excludedForDownload(filter) {
  if (!filter) return null;
  if (filter.endsWith('*')) {
    return filter.slice(0, -1) + '*download=1*';
  }
  return filter + (filter.includes('?') ? '&' : '?') + 'download=1*';
}

async function syncRules(settings) {
  const cfg = Object.assign({}, DEFAULT_SETTINGS, settings || {});
  const rules = [];
  if (cfg.enabled && cfg.forceInline) {
    (cfg.patterns || []).forEach((pattern, i) => {
      const urlFilter = patternToUrlFilter(pattern);
      if (!urlFilter) return;
      rules.push({
        id: BASE_RULE_ID + i,
        priority: 1,
        action: {
          type: 'modifyHeaders',
          responseHeaders: [
            { header: 'content-disposition', operation: 'set', value: 'inline' }
          ]
        },
        condition: {
          urlFilter: urlFilter,
          excludedUrlFilters: [excludedForDownload(urlFilter)].filter(Boolean),
          resourceTypes: ['main_frame']
        }
      });
    });
  }
  const current = await chrome.declarativeNetRequest.getDynamicRules();
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: current
      .map(function (r) { return r.id; })
      .filter(function (id) { return id >= BASE_RULE_ID && id < BASE_RULE_ID + 100; }),
    addRules: rules
  });
}

async function loadAndSync() {
  const data = await chrome.storage.sync.get('settings');
  if (!data.settings) {
    await chrome.storage.sync.set({ settings: DEFAULT_SETTINGS });
    await syncRules(DEFAULT_SETTINGS);
    return;
  }
  await syncRules(data.settings);
}

chrome.runtime.onInstalled.addListener(loadAndSync);
chrome.storage.onChanged.addListener(function (changes, area) {
  if (area === 'sync' && changes.settings) {
    syncRules(changes.settings.newValue);
  }
});
chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (!message || message.type !== 'ensure-mermaid') return false;
  if (!sender.tab || sender.tab.id == null) {
    sendResponse({ ok: false });
    return true;
  }
  chrome.scripting.executeScript({
    target: { tabId: sender.tab.id, frameId: sender.frameId || 0 },
    files: ['lib/mermaid.min.js'],
    world: 'ISOLATED'
  }).then(function () {
    sendResponse({ ok: true });
  }).catch(function (err) {
    sendResponse({ ok: false, error: String((err && err.message) || err) });
  });
  return true;
});

loadAndSync().catch(function () {});
