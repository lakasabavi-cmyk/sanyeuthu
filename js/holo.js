/* ============================================================
   holo.js — ★ v1.97b: Hồ Lô Bảo Vật dạng lưới, 4 tab
   - 💊 Đan dược: Yêu Đan 5 phẩm; đổi 50 Yêu Đan → 1 Yêu Nhãn
   - 🌿 Thảo dược: món ăn / thức uống cho linh thú (care.js)
   - 💎 Bảo vật: 💠 Ngọc bội (mở → đặt tên → gọi linh thú),
                 🧿 Linh Nhãn (mở → chọn linh thú → mở hộp mắt)
   - 🧩 Nguyên liệu ghép: 5 mảnh ngọc + 5 Yêu Nhãn theo hệ.
       Chạm 1 ô để đổi hệ (mảnh ngọc 2:1, Yêu Nhãn 3:1).
       Nút 🪬 Ghép Ngũ Hành Bội (mở trang ghép) và 🧿 Ghép Linh Nhãn.
   ============================================================ */

var HOLO = {tab: 'bao', sel: ''};

/* ★ THỬ NGHIỆM (CONFIG.TEST_FILL): nạp đủ 999 mỗi thứ vào Hồ Lô */
function holoTestFill() {
  if (!GS.user || typeof CONFIG === 'undefined' || !CONFIG.TEST_FILL) return;
  var N = CONFIG.TEST_FILL_N || 999, changed = false;
  function top(obj, k) { if ((obj[k] || 0) < N) { obj[k] = N; changed = true; } }
  if (!GS.loot) GS.loot = {};
  if (!GS.loot.dan) GS.loot.dan = {};
  for (var q = 1; q <= 5; q++) top(GS.loot.dan, q);
  if (!GS.food) GS.food = {};
  for (var k in CARE_ITEMS) top(GS.food, k);
  if (!GS.jade) GS.jade = {};
  if (!GS.nhanEl) GS.nhanEl = {};
  JADE_KEYS.forEach(function(e) { top(GS.jade, e); top(GS.nhanEl, e); });
  top(GS, 'pendant');
  top(GS, 'eyeBox');
  if (typeof TRIGRAM_KEYS !== 'undefined') { if (!GS.seals) GS.seals = {}; TRIGRAM_KEYS.forEach(function(k) { top(GS.seals, k); }); }
  if (changed) saveState();
}
/* Khi release: gọi một lần để làm rỗng Hồ Lô của tài khoản đã thử */
function holoTestEmpty() {
  GS.loot = {dan: {}}; GS.food = {}; GS.seals = {}; GS.nhanEl = {}; GS.pendant = 0; GS.eyeBox = 0;
  GS.jade = {KIM: 0, MOC: 0, THUY: 0, HOA: 0, THO: 0};
  saveState();
}
var HOLO_TABS = [
  {k: 'dan',  icon: '💊', name: 'Đan dược'},
  {k: 'thao', icon: '🌿', name: 'Thảo dược'},
  {k: 'bao',  icon: '💎', name: 'Bảo vật'},
  {k: 'nl',   icon: '🧩', name: 'Nguyên liệu'}
];

function holoTab(k) { HOLO.tab = k; HOLO.sel = ''; holoRender(); if (typeof SFX !== 'undefined') SFX.play('click'); }

function holoCell(o) {
  return '<button class="holo-cell' + (o.n ? '' : ' none') + (o.sel ? ' sel' : '') + (o.glow ? ' glow' : '') + '"'
    + ' style="--lc:' + (o.color || '#9ff0c8') + '"' + (o.key ? ' data-k="' + o.key + '"' : '')
    + ' onclick="' + o.click + '">'
    + '<span class="hc-ico">' + o.ico + '</span>'
    + '<span class="hc-name">' + o.name + '</span>'
    + '<b class="hc-n">×' + o.n + '</b></button>';
}

function holoInfo(msg) { showToast(msg, 3200); }

