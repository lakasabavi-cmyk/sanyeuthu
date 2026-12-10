/* ================================================================
   portrait.js — ★ v1.99: chống quay ngang màn hình
   - Thử khóa hướng dọc (chỉ được khi chạy toàn màn hình / cài lên màn hình chính)
   - Không khóa được thì phủ màn hình nhắc "xoay dọc" khi điện thoại nằm ngang
   ================================================================ */
(function() {
  var st = document.createElement('style');
  st.textContent = '#portrait-lock{display:none}'
    + '@media (orientation:landscape) and (max-height:560px) and (pointer:coarse){'
    + '#portrait-lock{display:flex;position:fixed;inset:0;z-index:2147483000;background:radial-gradient(circle at 50% 30%,#2a1d4a,#0b0818 75%);'
    + 'color:#ffe082;flex-direction:column;align-items:center;justify-content:center;text-align:center;font:700 17px system-ui,sans-serif;gap:14px}'
    + '#portrait-lock .pl-ico{font-size:54px;animation:plRot 1.8s ease-in-out infinite}'
    + '#portrait-lock small{color:#b39ddb;font-weight:600;font-size:13px}}'
    + '@keyframes plRot{0%,30%{transform:rotate(-90deg)}60%,100%{transform:rotate(0)}}';
  document.head.appendChild(st);
  function add() {
    if (document.getElementById('portrait-lock')) return;
    var d = document.createElement('div');
    d.id = 'portrait-lock';
    d.innerHTML = '<div class="pl-ico">📱</div><div>Hãy xoay dọc điện thoại</div><small>Thiên Sư Phục Yêu chỉ chơi ở màn hình dọc</small>';
    document.body.appendChild(d);
  }
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
  function lock() {
    try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(function() {}); } catch (e) {}
  }
  lock();
  document.addEventListener('click', lock, {once: true, capture: true});
  document.addEventListener('fullscreenchange', lock);
})();
