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
   - Linh thú mới thức tỉnh ở cấp 1, tự vào Linh thú trận pháp nếu còn chỗ.
   Tỉ lệ cụ thể không hiển thị cho người chơi.
   ★ v1.97: chuỗi giống Yêu Nhãn — 5 lỗ phải đủ 5 hệ KHÁC NHAU (= 1 Ngọc bội
     Ngũ Hành), không được trùng hệ. Ngọc bội nguyên vẹn (GS.pendant, rơi rất
     hiếm / quà tân thủ) chạm là gọi linh thú luôn. Thừa hệ nào thì đổi
     2 mảnh hệ đó lấy 1 mảnh hệ khác.
   ============================================================ */
var JADE_SWAP = 2;
function jadePendants() { return GS.pendant || 0; }
/* ★ v1.97b: ghép 5 mảnh 5 hệ → 1 💠 Ngọc bội (cất vào Hồ Lô › Bảo vật);
   mở Ngọc bội (đặt tên) mới gọi linh thú. */
function jadeCanSummon() { return jadePendants() > 0; }
function jadeCanCraft() { return JADE_KEYS.every(function(k) { return jadeCount(k) > 0; }); }

var JADE_KEYS = ['KIM', 'MOC', 'THUY', 'HOA', 'THO'];
var JADE_DROP = {common: 0.3, rare: 0.5, legendary: 1};
var JADE_RARITY = {
  mixed: {common: 80, rare: 17, legendary: 3},   /* có hệ trùng nhau */
  full:  {common: 55, rare: 37, legendary: 8}    /* đủ 5 hệ khác nhau */
};
var JADE = {sel: []};

function jadeCount(el) { return (GS.jade && GS.jade[el]) || 0; }
function jadeTotal() { return JADE_KEYS.reduce(function(n, k) { return n + jadeCount(k); }, 0); }

/* Quà tân thủ (lần đăng nhập đầu, tài khoản chưa có ngọc bội):
   ★ v1.97: 5 mảnh ngọc hệ ngẫu nhiên + 2 Ngọc bội nguyên vẹn (gọi ngay 2 linh thú)
   + 3 🧿 Linh Nhãn để mở 3 hộp mắt. */
var JADE_STARTER_PENDANTS = 2;
function jadeEnsure() {
  if (!GS.user) return;
  if (!GS.jade) {
    GS.jade = {KIM: 0, MOC: 0, THUY: 0, HOA: 0, THO: 0};
    for (var s = 0; s < 5; s++) GS.jade[JADE_KEYS[Math.floor(Math.random() * 5)]]++;
    GS.pendant = (GS.pendant || 0) + JADE_STARTER_PENDANTS;
    GS.eyeBox = (GS.eyeBox || 0) + 3;
    GS._jadeIntro = true;
    saveState();
  }
}

function jadeAdd(el, n) {
  if (!GS.jade) GS.jade = {};
  GS.jade[el] = (GS.jade[el] || 0) + n;
}

/* Phục yêu thành công: cơ hội rơi mảnh cùng hệ yêu thú. Trả về HTML mô tả. */
/* ★ v1.88: yêu cấp cao + hiếm rơi nhiều mảnh hơn, và rất hiếm rơi cả Ngọc bội
   nguyên vẹn (đủ 5 mảnh 5 hệ, ghép ngay được 1 linh thú). Hạ yêu mạnh hơn
   linh thú ra trận được thưởng thêm. */
var JADE_EXTRA = {common: 0.05, rare: 0.2, legendary: 0.5};       /* mảnh thứ 2 (hệ ngẫu nhiên) */
var JADE_PENDANT = {common: 0.002, rare: 0.012, legendary: 0.05}; /* ngọc bội nguyên vẹn */
function jadeDropRates(creature, pet) {
  var lv = creature.level || 1, r = creature.rarity || 'common';
  var tough = pet && pet.level && lv > pet.level + 2 ? 1.5 : 1;
  var lvB = Math.min(0.25, lv * 0.004);
  return {
    one: Math.min(1, (JADE_DROP[r] || JADE_DROP.common) + lvB + (pet && typeof tpEffects === 'function' ? tpEffects(pet).jade : 0)),
    extra: Math.min(0.9, ((JADE_EXTRA[r] || 0) + Math.max(0, lv - 25) * 0.006) * tough),
    pendant: lv < 20 && r === 'common' ? 0 : Math.min(0.15, ((JADE_PENDANT[r] || 0) + Math.max(0, lv - 30) * 0.0006) * tough)
  };
}
function jadeDropOnCapture(creature, pet) {
  if (!creature) return '';
  var R = jadeDropRates(creature, pet), out = [];
  if (Math.random() < R.one) {
    jadeAdd(creature.element, 1);
    if (typeof lootFxPush === 'function') lootFxPush('🪬', ELEMENTS[creature.element].color);
    out.push('🪬 Mảnh ngọc ' + ELEMENTS[creature.element].name);
  }
  if (Math.random() < R.extra) {
    var k = JADE_KEYS[Math.floor(Math.random() * JADE_KEYS.length)];
    jadeAdd(k, 1);
    if (typeof lootFxPush === 'function') lootFxPush('🪬', ELEMENTS[k].color);
    out.push('🪬 Mảnh ngọc ' + ELEMENTS[k].name);
  }
  var html = out.length ? '<br><span style="color:#9ff0c8;font-size:12px">Rơi ra: ' + out.join(', ') + '</span>' : '';
  if (Math.random() < R.pendant) {
    GS.pendant = (GS.pendant || 0) + 1;
    GS.pendantDrops = (GS.pendantDrops || 0) + 1;
    if (typeof lootFxPush === 'function') lootFxPush('💠', '#ffd54f', true);
    if (typeof SFX !== 'undefined') SFX.play('reveal');
    html += '<br><span style="color:#ffd54f;font-size:13px;font-weight:700">✨ RẤT HIẾM: 💠 Ngọc bội Ngũ Hành nguyên vẹn! (mở trong Hồ Lô › Bảo vật để gọi linh thú)</span>';
  }
  return html;
}

