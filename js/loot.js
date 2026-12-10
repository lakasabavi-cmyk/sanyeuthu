/* ============================================================
   loot.js — Yêu vật: Yêu Đan & Yêu Nhãn
   ★ v1.74 — thay hệ thống đan dược 11 phẩm
   - Phong ấn yêu thú → yêu vật văng ra quanh gương Bát Quái.
     Chạm để nhặt (bay vào bình hồ lô); sau ~3 giây tự bay vào.
   - Yêu Đan 🔮: thắp hào trận pháp. Yêu Nhãn 👁️: mở hộp mắt.
   - 5 phẩm: Phàm · Linh · Huyền · Địa · Thiên.
   - Sức mạnh yêu = cấp + độ hiếm (hiếm +15, huyền thoại +35);
     yêu càng mạnh thì phẩm càng cao.
   - Đánh hụt: 30% văng ra 1 Yêu Đan phẩm Phàm.
   ★ v1.75: Yêu Nhãn cực hiếm — đổi 50 Yêu Đan = 1 Yêu Nhãn cùng phẩm, nên
     tỉ lệ rơi theo đúng tỉ giá: số Yêu Đan mỗi lần phong ấn / 50
     (2%, huyền thoại 4%). Người chơi phải chọn giữa khỏe (thắp hào) và đẹp (đổi mắt).
   ★ v1.97: Yêu Nhãn đổi từ 5 phẩm sang 5 HỆ (Kim Mộc Thủy Hỏa Thổ), rơi theo
     hệ của yêu bị phong ấn. Đủ 5 Yêu Nhãn 5 hệ → ghép 1 📦 Hộp Yêu Nhãn; mở
     hộp mắt cần 1 Hộp. Đổi hệ: 3 Yêu Nhãn hệ này → 1 Yêu Nhãn hệ khác.
     Yêu Nhãn phẩm cũ (mỗi viên vốn mở được 1 hộp mắt) quy đổi thành 1 Hộp.
   ============================================================ */

var LOOT_Q = [
  null,
  {name: 'Phàm',  color: '#cfd8dc'},
  {name: 'Linh',  color: '#69f0ae'},
  {name: 'Huyền', color: '#40c4ff'},
  {name: 'Địa',   color: '#b388ff'},
  {name: 'Thiên', color: '#ffd54f'}
];
var LOOT_TYPES = {
  dan:  {name: 'Yêu Đan',  icon: '🔮', use: 'Thắp hào trận pháp'},
  nhan: {name: 'Yêu Nhãn', icon: '👁️', use: 'Mở hộp mắt bí ẩn'}
};
/* Tỉ lệ phẩm theo sức mạnh yêu: [ngưỡng sức mạnh, {phẩm: trọng số}] */
var LOOT_TABLE = [
  [90, {4: 40, 5: 60}],
  [60, {3: 30, 4: 50, 5: 20}],
  [35, {2: 35, 3: 45, 4: 20}],
  [15, {1: 45, 2: 45, 3: 10}],
  [0,  {1: 85, 2: 15}]
];
var LOOT_NHAN_PRICE = 50;   /* 50 Yêu Đan = 1 Yêu Nhãn (hệ ngẫu nhiên) */
var NHAN_DROP = 0.05;       /* ★ v1.97: 5% mỗi lần phong ấn, yêu huyền thoại 10% */
var LOOT_MISS_RATE = 0.3;

function lootQName(type, q) { return LOOT_TYPES[type].name + ' ' + LOOT_Q[q].name; }

/* ---------- Kho ---------- */
function lootCount(type, q) { return (GS.loot && GS.loot[type] && GS.loot[type][q]) || 0; }
function lootTotal(type) {
  var n = 0;
  for (var q = 1; q <= 5; q++) n += lootCount(type, q);
  return n;
}
function lootAdd(type, q, n) {
  if (!GS.loot) GS.loot = {};
  if (!GS.loot[type]) GS.loot[type] = {};
  GS.loot[type][q] = (GS.loot[type][q] || 0) + (n || 1);
}
function lootRemove(type, q) {
  if (lootCount(type, q) <= 0) return false;
  GS.loot[type][q]--;
  if (GS.loot[type][q] <= 0) delete GS.loot[type][q];
  return true;
}
/* Phẩm thấp nhất đang có, không thấp hơn minQ (0 = không có) */
function lootLowest(type, minQ) {
  for (var q = Math.max(1, minQ || 1); q <= 5; q++) if (lootCount(type, q) > 0) return q;
  return 0;
}

