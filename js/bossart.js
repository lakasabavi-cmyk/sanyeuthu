/* ================================================================
   bossart.js — ★ Yêu thú siêu cấp: quái vật 3 đầu 6 tay (SVG)
   Mỗi hệ một con, cùng dáng 3 đầu 6 tay, khác màu, sừng, vũ khí:
   KIM  Bạch Kim Hổ Vương   — đầu hổ, 6 tay cầm kiếm
   MOC  Thanh Mộc Xà Vương  — đầu rắn, 6 tay quấn dây leo
   THUY Huyền Thủy Quy Vương — đầu rùa mai gai, 6 tay cầm đinh ba
   HOA  Xích Hỏa Điểu Vương — đầu chim lửa, 6 tay cầm cầu lửa
   THO  Hoàng Thổ Ngưu Vương — đầu trâu sừng lớn, 6 tay cầm chùy đá
   ================================================================ */
var BOSS_PAL = {
  KIM:  {body: '#d9d2b0', dark: '#7a6a2c', light: '#fff6c8', eye: '#ff3d00', aura: '#ffd54f', wep: '#eceff1'},
  MOC:  {body: '#3f8f4a', dark: '#1b4d24', light: '#9be37a', eye: '#ffeb3b', aura: '#76ff03', wep: '#8d6e63'},
  THUY: {body: '#2f5f9e', dark: '#142c52', light: '#7fc4ff', eye: '#00e5ff', aura: '#40c4ff', wep: '#b3e5fc'},
  HOA:  {body: '#c62828', dark: '#5d0d0d', light: '#ff8a50', eye: '#ffff00', aura: '#ff6d00', wep: '#ffca28'},
  THO:  {body: '#8d5a2b', dark: '#3e2410', light: '#d7a86e', eye: '#ff1744', aura: '#ffb74d', wep: '#795548'}
};
var BOSS_SEQ = 0;
function bossSvg(el, size, awake) {
  var P = BOSS_PAL[el] || BOSS_PAL.KIM, id = 'bs' + (++BOSS_SEQ), s = size || 160;
  var g = '<defs>'
    + '<radialGradient id="' + id + 'a"><stop offset="0" stop-color="' + P.aura + '" stop-opacity=".55"/><stop offset="1" stop-color="' + P.aura + '" stop-opacity="0"/></radialGradient>'
    + '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + P.light + '"/><stop offset=".55" stop-color="' + P.body + '"/><stop offset="1" stop-color="' + P.dark + '"/></linearGradient>'
    + '</defs>';
  g += '<circle cx="100" cy="105" r="95" fill="url(#' + id + 'a)"' + (awake ? ' class="boss-aura"' : '') + '/>';
  /* 6 tay: 3 cặp, tỏa ra như quạt sau lưng */
  var arms = [[150, 56], [-172, 68], [-138, 64]], hands = '';
  arms.forEach(function(a, i) {
    [-1, 1].forEach(function(side) {
      var ang = side < 0 ? a[0] : -180 - a[0];
      var r = a[1], sx = 100 + side * 22, sy = 112 - i * 6;
      var rad = ang * Math.PI / 180, ex = sx + Math.cos(rad) * r, ey = sy + Math.sin(rad) * r;
      var mx = (sx + ex) / 2, my = (sy + ey) / 2 + 10;
      g += '<path d="M' + sx + ',' + sy + ' Q' + mx + ',' + my + ' ' + ex + ',' + ey + '" stroke="' + P.dark + '" stroke-width="13" fill="none" stroke-linecap="round"/>'
        + '<path d="M' + sx + ',' + sy + ' Q' + mx + ',' + my + ' ' + ex + ',' + ey + '" stroke="url(#' + id + 'b)" stroke-width="9" fill="none" stroke-linecap="round"/>';
      hands += bossWeapon(el, ex, ey, ang, P) + '<circle cx="' + ex + '" cy="' + ey + '" r="6.5" fill="' + P.body + '" stroke="' + P.dark + '" stroke-width="2"/>';
    });
  });
  /* thân */
  g += '<path d="M62,190 C58,150 70,112 100,108 C130,112 142,150 138,190 Z" fill="url(#' + id + 'b)" stroke="' + P.dark + '" stroke-width="3"/>'
    + '<path d="M84,128 Q100,138 116,128 M86,146 Q100,155 114,146 M88,164 Q100,172 112,164" stroke="' + P.dark + '" stroke-width="2.5" fill="none" opacity=".7"/>'
    + '<circle cx="100" cy="132" r="7" fill="' + P.aura + '" stroke="' + P.dark + '" stroke-width="2"/>';
  g += hands;
  /* 3 đầu: 2 đầu bên nhỏ, nghiêng ra ngoài; đầu giữa to nhất */
  g += bossHead(el, 66, 84, 0.72, -22, P, id) + bossHead(el, 134, 84, 0.72, 22, P, id) + bossHead(el, 100, 70, 1, 0, P, id);
  return '<svg viewBox="0 0 200 200" width="' + s + '" height="' + s + '" xmlns="http://www.w3.org/2000/svg" class="boss-svg' + (awake ? ' awake' : '') + '">' + g + '</svg>';
}
function bossWeapon(el, x, y, ang, P) {
  var c = P.wep, d = P.dark, rot = ang + 90;
  var t = 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ') rotate(' + rot.toFixed(0) + ')';
  if (el === 'KIM') return '<g transform="' + t + '"><path d="M-3,0 L-3,-30 L0,-38 L3,-30 L3,0Z" fill="' + c + '" stroke="#90a4ae" stroke-width="1"/><rect x="-7" y="-2" width="14" height="4" fill="' + P.aura + '"/></g>';
  if (el === 'MOC') return '<g transform="' + t + '"><path d="M0,0 C-10,-10 8,-18 -2,-28 C-8,-34 4,-40 0,-44" stroke="' + c + '" stroke-width="3.5" fill="none"/><ellipse cx="-5" cy="-24" rx="5" ry="3" fill="' + P.light + '"/><ellipse cx="4" cy="-14" rx="5" ry="3" fill="' + P.light + '"/></g>';
  if (el === 'THUY') return '<g transform="' + t + '"><path d="M0,4 L0,-30 M-7,-24 L-7,-36 M7,-24 L7,-36 M-7,-24 L7,-24 M0,-30 L0,-40" stroke="' + c + '" stroke-width="3" fill="none" stroke-linecap="round"/></g>';
  if (el === 'HOA') return '<g transform="' + t + '"><circle cx="0" cy="-14" r="9" fill="' + c + '" opacity=".9"/><path d="M-8,-14 Q-6,-30 0,-34 Q2,-24 8,-28 Q10,-18 8,-14Z" fill="#ff6d00" opacity=".85"/><circle cx="0" cy="-14" r="4" fill="#fffde7"/></g>';
  return '<g transform="' + t + '"><rect x="-2.5" y="-24" width="5" height="26" fill="' + c + '"/><path d="M-10,-24 L10,-24 L8,-38 L-8,-38Z" fill="#a1887f" stroke="' + P.dark + '" stroke-width="1.5"/></g>';
}
function bossHead(el, x, y, k, tilt, P, id) {
  var h = '<g transform="translate(' + x + ',' + y + ') rotate(' + tilt + ') scale(' + k + ')">';
  /* sừng / mào / tai theo hệ */
  if (el === 'KIM') h += '<path d="M-20,-18 L-26,-34 L-12,-24 Z M20,-18 L26,-34 L12,-24 Z" fill="' + P.light + '" stroke="' + P.dark + '" stroke-width="2"/>';
  else if (el === 'MOC') h += '<path d="M-10,-24 Q0,-40 10,-24" fill="' + P.light + '" stroke="' + P.dark + '" stroke-width="2"/>';
  else if (el === 'THUY') h += '<path d="M-22,-10 L-30,-20 L-18,-18 Z M22,-10 L30,-20 L18,-18 Z M-6,-26 L0,-36 L6,-26 Z" fill="' + P.light + '" stroke="' + P.dark + '" stroke-width="1.5"/>';
  else if (el === 'HOA') h += '<path d="M-12,-22 Q-18,-44 -2,-30 Q0,-50 6,-30 Q18,-44 12,-22 Z" fill="#ff6d00" stroke="' + P.dark + '" stroke-width="1.5"/>';
  else h += '<path d="M-18,-16 C-34,-20 -40,-36 -30,-44 C-30,-32 -22,-26 -12,-24 Z M18,-16 C34,-20 40,-36 30,-44 C30,-32 22,-26 12,-24 Z" fill="#efe4c8" stroke="' + P.dark + '" stroke-width="2"/>';
  h += '<ellipse cx="0" cy="0" rx="24" ry="25" fill="url(#' + id + 'b)" stroke="' + P.dark + '" stroke-width="3"/>';
  /* mắt giận dữ phát sáng, có mắt thứ 3 trên trán */
  h += '<path d="M-16,-6 L-4,-2 M16,-6 L4,-2" stroke="' + P.dark + '" stroke-width="3" stroke-linecap="round"/>'
    + '<ellipse cx="-9" cy="2" rx="5" ry="3.5" fill="' + P.eye + '" class="boss-eye"/><ellipse cx="9" cy="2" rx="5" ry="3.5" fill="' + P.eye + '" class="boss-eye"/>'
    + '<ellipse cx="0" cy="-13" rx="2.6" ry="4" fill="' + P.eye + '" class="boss-eye"/>';
  /* miệng: mỏ chim (Hỏa), mõm có nanh (các hệ khác) */
  if (el === 'HOA') h += '<path d="M-7,9 L0,22 L7,9 Z" fill="#ffca28" stroke="' + P.dark + '" stroke-width="1.5"/>';
  else h += '<path d="M-11,11 Q0,19 11,11 Q0,15 -11,11Z" fill="#2a0a0a"/><path d="M-8,11 L-6,17 L-4,12 M8,11 L6,17 L4,12" fill="#fff" stroke="#fff" stroke-width="1"/>';
  if (el === 'MOC') h += '<path d="M0,16 L0,24 M0,24 L-3,28 M0,24 L3,28" stroke="#e53935" stroke-width="1.6" fill="none"/>';
  return h + '</g>';
}

