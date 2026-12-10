'use strict';

var T = (window.__mdI18n && window.__mdI18n.t) || function (s) { return s; };
var localizeDom = (window.__mdI18n && window.__mdI18n.localizeDom) || function () {};
localizeDom(document.body);
document.title = T('浏览本地目录');

const pickBtn = document.getElementById('pickDir');
const upBtn = document.getElementById('goUp');
const refreshBtn = document.getElementById('refresh');
const crumbEl = document.getElementById('crumb');
const listEl = document.getElementById('list');
const statusEl = document.getElementById('status');

const TEXT_EXT = /\.(md|markdown|mdown|txt|text)$/i;
const MAX_BYTES = 5 * 1024 * 1024; // 超过 5MB 的文本框不读取，避免卡死
const MAX_ENTRIES = 2000;

let dirStack = []; // FileSystemDirectoryHandle 栈，用于返回上级
let currentHandle = null;

function setStatus(text) {
  statusEl.textContent = text || '';
}

async function ensurePermission(handle) {
  if (!handle.queryPermission || !handle.requestPermission) return true;
  const opts = { mode: 'read' };
  let state = await handle.queryPermission(opts);
  if (state === 'granted') return true;
  if (state === 'prompt') state = await handle.requestPermission(opts);
  return state === 'granted';
}

function formatSize(bytes) {
  if (bytes == null) return '';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

function makeRow(ico, name, meta, className, onClick) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = 'fx-row ' + className;
  const i = document.createElement('span');
  i.className = 'fx-ico';
  i.textContent = ico;
  const n = document.createElement('span');
  n.className = 'fx-name';
  n.textContent = name;
  const m = document.createElement('span');
  m.className = 'fx-meta';
  m.textContent = meta;
  row.appendChild(i);
  row.appendChild(n);
  row.appendChild(m);
  if (onClick) row.addEventListener('click', onClick);
  else row.disabled = true;
  return row;
}

async function showDirectory() {
  setStatus('');
  if (typeof window.showDirectoryPicker !== 'function') {
    setStatus(T('当前浏览器不支持目录选择（需桌面版 Edge/Chrome 86+）。'));
    return;
  }
  try {
    const handle = await window.showDirectoryPicker({ mode: 'read' });
    dirStack = [handle];
    await render();
  } catch (err) {
    if (err && err.name === 'AbortError') return;
    setStatus(T('打开目录失败：') + ((err && err.message) || err));
  }
}

async function render() {
  currentHandle = dirStack[dirStack.length - 1];
  listEl.textContent = '';
  crumbEl.textContent = dirStack.map(function (h) { return h.name; }).join(' / ');
  upBtn.disabled = dirStack.length <= 1;
  refreshBtn.disabled = false;
  setStatus('');

  if (!(await ensurePermission(currentHandle))) {
    listEl.innerHTML = '<div class="fx-empty">' + T('没有目录读取权限') + '</div>';
    return;
  }

  const dirs = [];
  const files = [];
  try {
    let count = 0;
    for await (const [name, handle] of currentHandle.entries()) {
      count++;
      if (count > MAX_ENTRIES) break;
      if (handle.kind === 'directory') dirs.push({ name: name, handle: handle });
      else files.push({ name: name, handle: handle });
    }
    if (count > MAX_ENTRIES) setStatus(T('文件过多，仅显示前 ') + MAX_ENTRIES + T('项'));
  } catch (err) {
    listEl.innerHTML = '<div class="fx-empty">' + T('读取目录失败：') +
      ((err && err.message) || err) + '</div>';
    return;
  }

  dirs.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-CN'); });
  files.sort(function (a, b) { return a.name.localeCompare(b.name, 'zh-CN'); });

  if (!dirs.length && !files.length) {
    listEl.innerHTML = '<div class="fx-empty">' + T('此目录为空') + '</div>';
    return;
  }

  dirs.forEach(function (item) {
    listEl.appendChild(makeRow('📁', item.name, '', 'is-dir', async function () {
      dirStack.push(item.handle);
      await render();
    }));
  });

  files.forEach(function (item) {
    const canOpen = TEXT_EXT.test(item.name);
    listEl.appendChild(makeRow(canOpen ? '📄' : '📎', item.name, '',
      'is-file' + (canOpen ? ' can-open' : ''), canOpen ? function () {
        openFile(item.handle, item.name);
      } : null));
  });
}

async function openFile(fileHandle, name) {
  setStatus('');
  try {
    if (!(await ensurePermission(fileHandle))) {
      setStatus(T('没有文件读取权限'));
      return;
    }
    const file = await fileHandle.getFile();
    if (file.size > MAX_BYTES) {
      setStatus(T('文件超过 5MB，未载入编辑器：') + formatSize(file.size));
      return;
    }
    const content = await file.text();
    // 用唯一 key 存放内容，避免多个编辑器标签页争用同一个 session 项
    const fileKey = 'pendingFile:' + Date.now() + ':' + Math.random().toString(36).slice(2, 10);
    const payload = { name: name, content: content };
    const bag = {};
    bag[fileKey] = payload;
    await chrome.storage.session.set(bag);
    const url = chrome.runtime.getURL('editor.html') +
      '?f=' + encodeURIComponent(fileKey) +
      '&name=' + encodeURIComponent(name);
    await chrome.tabs.create({ url: url });
  } catch (err) {
    setStatus(T('打开文件失败：') + ((err && err.message) || err));
  }
}

pickBtn.addEventListener('click', showDirectory);
upBtn.addEventListener('click', async function () {
  if (dirStack.length > 1) {
    dirStack.pop();
    await render();
  }
});
refreshBtn.addEventListener('click', render);
