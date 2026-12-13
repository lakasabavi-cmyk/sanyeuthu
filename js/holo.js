/* ============================================================
   holo.js — ★ v1.97b: Hồ Lô Bảo Vật dạng lưới, 4 tab
   - 💊 Đan dược: Yêu Đan 5 phẩm; đổi 50 Yêu Đan → 1 Yêu Nhãn
   - 🌿 Thảo dược: món ăn / thức uống cho linh thú (care.js)
   - 💎 Bảo vật: 💠 Ngọc bội (mở → đặt tên → triệu hồi linh thú),
                 🧿 Linh Nhãn (mở → chọn linh thú → mở hộp mắt)
   - 🧩 Nguyên liệu ghép: 5 mảnh ngọc + 5 Yêu Nhãn theo hệ.
       Chạm 1 ô để đổi hệ (mảnh ngọc 2:1, Yêu Nhãn 3:1).
       Nút 🪬 Ghép Ngũ Hành Bội (mở trang ghép) và 🧿 Ghép Linh Nhãn.
   ============================================================ */

var HOLO = {tab: 'bao', sel: ''};

/* ★ v2.01: tài khoản thử (CONFIG.TEST_ACCOUNTS) mới được nạp 999 */
function holoIsTester() {
  var em = GS.user && String(GS.user.email || '').toLowerCase();
  return !!em && typeof CONFIG !== 'undefined' && (CONFIG.TEST_ACCOUNTS || []).indexOf(em) >= 0;
}
/* ★ THỬ NGHIỆM (CONFIG.TEST_FILL): nạp đủ 999 mỗi thứ vào Hồ Lô — chỉ tài khoản thử */
function holoTestFill() {
  if (!GS.user || typeof CONFIG === 'undefined') return;
  holoLixiGive();
  if (!holoIsTester()) {
    /* Tài khoản thường từng được nạp 999 khi còn chế độ thử: làm rỗng Hồ Lô một lần */
    if (!GS._testCleaned && GS.user.email) {
      var N0 = CONFIG.TEST_FILL_N || 999;
      if ((GS.pendant || 0) >= N0 || (GS.loot && GS.loot.dan && (GS.loot.dan[1] || 0) >= N0)) holoTestEmpty();
      GS._testCleaned = 1; saveState();
    }
    return;
  }
  if (!CONFIG.TEST_FILL) return;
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
  top(GS, 'tamSet');
  top(GS, 'renameCard');
  if (typeof TRIGRAM_KEYS !== 'undefined') { if (!GS.seals) GS.seals = {}; TRIGRAM_KEYS.forEach(function(k) { top(GS.seals, k); }); }
  if (changed) saveState();
}
/* Khi release: gọi một lần để làm rỗng Hồ Lô của tài khoản đã thử */
function holoTestEmpty() {
  GS.loot = {dan: {}}; GS.food = {}; GS.seals = {}; GS.nhanEl = {}; GS.pendant = 0; GS.eyeBox = 0; GS.tamSet = 0; GS.renameCard = 0;
  GS.jade = {KIM: 0, MOC: 0, THUY: 0, HOA: 0, THO: 0};
  saveState();
}
var HOLO_TABS = [
  {k: 'dan',  icon: '💊', name: 'Đan dược'},
  {k: 'thao', icon: '🌿', name: 'Thảo dược'},
  {k: 'bao',  icon: '💎', name: 'Bảo vật'},
  {k: 'nl',   icon: '🧩', name: 'Nguyên liệu'}
];

function holoTab(k) { HOLO.tab = k; HOLO.sel = ''; HOLO.hsw = false; HOLO.hfrom = ''; HOLO.hto = ''; holoRender(); if (typeof SFX !== 'undefined') SFX.play('click'); }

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
    + (seals ? '<div class="holo-sec">☯️ Quẻ ấn <small>' + sealTotal() + '</small></div><div class="holo-grid">' + seals + '</div>' : '')
    + '<div class="holo-tip">Vật phẩm nhận được khi bắt yêu, săn boss. Yêu thú cấp càng cao thì số lượng và phẩm chất vật phẩm càng cao.</div>'
    + '<div class="holo-acts one"><button class="holo-act nhan' + (ok ? ' ok' : '') + '" id="holo-nhanx" onclick="showScreen(\'screen-nhanx\')">👁️ Đổi Yêu Nhãn<small>' + LOOT_NHAN_PRICE + ' Yêu Đan → 1 Yêu Nhãn · tự chọn Yêu Đan và hệ</small></button></div>';
}