/* ---------- Từng tab ---------- */
function holoDan() {
  var cells = '';
  for (var q = 1; q <= 5; q++) {
    var Q = LOOT_Q[q];
    cells += holoCell({ico: '🔮', name: 'Yêu Đan ' + Q.name, n: lootCount('dan', q), color: Q.color, glow: q === 5 && lootCount('dan', q),
      click: "holoInfo('🔮 Yêu Đan " + Q.name + ": thắp hào Trận Pháp giúp linh thú mạnh lên. Phẩm càng cao càng quý.')"});
  }
  var dan = lootTotal('dan'), ok = dan >= LOOT_NHAN_PRICE;
  /* ★ v1.98: Quẻ ấn (8 quẻ đơn) — cùng Yêu Đan thắp hào Trận Pháp */
  var seals = '';
  if (typeof TRIGRAM_KEYS !== 'undefined') {
    TRIGRAM_KEYS.forEach(function(k) {
      var T = TRIGRAMS[k], E = ELEMENTS[T.el];
      seals += holoCell({ico: '<span class="hc-que">' + T.sym + '</span>', name: 'Quẻ ' + T.name + ' <small>' + T.nat + '</small>', n: sealCount(k), color: E.color, key: 'que-' + k,
        click: "holoInfo('" + T.sym + ' Quẻ ấn ' + T.name + ' (' + T.nat + ', hệ ' + E.name + '): dùng làm thượng quái để thắp hào Trận Pháp, mỗi hào tốn 1 Quẻ ấn + 1 Yêu Đan. Phục yêu mang quẻ ' + T.name + ' để có thêm.' + "')"});
    });
  }
  return '<div class="holo-sec">🔮 Yêu Đan <small>' + dan + '</small></div>'
    + '<div class="holo-grid">' + cells + '</div>'
    + '<div class="holo-acts one"><button class="holo-act' + (ok ? ' ok' : '') + '" onclick="lootExchange()">🔮→👁️ Đổi ' + LOOT_NHAN_PRICE + ' Yêu Đan lấy 1 Yêu Nhãn<small>' + Math.min(dan, 9999) + '/' + LOOT_NHAN_PRICE + ' · hệ ngẫu nhiên · lấy phẩm thấp trước</small></button></div>'
    + (seals ? '<div class="holo-sec">☯️ Quẻ ấn <small>' + sealTotal() + '</small></div><div class="holo-grid">' + seals + '</div>' : '')
    + '<div class="holo-tip">Phong ấn yêu thú để yêu vật văng ra — chạm để nhặt. Yêu càng mạnh thì Yêu Đan càng có phẩm cao.</div>';
}

function holoThao() {
  var cells = '';
  for (var k in CARE_ITEMS) {
    var it = CARE_ITEMS[k], E = ELEMENTS[it.el];
    cells += holoCell({ico: it.icon, name: it.name, n: careItemCount(k), color: E.color,
      click: "holoInfo('" + it.icon + ' ' + it.name + ' — ' + (it.type === 'food' ? 'món ăn' : 'thức uống') + ' hệ ' + E.name + '. Cho linh thú dùng trong bảng chi tiết linh thú (🍚 Cho ăn / 💧 Cho uống).' + "')"});
  }
  return '<div class="holo-grid">' + cells + '</div>'
    + '<div class="holo-tip">Linh thú thích món có hệ sinh ra hệ của nó, nhè ra món có hệ khắc nó. Thảo dược rơi ra khi phong ấn yêu thú.</div>';
}

function holoBao() {
  var np = jadePendants(), nl = eyeBoxCount();
  return '<div class="holo-grid">'
    + holoCell({ico: '<span class="hc-svg">' + jadePendantSvg() + '</span>', name: 'Ngọc bội', n: np, color: '#7fe0b0', glow: np, key: 'pendant', click: 'holoUsePendant()'})
    + holoCell({ico: '🧿', name: 'Linh Nhãn', n: nl, color: '#64b5f6', glow: nl, key: 'linhnhan', click: 'holoUseLinhNhan()'})
    + '</div>'
    + '<div class="holo-tip">Chạm <b>💠 Ngọc bội</b> để mở và gọi linh thú (đặt tên tùy ý). Chạm <b>🧿 Linh Nhãn</b> rồi chọn linh thú để mở hộp mắt bí ẩn cho nó.</div>';
}

