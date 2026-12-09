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
var LOOT_NHAN_PRICE = 50;   /* 50 Yêu Đan = 1 Yêu Nhãn cùng phẩm */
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

/* Chuyển đan dược cũ sang Yêu Đan + tặng 2 Yêu Nhãn Phàm (một lần) */
function lootEnsure() {
  if (!GS.user || GS.lootV) return;
  var map = [0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 5];
  for (var t in (GS.pills || {})) {
    var n = GS.pills[t];
    if (n > 0) lootAdd('dan', map[Math.max(1, Math.min(11, +t))], n);
  }
  delete GS.pills;
  lootAdd('nhan', 1, 2);
  GS.lootV = 1;
  saveState();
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
  for (var i = 0; i < nd; i++) got.push(['dan', lootRollQ(c)]);
  if (Math.random() < nd / LOOT_NHAN_PRICE) got.push(['nhan', lootRollQ(c)]);
  got.forEach(function(g) {
    lootAdd(g[0], g[1], 1);
    lootFxPush(LOOT_TYPES[g[0]].icon, LOOT_Q[g[1]].color, g[1] >= 5);
  });
  return '<br><span style="font-size:12px">Yêu vật: ' + got.map(function(g) { return lootTag(g[0], g[1]); }).join(', ') + '</span>';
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
function lootExchange(q) {
  if (lootCount('dan', q) < LOOT_NHAN_PRICE) {
    showToast('Cần ' + LOOT_NHAN_PRICE + ' ' + lootQName('dan', q) + ' (đang có ' + lootCount('dan', q) + ')', 2600);
    return;
  }
  if (!confirm('Đổi ' + LOOT_NHAN_PRICE + ' ' + lootQName('dan', q) + ' lấy 1 ' + lootQName('nhan', q) + '?\n\n'
    + LOOT_NHAN_PRICE + ' Yêu Đan đủ thắp ' + LOOT_NHAN_PRICE + ' hào trận pháp (khoảng ' + LOOT_NHAN_PRICE + ' cấp cho linh thú). Khỏe hay đẹp — chọn kỹ nhé!')) return;
  GS.loot.dan[q] -= LOOT_NHAN_PRICE;
  if (GS.loot.dan[q] <= 0) delete GS.loot.dan[q];
  lootAdd('nhan', q, 1);
  saveState();
  showToast('👁️ Đã đổi được 1 ' + lootQName('nhan', q) + '!', 3000);
  updatePillBag();
}

/* ---------- Túi Hồ Lô Bảo Vật ---------- */
function renderLootInventory() {
  return ['dan', 'nhan'].map(function(type) {
    var T = LOOT_TYPES[type], cells = '';
    for (var q = 1; q <= 5; q++) {
      var n = lootCount(type, q), Q = LOOT_Q[q];
      cells += '<div class="loot-cell' + (n ? '' : ' none') + (q === 5 ? ' thien' : '') + '" style="--lc:' + Q.color + '">'
        + '<div class="loot-ico">' + T.icon + '</div>'
        + '<div class="loot-q">' + Q.name + '</div>'
        + '<div class="loot-n">×' + n + '</div></div>';
    }
    var ex = '';
    if (type === 'nhan') {
      ex = '<div class="loot-ex-head">⇄ Đổi ' + LOOT_NHAN_PRICE + ' Yêu Đan → 1 Yêu Nhãn cùng phẩm</div><div class="loot-row">';
      for (var e = 1; e <= 5; e++) {
        var have = lootCount('dan', e), ok = have >= LOOT_NHAN_PRICE;
        ex += '<button class="loot-ex' + (ok ? ' ok' : '') + '" style="--lc:' + LOOT_Q[e].color + '" onclick="lootExchange(' + e + ')">'
          + '<b>' + LOOT_Q[e].name + '</b><span>' + Math.min(have, 999) + '/' + LOOT_NHAN_PRICE + '</span></button>';
      }
      ex += '</div>';
    }
    return '<div class="loot-group"><div class="loot-head">' + T.icon + ' ' + T.name + ' <small>' + T.use + '</small></div>'
      + '<div class="loot-row">' + cells + '</div>' + ex + '</div>';
  }).join('')
    + '<div class="loot-tip">Phong ấn yêu thú để yêu vật văng ra — chạm để nhặt. Yêu càng mạnh (cấp cao, hiếm, huyền thoại) thì yêu vật càng có phẩm cao. Yêu Nhãn cực hiếm — muốn linh thú đẹp thì phải bớt Yêu Đan để mạnh.</div>';
}

function updatePillBag() {
  lootEnsure();
  var cnt = document.getElementById('pill-count');
  if (cnt) cnt.textContent = lootTotal('dan') + ' Yêu Đan · ' + lootTotal('nhan') + ' Yêu Nhãn';
  var wrap = document.getElementById('pill-bag-wrap');
  if (wrap) wrap.innerHTML = renderLootInventory();
}
