'use strict';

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
    if (!tab || tab.id == null) { showMsg('找不到当前标签页'); return; }
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'open-editor' });
    if (res && res.ok) {
      closePopup();
    } else {
      showMsg((res && res.reason) || '当前页面不是 Markdown 附件页');
    }
  } catch (err) {
    showMsg('无法在此页面编辑（扩展未在此页运行）');
  }
});

document.getElementById('openDir').addEventListener('click', function () {
  // 直接进入编辑器，在左侧目录栏选择目录并切换文件
  chrome.tabs.create({ url: chrome.runtime.getURL('editor.html') });
  closePopup();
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
      showMsg('打开文件失败：' + ((err && err.message) || err));
    }
  };
  reader.onerror = function () { showMsg('读取文件失败'); };
  reader.readAsText(file);
});