/* ---------- Chọn mảnh vào 5 lỗ ---------- */
/* ★ v1.98: trang Ghép mảnh — 2 chế độ: 'jade' (mảnh ngọc → 💠 Ngọc bội) và 'nhan' (Yêu Nhãn → 🧿 Linh Nhãn) */
function jmN() { return JADE.mode === 'nhan'; }
function jmCount(k) { return jmN() ? nhanCount(k) : jadeCount(k); }
function jmAdd(k, n) { if (jmN()) nhanAdd(k, n); else jadeAdd(k, n); }
function jmRate() { return jmN() ? NHAN_SWAP : JADE_SWAP; }
function jmUnit(k) { return (jmN() ? 'Yêu Nhãn ' : 'mảnh ') + ELEMENTS[k].name; }
function jmOut() { return jmN() ? '🧿 Linh Nhãn' : '💠 Ngọc bội'; }
function jadeMode(m) {
  if (JADE.busy) return;
  JADE.mode = m === 'nhan' ? 'nhan' : 'jade';
  JADE.sel = []; JADE.swap = false; JADE.from = ''; JADE.loadPend = false;
  jadeRefresh();
}
/* Mở trang Ghép mảnh ở chế độ chọn sẵn (từ Hồ Lô › Nguyên liệu) */
function jadeOpenMode(m) {
  JADE.mode = m === 'nhan' ? 'nhan' : 'jade';
  JADE.sel = []; JADE.swap = false; JADE.from = ''; JADE.loadPend = false;
  showScreen('screen-jade');
}
/* Hình Linh Nhãn: hạt châu xanh có con ngươi */
function jadeNhanSvg() {
  return '<svg class="jd-pendant-svg" viewBox="0 0 100 100" aria-hidden="true"><defs>'
    + '<radialGradient id="jnG" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#eaf6ff"/><stop offset=".35" stop-color="#7cc4ff"/><stop offset=".8" stop-color="#1565c0"/><stop offset="1" stop-color="#0a2f66"/></radialGradient>'
    + '<radialGradient id="jnI" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff59d"/><stop offset=".55" stop-color="#ffb300"/><stop offset="1" stop-color="#e65100"/></radialGradient></defs>'
    + '<circle cx="50" cy="52" r="42" fill="url(#jnG)" stroke="#d6ecff" stroke-opacity=".6" stroke-width="1.2"/>'
    + '<circle cx="50" cy="52" r="33" fill="none" stroke="#0a2f66" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="3 3.5"/>'
    + '<path d="M22 52 Q50 26 78 52 Q50 78 22 52Z" fill="#f4fbff" stroke="#0a2f66" stroke-opacity=".6" stroke-width="1.6"/>'
    + '<circle cx="50" cy="52" r="12" fill="url(#jnI)"/><ellipse cx="50" cy="52" rx="3.2" ry="9" fill="#1a1a1a"/>'
    + '<circle cx="46" cy="47" r="2.6" fill="#fff"/>'
    + '<ellipse cx="34" cy="32" rx="10" ry="5" fill="#fff" opacity=".35" transform="rotate(-35 34 32)"/></svg>';
}

function jadeAvail(el) {
  var used = JADE.sel.filter(function(k) { return k === el; }).length;
  return jmCount(el) - used;
}

function jadePick(el) {
  if (JADE.swap) { jadeSwapFrom(el); return; }
  if (JADE.loadPend) JADE.loadPend = false;
  if (JADE.sel.length >= 5) { showToast('5 lỗ đã đầy. Chạm vào một lỗ để gỡ ra.', 2500); return; }
  if (JADE.sel.indexOf(el) >= 0) { showToast('Đã có ' + jmUnit(el) + '. Cần đủ 5 hệ khác nhau — thừa thì ⇄ đổi hệ ' + jmRate() + ' lấy 1.', 2800); return; }
  if (jadeAvail(el) <= 0) { showToast('Hết ' + jmUnit(el) + '. Phục yêu hệ ' + ELEMENTS[el].name + ' để có thêm!', 2800); return; }
  JADE.sel.push(el);
  jadeRefresh();
}

function jadeUnpick(i) {
  if (JADE.loadPend) JADE.loadPend = false;
  else JADE.sel.splice(i, 1);
  jadeRefresh();
}

/* ★ v1.97: nút giữa ngọc bội — "Nạp" tự nạp nguyên liệu, nạp xong thành "Ghép".
   Ưu tiên 1 Ngọc bội nguyên vẹn; không có thì lấy 5 mảnh 5 hệ (giữ mảnh đã đặt). */