/* ---------- ★ v1.97: Yêu Nhãn theo hệ & Hộp Yêu Nhãn ---------- */
var NHAN_KEYS = ['KIM', 'MOC', 'THUY', 'HOA', 'THO'];
var NHAN_SWAP = 3;            /* 3 Yêu Nhãn hệ này → 1 Yêu Nhãn hệ khác */
var NHAN_BOX = '🧿';   /* ★ v1.97b: Hộp Yêu Nhãn đổi tên thành Linh Nhãn */
function nhanCount(el) { return (GS.nhanEl && GS.nhanEl[el]) || 0; }
function nhanTotal() { return NHAN_KEYS.reduce(function(n, k) { return n + nhanCount(k); }, 0); }
function nhanAdd(el, n) {
  if (!GS.nhanEl) GS.nhanEl = {};
  GS.nhanEl[el] = Math.max(0, (GS.nhanEl[el] || 0) + (n || 1));
}
function eyeBoxCount() { return GS.eyeBox || 0; }
function eyeBoxAdd(n) { GS.eyeBox = Math.max(0, (GS.eyeBox || 0) + n); }
function nhanCanFuse() { return NHAN_KEYS.every(function(k) { return nhanCount(k) > 0; }); }
function nhanName(el) { return 'Yêu Nhãn ' + ((ELEMENTS[el] && ELEMENTS[el].name) || el); }
function nhanTag(el) {
  var E = ELEMENTS[el] || {};
  return '<span style="color:' + (E.color || '#fff') + '">👁️ ' + nhanName(el) + '</span>';
}

/* Chuyển đan dược cũ sang Yêu Đan (một lần); Yêu Nhãn phẩm cũ → Hộp Yêu Nhãn */
function lootEnsure() {
  if (!GS.user) return;
  if (typeof holoTestFill === 'function') holoTestFill();
  if (!GS.lootV) {
    var map = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5];
    var oldAcc = !!GS.pills;
    for (var t in (GS.pills || {})) {
      var n = GS.pills[t];
      if (n > 0) lootAdd('dan', map[Math.max(1, Math.min(11, +t))], n);
    }
    delete GS.pills;
    if (oldAcc) lootAdd('nhan', 1, 2);   /* quà đền bù cũ cho tài khoản dùng đan dược */
    GS.lootV = 1;
    saveState();
  }
  if (GS.loot && GS.loot.nhan) {
    var boxes = lootTotal('nhan');
    delete GS.loot.nhan;
    if (boxes) eyeBoxAdd(boxes);
    saveState();
  }
}

function nhanFuse() {
  if (!nhanCanFuse()) { showToast('Cần đủ 5 Yêu Nhãn của 5 hệ: Kim, Mộc, Thủy, Hỏa, Thổ.', 2800); return; }
  NHAN_KEYS.forEach(function(k) { nhanAdd(k, -1); });
  eyeBoxAdd(1);
  saveState();
  if (typeof SFX !== 'undefined') SFX.play('reveal');
  showToast(NHAN_BOX + ' Ngũ hành hội tụ — ghép được 1 Linh Nhãn! (có ' + eyeBoxCount() + ')', 3000);
  updatePillBag();
}

var LOOT_NX = {from: ''};
function nhanPickFrom(el) {
  if (nhanCount(el) < NHAN_SWAP) { showToast('Cần ít nhất ' + NHAN_SWAP + ' ' + nhanName(el) + ' để đổi hệ.', 2400); LOOT_NX.from = ''; }
  else LOOT_NX.from = LOOT_NX.from === el ? '' : el;
  updatePillBag();
}
function nhanSwap(to) {
  var from = LOOT_NX.from;
  if (!from || from === to || nhanCount(from) < NHAN_SWAP) return;
  nhanAdd(from, -NHAN_SWAP);
  nhanAdd(to, 1);
  if (nhanCount(from) < NHAN_SWAP) LOOT_NX.from = '';
  saveState();
  if (typeof SFX !== 'undefined') SFX.play('chime', 1);
  showToast('⇄ Đổi ' + NHAN_SWAP + ' ' + nhanName(from) + ' lấy 1 ' + nhanName(to), 2400);
  updatePillBag();
}

