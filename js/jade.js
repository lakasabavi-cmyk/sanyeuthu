/* ============================================================
   jade.js — Ngũ Hành Bội: ghép mảnh ngọc gọi linh thú
   ★ v1.66
   Truyện: linh thú là tinh khí Ngũ Hành thuần khiết, không ai bắt
   được. Khi Thiên Cơ La Kinh vỡ, chúng ngủ trong Ngũ Hành Bội (ngọc
   bội 5 lỗ) mà sư phụ trao cho người chơi ở màn mở đầu.
   - Mảnh ngọc có 5 hệ. Đầu game được tặng 1 mảnh mỗi hệ.
   - Phục yêu thành công có cơ hội rơi mảnh cùng hệ với yêu thú.
   - Đặt đủ 5 mảnh (bất kỳ) vào 5 lỗ rồi ghép → 1 linh thú ngẫu nhiên:
     · hệ nào chiếm nhiều mảnh thì linh thú dễ thuộc hệ đó;
     · đủ 5 hệ khác nhau thì dễ ra linh thú hiếm hơn.
   - Linh thú mới thức tỉnh ở cấp 1, tự vào vòng ra trận nếu còn chỗ.
   Tỉ lệ cụ thể không hiển thị cho người chơi.
   ============================================================ */

var JADE_KEYS = ['KIM', 'MOC', 'THUY', 'HOA', 'THO'];
var JADE_DROP = {common: 0.3, rare: 0.5, legendary: 1};
var JADE_RARITY = {
  mixed: {common: 80, rare: 17, legendary: 3},   /* có hệ trùng nhau */
  full:  {common: 55, rare: 37, legendary: 8}    /* đủ 5 hệ khác nhau */
};
var JADE = {sel: []};

function jadeCount(el) { return (GS.jade && GS.jade[el]) || 0; }
function jadeTotal() { return JADE_KEYS.reduce(function(n, k) { return n + jadeCount(k); }, 0); }

/* Tặng 5 mảnh (1 mỗi hệ) cho tài khoản chưa có ngọc bội */
function jadeEnsure() {
  if (!GS.user) return;
  if (!GS.jade) {
    GS.jade = {KIM: 1, MOC: 1, THUY: 1, HOA: 1, THO: 1};
    GS._jadeIntro = true;
    saveState();
  }
}

function jadeAdd(el, n) {
  if (!GS.jade) GS.jade = {};
  GS.jade[el] = (GS.jade[el] || 0) + n;
}

/* Phục yêu thành công: cơ hội rơi mảnh cùng hệ yêu thú. Trả về HTML mô tả. */
function jadeDropOnCapture(creature, pet) {
  var p = (JADE_DROP[creature.rarity] || JADE_DROP.common) + (pet && typeof tpEffects === 'function' ? tpEffects(pet).jade : 0);
  if (!creature || Math.random() >= p) return '';
  jadeAdd(creature.element, 1);
  var el = ELEMENTS[creature.element];
  return '<br><span style="color:#9ff0c8;font-size:12px">Rơi ra: 🪬 Mảnh ngọc ' + el.name + '</span>';
}

/* ---------- Chọn mảnh vào 5 lỗ ---------- */
function jadeAvail(el) {
  var used = JADE.sel.filter(function(k) { return k === el; }).length;
  return jadeCount(el) - used;
}

function jadePick(el) {
  if (JADE.sel.length >= 5) { showToast('5 lỗ ngọc bội đã đầy. Chạm vào một lỗ để gỡ mảnh.', 2500); return; }
  if (jadeAvail(el) <= 0) { showToast('Hết mảnh ngọc ' + ELEMENTS[el].name + '. Phục yêu hệ ' + ELEMENTS[el].name + ' để có thêm!', 2800); return; }
  JADE.sel.push(el);
  jadeRefresh();
}

function jadeUnpick(i) {
  JADE.sel.splice(i, 1);
  jadeRefresh();
}