function jadeLoaded() { return JADE.sel.length === 5; }
function jadePendantTap() {
  if (JADE.busy || JADE.loadPend) return;
  if (JADE.swap) { JADE.swap = false; JADE.from = ''; }
  if (jadeLoaded()) { jadeCraft(); return; }
  var sel = JADE.sel.slice();
  JADE_KEYS.forEach(function(k) { if (sel.indexOf(k) < 0 && jmCount(k) > 0) sel.push(k); });
  if (sel.length !== 5) {
    var p = document.getElementById('jd-pendant');
    if (p) { p.classList.remove('nope'); void p.offsetWidth; p.classList.add('nope'); }
    var miss = JADE_KEYS.filter(function(k) { return jmCount(k) <= 0; }).map(function(k) { return ELEMENTS[k].name; });
    showToast('Thiếu nguyên liệu! Cần đủ 5 ' + (jmN() ? 'Yêu Nhãn' : 'mảnh ngọc') + ' 5 hệ (thiếu ' + miss.join(', ') + '). Thừa hệ nào thì ⇄ đổi ' + jmRate() + ' lấy 1.', 3500);
    if (typeof SFX !== 'undefined') SFX.play('fail');
    jadeRefresh();
    return;
  }
  JADE.sel = sel;
  if (typeof SFX !== 'undefined') SFX.play('chime', 2);
  jadeRefresh();
}

/* Ghép 5 mảnh → 1 Ngọc bội: vòng xoay ngắn, lóe sáng, ngọc bội vào Bảo vật */
function jadeCraft() {
  if (JADE.busy || JADE.sel.length !== 5) return;
  var dup = JADE.sel.some(function(k, i) { return JADE.sel.indexOf(k) !== i; });
  if (dup || JADE.sel.some(function(k) { return jmCount(k) < 1; })) { JADE.sel = []; jadeRefresh(); return; }
  var isN = jmN();
  JADE.sel.forEach(function(k) { jmAdd(k, -1); });
  if (isN) eyeBoxAdd(1); else GS.pendant = jadePendants() + 1;
  saveState();
  JADE.busy = true;
  var disc = document.getElementById('jd-disc');
  if (disc) disc.classList.add('fusing');
  if (typeof SFX !== 'undefined') SFX.play('suspense', 1.3);
  setTimeout(function() {
    var fl = document.createElement('div');
    fl.className = 'jade-flash';
    document.body.appendChild(fl);
    setTimeout(function() { fl.remove(); }, 900);
    if (disc) disc.classList.remove('fusing');
    JADE.busy = false;
    JADE.sel = [];
    jadeRefresh();
    if (typeof SFX !== 'undefined') SFX.play('reveal');
    var fx = document.createElement('div');
    fx.id = 'jade-fx';
    fx.className = 'jade-fx reveal r-rare';
    if (isN) {
      fx.innerHTML = '<div class="jfx-rays"></div><div class="jfx-reveal">'
        + '<div class="jfx-art jfx-pend">' + jadeNhanSvg() + '</div>'
        + '<div class="jfx-title">Ngũ hành hội tụ!</div>'
        + '<div class="jfx-name">🧿 +1 Linh Nhãn</div>'
        + '<div class="jfx-note">Đã cất vào Hồ Lô › Bảo vật (có ' + eyeBoxCount() + '). Mở Linh Nhãn rồi chọn linh thú để đổi mắt.</div>'
        + '<button class="jfx-ok" id="jfx-open" onclick="jadeCraftDone(false)">Tuyệt!</button>'
        + '</div>';
      document.body.appendChild(fx);
      return;
    }
    fx.innerHTML = '<div class="jfx-rays"></div><div class="jfx-reveal">'
      + '<div class="jfx-art jfx-pend">' + jadePendantSvg() + '</div>'
      + '<div class="jfx-title">Ngọc bội Ngũ Hành đã thành!</div>'
      + '<div class="jfx-name">💠 +1 Ngọc bội</div>'
      + '<div class="jfx-note">Đã cất vào Hồ Lô › Bảo vật (có ' + jadePendants() + '). Mở ngọc bội để gọi linh thú.</div>'
      + '<button class="jfx-ok" id="jfx-open" onclick="jadeCraftDone(true)">Mở ngay</button>'
      + '<button class="jfx-later" onclick="jadeCraftDone(false)">Để sau</button>'
      + '</div>';
    document.body.appendChild(fx);
  }, 1300);
}
function jadeCraftDone(open) {
  var fx = document.getElementById('jade-fx');
  if (fx) fx.remove();
  if (open) jadeOpenPendant();
}

/* ---------- Mở Ngọc bội: đặt tên → linh thú thức tỉnh ---------- */
function jadeOpenPendant() {
  if (JADE.busy) return;
  if (jadePendants() <= 0) { showToast('Chưa có 💠 Ngọc bội. Ghép 5 mảnh ngọc 5 hệ trong Hồ Lô › Nguyên liệu ghép.', 3000); return; }
  var old = document.getElementById('pn-modal');
  if (old) old.remove();
  var m = document.createElement('div');
  m.id = 'pn-modal';
  m.className = 'pn-modal';
  m.innerHTML = '<div class="pn-box"><div class="pn-ico">' + jadePendantSvg() + '</div>'
    + '<div class="pn-title">Mở 💠 Ngọc bội</div>'
    + '<div class="pn-text">Linh thú sắp thức tỉnh! Đặt tên cho nó — để trống thì nhận tên ngẫu nhiên.</div>'
    + '<input class="pn-input" id="pn-input" maxlength="16" placeholder="Tên linh thú (tùy chọn)" autocomplete="off">'
    + '<div class="pn-btns"><button class="pn-cancel" onclick="jadeOpenCancel()">Để sau</button>'
    + '<button class="pn-ok" id="pn-ok" onclick="jadeOpenConfirm()">Gọi linh thú</button></div></div>';
  document.body.appendChild(m);
  var inp = m.querySelector('#pn-input');
  inp.addEventListener('keydown', function(e) { if (e.key === 'Enter') jadeOpenConfirm(); });
  if (typeof SFX !== 'undefined') SFX.play('click');
}
function jadeOpenCancel() { var m = document.getElementById('pn-modal'); if (m) m.remove(); }
function jadeOpenConfirm() {
  var inp = document.getElementById('pn-input');
  JADE.name = inp ? inp.value : '';
  jadeOpenCancel();
  if (jadePendants() <= 0 || JADE.busy) return;
  JADE.fromPend = true;
  JADE.mode = 'jade';
  JADE.sel = []; JADE.swap = false; JADE.from = '';
  JADE.loadPend = true;
  if (typeof showScreen === 'function') showScreen('screen-jade');
  jadeRefresh();
  setTimeout(jadeFuse, 350);
}

