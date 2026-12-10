/* ============================================================
   splash.js — Màn nạp sau đăng nhập
   ★ v1.77: dùng hình âm dương của màn đăng nhập. Game nạp xong
   (tối thiểu ~1,8 giây cho đẹp) hoặc tối đa 5 giây thì hình nứt ra
   từ tâm và vỡ tung thành mảnh, lộ màn home (AR) bên dưới.
   ============================================================ */

var SPLASH = {el: null, start: 0, ready: false, done: false, after: [], maxT: null};
var SPLASH_MIN = 1800, SPLASH_MAX = 5000;
var SPLASH_IMG = 'img/login-bg.jpg';

/* Vị trí ảnh nền giống hệt màn đăng nhập (#screen-login) */
function splashImgRect() {
  var vw = innerWidth, vh = innerHeight;
  var h = vh * (vh >= 900 ? 0.70 : 0.66), w = h * 675 / 1200;
  return {x: (vw - w) / 2, y: -0.03 * vh, w: w, h: h};
}

function splashShow() {
  if (SPLASH.el) return;
  SPLASH.done = false;
  SPLASH.ready = false;
  var el = document.createElement('div');
  el.id = 'splash';
  el.className = 'splash';
  el.innerHTML = '<div class="splash-bg"></div>'
    + '<div class="splash-text"><b>THIÊN SƯ PHỤC YÊU</b><span>Đang nạp linh khí</span><i></i></div>'
    + '<div class="splash-dev"><img src="img/dev-logo.png" alt=""><span>LAF dev</span></div>';
  document.body.appendChild(el);
  SPLASH.el = el;
  SPLASH.start = Date.now();
  SPLASH.maxT = setTimeout(splashShatter, SPLASH_MAX);
  /* Game coi như nạp xong khi trang tải hết và màn AR đã vẽ được vài khung hình */
  var check = function() {
    if (SPLASH.done) return;
    if (document.readyState !== 'complete') { window.addEventListener('load', check, {once: true}); return; }
    requestAnimationFrame(function() { requestAnimationFrame(function() {
      SPLASH.ready = true;
      setTimeout(splashShatter, Math.max(0, SPLASH_MIN - (Date.now() - SPLASH.start)));
    }); });
  };
  setTimeout(check, 50);
}

/* Việc cần chạy sau khi màn nạp biến mất (lời chào, hỏi bật cảm biến…) */
function splashAfter(fn) {
  if (!SPLASH.el || SPLASH.done) fn(); else SPLASH.after.push(fn);
}

function splashShatter() {
  var el = SPLASH.el;
  if (!el || SPLASH.done || el.classList.contains('crack')) return;
  clearTimeout(SPLASH.maxT);
  /* 1) Nứt từ tâm âm dương */
  var r = splashImgRect(), cx = r.x + r.w / 2, cy = r.y + r.h * 0.47;
  var cracks = '';
  for (var i = 0; i < 9; i++) {
    var a = i * 40 + Math.random() * 25, d = '', x = cx, y = cy;
    for (var s = 0; s < 5; s++) {
      a += (Math.random() - 0.5) * 40;
      var len = 30 + Math.random() * 60;
      x += Math.cos(a * Math.PI / 180) * len;
      y += Math.sin(a * Math.PI / 180) * len;
      d += (s ? ' L' : 'M' + cx.toFixed(0) + ',' + cy.toFixed(0) + ' L') + x.toFixed(0) + ',' + y.toFixed(0);
    }
    cracks += '<path d="' + d + '"/>';
  }
  var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'splash-cracks');
  svg.setAttribute('viewBox', '0 0 ' + innerWidth + ' ' + innerHeight);
  svg.innerHTML = cracks;
  el.appendChild(svg);
  el.classList.add('crack');
  if (typeof SFX !== 'undefined') SFX.play('crack');
  /* 2) Vỡ tung thành mảnh */
  setTimeout(function() { splashBurst(cx, cy); }, 420);
}

function splashBurst(cx, cy) {
  var el = SPLASH.el;
  if (!el) return;
  var vw = innerWidth, vh = innerHeight, r = splashImgRect();
  var cols = vw < 600 ? 5 : 8, rows = Math.round(cols * vh / vw);
  var cw = vw / cols, ch = vh / rows;
  var wrap = document.createElement('div');
  wrap.className = 'splash-shards';
  var maxD = Math.hypot(vw, vh) / 2, html = '';
  for (var j = 0; j < rows; j++) {
    for (var i = 0; i < cols; i++) {
      var left = i * cw, top = j * ch;
      /* mỗi ô chia 2 tam giác theo đường chéo ngẫu nhiên */
      var diag = Math.random() < 0.5;
      var polys = diag ? ['0 0,100% 0,0 100%', '100% 0,100% 100%,0 100%'] : ['0 0,100% 0,100% 100%', '0 0,100% 100%,0 100%'];
      for (var k = 0; k < 2; k++) {
        var mx = left + cw * (k ? 0.66 : 0.33), my = top + ch * (k ? 0.66 : 0.33);
        var dx = mx - cx, dy = my - cy, dist = Math.hypot(dx, dy) || 1;
        var push = 260 + Math.random() * 420;
        var tx = dx / dist * push + (Math.random() - 0.5) * 80, ty = dy / dist * push + (Math.random() - 0.5) * 80 + 120;
        var rot = (Math.random() - 0.5) * 540, rx = (Math.random() - 0.5) * 140;
        var delay = Math.min(1, dist / maxD) * 0.28 + Math.random() * 0.06;
        html += '<i style="left:' + left.toFixed(1) + 'px;top:' + top.toFixed(1) + 'px;width:' + (cw + 1).toFixed(1) + 'px;height:' + (ch + 1).toFixed(1) + 'px;'
          + 'clip-path:polygon(' + polys[k] + ');'
          + 'background-size:' + r.w.toFixed(1) + 'px ' + r.h.toFixed(1) + 'px;'
          + 'background-position:' + (r.x - left).toFixed(1) + 'px ' + (r.y - top).toFixed(1) + 'px;'
          + '--t:translate(' + tx.toFixed(0) + 'px,' + ty.toFixed(0) + 'px) rotate(' + rot.toFixed(0) + 'deg) rotateX(' + rx.toFixed(0) + 'deg) scale(.6);'
          + 'transition-delay:' + delay.toFixed(2) + 's"></i>';
      }
    }
  }
  wrap.innerHTML = html;
  el.appendChild(wrap);
  el.classList.add('burst');
  requestAnimationFrame(function() { requestAnimationFrame(function() { wrap.classList.add('go'); }); });
  if (typeof SFX !== 'undefined') SFX.play('shatter');
  setTimeout(splashEnd, 1700);
}

function splashEnd() {
  SPLASH.done = true;
  if (SPLASH.el) SPLASH.el.remove();
  SPLASH.el = null;
  var list = SPLASH.after.splice(0);
  list.forEach(function(fn) { try { fn(); } catch (e) { console.error(e); } });
}
