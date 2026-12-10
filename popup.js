'use strict';

var T = (window.__mdI18n && window.__mdI18n.t) || function (s) { return s; };
var localizeDom = (window.__mdI18n && window.__mdI18n.localizeDom) || function () {};
localizeDom(document.body);
document.title = T('Markdown 工具');

const msgEl = document.getElementById('msg');
function showMsg(text) {
  msgEl.textContent = text;
  msgEl.classList.add('show');
}
function closePopup() {
  setTimeout(function () { window.close(); }, 120);
}

document.getElementById('openOptions').addEventListener('click', function () {
  chrome.runtime.openOptionsPage();
  closePopup();
});

document.getElementById('editCurrent').addEventListener('click', async function () {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || tab.id == null) { showMsg(T('找不到当前标签页')); return; }
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'open-editor' });
    if (res && res.ok) {
      closePopup();
    } else {
      showMsg((res && res.reason) || T('当前页面不是 Markdown 附件页'));
    }
  } catch (err) {
    showMsg(T('无法在此页面编辑（扩展未在此页运行）'));
  }
});

document.getElementById('openDir').addEventListener('click', function () {
  // 直接进入编辑器，在左侧目录栏选择目录并切换文件
  chrome.tabs.create({ url: chrome.runtime.getURL('editor.html') });
  closePopup();
});

// 把当前站点加入匹配规则：http(s) 用 origin/*，本地文件用所在目录/*
function sitePatternFromUrl(url) {
  try {
    const u = new URL(url);
    if (u.protocol === 'http:' || u.protocol === 'https:') {
      return u.origin + '/*';
    }
    if (u.protocol === 'file:') {
      const dir = u.pathname.replace(/[^/]*$/, '');
      return 'file://' + (u.host || '') + dir + '*';
    }
  } catch (e) {
    // 忽略非法 URL
  }
  return '';
}

document.getElementById('addSite').addEventListener('click', async function () {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url) { showMsg(T('找不到当前标签页')); return; }
    if (/^(chrome|edge|about|devtools|view-source):/i.test(tab.url)) {
      showMsg(T('此页面不支持添加规则'));
      return;
    }
    const pattern = sitePatternFromUrl(tab.url);
    if (!pattern) { showMsg(T('无法识别当前地址')); return; }
    const data = await chrome.storage.sync.get('settings');
    const settings = Object.assign({}, data.settings || {});
    const patterns = Array.isArray(settings.patterns) ? settings.patterns.slice() : [];
    if (patterns.indexOf(pattern) !== -1) {
      showMsg(T('规则已存在：') + pattern);
      return;
    }
    patterns.push(pattern);
    settings.patterns = patterns;
    await chrome.storage.sync.set({ settings: settings });
    // 尽量让当前页立刻按新规则渲染；受限页面（edge:// 等）发不过去就忽略
    let applied = false;
    try {
      const res = await chrome.tabs.sendMessage(tab.id, { type: 're-init' });
      applied = !!(res && res.rendered);
    } catch (e) {
      applied = false;
    }
    showMsg(T('已添加：') + pattern + T(applied ? '，当前页面已生效' : '，刷新页面生效'));
  } catch (err) {
    showMsg(T('添加失败：') + ((err && err.message) || err));
  }
});

const fileInput = document.getElementById('fileInput');
document.getElementById('openLocal').addEventListener('click', function () {
  fileInput.click();
});

fileInput.addEventListener('change', function () {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async function () {
    try {
      const content = String(reader.result || '');
      // 用唯一 key 存放内容，避免多个编辑器标签页争用同一个 session 项
      const fileKey = 'pendingFile:' + Date.now() + ':' + Math.random().toString(36).slice(2, 10);
      const payload = { name: file.name, content: content };
      const bag = {};
      bag[fileKey] = payload;
      await chrome.storage.session.set(bag);
      const url = chrome.runtime.getURL('editor.html') +
        '?f=' + encodeURIComponent(fileKey) +
        '&name=' + encodeURIComponent(file.name);
      await chrome.tabs.create({ url: url });
      closePopup();
    } catch (err) {
      showMsg(T('打开文件失败：') + ((err && err.message) || err));
    }
  };
  reader.onerror = function () { showMsg(T('读取文件失败')); };
  reader.readAsText(file);
});