/* Tự điền: mỗi hệ 1 mảnh (nếu có) */
function jadeAutoFill() {
  JADE.swap = false; JADE.from = '';
  JADE.sel = [];
  JADE_KEYS.forEach(function(k) { if (jmCount(k) > 0) JADE.sel.push(k); });
  var miss = JADE_KEYS.filter(function(k) { return jmCount(k) <= 0; });
  if (miss.length) showToast('Còn thiếu mảnh ' + miss.map(function(k) { return ELEMENTS[k].name; }).join(', ') + ' — ⇄ đổi hệ 2 lấy 1 hoặc phục yêu hệ đó.', 3000);
  jadeRefresh();
}

/* ---------- ★ v1.97: Đổi hệ mảnh ngọc 2 → 1 ---------- */
/* ★ v1.98: Đổi hệ → chọn nguyên liệu → chọn hệ muốn đổi sang → Xác nhận */
function jadeSwapToggle() {
  JADE.swap = !JADE.swap; JADE.from = ''; JADE.to = '';
  if (JADE.swap) { JADE.sel = []; JADE.loadPend = false; }
  jadeRefresh();
}
function jadeSwapFrom(el) {
  if (jmCount(el) < jmRate()) { showToast('Cần ít nhất ' + jmRate() + ' ' + jmUnit(el) + ' để đổi hệ.', 2400); JADE.from = ''; }
  else JADE.from = JADE.from === el ? '' : el;
  JADE.to = '';
  jadeRefresh();
}
function jadeSwapTo(to) {
  if (!JADE.from || JADE.from === to) return;
  JADE.to = JADE.to === to ? '' : to;
  jadeRefresh();
}
function jadeSwapConfirm() {
  var from = JADE.from, to = JADE.to;
  if (!from) { showToast('Chạm vào ' + (jmN() ? 'Yêu Nhãn' : 'mảnh ngọc') + ' muốn đem đổi trước.', 2400); return; }
  if (!to) { showToast('Chọn hệ muốn đổi sang.', 2200); return; }
  if (jmCount(from) < jmRate()) { JADE.from = ''; JADE.to = ''; jadeRefresh(); return; }
  jmAdd(from, -jmRate());
  jmAdd(to, 1);
  JADE.swap = false; JADE.from = ''; JADE.to = '';
  saveState();
  if (typeof SFX !== 'undefined') SFX.play('chime', 1);
  showToast('⇄ Đổi ' + jmRate() + ' ' + jmUnit(from) + ' lấy 1 ' + jmUnit(to), 2400);
  jadeRefresh();
}

/* ---------- Bảng Ngũ Hành Bội (trong màn Linh Thú) ----------
   ★ v1.69: ngọc bội nằm giữa vòng 5 lỗ; chạm ngọc bội → vòng xoay và ghép
   (thay nút "Ghép ngọc bội"). Ô đặt tên linh thú nằm giữa vòng và kho mảnh. */

/* Hình ngọc bội: đĩa ngọc bích chạm mây, lỗ giữa, dây tua đỏ */
function jadePendantSvg() {
  return '<svg class="jd-pendant-svg" viewBox="0 0 100 100" aria-hidden="true">'
    + '<defs>'
    + '<radialGradient id="jdG" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#e9fff3"/><stop offset=".35" stop-color="#7fe0b0"/><stop offset=".8" stop-color="#1f8a5c"/><stop offset="1" stop-color="#0d4a31"/></radialGradient>'
    + '<linearGradient id="jdR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5252"/><stop offset="1" stop-color="#b71c1c"/></linearGradient>'
    + '</defs>'
    + '<path d="M50 2 V12" stroke="url(#jdR)" stroke-width="3" stroke-linecap="round"/>'
    + '<circle cx="50" cy="54" r="40" fill="url(#jdG)" stroke="#c8ffe2" stroke-opacity=".6" stroke-width="1.2"/>'
    + '<circle cx="50" cy="54" r="31" fill="none" stroke="#0b3d28" stroke-opacity=".45" stroke-width="1.2" stroke-dasharray="3 3.5"/>'
    + [0, 72, 144, 216, 288].map(function(a) {
        return '<g transform="rotate(' + a + ' 50 54)"><path d="M50 21 q5 3 0 7 q-5 3 0 7" fill="none" stroke="#0b3d28" stroke-opacity=".5" stroke-width="1.6" stroke-linecap="round"/></g>';
      }).join('')
    + '<circle cx="50" cy="54" r="11" fill="#081f16" stroke="#c8ffe2" stroke-opacity=".7" stroke-width="1.4"/>'
    + '<ellipse cx="36" cy="36" rx="10" ry="5" fill="#fff" opacity=".35" transform="rotate(-35 36 36)"/>'
    + '<path d="M50 94 V99 M46 99 L50 94 L54 99" stroke="url(#jdR)" stroke-width="2" fill="none" stroke-linecap="round"/>'
    + '</svg>';
}