function holoNl() {
  var cells = '';
  JADE_KEYS.forEach(function(k) {
    var E = ELEMENTS[k];
    cells += holoCell({ico: '<span class="hc-gem" style="--lc:' + E.color + '">' + E.icon + '</span>', name: 'Mảnh ngọc ' + E.name, n: jadeCount(k), color: E.color, sel: HOLO.sel === 'j:' + k, key: 'j-' + k, click: "holoPick('j','" + k + "')"});
  });
  NHAN_KEYS.forEach(function(k) {
    var E = ELEMENTS[k];
    cells += holoCell({ico: '👁️', name: 'Yêu Nhãn ' + E.name, n: nhanCount(k), color: E.color, sel: HOLO.sel === 'n:' + k, key: 'n-' + k, click: "holoPick('n','" + k + "')"});
  });
  var swap = '';
  if (HOLO.sel) {
    var t = HOLO.sel.split(':'), isJ = t[0] === 'j', F = ELEMENTS[t[1]], rate = isJ ? JADE_SWAP : NHAN_SWAP;
    swap = '<div class="holo-swap"><div class="holo-swap-h">⇄ Đổi ' + rate + ' ' + (isJ ? 'mảnh ngọc' : 'Yêu Nhãn') + ' ' + F.icon + ' ' + F.name + ' lấy 1 ' + (isJ ? 'mảnh' : 'Yêu Nhãn') + ' hệ:</div><div class="holo-swap-row">'
      + JADE_KEYS.filter(function(k) { return k !== t[1]; }).map(function(k) {
          var E = ELEMENTS[k];
          return '<button class="' + (HOLO.to === k ? 'sel' : '') + '" style="--lc:' + E.color + '" onclick="holoSwapTo(\'' + k + '\')"><b>' + E.icon + '</b><span>' + E.name + '</span></button>';
        }).join('') + '</div>'
      + '<div class="holo-swap-btns"><button class="holo-swap-ok' + (HOLO.to ? ' on' : '') + '" onclick="holoSwapConfirm()">✓ Xác nhận</button>'
      + '<button class="holo-swap-x" onclick="holoSwapCancel()" aria-label="Hủy đổi hệ">✕</button></div></div>';
  }
  var cj = jadeCanCraft(), cn = nhanCanFuse();
  return '<div class="holo-grid g5">' + cells + '</div>' + swap
    + '<div class="holo-acts">'
    + '<button class="holo-act jade' + (cj ? ' ok' : '') + '" id="holo-jade" onclick="jadeOpenMode(\'jade\')">🪬 Ghép Ngũ Hành Bội<small>5 mảnh 5 hệ → 1 💠 Ngọc bội</small></button>'
    + '<button class="holo-act nhan' + (cn ? ' ok' : '') + '" id="holo-nhan" onclick="jadeOpenMode(\'nhan\')">🧿 Ghép Linh Nhãn<small>5 Yêu Nhãn 5 hệ → 1 🧿</small></button>'
    + '</div>'
    + '<div class="holo-tip">Chạm một ô để <b>đổi hệ</b>: mảnh ngọc ' + JADE_SWAP + ' lấy 1, Yêu Nhãn ' + NHAN_SWAP + ' lấy 1. Thành phẩm ghép xong nằm ở tab 💎 Bảo vật.</div>';
}

/* ---------- Thao tác ---------- */
function holoPick(type, el) {
  var have = type === 'j' ? jadeCount(el) : nhanCount(el), rate = type === 'j' ? JADE_SWAP : NHAN_SWAP;
  var key = type + ':' + el;
  if (HOLO.sel === key) HOLO.sel = '';
  else if (have < rate) {
    HOLO.sel = '';
    showToast('Cần ít nhất ' + rate + ' ' + (type === 'j' ? 'mảnh ngọc' : 'Yêu Nhãn') + ' ' + ELEMENTS[el].name + ' để đổi hệ.', 2400);
  } else HOLO.sel = key;
  HOLO.to = '';
  holoRender();
}

/* ★ v1.98: chọn nguyên liệu → chọn hệ muốn đổi sang → Xác nhận */
function holoSwapTo(to) { HOLO.to = HOLO.to === to ? '' : to; holoRender(); }
function holoSwapCancel() { HOLO.sel = ''; HOLO.to = ''; holoRender(); }
function holoSwapConfirm() {
  if (!HOLO.to) { showToast('Chọn hệ muốn đổi sang.', 2200); return; }
  var to = HOLO.to;
  HOLO.to = '';
  holoSwap(to);
  HOLO.sel = '';
  holoRender();
}
function holoSwap(to) {
  if (!HOLO.sel) return;
  var t = HOLO.sel.split(':'), from = t[1];
  if (t[0] === 'j') {
    if (jadeCount(from) < JADE_SWAP) return;
    jadeAdd(from, -JADE_SWAP); jadeAdd(to, 1);
    showToast('⇄ Đổi ' + JADE_SWAP + ' mảnh ' + ELEMENTS[from].name + ' lấy 1 mảnh ' + ELEMENTS[to].name, 2400);
    if (jadeCount(from) < JADE_SWAP) HOLO.sel = '';
  } else {
    if (nhanCount(from) < NHAN_SWAP) return;
    nhanAdd(from, -NHAN_SWAP); nhanAdd(to, 1);
    showToast('⇄ Đổi ' + NHAN_SWAP + ' ' + nhanName(from) + ' lấy 1 ' + nhanName(to), 2400);
    if (nhanCount(from) < NHAN_SWAP) HOLO.sel = '';
  }
  saveState();
  if (typeof SFX !== 'undefined') SFX.play('chime', 1);
  holoRender();
}