/* ★ v1.98: chạm món → mở màn chơi toàn màn hình để cho linh thú ăn/uống.
   ⇄ Đổi thảo dược 3:1 sang món hợp với linh thú đang có (bấm Xác nhận). */
var HERB_SWAP = 3;
function holoThao() {
  var cells = '';
  for (var k in CARE_ITEMS) {
    var it = CARE_ITEMS[k], E = ELEMENTS[it.el];
    cells += holoCell({ico: it.icon, name: it.name, n: careItemCount(k), color: E.color, key: 'herb-' + k,
      sel: HOLO.hsw && HOLO.hfrom === k, click: "holoHerbTap('" + k + "')"});
  }
  var sw = '';
  if (HOLO.hsw) {
    var from = HOLO.hfrom && CARE_ITEMS[HOLO.hfrom];
    sw = '<div class="holo-swap"><div class="holo-swap-h">' + (from
        ? '⇄ Đổi ' + HERB_SWAP + ' ' + from.icon + ' ' + from.name + ' lấy 1 món hợp với linh thú:'
        : '① Chạm món muốn đem đổi (cần từ ' + HERB_SWAP + ' trở lên).') + '</div>';
    if (from) {
      sw += '<div class="holo-swap-row herb">' + holoHerbTargets().filter(function(t) { return t.k !== HOLO.hfrom; }).map(function(t) {
        var it = CARE_ITEMS[t.k];
        return '<button class="' + (HOLO.hto === t.k ? 'sel' : '') + '" style="--lc:' + ELEMENTS[it.el].color + '" onclick="holoHerbTo(\'' + t.k + '\')"><b>' + it.icon + '</b><span>' + it.name + '</span>' + (t.who ? '<em>💖 ' + t.who + '</em>' : '') + '</button>';
      }).join('') + '</div>';
    }
    sw += '<div class="holo-swap-btns"><button class="holo-swap-ok' + (HOLO.hto ? ' on' : '') + '" onclick="holoHerbConfirm()">✓ Xác nhận</button>'
      + '<button class="holo-swap-x" onclick="holoHerbSwap(false)" aria-label="Hủy đổi thảo dược">✕</button></div></div>';
  }
  return '<div class="holo-grid">' + cells + '</div>' + sw
    + (HOLO.hsw ? '' : '<div class="holo-acts one"><button class="holo-act" id="holo-herbx" onclick="holoHerbSwap(true)">⇄ Đổi thảo dược ' + HERB_SWAP + ':1<small>Đổi món thừa sang món linh thú của bạn thích</small></button></div>')
    + '<div class="holo-tip">Thảo dược cho linh thú của bạn.</div>';
}
/* Món hợp với linh thú đang có: 💖 thích trước, rồi hợp hệ */
function holoHerbTargets() {
  var pets = (GS.collection || []).filter(function(c) { return !(typeof careFrozen === 'function' && careFrozen(c)); });
  var out = [];
  Object.keys(CARE_ITEMS).forEach(function(k) {
    var it = CARE_ITEMS[k], love = [], like = 0;
    pets.forEach(function(c) { var t = careTaste(c, it); if (t === 'love') love.push(c.name); else if (t === 'like') like++; });
    if (!pets.length || love.length || like) out.push({k: k, who: love.slice(0, 2).join(', ') + (love.length > 2 ? '…' : ''), w: love.length * 10 + like});
  });
  return out.sort(function(a, b) { return b.w - a.w; });
}
function holoHerbSwap(on) {
  HOLO.hsw = !!on; HOLO.hfrom = ''; HOLO.hto = '';
  holoRender();
}
function holoHerbTap(k) {
  if (HOLO.hsw) {
    if (careItemCount(k) < HERB_SWAP) { showToast('Cần ít nhất ' + HERB_SWAP + ' ' + CARE_ITEMS[k].name + ' để đổi.', 2400); return; }
    HOLO.hfrom = HOLO.hfrom === k ? '' : k; HOLO.hto = '';
    holoRender();
    return;
  }
  holoHerbOpen(k);
}
function holoHerbTo(k) { HOLO.hto = HOLO.hto === k ? '' : k; holoRender(); }
function holoHerbConfirm() {
  var from = HOLO.hfrom, to = HOLO.hto;
  if (!from) { showToast('Chạm món muốn đem đổi trước.', 2200); return; }
  if (!to) { showToast('Chọn món muốn đổi sang.', 2200); return; }
  if (careItemCount(from) < HERB_SWAP) return;
  GS.food[from] -= HERB_SWAP;
  if (GS.food[from] <= 0) delete GS.food[from];
  careAddItem(to, 1);
  saveState();
  if (typeof SFX !== 'undefined') SFX.play('chime', 1);
  showToast('⇄ Đổi ' + HERB_SWAP + ' ' + CARE_ITEMS[from].name + ' lấy 1 ' + CARE_ITEMS[to].icon + ' ' + CARE_ITEMS[to].name, 2400);
  HOLO.hsw = false; HOLO.hfrom = ''; HOLO.hto = '';
  holoRender();
}
/* Chạm món: chọn linh thú hợp món nhất và đang cần nhất → mở màn chăm sóc */
function holoHerbOpen(k) {
  var it = CARE_ITEMS[k], list = GS.collection || [];
  if (!list.length) { showToast('Chưa có linh thú nào. Mở 💠 Ngọc bội để triệu hồi linh thú trước nhé!', 2800); return; }
  var stat = it.type === 'food' ? 'full' : 'water', best = -1, bestScore = -1e9;
  list.forEach(function(c, i) {
    if (typeof careFrozen === 'function' && careFrozen(c)) return;
    var t = careTaste(c, it);
    var sc = (t === 'love' ? 300 : t === 'like' ? 200 : t === 'hate' ? -500 : 100) + (100 - careGet(c)[stat]);
    if (sc > bestScore) { bestScore = sc; best = i; }
  });
  if (best < 0) { showToast('Các linh thú đang bị đóng băng ❄️ — dùng ⚡ Tầm Sét để phá băng trước.', 3000); return; }
  petPlayOpen(best, {feed: it.type, key: k});
}