function jadePanelInner() {
  var holes = '';
  var isN = jmN();
  if (isN) JADE.loadPend = false;
  var shown = JADE.loadPend && jadePendants() > 0 ? JADE_KEYS : JADE.sel;
  for (var i = 0; i < 5; i++) {
    var k = shown[i];
    if (k) {
      var e = ELEMENTS[k];
      holes += '<button class="jd-hole on" style="--jc:' + e.color + '" onclick="jadeUnpick(' + i + ')" title="Gỡ ' + jmUnit(k) + '">' + (isN ? '👁️' : e.icon) + '</button>';
    } else {
      holes += '<div class="jd-hole"></div>';
    }
  }
  var chips = JADE_KEYS.map(function(k) {
    var e = ELEMENTS[k], n = jadeAvail(k);
    var off = JADE.swap ? jmCount(k) < jmRate() : (n <= 0 || JADE.sel.indexOf(k) >= 0);
    return '<button class="jd-chip' + (off ? ' none' : '') + (JADE.from === k ? ' sel' : '') + '" style="--jc:' + e.color + '" onclick="jadePick(\'' + k + '\')">'
      + '<span class="jd-gem">' + (isN ? '👁️' : e.icon) + '</span><span>' + e.name + '</span><b>×' + n + '</b></button>';
  }).join('');
  var pend = jadePendants();
  var ready = jadeLoaded() || !!JADE.loadPend;
  var mat = isN ? 'Yêu Nhãn' : 'mảnh ngọc';
  var hint = JADE.swap ? (JADE.from && JADE.to ? '⇄ Đổi ' + jmRate() + ' ' + jmUnit(JADE.from) + ' → 1 ' + jmUnit(JADE.to) + '. Bấm <b>Xác nhận</b>.'
      : JADE.from ? '② Chọn hệ muốn đổi sang (' + jmRate() + ' ' + jmUnit(JADE.from) + ' → 1).'
      : '① Chạm ' + mat + ' muốn đem đổi (cần từ ' + jmRate() + ' trở lên).')
    : JADE.loadPend ? '💠 Ngọc bội đang thức tỉnh linh thú…'
    : ready ? '✨ Đã nạp đủ 5 ' + mat + ' 5 hệ — chạm <b>Ghép</b> để tạo 1 ' + jmOut() + '.'
    : 'Chạm <b>Nạp</b> để tự nạp 5 ' + mat + ' 5 hệ, rồi <b>Ghép</b> thành 1 ' + jmOut() + ' (cất vào Hồ Lô › Bảo vật). Có thể chạm từng ô để đặt tay.';
  var swapRow = '';
  if (JADE.swap && JADE.from) {
    swapRow = '<div class="jd-swap-to">' + JADE_KEYS.filter(function(k) { return k !== JADE.from; }).map(function(k) {
      var e = ELEMENTS[k];
      return '<button class="loot-ex ok' + (JADE.to === k ? ' sel' : '') + '" style="--lc:' + e.color + '" onclick="jadeSwapTo(\'' + k + '\')"><b>' + e.icon + '</b><span>' + e.name + '</span></button>';
    }).join('') + '</div>';
  }
  var dust = GS.jadeDust || 0;
  var tabs = '<div class="jd-modes">'
    + '<button class="jd-mode' + (isN ? '' : ' on') + '" data-m="jade" onclick="jadeMode(\'jade\')">💠 Ghép Ngọc bội</button>'
    + '<button class="jd-mode' + (isN ? ' on' : '') + '" data-m="nhan" onclick="jadeMode(\'nhan\')">🧿 Ghép Linh Nhãn</button></div>';
  var head = isN
    ? '<div class="jd-head"><span>🧿 Linh Nhãn</span><small>' + nhanTotal() + ' Yêu Nhãn · 🧿 ' + eyeBoxCount() + ' Linh Nhãn</small></div>'
    : '<div class="jd-head"><span>💠 Ngọc bội</span><small>' + jadeTotal() + ' mảnh · 💠 ' + pend + ' ngọc bội</small></div>';
  return tabs + head
    + '<div class="jd-disc' + (ready ? ' ready' : '') + (isN ? ' nhan' : '') + '" id="jd-disc">'
    + '<div class="jd-aura"></div>'
    + '<div class="jd-holes" id="jd-holes">' + holes + '</div>'
    + '<button class="jd-pendant' + (ready ? ' go' : '') + '" id="jd-pendant" onclick="jadePendantTap()" title="' + (ready ? 'Chạm để ghép' : 'Chạm để nạp nguyên liệu') + '">' + (isN ? jadeNhanSvg() : jadePendantSvg()) + '<span class="jd-label">' + (ready ? 'Ghép' : 'Nạp') + '</span></button>'
    + '<div class="jd-sparks" id="jd-sparks"></div>'
    + '</div>'
    + '<div class="jd-chips">' + chips + '</div>'
    + swapRow
    + '<div class="jd-hint">' + hint + '</div>'
    + '<div class="jd-actions">'
    + '<button class="jd-auto jd-swap' + (JADE.swap ? ' on' : '') + '" onclick="' + (JADE.swap ? 'jadeSwapConfirm()' : 'jadeSwapToggle()') + '">' + (JADE.swap ? '✓ Xác nhận' : '⇄ Đổi hệ ' + jmRate() + ':1') + '</button>'
    + (JADE.swap ? '<button class="jd-swap-x" onclick="jadeSwapToggle()" aria-label="Hủy đổi hệ">✕</button>' : '')
    + (isN ? '' : '<button class="jd-recycle" onclick="jadeRecycleOpen()">♻️ Hoàn ngọc' + (dust ? ' <small>' + dust + '/20</small>' : '') + '</button>')
    + '</div>';
}