function holoFuseNhan() {
  if (!nhanCanFuse()) {
    var miss = NHAN_KEYS.filter(function(k) { return nhanCount(k) <= 0; }).map(function(k) { return ELEMENTS[k].name; });
    showToast('Thiếu nguyên liệu! Cần đủ 5 Yêu Nhãn 5 hệ (thiếu ' + miss.join(', ') + '). Thừa hệ nào thì chạm ô đó để đổi 3 lấy 1.', 3500);
    if (typeof SFX !== 'undefined') SFX.play('fail');
    return;
  }
  NHAN_KEYS.forEach(function(k) { nhanAdd(k, -1); });
  eyeBoxAdd(1);
  saveState();
  if (typeof SFX !== 'undefined') SFX.play('reveal');
  showToast('🧿 Ngũ hành hội tụ — ghép được 1 Linh Nhãn! Đã cất vào tab 💎 Bảo vật (có ' + eyeBoxCount() + ').', 3200);
  holoRender();
}

function holoUsePendant() {
  if (jadePendants() <= 0) { showToast('Chưa có 💠 Ngọc bội. Ghép 5 mảnh ngọc 5 hệ ở tab 🧩 Nguyên liệu.', 3000); return; }
  jadeOpenPendant();
}

/* Mở Linh Nhãn: sang trang Linh Thú, chọn linh thú cần mở hộp mắt */
var EYE_PICK = false;
function holoUseLinhNhan() {
  if (eyeBoxCount() <= 0) { showToast('Chưa có 🧿 Linh Nhãn. Ghép 5 Yêu Nhãn 5 hệ ở tab 🧩 Nguyên liệu.', 3000); return; }
  if (!(GS.collection || []).length) { showToast('Chưa có linh thú nào để mở Linh Nhãn. Mở 💠 Ngọc bội trước nhé!', 3000); return; }
  EYE_PICK = true;
  showScreen('screen-collection');
}
function eyePickBanner() {
  var scr = document.getElementById('screen-collection');
  var b = document.getElementById('eye-pick-bar');
  if (!EYE_PICK) { if (b) b.remove(); if (scr) scr.classList.remove('eye-picking'); return; }
  if (!scr) return;
  scr.classList.add('eye-picking');
  if (!b) {
    b = document.createElement('div');
    b.id = 'eye-pick-bar';
    b.className = 'eye-pick-bar';
    b.innerHTML = '<span>🧿 Chọn linh thú để mở Linh Nhãn <small>(còn ' + eyeBoxCount() + ')</small></span><button onclick="eyePickCancel()">Hủy</button>';
    var hd = scr.querySelector('.coll-header');
    scr.insertBefore(b, hd ? hd.nextSibling : scr.firstChild);
  }
}
function eyePickCancel() { EYE_PICK = false; eyePickBanner(); }
/* Gọi từ showCreatureDetail khi đang chọn linh thú */
function eyePickAfterDetail(idx) {
  if (!EYE_PICK) return;
  EYE_PICK = false;
  eyePickBanner();
  setTimeout(function() {
    if (typeof petPlayOpen === 'function') petPlayOpen(idx);
    setTimeout(function() { if (typeof eyeOpenBox === 'function') eyeOpenBox(idx); }, 700);
  }, 200);
}

/* ---------- Vẽ ---------- */
function holoRender() {
  var wrap = document.getElementById('pill-bag-wrap');
  if (!wrap) return;
  var tabs = HOLO_TABS.map(function(t) {
    return '<button class="holo-tab' + (HOLO.tab === t.k ? ' on' : '') + '" data-t="' + t.k + '" onclick="holoTab(\'' + t.k + '\')"><i>' + t.icon + '</i>' + t.name + '</button>';
  }).join('');
  var body = HOLO.tab === 'dan' ? holoDan() : HOLO.tab === 'thao' ? holoThao() : HOLO.tab === 'nl' ? holoNl() : holoBao();
  wrap.innerHTML = '<div class="holo"><div class="holo-tabs">' + tabs + '</div><div class="holo-body">' + body + '</div></div>';
}