/* ★ v2.01: 🧧 Lì xì gia nhập — mỗi tài khoản nhận 1 phong bao (một lần), mở ra mỗi món ×10
   + 5 Ngọc bội nguyên vẹn + 5 Linh Nhãn (quà tân thủ). Tài khoản đã mở lì xì trước
   khi có hai món này được bù một lần. */
var LIXI_N = 10, LIXI_PENDANT = 5, LIXI_EYEBOX = 5;
function holoLixiGive() {
  if (!GS.user) return;
  if (!GS._lixiGiven) {
    GS._lixiGiven = 1; GS.lixi = (GS.lixi || 0) + 1;
    saveState();
    return;
  }
  if (!(GS.lixi > 0) && !GS._lixiPendantGiven) {
    GS._lixiPendantGiven = 1;
    GS.pendant = (GS.pendant || 0) + LIXI_PENDANT;
    GS.eyeBox = (GS.eyeBox || 0) + LIXI_EYEBOX;
    saveState();
    setTimeout(function() { if (typeof celebrate === 'function') celebrate('🧧 Bù quà lì xì!', {sub: '+' + LIXI_PENDANT + ' Ngọc bội · +' + LIXI_EYEBOX + ' Linh Nhãn', shots: 3}); else showToast('🧧 Bù quà lì xì: +' + LIXI_PENDANT + ' Ngọc bội, +' + LIXI_EYEBOX + ' Linh Nhãn', 4000); }, 700);
  }
}
function holoUseLixi() {
  if (!(GS.lixi > 0)) return;
  GS.lixi--;
  if (!GS.loot) GS.loot = {dan: {}};
  if (!GS.loot.dan) GS.loot.dan = {};
  for (var q = 1; q <= 5; q++) GS.loot.dan[q] = (GS.loot.dan[q] || 0) + LIXI_N;
  if (!GS.food) GS.food = {};
  for (var k in CARE_ITEMS) GS.food[k] = (GS.food[k] || 0) + LIXI_N;
  if (typeof TRIGRAM_KEYS !== 'undefined') { if (!GS.seals) GS.seals = {}; TRIGRAM_KEYS.forEach(function(t) { GS.seals[t] = (GS.seals[t] || 0) + LIXI_N; }); }
  GS.tamSet = (GS.tamSet || 0) + LIXI_N;
  GS.renameCard = (GS.renameCard || 0) + LIXI_N;
  GS.pendant = (GS.pendant || 0) + LIXI_PENDANT;
  GS.eyeBox = (GS.eyeBox || 0) + LIXI_EYEBOX;
  GS._lixiPendantGiven = 1;
  saveState();
  if (typeof SFX !== 'undefined') SFX.play('reveal');
  if (typeof celebrate === 'function') celebrate('🧧 Lì xì gia nhập!', {sub: 'Mỗi món ×' + LIXI_N + ': Yêu Đan, Quẻ ấn, thảo dược, ⚡ Tầm Sét, 🏷️ Thẻ đổi tên · +' + LIXI_PENDANT + ' Ngọc bội · +' + LIXI_EYEBOX + ' Linh Nhãn', shots: 4});
  else showToast('🧧 Lì xì: mỗi món ×' + LIXI_N + '!', 3500);
  holoRender();
}