/* ---------- Màn xuất hiện & thức tỉnh ---------- */
function bossShake(ms) {
  document.body.classList.remove('boss-shake'); void document.body.offsetWidth;
  document.body.classList.add('boss-shake');
  setTimeout(function() { document.body.classList.remove('boss-shake'); }, ms || 900);
}
/* Cảnh mở màn khi boss xuất hiện trong khu vực (~3 giây) */
function bossIntro(b, awake) {
  var old = document.getElementById('boss-intro'); if (old) old.remove();
  var ov = document.createElement('div');
  ov.id = 'boss-intro';
  ov.className = 'bi-' + b.el + (awake ? ' bi-awake' : '');
  ov.innerHTML = '<div class="bi-flash"></div><div class="bi-rays"></div>'
    + '<div class="bi-ring r1"></div><div class="bi-ring r2"></div><div class="bi-ring r3"></div>'
    + '<div class="bi-boss">' + (typeof bossArt === 'function' ? bossArt(b, 260, true) : bossSvg(b.el, 260, true)) + '</div>'
    + '<div class="bi-text"><div class="bi-t1">' + (awake ? '🔥 THỨC TỈNH 🔥' : '⚠️ YÊU THÚ SIÊU CẤP ⚠️') + '</div>'
    + '<div class="bi-t2">' + b.name + '</div><div class="bi-t3">Lv.' + b.lv + (awake ? ' · Trận Ngũ Tinh khởi động!' : ' · xuất hiện gần bạn!') + '</div></div>';
  ov.onclick = function() { ov.remove(); };
  document.body.appendChild(ov);
  if (typeof SFX !== 'undefined') SFX.play(awake ? 'bossAwake' : 'bossAppear');
  try { if (navigator.vibrate) navigator.vibrate(awake ? [120, 60, 400, 100, 700] : [300, 150, 300, 150, 800]); } catch (e) {}
  setTimeout(function() { bossShake(awake ? 1200 : 900); }, awake ? 80 : 1200);
  setTimeout(function() { ov.classList.add('bi-out'); }, 3200);
  setTimeout(function() { ov.remove(); }, 3800);
}