/* Tự điền: ưu tiên đủ 5 hệ khác nhau, thiếu thì lấy hệ còn nhiều mảnh nhất */
function jadeAutoFill() {
  JADE.sel = [];
  JADE_KEYS.forEach(function(k) { if (jadeCount(k) > 0 && JADE.sel.length < 5) JADE.sel.push(k); });
  while (JADE.sel.length < 5) {
    var best = null;
    JADE_KEYS.forEach(function(k) { if (jadeAvail(k) > 0 && (!best || jadeAvail(k) > jadeAvail(best))) best = k; });
    if (!best) break;
    JADE.sel.push(best);
  }
  jadeRefresh();
}

/* ---------- Bảng Ngũ Hành Bội (trong màn Linh Thú) ---------- */
function jadePanelInner() {
  var holes = '';
  for (var i = 0; i < 5; i++) {
    var k = JADE.sel[i];
    if (k) {
      var e = ELEMENTS[k];
      holes += '<button class="jd-hole on" style="--jc:' + e.color + '" onclick="jadeUnpick(' + i + ')" title="Gỡ mảnh ' + e.name + '">' + e.icon + '</button>';
    } else {
      holes += '<div class="jd-hole"></div>';
    }
  }
  var chips = JADE_KEYS.map(function(k) {
    var e = ELEMENTS[k], n = jadeAvail(k);
    return '<button class="jd-chip' + (n <= 0 ? ' none' : '') + '" style="--jc:' + e.color + '" onclick="jadePick(\'' + k + '\')">'
      + '<span class="jd-gem">' + e.icon + '</span><span>' + e.name + '</span><b>×' + n + '</b></button>';
  }).join('');
  var ready = JADE.sel.length === 5;
  var distinct = ready && JADE_KEYS.every(function(k) { return JADE.sel.indexOf(k) >= 0; });
  var hint = !jadeTotal() && !JADE.sel.length ? 'Chưa có mảnh ngọc. Phục yêu để nhặt mảnh cùng hệ với yêu thú.'
    : ready ? (distinct ? '✨ Đủ ngũ hành — linh khí hòa hợp, dễ gọi linh thú hiếm hơn.' : 'Hệ chiếm nhiều mảnh thì linh thú dễ thuộc hệ đó.')
    : 'Chạm mảnh ngọc để đặt vào lỗ (' + JADE.sel.length + '/5).';
  return '<div class="jd-head"><span>🪬 Ngũ Hành Bội</span><small>' + jadeTotal() + ' mảnh</small></div>'
    + '<div class="jd-disc"><div class="jd-holes">' + holes + '</div></div>'
    + '<div class="jd-chips">' + chips + '</div>'
    + '<div class="jd-hint">' + hint + '</div>'
    + '<div class="jd-actions">'
    + '<button class="jd-auto" onclick="jadeAutoFill()"' + (jadeTotal() < 5 ? ' disabled' : '') + '>Tự điền</button>'
    + '<button class="jd-go" onclick="jadeFuse()"' + (ready ? '' : ' disabled') + '>✨ Ghép ngọc bội</button>'
    + '</div>';
}

function jadeRefresh() {
  var p = document.getElementById('jade-panel');
  if (p) p.innerHTML = jadePanelInner();
}

/* ---------- Ghép ---------- */
function jadeRoll(sel) {
  /* Hệ: theo số mảnh mỗi hệ */
  var el = sel[Math.floor(Math.random() * sel.length)];
  var distinct = JADE_KEYS.every(function(k) { return sel.indexOf(k) >= 0; });
  var w = distinct ? JADE_RARITY.full : JADE_RARITY.mixed;
  var r = Math.random() * (w.common + w.rare + w.legendary);
  var rarity = r < w.legendary ? 'legendary' : r < w.legendary + w.rare ? 'rare' : 'common';
  var pool = CREATURE_DB.filter(function(c) { return c.element === el && c.rarity === rarity; });
  if (!pool.length) pool = CREATURE_DB.filter(function(c) { return c.element === el; });
  var base = pool[Math.floor(Math.random() * pool.length)];
  var c = Object.assign({}, base, {level: 1, caughtAt: Date.now(), origin: 'jade'});
  if (typeof generateCreatureStats === 'function') c.stats = generateCreatureStats(c);
  return c;
}