function holoBao() {
  var np = jadePendants(), nl = eyeBoxCount();
  return '<div class="holo-grid">'
    + (GS.lixi > 0 ? holoCell({ico: '🧧', name: 'Lì xì gia nhập', n: GS.lixi, color: '#ff8a80', glow: 1, key: 'lixi', click: 'holoUseLixi()'}) : '')
    + holoCell({ico: '<span class="hc-svg">' + jadePendantSvg() + '</span>', name: 'Ngọc bội', n: np, color: '#7fe0b0', glow: np, key: 'pendant', click: 'holoUsePendant()'})
    + holoCell({ico: '🧿', name: 'Linh Nhãn', n: nl, color: '#64b5f6', glow: nl, key: 'linhnhan', click: 'holoUseLinhNhan()'})
    + holoCell({ico: '⚡', name: 'Tầm Sét', n: tamSetCount(), color: '#fff176', glow: tamSetCount(), key: 'tamset', click: 'holoUseTamSet()'})
    + holoCell({ico: '🏷️', name: 'Thẻ đổi tên', n: renameCardCount(), color: '#80deea', glow: renameCardCount(), key: 'renamecard', click: 'holoUseRenameCard()'})
    + '</div>'
    + '<div class="holo-tip"><b>💠 Ngọc bội</b> để mở và triệu hồi linh thú. <b>🧿 Linh Nhãn</b> để mở hộp mù cho linh thú. <b>⚡ Tầm Sét</b> phá băng cho linh thú bị đóng băng. <b>🏷️ Thẻ đổi tên</b> cho linh thú.' + (GS.lixi > 0 ? ' <b>🧧 Lì xì</b>: chạm để mở, mỗi món ×' + LIXI_N + '.' : '') + '</div>';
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
    + '<button class="holo-act jade' + (cj ? ' ok' : '') + '" id="holo-jade" onclick="jadeOpenMode(\'jade\')">🪬 Ghép Ngũ Hành Bội</button>'
    + '<button class="holo-act nhan' + (cn ? ' ok' : '') + '" id="holo-nhan" onclick="jadeOpenMode(\'nhan\')">🧿 Ghép Linh Nhãn</button>'
    + '</div>'
    + '<div class="holo-tip">Hệ số quy đổi: ' + JADE_SWAP + ' mảnh ngọc bội = 1 mảnh ngọc bội khác hệ, ' + NHAN_SWAP + ' Yêu Nhãn = 1 Yêu Nhãn khác hệ.</div>';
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

/* Mở Linh Nhãn: sang trang Linh Thú, chọn linh thú cần mở hộp mắt.
   ★ v1.98: EYE_PICK = 'thaw' khi chọn linh thú để phá băng bằng Tầm Sét */
var EYE_PICK = false;
function holoUseTamSet() {
  if (tamSetCount() <= 0) { showToast('Chưa có ⚡ Tầm Sét. Tầm Sét rơi hiếm (3%) khi phong ấn yêu thú.', 3000); return; }
  var frz = [];
  (GS.collection || []).forEach(function(c, i) { if (careFrozen(c)) frz.push(i); });
  if (!frz.length) { showToast('Không có linh thú nào bị đóng băng ❄️. Hãy giữ Tầm Sét cho lúc cần!', 3000); return; }
  if (frz.length === 1) { careThaw(frz[0]); return; }
  EYE_PICK = 'thaw';
  showScreen('screen-collection');
}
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
    b.innerHTML = EYE_PICK === 'thaw'
      ? '<span>⚡ Chọn linh thú bị đóng băng ❄️ để phá băng <small>(Tầm Sét ×' + tamSetCount() + ')</small></span><button onclick="eyePickCancel()">Hủy</button>'
      : '<span>🧿 Chọn linh thú để mở Linh Nhãn <small>(còn ' + eyeBoxCount() + ')</small></span><button onclick="eyePickCancel()">Hủy</button>';
    var hd = scr.querySelector('.coll-header');
    scr.insertBefore(b, hd ? hd.nextSibling : scr.firstChild);
  }
}
function eyePickCancel() { EYE_PICK = false; eyePickBanner(); }
/* Gọi từ showCreatureDetail khi đang chọn linh thú */
function eyePickAfterDetail(idx) {
  if (!EYE_PICK) return;
  if (EYE_PICK === 'thaw') {
    var c = GS.collection[idx];
    if (!careFrozen(c)) { closeCreatureDetail(); showToast(c.name + ' không bị đóng băng. Chọn linh thú có ❄️.', 2400); return; }
    EYE_PICK = false;
    eyePickBanner();
    setTimeout(function() { careThaw(idx); }, 250);
    return;
  }
  EYE_PICK = false;
  eyePickBanner();
  setTimeout(function() {
    if (typeof petPlayOpen === 'function') petPlayOpen(idx);
    setTimeout(function() { if (typeof eyeOpenBox === 'function') eyeOpenBox(idx); }, 700);
  }, 200);
}

