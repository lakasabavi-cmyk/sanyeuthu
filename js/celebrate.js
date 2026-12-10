/* ============================================================
   celebrate.js — ★ v1.98: pháo hoa chúc mừng
   celebrate(msg): bắn pháo hoa toàn màn hình ~3,5 giây + thông báo.
   Dùng khi đổi được mắt đẹp, mở được linh thú cao cấp.
   ============================================================ */

var CELEB_COLORS = ['#ffd54f', '#ff8a65', '#f06292', '#ba68c8', '#4fc3f7', '#69f0ae', '#fff59d', '#ffffff'];

function celebrate(msg, opts) {
  opts = opts || {};
  if (msg) celebrateNote(msg, opts.sub || '');
  var old = document.getElementById('celeb-fw');
  if (old) old.remove();
  var cv = document.createElement('canvas');
  cv.id = 'celeb-fw';
  cv.className = 'celeb-fw';
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var W = window.innerWidth, H = window.innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  ctx.scale(dpr, dpr);
  var parts = [], rockets = [], start = performance.now(), dur = opts.duration || 3600;
  var shots = opts.shots || 9;

  function launch(i) {
    var x = W * (0.15 + Math.random() * 0.7);
    rockets.push({x: x, y: H + 10, vx: (Math.random() - 0.5) * 1.5, vy: -(H * 0.012 + Math.random() * 3.5),
      ty: H * (0.15 + Math.random() * 0.3), c: CELEB_COLORS[(i * 3 + Math.floor(Math.random() * 3)) % CELEB_COLORS.length]});
  }
  function burst(r) {
    var n = 46 + Math.floor(Math.random() * 20), c2 = CELEB_COLORS[Math.floor(Math.random() * CELEB_COLORS.length)];
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2, sp = 2.2 + Math.random() * 3.4;
      parts.push({x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c: i % 3 ? r.c : c2, s: 1.6 + Math.random() * 1.8});
    }
    if (typeof SFX !== 'undefined' && Math.random() < 0.6) SFX.play('chime', 1 + Math.floor(Math.random() * 4));
  }
  for (var i = 0; i < shots; i++) setTimeout(launch, i * (dur * 0.6 / shots), i);

  function frame(now) {
    if (!cv.isConnected) return;
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,.22)';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (var i = rockets.length - 1; i >= 0; i--) {
      var r = rockets[i];
      r.x += r.vx; r.y += r.vy; r.vy *= 0.985;
      ctx.fillStyle = r.c;
      ctx.beginPath(); ctx.arc(r.x, r.y, 2.4, 0, 7); ctx.fill();
      if (r.y <= r.ty || r.vy > -1) { burst(r); rockets.splice(i, 1); }
    }
    for (var j = parts.length - 1; j >= 0; j--) {
      var p = parts[j];
      p.x += p.vx; p.y += p.vy; p.vx *= 0.97; p.vy = p.vy * 0.97 + 0.06; p.life -= 0.013;
      if (p.life <= 0) { parts.splice(j, 1); continue; }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (now - start < dur + 1600 || parts.length || rockets.length) requestAnimationFrame(frame);
    else cv.remove();
  }
  requestAnimationFrame(frame);
}

/* Thẻ chúc mừng nổi giữa trên màn hình */
function celebrateNote(msg, sub) {
  var old = document.getElementById('celeb-note');
  if (old) old.remove();
  var n = document.createElement('div');
  n.id = 'celeb-note';
  n.className = 'celeb-note';
  n.innerHTML = '<b>🎉 ' + msg + '</b>' + (sub ? '<small>' + sub + '</small>' : '');
  n.onclick = function() { n.remove(); };
  document.body.appendChild(n);
  setTimeout(function() { if (n.isConnected) { n.classList.add('out'); setTimeout(function() { n.remove(); }, 400); } }, 4200);
}
