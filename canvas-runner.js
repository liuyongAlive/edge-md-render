// 沙箱页：只负责在隔离环境里执行 Markdown 中的 canvas 绘图代码。
// 绘图参数通过 URL hash 传入（JSON + encodeURIComponent），不使用 eval 之外的外部数据。
(function () {
  'use strict';

  const canvas = document.getElementById('c');
  const errorBox = document.getElementById('error');
  let payload = {};

  try {
    const hash = window.location.hash || '';
    payload = JSON.parse(decodeURIComponent(hash.replace(/^#/, '')));
  } catch (e) {
    payload = {};
  }

  const width = Math.max(120, Math.min(2400, parseInt(payload.width, 10) || 720));
  const height = Math.max(80, Math.min(1600, parseInt(payload.height, 10) || 320));
  canvas.width = width;
  canvas.height = height;
  document.documentElement.style.colorScheme = payload.theme === 'dark' ? 'dark' : 'light';

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    showError('浏览器不支持 Canvas 2D');
    return;
  }

  // 提供给绘图代码的变量：canvas、ctx、width、height。
  // 沙箱页为独立 opaque origin，代码无法访问扩展 API 或宿主页 DOM。
  try {
    const draw = new Function('canvas', 'ctx', 'width', 'height', payload.code || '');
    draw(canvas, ctx, width, height);
  } catch (err) {
    showError('Canvas 代码执行失败：' + ((err && err.message) || err));
  }

  function showError(message) {
    errorBox.textContent = message;
    errorBox.style.display = 'block';
  }

  // 导出独立 HTML 时，父页面请求把已绘制的画布转成 PNG dataURL，
  // 这样导出的文件不依赖沙箱页或扩展资源。
  window.addEventListener('message', function (e) {
    const d = e.data;
    if (!d || d.type !== 'export-png' || e.source !== window.parent) return;
    let dataUrl = null;
    try {
      dataUrl = canvas.toDataURL('image/png');
    } catch (err) {
      // 转图失败时由调用方降级显示原始代码
    }
    try {
      window.parent.postMessage({
        type: 'export-png-result',
        requestId: d.requestId,
        dataUrl: dataUrl
      }, '*');
    } catch (err) { /* 父页面已关闭时忽略 */ }
  });
})();