/* ---------- Rơi đồ ---------- */
function creaturePower(c) {
  return (c.level || 1) + (c.rarity === 'legendary' ? 35 : c.rarity === 'rare' ? 15 : 0);
}
function lootRollQ(c) {
  var p = creaturePower(c), w = LOOT_TABLE[LOOT_TABLE.length - 1][1];
  for (var i = 0; i < LOOT_TABLE.length; i++) if (p >= LOOT_TABLE[i][0]) { w = LOOT_TABLE[i][1]; break; }
  var sum = 0, k;
  for (k in w) sum += w[k];
  var r = Math.random() * sum;
  for (k in w) { if (r < w[k]) return +k; r -= w[k]; }
  return 1;
}

/* Hàng đợi hình ảnh văng ra cho lần phong ấn này (mọi món rơi đều đẩy vào đây) */
var LOOT_FX = [];
function lootFxPush(icon, color, big) { LOOT_FX.push({icon: icon, color: color || '#fff', big: !!big}); }

function lootTag(type, q) {
  var Q = LOOT_Q[q];
  return '<span style="color:' + Q.color + '">' + LOOT_TYPES[type].icon + ' ' + lootQName(type, q) + '</span>';
}

/* Phong ấn thành công. Trả về HTML mô tả. */
function lootOnCapture(c) {
  var got = [];
  var nd = c.rarity === 'legendary' ? 2 : 1;
  var nn = typeof boostRoll === 'function' ? boostRoll(nd) : nd;   /* ★ v1.99: hệ số vận động */
  for (var i = 0; i < nn; i++) got.push(['dan', lootRollQ(c)]);
  got.forEach(function(g) {
    lootAdd(g[0], g[1], 1);
    lootFxPush(LOOT_TYPES[g[0]].icon, LOOT_Q[g[1]].color, g[1] >= 5);
  });
  var tags = got.map(function(g) { return lootTag(g[0], g[1]); });
  /* ★ v1.97: Yêu Nhãn cực hiếm, mang hệ của yêu bị phong ấn */
  for (var ny = (typeof boostRoll === 'function' ? boostRoll(NHAN_DROP * nd) : (Math.random() < NHAN_DROP * nd ? 1 : 0)); ny > 0; ny--) {
    var nel = NHAN_KEYS.indexOf(c.element) >= 0 ? c.element : NHAN_KEYS[Math.floor(Math.random() * 5)];
    nhanAdd(nel, 1);
    lootFxPush('👁️', (ELEMENTS[nel] || {}).color, true);
    tags.push(nhanTag(nel));
  }
  return '<br><span style="font-size:12px">Yêu vật: ' + tags.join(', ') + '</span>';
}

/* Đánh hụt: mảnh vụn yêu khí */
function lootOnMiss(c) {
  if (Math.random() >= LOOT_MISS_RATE) return '';
  lootAdd('dan', 1, 1);
  lootFxPush(LOOT_TYPES.dan.icon, LOOT_Q[1].color);
  return '<br><span style="font-size:12px">Văng ra: ' + lootTag('dan', 1) + '</span>';
}

/* ---------- Hiệu ứng văng ra & nhặt ---------- */
function lootHoloBtn() { return document.getElementById('btn-holo'); }

/* Yêu vật bắn tung ra quanh gương; chạm để nhặt; tự bay vào hồ lô sau ~3 giây.
   done() gọi khi mọi món đã vào hồ lô. */