function jadeRefresh() {
  if (JADE.busy) return;
  var p = document.getElementById('jade-panel');
  if (p) p.innerHTML = jadePanelInner();
}

/* ---------- Tên ngẫu nhiên ---------- */
var JADE_NAME_A = ['Tiểu', 'A', 'Bé', 'Tiểu Tiểu', 'Đại', 'Lão'];
var JADE_NAME_B = ['Bạch', 'Hắc', 'Phúc', 'Lộc', 'Vân', 'Phong', 'Ngọc', 'Mây', 'Đậu', 'Bông', 'Sương', 'Nguyệt', 'Tinh', 'Hổ', 'Mochi', 'Kem', 'Cốm', 'Lửa', 'Lá', 'Sóc'];
function jadeRandomName() {
  return JADE_NAME_A[Math.floor(Math.random() * JADE_NAME_A.length)] + ' ' + JADE_NAME_B[Math.floor(Math.random() * JADE_NAME_B.length)];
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
  var c = Object.assign({}, base, {level: 1, caughtAt: Date.now(), origin: 'jade', species: base.name});
  if (typeof generateCreatureStats === 'function') c.stats = generateCreatureStats(c);
  return c;
}

function jadeFuse() {
  if (JADE.busy) return;
  var usePendant = !!JADE.loadPend && jadePendants() > 0;
  JADE.loadPend = false;
  if (!usePendant) { showToast('Chưa có 💠 Ngọc bội để mở.', 2400); jadeRefresh(); return; }
  GS.pendant--;
  var sel = JADE_KEYS.slice();
  /* 5 lỗ sáng đủ ngũ hành cho hoạt cảnh (không đụng tới mảnh lẻ) */
  var hs = document.querySelectorAll('#jd-holes .jd-hole');
  for (var h = 0; h < hs.length && h < 5; h++) {
    var e = ELEMENTS[sel[h]];
    hs[h].className = 'jd-hole on';
    hs[h].style.setProperty('--jc', e.color);
    hs[h].textContent = e.icon;
  }
  var pet = jadeRoll(sel);
  var nick = (JADE.name || '').trim().slice(0, 16);
  pet.name = nick || jadeRandomName();
  GS.collection.push(pet);
  var inRing = false;
  if (typeof squadEnsure === 'function') {
    squadEnsure();
    petUid(pet);
    if (GS.squad.length < SQUAD_MAX && GS.squad.indexOf(pet.uid) < 0) { GS.squad.push(pet.uid); inRing = true; }
  }
  saveState();
  JADE.sel = [];
  JADE.name = '';
  jadeSpinFusion(pet, inRing);
}

/* Hiệu ứng hồi hộp ngay trên vòng ngọc bội:
   vòng 5 lỗ xoay nhanh dần, từng mảnh lần lượt bừng sáng, linh khí hút vào
   ngọc bội, ngọc rung mạnh, hào quang đổi màu theo độ hiếm, rồi lóe trắng. */
var JADE_RARITY_GLOW = {common: '#7dffb3', rare: '#c58bff', legendary: '#ffd54f'};
function jadeSpinFusion(pet, inRing) {
  var disc = document.getElementById('jd-disc');
  if (!disc) { jadeReveal(pet, inRing); return; }
  JADE.busy = true;
  var sfx = function(n) { if (typeof SFX !== 'undefined') SFX.play(n); };
  var sparks = document.getElementById('jd-sparks');
  if (sparks) {
    var h = '';
    for (var i = 0; i < 18; i++) {
      h += '<i style="--a:' + (i * 20 + Math.random() * 12).toFixed(0) + 'deg;--d:' + (Math.random() * 1.2).toFixed(2) + 's"></i>';
    }
    sparks.innerHTML = h;
  }
  var pend = document.getElementById('jd-pendant');
  if (pend) pend.disabled = true;
  var nm = document.getElementById('jd-name');
  if (nm) nm.disabled = true;
  disc.classList.add('fusing');
  if (typeof SFX !== 'undefined') SFX.play('suspense', 3.3);
  /* Từng mảnh bừng sáng */
  var holes = disc.querySelectorAll('.jd-hole');
  for (var j = 0; j < holes.length; j++) {
    (function(el, t, k) { setTimeout(function() { el.classList.add('lit'); if (typeof SFX !== 'undefined') SFX.play('chime', k); }, t); })(holes[j], 450 + j * 380, j);
  }
  /* Hào quang lộ dần độ hiếm */
  setTimeout(function() {
    disc.style.setProperty('--rg', JADE_RARITY_GLOW[pet.rarity] || JADE_RARITY_GLOW.common);
    disc.classList.add('tease', 'r-' + pet.rarity);
  }, 2350);
  setTimeout(function() { disc.classList.add('shake'); }, 2600);
  setTimeout(function() {
    var fl = document.createElement('div');
    fl.className = 'jade-flash';
    document.body.appendChild(fl);
    setTimeout(function() { fl.remove(); }, 900);
    JADE.busy = false;
    jadeReveal(pet, inRing);
  }, 3500);
}

