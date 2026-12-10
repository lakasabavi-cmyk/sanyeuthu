/* ============================================================
   alchemy.js — Ngồi thiền (dùng khi thắp hào trận pháp)
   ★ v1.62: bỏ luyện đan · v1.67: bỏ tu luyện hiến thú
   ★ v1.74: bỏ đan dược — thay bằng yêu vật (loot.js)
   ============================================================ */

/* Tier linh thú theo cấp (1–11) */
function getCreatureTier(creature) {
  return Math.min(11, Math.max(1, Math.ceil((creature.level || 1) / 10)));
}

/* ================================================================
   ★★★ NGỒI THIỀN — Meditation Animation ★★★
   Yêu thú khoanh chân chắp tay + khói bốc lên đầu
   ================================================================ */
/* ★ v1.98: LUYỆN CÔNG — linh thú (mô hình mới) ngồi giữa pháp trận,
   8 quẻ đơn từ 8 hướng bay vào cơ thể; quẻ đang luyện sáng dần từng hào.
   opts: {hex: {name, lines}, lit: số hào sau khi luyện, upper: thượng quái} */
function showMeditationAnimation(creature, callback, opts) {
  opts = opts || {};
  var old = document.getElementById('med-overlay');
  if (old) old.remove();
  var el = (typeof ELEMENTS !== 'undefined' && ELEMENTS[creature.element]) || {color: '#b388ff', icon: '✨'};
  var size = Math.round(Math.min(window.innerWidth * 0.62, 240));
  var orbs = '';
  var keys = typeof TRIGRAM_KEYS !== 'undefined' ? TRIGRAM_KEYS : [];
  keys.forEach(function(k, i) {
    var T = TRIGRAMS[k], E = ELEMENTS[T.el] || el;
    var ang = (i / keys.length) * Math.PI * 2 - Math.PI / 2;
    var dx = Math.round(Math.cos(ang) * 150), dy = Math.round(Math.sin(ang) * 150);
    orbs += '<span class="med-orb' + (k === opts.upper ? ' main' : '') + '" style="--dx:' + dx + 'px;--dy:' + dy + 'px;--c:' + E.color + ';animation-delay:' + (i * 0.22).toFixed(2) + 's">' + T.sym + '</span>';
  });
  var hex = opts.hex && typeof tpHexHtml === 'function' ? '<div class="med-hex">' + tpHexHtml(opts.hex.lines, Math.max(0, (opts.lit || 1) - 1), 'lg glow') + '<b>' + opts.hex.name + '</b></div>' : '';
  var overlay = document.createElement('div');
  overlay.className = 'med-overlay med-v2 active';
  overlay.id = 'med-overlay';
  overlay.style.setProperty('--mc', el.color);
  overlay.innerHTML = '<div class="med-box">'
    + hex
    + '<div class="med-stage" style="width:' + size + 'px;height:' + size + 'px">'
    +   '<div class="med-circle"></div><div class="med-circle c2"></div>'
    +   '<div class="med-pet">' + (typeof renderCreatureArt === 'function' ? renderCreatureArt(creature, size, 'happy') : '') + '</div>'
    +   '<div class="med-core"></div>'
    +   orbs
    + '</div>'
    + '<div class="med-text">☯ Luyện công…</div>'
    + '<div class="med-sub">Linh thú đang tu luyện công pháp</div>'
    + '</div>';
  document.body.appendChild(overlay);
  if (typeof scanCreatures3D === 'function') scanCreatures3D(overlay);
  if (typeof SFX !== 'undefined') SFX.play('suspense', 2);
  /* Hào mới sáng lên ở giữa hoạt cảnh */
  setTimeout(function() {
    var rows = overlay.querySelectorAll('.med-hex .tp-hex i');
    var lit = opts.lit || 0;
    if (rows.length && lit) { var r = rows[rows.length - lit]; if (r) r.classList.add('lit', 'new'); }
    if (typeof SFX !== 'undefined') SFX.play('chime', 3);
  }, 2600);
  setTimeout(function() {
    overlay.classList.remove('active');
    setTimeout(function() {
      overlay.remove();
      if (typeof cleanupCreatures3D === 'function') cleanupCreatures3D();
      if (callback) callback();
    }, 500);
  }, 4500);
}
