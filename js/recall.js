/* ================================================================
   recall.js — 🌀 Thu hồi linh khí (thay cho ♻️ Hoàn ngọc cũ)
   Thu hồi linh thú → nhận lại 2/3 nguyên liệu đã bỏ ra cho nó:
   - Triệu hồi linh thú: mảnh ngọc, theo phẩm chất (Thường 5 · Hiếm 10 · Huyền thoại 20)
   - Luyện công: mỗi hào đã thắp = 1 Quẻ ấn của quẻ đó + 1 Yêu Đan
     (phẩm Yêu Đan theo cấp lúc luyện: Lv.1–20 Phàm … 81+ Thiên)
   - Đổi mắt: mỗi lần mở hộp mắt = 1 🧿 Linh Nhãn
   Mở ở cuối danh sách linh thú (thu hồi nhiều con) hoặc trong chi tiết
   linh thú, dưới nút Trận Pháp (thu hồi 1 con).
   Linh thú Hiếm / Huyền thoại hoặc có mắt từ bậc Hiếm trở lên phải xác nhận thêm.
   ================================================================ */
var RECALL_MAKE = {common: 5, rare: 10, legendary: 20};
var RECALL_RATE = 2 / 3;
var RECALL = {sel: {}};

/* Nguyên liệu đã bỏ ra cho 1 linh thú */
function recallSpent(c) {
  var o = {jade: RECALL_MAKE[c.rarity] || RECALL_MAKE.common, seals: {}, dan: {}, nhan: c.eyeRolls || 0};
  var tp = c.tp || {}, hao = 0, formed = 0;
  for (var k in tp) { var n = tp[k] || 0; o.seals[k] = n; hao += n; if (n >= 6) formed++; }
  /* dựng lại cấp lúc thắp từng hào để biết phẩm Yêu Đan đã dùng */
  var lv = Math.max(1, (c.level || 1) - hao - 2 * formed), step = hao ? ((c.level || 1) - lv) / hao : 1;
  for (var i = 0; i < hao; i++) {
    var q = Math.max(1, Math.min(5, Math.ceil(Math.floor(lv) / 20)));
    o.dan[q] = (o.dan[q] || 0) + 1;
    lv += step;
  }
  return o;
}
function recallHigh(c) { return c.rarity === 'rare' || c.rarity === 'legendary' || !!(c.eyes && c.eyes.t >= 3); }

/* Tổng nguyên liệu nhận lại (2/3, làm tròn xuống theo từng loại) */
function recallGain(list) {
  var t = {jade: 0, seals: {}, dan: {}, nhan: 0}, elW = {};
  list.forEach(function(c) {
    var s = recallSpent(c);
    t.jade += s.jade; t.nhan += s.nhan;
    for (var k in s.seals) t.seals[k] = (t.seals[k] || 0) + s.seals[k];
    for (var q in s.dan) t.dan[q] = (t.dan[q] || 0) + s.dan[q];
    elW[c.element] = (elW[c.element] || 0) + s.jade;
  });
  var g = {jade: {}, jadeN: Math.floor(t.jade * RECALL_RATE), seals: {}, dan: {}, nhan: Math.floor(t.nhan * RECALL_RATE)};
  for (var k2 in t.seals) { var a = Math.floor(t.seals[k2] * RECALL_RATE); if (a) g.seals[k2] = a; }
  for (var q2 in t.dan) { var b = Math.floor(t.dan[q2] * RECALL_RATE); if (b) g.dan[q2] = b; }
  /* mảnh ngọc chia vòng qua 5 hệ, bắt đầu từ hệ chiếm nhiều nhất */
  var start = 0, best = -1;
  JADE_KEYS.forEach(function(el, i) { if ((elW[el] || 0) > best) { best = elW[el] || 0; start = i; } });
  for (var j = 0; j < g.jadeN; j++) { var e = JADE_KEYS[(start + j) % 5]; g.jade[e] = (g.jade[e] || 0) + 1; }
  return g;
}
function recallGainHtml(g) {
  var parts = [];
  if (g.jadeN) parts.push('💎 ' + JADE_KEYS.filter(function(e) { return g.jade[e]; }).map(function(e) { return g.jade[e] + ' ' + ELEMENTS[e].icon; }).join(' ') + ' mảnh ngọc');
  var sk = Object.keys(g.seals);
  if (sk.length) parts.push('☯ ' + sk.map(function(k) { return g.seals[k] + ' ' + TRIGRAMS[k].sym; }).join(' ') + ' Quẻ ấn');
  var dq = Object.keys(g.dan);
  if (dq.length) parts.push('🔮 Yêu Đan ' + dq.map(function(q) { return LOOT_Q[q].name + ' ×' + g.dan[q]; }).join(', '));
  if (g.nhan) parts.push('🧿 ' + g.nhan + ' Linh Nhãn');
  return parts.length ? parts.join('<br>') : 'Chưa đủ để nhận lại nguyên liệu nào';
}