/* Linh thú thức tỉnh */
function jadeReveal(pet, inRing) {
  var old = document.getElementById('jade-fx');
  if (old) old.remove();
  var el = ELEMENTS[pet.element] || ELEMENTS.KIM;
  var rar = {common: 'Thường', rare: 'Hiếm', legendary: 'Huyền thoại'}[pet.rarity] || '';
  var fx = document.createElement('div');
  fx.id = 'jade-fx';
  fx.className = 'jade-fx reveal r-' + pet.rarity;
  fx.innerHTML = '<div class="jfx-rays"></div>'
    + '<div class="jfx-reveal">'
    + '<div class="jfx-art">' + renderCreatureArt(pet, 170) + '</div>'
    + '<div class="jfx-title">Linh thú thức tỉnh!</div>'
    + '<div class="jfx-name">' + pet.name + '</div>'
    + '<div class="jfx-species">' + pet.emoji + ' ' + (pet.species || pet.name) + '</div>'
    + '<div class="jfx-tags"><span style="background:' + el.bg + '">' + el.icon + ' ' + el.name + '</span><span class="r-' + pet.rarity + '">' + rar + '</span><span>Lv.1</span></div>'
    + '<div class="jfx-note">' + (inRing ? '⚔️ Đã vào Linh thú trận pháp' : 'Linh thú trận pháp đã đủ 8 — gỡ bớt để nạp thú mới') + '</div>'
    + '<button class="jfx-ok" onclick="jadeCloseFusion()">Nhận linh thú</button>'
    + '</div>';
  document.body.appendChild(fx);
  if (typeof scanCreatures3D === 'function') scanCreatures3D(fx);
  if (typeof SFX !== 'undefined') SFX.play('reveal');
  /* ★ v1.98: linh thú Hiếm / Huyền thoại → pháo hoa chúc mừng */
  if ((pet.rarity === 'rare' || pet.rarity === 'legendary') && typeof arenaNews === 'function') arenaNews({kind: 'pet', rarity: pet.rarity, pet: pet.name});
  if ((pet.rarity === 'rare' || pet.rarity === 'legendary') && typeof celebrate === 'function') {
    setTimeout(function() { celebrate('Chúc mừng bạn nhận được linh thú ' + rar + '!', {sub: pet.name + ' · ' + el.icon + ' ' + el.name, shots: pet.rarity === 'legendary' ? 14 : 9}); }, 400);
  }
}

function jadeCloseFusion() {
  var fx = document.getElementById('jade-fx');
  if (fx) fx.remove();
  JADE.busy = false;
  jadeRefresh();
  if (typeof updateCollection === 'function') updateCollection();
  if (typeof petRingRender === 'function') petRingRender(true);
  /* ★ v1.97b: mở từ Ngọc bội → về trang Linh Thú xem linh thú mới */
  if (JADE.fromPend) { JADE.fromPend = false; if (typeof showScreen === 'function') showScreen('screen-collection'); }
}

/* ---------- ♻️ Hoàn ngọc: linh thú thừa → mảnh ngọc ----------
   Mỗi cấp linh thú = 1 điểm linh khí (thú cấp 2 = 2 thú cấp 1).
   Đủ 20 điểm → 1 mảnh ngọc; điểm lẻ được giữ cho lần sau.
   Mảnh nhận được thuộc hệ chiếm nhiều điểm nhất trong các thú đã chọn.
   Thú đang trong Linh thú trận pháp phải gỡ ra trước mới hoàn ngọc được. */
var JADE_RECYCLE_PTS = 20;
var JADE_RC = {sel: {}};

function jadeRecycleList() {
  return (GS.collection || []).filter(function(c) {
    return !(typeof squadIndexOf === 'function' && squadIndexOf(c) >= 0);
  }).sort(function(a, b) { return (a.level || 1) - (b.level || 1); });
}

function jadeRecycleOpen() {
  if (typeof squadEnsure === 'function') squadEnsure();
  JADE_RC.sel = {};
  var ov = document.getElementById('jrc-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'jrc-overlay';
    ov.className = 'tp-overlay';
    ov.onclick = function(e) { if (e.target === ov) jadeRecycleClose(); };
    document.body.appendChild(ov);
  }
  jadeRecycleRender();
}

function jadeRecycleClose() {
  var ov = document.getElementById('jrc-overlay');
  if (ov) ov.remove();
}

function jadeRecycleCalc() {
  var pts = 0, byEl = {};
  (GS.collection || []).forEach(function(c) {
    if (!JADE_RC.sel[petUid(c)]) return;
    var p = Math.max(1, c.level || 1);
    pts += p;
    byEl[c.element] = (byEl[c.element] || 0) + p;
  });
  var total = (GS.jadeDust || 0) + pts;
  var el = null;
  Object.keys(byEl).forEach(function(k) { if (!el || byEl[k] > byEl[el]) el = k; });
  return {pts: pts, total: total, frags: Math.floor(total / JADE_RECYCLE_PTS), left: total % JADE_RECYCLE_PTS, el: el};
}