/* ---------- Vẽ ---------- */
function holoRender() {
  holoLixiGive();
  var wrap = document.getElementById('pill-bag-wrap');
  if (!wrap) return;
  var tabs = HOLO_TABS.map(function(t) {
    return '<button class="holo-tab' + (HOLO.tab === t.k ? ' on' : '') + '" data-t="' + t.k + '" onclick="holoTab(\'' + t.k + '\')"><i>' + t.icon + '</i>' + t.name + '</button>';
  }).join('');
  var body = HOLO.tab === 'dan' ? holoDan() : HOLO.tab === 'thao' ? holoThao() : HOLO.tab === 'nl' ? holoNl() : holoBao();
  wrap.innerHTML = '<div class="holo"><div class="holo-tabs">' + tabs + '</div><div class="holo-body">' + body + '</div></div>';
}

/* ---------- ★ v1.98: trang Đổi Yêu Nhãn ----------
   Tự chọn hệ Yêu Nhãn muốn nhận + phẩm Yêu Đan đem đổi + số lượng → Xác nhận */
var NX = {el: '', q: 0, n: 1};
function nhanxMax() { return NX.q ? Math.floor(lootCount('dan', NX.q) / LOOT_NHAN_PRICE) : 0; }
function nhanxRender() {
  var box = document.getElementById('nhanx-panel');
  if (!box) return;
  if (NX.q && lootCount('dan', NX.q) < LOOT_NHAN_PRICE) NX.q = 0;
  var max = nhanxMax();
  NX.n = Math.max(1, Math.min(NX.n, max || 1));
  var els = NHAN_KEYS.map(function(k) {
    var E = ELEMENTS[k];
    return holoCell({ico: '👁️', name: 'Yêu Nhãn ' + E.name, n: nhanCount(k), color: E.color, sel: NX.el === k, key: 'nx-' + k, click: "nhanxPickEl('" + k + "')"}).replace(' none"', '"');
  }).join('');
  var dans = '';
  for (var q = 1; q <= 5; q++) {
    var Q = LOOT_Q[q], c = lootCount('dan', q);
    dans += holoCell({ico: '🔮', name: 'Yêu Đan ' + Q.name, n: c, color: Q.color, sel: NX.q === q, key: 'nxd-' + q, click: 'nhanxPickQ(' + q + ')'})
      .replace('class="holo-cell', 'class="holo-cell' + (c < LOOT_NHAN_PRICE ? ' short' : ''));
  }
  var ready = NX.el && NX.q && max > 0;
  var sum = ready ? 'Đổi <b>' + (NX.n * LOOT_NHAN_PRICE) + ' Yêu Đan ' + LOOT_Q[NX.q].name + '</b> → <b>' + NX.n + ' Yêu Nhãn ' + ELEMENTS[NX.el].name + '</b>'
    : !NX.el ? '① Chọn hệ Yêu Nhãn muốn nhận.' : '② Chọn phẩm Yêu Đan có từ ' + LOOT_NHAN_PRICE + ' viên trở lên.';
  box.innerHTML = '<div class="holo"><div class="holo-body">'
    + '<div class="holo-sec">① Yêu Nhãn muốn nhận</div><div class="holo-grid g5">' + els + '</div>'
    + '<div class="holo-sec">② Yêu Đan đem đổi <small>' + LOOT_NHAN_PRICE + ' viên → 1 Yêu Nhãn</small></div><div class="holo-grid">' + dans + '</div>'
    + (ready ? '<div class="nx-step"><button onclick="nhanxStep(-1)"' + (NX.n <= 1 ? ' disabled' : '') + '>−</button><span>×' + NX.n + '<small>tối đa ' + max + '</small></span><button onclick="nhanxStep(1)"' + (NX.n >= max ? ' disabled' : '') + '>+</button></div>' : '')
    + '<div class="nx-sum">' + sum + '</div>'
    + '<button class="holo-swap-ok nx-ok' + (ready ? ' on' : '') + '" onclick="nhanxConfirm()">✓ Xác nhận</button>'
    + '<div class="holo-tip">Yêu Đan dùng để thắp hào Trận Pháp giúp linh thú mạnh lên — khỏe hay đẹp, chọn kỹ nhé!</div>'
    + '</div></div>';
}
function nhanxPickEl(k) { NX.el = NX.el === k ? '' : k; nhanxRender(); }
function nhanxPickQ(q) {
  if (lootCount('dan', q) < LOOT_NHAN_PRICE) { showToast('Cần ít nhất ' + LOOT_NHAN_PRICE + ' Yêu Đan ' + LOOT_Q[q].name + ' (đang có ' + lootCount('dan', q) + ').', 2600); return; }
  NX.q = NX.q === q ? 0 : q; NX.n = 1; nhanxRender();
}
function nhanxStep(d) { NX.n = Math.max(1, Math.min(nhanxMax(), NX.n + d)); nhanxRender(); }
function nhanxConfirm() {
  if (!NX.el) { showToast('Chọn hệ Yêu Nhãn muốn nhận trước.', 2200); return; }
  if (!NX.q) { showToast('Chọn phẩm Yêu Đan đem đổi.', 2200); return; }
  var n = Math.min(NX.n, nhanxMax());
  if (n < 1) return;
  GS.loot.dan[NX.q] -= n * LOOT_NHAN_PRICE;
  if (GS.loot.dan[NX.q] <= 0) delete GS.loot.dan[NX.q];
  nhanAdd(NX.el, n);
  saveState();
  if (typeof SFX !== 'undefined') SFX.play('reveal');
  showToast('👁️ Đã đổi được ' + n + ' ' + nhanName(NX.el) + '!', 2800);
  NX.n = 1;
  nhanxRender();
}
