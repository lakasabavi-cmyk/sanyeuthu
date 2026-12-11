/* ================================================================
   ticker.js — ★ v1.99: dòng chữ chạy trên cùng màn hình
   Tin từ máy chủ Đấu trường: người thắng trận, nhận mắt đẹp, mở linh thú cao cấp.
   tickerPush(text): thêm 1 tin vào hàng đợi, chạy lần lượt từng tin.
   ================================================================ */
var TICKER = {q: [], busy: false, seen: {}};
(function() {
  var css = '.tk-bar{position:fixed;top:0;left:0;right:0;height:24px;z-index:99990;pointer-events:none;overflow:hidden;'
    + 'background:linear-gradient(90deg,rgba(40,10,60,0),rgba(40,10,60,.85) 12%,rgba(40,10,60,.85) 88%,rgba(40,10,60,0));opacity:0;transition:opacity .4s}'
    + '.tk-bar.on{opacity:1}'
    + '.tk-txt{position:absolute;top:3px;left:100%;white-space:nowrap;font:700 13px/18px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#ffe082;text-shadow:0 1px 3px #000,0 0 8px rgba(255,180,60,.6)}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
})();
function tickerPush(text, at) {
  if (!text) return;
  var key = text + '|' + (at || '');
  if (TICKER.seen[key]) return;
  TICKER.seen[key] = 1;
  /* tin cũ quá 10 phút thì bỏ (lúc mới vào nhận lại vài tin gần nhất) */
  if (at && Date.now() - at > 600000) return;
  TICKER.q.push(text);
  if (TICKER.q.length > 8) TICKER.q.shift();
  tickerNext();
}
function tickerNext() {
  if (TICKER.busy || !TICKER.q.length || !document.body) return;
  TICKER.busy = true;
  var bar = document.getElementById('tk-bar');
  if (!bar) { bar = document.createElement('div'); bar.id = 'tk-bar'; bar.className = 'tk-bar'; bar.innerHTML = '<span class="tk-txt"></span>'; document.body.appendChild(bar); }
  var t = bar.firstChild;
  t.textContent = TICKER.q.shift();
  bar.classList.add('on');
  var W = window.innerWidth, w = t.offsetWidth, dur = Math.max(7000, (W + w) / 90 * 1000);
  t.style.transition = 'none'; t.style.transform = 'translateX(0)';
  void t.offsetWidth;
  t.style.transition = 'transform ' + dur + 'ms linear';
  t.style.transform = 'translateX(' + (-(W + w + 20)) + 'px)';
  setTimeout(function() {
    TICKER.busy = false;
    if (!TICKER.q.length) bar.classList.remove('on');
    tickerNext();
  }, dur + 300);
}


/* ★ v2.01: 5 phút một lần nhắc các khung giờ nhân hệ số (x2 x4 x8) yêu thú và vật phẩm rơi */
var TICKER_BOOST_MS = 5 * 60000;
function tickerBoostText() {
  var now = '';
  if (typeof boostLabel === 'function') {
    var b = boostLabel();
    if (b.m > 1) now = '⚡ Đang x' + b.m + (b.text ? ' (' + b.text + ')' : '') + '! ';
  }
  return now + '🔥 Giờ vàng 5–7h và 17–19h: x2 · Thứ 7, Chủ nhật: x2, giờ vàng cuối tuần x4 · '
    + 'Ở công viên, quảng trường nhân đôi thêm → cao nhất x8 yêu thú và vật phẩm rơi!';
}
function tickerBoost() {
  if (document.hidden || !(typeof GS !== 'undefined' && GS.user && GS.user.id)) return;
  if (document.querySelector('#splash, #story, #tour')) return;
  tickerPush(tickerBoostText(), Date.now());
}
setTimeout(function() { tickerBoost(); setInterval(tickerBoost, TICKER_BOOST_MS); }, 60000);