function jadeRecycleRender() {
  var ov = document.getElementById('jrc-overlay');
  if (!ov) return;
  var list = jadeRecycleList(), k = jadeRecycleCalc();
  var cards = list.map(function(c) {
    var uid = petUid(c), on = !!JADE_RC.sel[uid], el = ELEMENTS[c.element] || ELEMENTS.KIM;
    return '<button class="jrc-card' + (on ? ' on' : '') + '" style="--el:' + el.color + '" onclick="jadeRecycleToggle(\'' + uid + '\')">'
      + '<span class="jrc-emo">' + c.emoji + '</span><span class="jrc-nm">' + c.name + '</span>'
      + '<span class="jrc-lv">' + el.icon + ' Lv.' + (c.level || 1) + ' · ' + Math.max(1, c.level || 1) + ' điểm</span>'
      + '<span class="jrc-chk">' + (on ? '✓' : '') + '</span></button>';
  }).join('');
  var elInfo = k.el ? ELEMENTS[k.el] : null;
  var res = k.pts ? (k.frags ? 'Nhận <b>' + k.frags + ' mảnh ngọc ' + elInfo.icon + ' ' + elInfo.name + '</b>' + (k.left ? ', giữ lại ' + k.left + ' điểm' : '')
      : 'Chưa đủ 20 điểm — linh khí ' + k.total + '/20 được giữ lại cho lần sau') : 'Chọn linh thú muốn hoàn ngọc';
  var n = Object.keys(JADE_RC.sel).length;
  ov.innerHTML = '<div class="tp-box jrc-box">'
    + '<button class="tp-x" onclick="jadeRecycleClose()">✕</button>'
    + '<div class="tp-title">♻️ Hoàn ngọc linh thú</div>'
    + '<div class="tp-sub">Trả linh thú thừa về Ngũ Hành Bội. Mỗi cấp = 1 điểm linh khí; đủ ' + JADE_RECYCLE_PTS + ' điểm thành 1 mảnh ngọc (thú Lv.2 bằng 2 thú Lv.1). Mảnh thuộc hệ chiếm nhiều điểm nhất. Thú trong Linh thú trận pháp không hiện ở đây.</div>'
    + '<div class="jrc-bar"><div class="jrc-fill" style="width:' + Math.min(100, (k.total % JADE_RECYCLE_PTS) / JADE_RECYCLE_PTS * 100 + (k.frags ? 0 : 0)) + '%"></div><span>Linh khí ' + k.total + (k.frags ? ' → ' + k.frags + ' mảnh' : '/' + JADE_RECYCLE_PTS) + '</span></div>'
    + (list.length ? '<div class="jrc-grid">' + cards + '</div>' : '<div class="jd-hint">Không có linh thú nào ngoài Linh thú trận pháp.</div>')
    + '<div class="jd-hint">' + res + '</div>'
    + '<button class="tp-go" onclick="jadeRecycleDo()"' + (n ? '' : ' disabled') + '>♻️ Hoàn ngọc ' + n + ' linh thú</button>'
    + '</div>';
}

function jadeRecycleToggle(uid) {
  if (JADE_RC.sel[uid]) delete JADE_RC.sel[uid]; else JADE_RC.sel[uid] = 1;
  jadeRecycleRender();
}

function jadeRecycleDo() {
  var uids = Object.keys(JADE_RC.sel);
  if (!uids.length) return;
  var k = jadeRecycleCalc();
  if (!confirm('♻️ Hoàn ngọc ' + uids.length + ' linh thú (' + k.pts + ' điểm)?\nLinh thú sẽ trở về Ngũ Hành Bội và không lấy lại được.')) return;
  GS.collection = GS.collection.filter(function(c) { return !JADE_RC.sel[petUid(c)]; });
  GS.jadeDust = k.left;
  if (k.frags && k.el) jadeAdd(k.el, k.frags);
  JADE_RC.sel = {};
  saveState();
  jadeRecycleClose();
  var el = k.el ? ELEMENTS[k.el] : null;
  showToast(k.frags ? '♻️ Nhận ' + k.frags + ' mảnh ngọc ' + el.icon + ' ' + el.name + (k.left ? ' · giữ ' + k.left + ' điểm linh khí' : '')
    : '♻️ Linh khí ' + k.left + '/20 — thêm linh thú để thành mảnh ngọc', 3500);
  jadeRefresh();
  if (typeof squadStripRefresh === 'function') squadStripRefresh();
  if (typeof updateCollection === 'function') updateCollection();
  if (typeof petRingRender === 'function') petRingRender(true);
}

/* Lời chào sư phụ khi vừa nhận ngọc bội */
function jadeIntroToast() {
  if (!GS._jadeIntro) return;
  delete GS._jadeIntro;
  saveState();
  /* Đợi các thông báo lúc vào màn AR (camera…) qua đi */
  if (typeof splashAfter === 'function') splashAfter(function() { setTimeout(jadeIntroShow, 3500); });
  else setTimeout(jadeIntroShow, 3200);
}

function jadeIntroShow() {
  if (document.getElementById('story') || document.getElementById('tour')) { window._jadeIntroWait = true; return; }
  if (!(GS.collection || []).length) {
    showToast('🪬 Quà sư phụ: 2 💠 Ngọc bội (gọi ngay 2 linh thú), 5 mảnh ngọc và 3 🧿 Linh Nhãn. Mở Hồ Lô › Bảo vật, chạm Ngọc bội để gọi linh thú!', 7500);
  } else {
    showToast('🪬 Quà sư phụ: 2 💠 Ngọc bội, 5 mảnh ngọc và 3 🧿 Linh Nhãn — xem trong Hồ Lô › Bảo vật.', 7000);
  }
}