function jadeFuse() {
  if (JADE.sel.length !== 5) return;
  for (var i = 0; i < JADE_KEYS.length; i++) {
    var k = JADE_KEYS[i], need = JADE.sel.filter(function(x) { return x === k; }).length;
    if (jadeCount(k) < need) { JADE.sel = []; jadeRefresh(); return; }
  }
  var sel = JADE.sel.slice();
  sel.forEach(function(k) { GS.jade[k]--; });
  JADE.sel = [];
  var pet = jadeRoll(sel);
  GS.collection.push(pet);
  var inRing = false;
  if (typeof squadEnsure === 'function') {
    squadEnsure();
    petUid(pet);
    if (GS.squad.length < SQUAD_MAX && GS.squad.indexOf(pet.uid) < 0) { GS.squad.push(pet.uid); inRing = true; }
  }
  saveState();
  jadeShowFusion(sel, pet, inRing);
}

/* Hiệu ứng: 5 mảnh bay vào ngọc bội, ngọc sáng lên, linh thú thức tỉnh */
function jadeShowFusion(sel, pet, inRing) {
  var old = document.getElementById('jade-fx');
  if (old) old.remove();
  var el = ELEMENTS[pet.element] || ELEMENTS.KIM;
  var rar = {common: 'Thường', rare: 'Hiếm', legendary: 'Huyền thoại'}[pet.rarity] || '';
  var gems = sel.map(function(k, i) {
    return '<div class="jfx-gem" style="--jc:' + ELEMENTS[k].color + ';--a:' + (i * 72) + 'deg">' + ELEMENTS[k].icon + '</div>';
  }).join('');
  var fx = document.createElement('div');
  fx.id = 'jade-fx';
  fx.className = 'jade-fx';
  fx.innerHTML = '<div class="jfx-stage">'
    + '<div class="jfx-disc">🪬</div>' + gems
    + '</div>'
    + '<div class="jfx-reveal">'
    + '<div class="jfx-art">' + renderCreatureArt(pet, 170) + '</div>'
    + '<div class="jfx-title">Linh thú thức tỉnh!</div>'
    + '<div class="jfx-name">' + pet.name + '</div>'
    + '<div class="jfx-tags"><span style="background:' + el.bg + '">' + el.icon + ' ' + el.name + '</span><span class="r-' + pet.rarity + '">' + rar + '</span><span>Lv.1</span></div>'
    + '<div class="jfx-note">' + (inRing ? '⚔️ Đã vào vòng ra trận' : 'Vòng ra trận đã đủ 8 — nạp trong bảng chi tiết linh thú') + '</div>'
    + '<button class="jfx-ok" onclick="jadeCloseFusion()">Nhận linh thú</button>'
    + '</div>';
  document.body.appendChild(fx);
  if (typeof scanCreatures3D === 'function') scanCreatures3D(fx);
  if (typeof SFX !== 'undefined') SFX.play('spawn');
  setTimeout(function() { fx.classList.add('fused'); }, 1300);
  setTimeout(function() {
    fx.classList.add('reveal');
    if (typeof SFX !== 'undefined') SFX.play('success');
  }, 1900);
}

function jadeCloseFusion() {
  var fx = document.getElementById('jade-fx');
  if (fx) fx.remove();
  jadeRefresh();
  if (typeof updateCollection === 'function') updateCollection();
  if (typeof petRingRender === 'function') petRingRender(true);
}

/* Lời chào sư phụ khi vừa nhận ngọc bội */
function jadeIntroToast() {
  if (!GS._jadeIntro) return;
  delete GS._jadeIntro;
  saveState();
  /* Đợi các thông báo lúc vào màn AR (camera…) qua đi */
  setTimeout(jadeIntroShow, 3200);
}

function jadeIntroShow() {
  if (!(GS.collection || []).length) {
    showToast('🪬 Sư phụ trao bạn Ngũ Hành Bội cùng 5 mảnh ngọc. Vào 🐾 Linh Thú để ghép ngọc gọi linh thú đầu tiên!', 6500);
  } else {
    showToast('🪬 Sư phụ trao bạn Ngũ Hành Bội cùng 5 mảnh ngọc. Ghép trong 🐾 Linh Thú để gọi thêm linh thú!', 6000);
  }
}