/* ---------- Thu hồi nhiều con (cuối danh sách linh thú) ---------- */
function recallOpen() {
  RECALL.sel = {};
  var ov = document.getElementById('rc-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'rc-overlay'; ov.className = 'tp-overlay';
    ov.onclick = function(e) { if (e.target === ov) recallClose(); };
    document.body.appendChild(ov);
  }
  recallRender();
}
function recallClose() { var ov = document.getElementById('rc-overlay'); if (ov) ov.remove(); }
function recallToggle(uid) { if (RECALL.sel[uid]) delete RECALL.sel[uid]; else RECALL.sel[uid] = 1; recallRender(); }
function recallPicked() { return (GS.collection || []).filter(function(c) { return RECALL.sel[petUid(c)]; }); }
function recallRender() {
  var ov = document.getElementById('rc-overlay'); if (!ov) return;
  var list = (GS.collection || []).slice().sort(function(a, b) { return (a.level || 1) - (b.level || 1); });
  var cards = list.map(function(c) {
    var uid = petUid(c), on = !!RECALL.sel[uid], el = ELEMENTS[c.element] || ELEMENTS.KIM;
    var tags = (typeof squadIndexOf === 'function' && squadIndexOf(c) >= 0 ? '⚔️' : '') + (recallHigh(c) ? '✨' : '');
    return '<button class="jrc-card' + (on ? ' on' : '') + '" style="--el:' + el.color + '" onclick="recallToggle(\'' + uid + '\')">'
      + '<span class="jrc-emo">' + (c.emoji || '🐾') + '</span><span class="jrc-nm">' + c.name + (tags ? ' ' + tags : '') + '</span>'
      + '<span class="jrc-lv">' + el.icon + ' Lv.' + (c.level || 1) + ' · ' + (RARITY_NAMES[c.rarity] || 'Thường') + '</span>'
      + '<span class="jrc-chk">' + (on ? '✓' : '') + '</span></button>';
  }).join('');
  var picked = recallPicked(), n = picked.length;
  ov.innerHTML = '<div class="tp-box jrc-box">'
    + '<button class="tp-x" onclick="recallClose()">✕</button>'
    + '<div class="tp-title">🌀 Thu hồi linh khí</div>'
    + '<div class="tp-sub">Linh thú tan về Ngũ Hành Bội, bạn nhận lại 2/3 nguyên liệu đã bỏ ra (mảnh ngọc theo phẩm chất, Quẻ ấn và Yêu Đan đã luyện, Linh Nhãn đã đổi mắt). ⚔️ = đang trong Linh thú trận pháp · ✨ = linh thú cao cấp / mắt đẹp.</div>'
    + (list.length ? '<div class="jrc-grid">' + cards + '</div>' : '<div class="jd-hint">Chưa có linh thú nào.</div>')
    + '<div class="jd-hint">' + (n ? 'Nhận lại:<br>' + recallGainHtml(recallGain(picked)) : 'Chọn linh thú muốn thu hồi') + '</div>'
    + '<button class="tp-go" onclick="recallAsk(recallPicked())"' + (n ? '' : ' disabled') + '>🌀 Thu hồi ' + n + ' linh thú</button>'
    + '</div>';
}