function lootBurst(done) {
  var items = LOOT_FX.splice(0);
  if (!items.length) { if (done) done(); return; }
  var core = document.getElementById('bagua-core') || document.getElementById('bagua-btn');
  var cr = core ? core.getBoundingClientRect() : {left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0};
  var cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
  var left = items.length, finished = false, auto;
  var finish = function() {
    if (finished) return;
    finished = true;
    clearTimeout(auto);
    if (done) setTimeout(done, 250);
  };
  var els = items.map(function(it, i) {
    var el = document.createElement('button');
    el.className = 'loot-drop' + (it.big ? ' big' : '');
    el.style.setProperty('--lc', it.color);
    el.innerHTML = '<span>' + it.icon + '</span>';
    el.style.left = cx + 'px';
    el.style.top = cy + 'px';
    document.body.appendChild(el);
    var ang = (-90 + (i - (items.length - 1) / 2) * (300 / Math.max(items.length, 3))) * Math.PI / 180;
    var dist = 165 + Math.random() * 40;
    var tx = Math.max(30, Math.min(innerWidth - 30, cx + Math.cos(ang) * dist));
    var ty = Math.max(70, Math.min(innerHeight - 220, cy + Math.sin(ang) * dist));
    requestAnimationFrame(function() {
      requestAnimationFrame(function() {
        el.classList.add('out');
        el.style.left = tx + 'px';
        el.style.top = ty + 'px';
      });
    });
    var pick = function(ev) {
      if (ev) ev.stopPropagation();
      if (el._got) return;
      el._got = true;
      lootFly(el, function() { if (--left <= 0) finish(); });
    };
    el.onclick = pick;
    el._pick = pick;
    if (it.big && typeof SFX !== 'undefined') setTimeout(function() { SFX.play('levelUp'); }, 500);
    return el;
  });
  auto = setTimeout(function() {
    els.forEach(function(el, i) { setTimeout(function() { el._pick(); }, i * 90); });
  }, 3000);
}

function lootFly(el, cb) {
  var h = lootHoloBtn(), r = h ? h.getBoundingClientRect() : {left: 30, top: 30, width: 0, height: 0};
  el.classList.add('fly');
  el.style.left = (r.left + r.width / 2) + 'px';
  el.style.top = (r.top + r.height / 2) + 'px';
  if (typeof SFX !== 'undefined') SFX.play('click');
  setTimeout(function() {
    el.remove();
    if (h) { h.classList.remove('bump'); void h.offsetWidth; h.classList.add('bump'); }
    cb();
  }, 520);
}

/* ---------- Đổi Yêu Đan → Yêu Nhãn ---------- */
/* ★ v1.97: 50 Yêu Đan (lấy phẩm thấp trước) → 1 Yêu Nhãn hệ ngẫu nhiên */
function lootExchange() {
  var have = lootTotal('dan');
  if (have < LOOT_NHAN_PRICE) {
    showToast('Cần ' + LOOT_NHAN_PRICE + ' Yêu Đan (đang có ' + have + ')', 2600);
    return;
  }
  if (!confirm('Đổi ' + LOOT_NHAN_PRICE + ' Yêu Đan (lấy phẩm thấp trước) lấy 1 Yêu Nhãn hệ ngẫu nhiên?\n\n'
    + LOOT_NHAN_PRICE + ' Yêu Đan đủ thắp ' + LOOT_NHAN_PRICE + ' hào trận pháp (khoảng ' + LOOT_NHAN_PRICE + ' cấp cho linh thú). Khỏe hay đẹp — chọn kỹ nhé!')) return;
  var left = LOOT_NHAN_PRICE;
  for (var q = 1; q <= 5 && left > 0; q++) {
    var take = Math.min(left, lootCount('dan', q));
    if (take) { GS.loot.dan[q] -= take; if (GS.loot.dan[q] <= 0) delete GS.loot.dan[q]; left -= take; }
  }
  var el = NHAN_KEYS[Math.floor(Math.random() * NHAN_KEYS.length)];
  nhanAdd(el, 1);
  saveState();
  showToast('👁️ Đã đổi được 1 ' + nhanName(el) + '!', 3000);
  updatePillBag();
}

/* ---------- Túi Hồ Lô Bảo Vật ---------- */
function renderNhanGroup() {
  var cells = '';
  NHAN_KEYS.forEach(function(k) {
    var E = ELEMENTS[k], n = nhanCount(k);
    cells += '<button class="loot-cell nhan-cell' + (n ? '' : ' none') + (LOOT_NX.from === k ? ' sel' : '') + '" style="--lc:' + E.color + '" onclick="nhanPickFrom(\'' + k + '\')">'
      + '<div class="loot-ico">👁️</div><div class="loot-q">' + E.icon + ' ' + E.name + '</div><div class="loot-n">×' + n + '</div></button>';
  });
  var ok = nhanCanFuse();
  var html = '<div class="loot-group"><div class="loot-head">👁️ Yêu Nhãn <small>Cực hiếm — rơi theo hệ của yêu</small></div>'
    + '<div class="loot-row">' + cells + '</div>'
    + '<button class="nhan-fuse' + (ok ? ' ok' : '') + '" onclick="nhanFuse()">' + NHAN_BOX + ' Ghép 5 Yêu Nhãn 5 hệ → 1 Linh Nhãn'
    + '<small>Đang có ' + eyeBoxCount() + ' hộp · dùng để mở hộp mắt linh thú</small></button>';
  if (LOOT_NX.from) {
    var F = ELEMENTS[LOOT_NX.from];
    html += '<div class="loot-ex-head">⇄ Đổi ' + NHAN_SWAP + ' Yêu Nhãn ' + F.icon + ' ' + F.name + ' lấy 1 Yêu Nhãn hệ:</div><div class="loot-row nhan-to">';
    NHAN_KEYS.forEach(function(k) {
      if (k === LOOT_NX.from) return;
      var E = ELEMENTS[k];
      html += '<button class="loot-ex ok" style="--lc:' + E.color + '" onclick="nhanSwap(\'' + k + '\')"><b>' + E.icon + '</b><span>' + E.name + '</span></button>';
    });
    html += '</div>';
  } else {
    html += '<div class="loot-ex-head nhan-hint">⇄ Chạm một hệ có từ ' + NHAN_SWAP + ' Yêu Nhãn để đổi sang hệ khác (' + NHAN_SWAP + ' → 1)</div>';
  }
  var dan = lootTotal('dan'), dok = dan >= LOOT_NHAN_PRICE;
  html += '<button class="nhan-fuse dan' + (dok ? ' ok' : '') + '" onclick="lootExchange()">🔮 Đổi ' + LOOT_NHAN_PRICE + ' Yêu Đan → 1 Yêu Nhãn hệ ngẫu nhiên<small>' + Math.min(dan, 9999) + '/' + LOOT_NHAN_PRICE + ' · lấy phẩm thấp trước</small></button>';
  return html + '</div>';
}

function renderLootInventory() {
  return ['dan'].map(function(type) {
    var T = LOOT_TYPES[type], cells = '';
    for (var q = 1; q <= 5; q++) {
      var n = lootCount(type, q), Q = LOOT_Q[q];
      cells += '<div class="loot-cell' + (n ? '' : ' none') + (q === 5 ? ' thien' : '') + '" style="--lc:' + Q.color + '">'
        + '<div class="loot-ico">' + T.icon + '</div>'
        + '<div class="loot-q">' + Q.name + '</div>'
        + '<div class="loot-n">×' + n + '</div></div>';
    }
    var ex = '';
    return '<div class="loot-group"><div class="loot-head">' + T.icon + ' ' + T.name + ' <small>' + T.use + '</small></div>'
      + '<div class="loot-row">' + cells + '</div>' + ex + '</div>';
  }).join('') + renderNhanGroup()
    + '<div class="loot-tip">Phong ấn yêu thú để yêu vật văng ra — chạm để nhặt. Yêu càng mạnh (cấp cao, hiếm, huyền thoại) thì yêu vật càng có phẩm cao. Yêu Nhãn cực hiếm, mang hệ của yêu bị phong ấn — gom đủ 5 hệ để ghép Hộp Yêu Nhãn đổi mắt cho linh thú.</div>';
}

function updatePillBag() {
  lootEnsure();
  var cnt = document.getElementById('pill-count');
  if (cnt) cnt.textContent = lootTotal('dan') + ' Yêu Đan · ' + nhanTotal() + ' Yêu Nhãn · ' + eyeBoxCount() + ' Linh Nhãn · ' + (GS.pendant || 0) + ' Ngọc bội';
  /* ★ v1.97b: Hồ Lô dạng lưới 4 tab (holo.js) */
  if (typeof holoRender === 'function') { holoRender(); return; }
  var wrap = document.getElementById('pill-bag-wrap');
  if (wrap) wrap.innerHTML = renderLootInventory();
}