/* ---------- Thu hồi 1 con (trong chi tiết linh thú) ---------- */
function recallOne(idx) { var c = GS.collection && GS.collection[idx]; if (c) recallAsk([c]); }

/* ---------- Xác nhận ---------- */
function recallAsk(list) {
  if (!list.length) return;
  var high = list.filter(recallHigh);
  var old = document.getElementById('rc-ask'); if (old) old.remove();
  var box = document.createElement('div');
  box.id = 'rc-ask'; box.className = 'tp-overlay'; box.style.zIndex = 100005;
  box.innerHTML = '<div class="tp-box" style="max-width:340px;text-align:center">'
    + (high.length ? '<div class="tp-title" style="color:#ffb74d">⚠️ Đang thu hồi Linh thú cao cấp</div>'
        + '<div class="tp-sub">' + high.map(function(c) { return '✨ <b>' + c.name + '</b> · ' + (RARITY_NAMES[c.rarity] || 'Thường') + (c.eyes && c.eyes.t >= 3 && typeof EYE_TIERS !== 'undefined' ? ' · ' + EYE_TIERS[c.eyes.t].icon + ' ' + EYE_TIERS[c.eyes.t].name : ''); }).join('<br>') + '</div>'
        + '<div class="tp-sub" style="color:#ffcc80"><b>Bạn có chắc chắn không?</b></div>'
      : '<div class="tp-title">🌀 Thu hồi linh khí</div>')
    + '<div class="tp-sub">Thu hồi ' + (list.length === 1 ? '<b>' + list[0].name + '</b>' : list.length + ' linh thú') + '. Linh thú sẽ tan về Ngũ Hành Bội, không lấy lại được.</div>'
    + '<div class="jd-hint" style="margin:8px 0">Nhận lại:<br>' + recallGainHtml(recallGain(list)) + '</div>'
    + '<button class="tp-go" id="rc-yes">🌀 ' + (high.length ? 'Chắc chắn thu hồi' : 'Thu hồi') + '</button>'
    + '<button class="tp-go" style="background:rgba(255,255,255,.12);color:#eee;margin-top:8px" onclick="document.getElementById(\'rc-ask\').remove()">Hủy</button>'
    + '</div>';
  document.body.appendChild(box);
  document.getElementById('rc-yes').onclick = function() { box.remove(); recallDo(list); };
}

function recallDo(list) {
  var g = recallGain(list), gone = {};
  list.forEach(function(c) { gone[petUid(c)] = 1; });
  GS.collection = (GS.collection || []).filter(function(c) { return !gone[petUid(c)]; });
  if (Array.isArray(GS.squad)) GS.squad = GS.squad.filter(function(u) { return !gone[u]; });
  for (var e in g.jade) jadeAdd(e, g.jade[e]);
  for (var k in g.seals) sealAdd(k, g.seals[k]);
  for (var q in g.dan) lootAdd('dan', +q, g.dan[q]);
  if (g.nhan) eyeBoxAdd(g.nhan);
  RECALL.sel = {};
  if (typeof squadEnsure === 'function') squadEnsure();
  saveState();
  recallClose();
  if (typeof closeCreatureDetail === 'function' && document.getElementById('coll-detail')) closeCreatureDetail();
  showToast('🌀 Đã thu hồi ' + list.length + ' linh thú. Nguyên liệu đã vào Hồ Lô.', 3500);
  if (typeof updateCollection === 'function') updateCollection();
  if (typeof squadStripRefresh === 'function') squadStripRefresh();
  if (typeof petRingRender === 'function') petRingRender(true);
  if (typeof jadeRefresh === 'function') jadeRefresh();
}
