/* ============================================================
   petplay.js — ★ v1.97: Chơi cùng linh thú (xem toàn màn hình)
   Chạm ảnh linh thú trong bảng chi tiết → mở khung lớn:
   - Kéo ngang: xoay linh thú, buông tay thì trôi chậm dần
   - Chạm: linh thú nhảy lộn vòng
   - Giữ ngón tay: vuốt ve (mắt cười, tim bay lên; tính 1 lần vuốt ve)
   - Nút: Vuốt ve / Chơi đùa (dùng hệ chăm sóc care.js),
          Nhào lộn / Nhảy múa / Linh khí (miễn phí, chỉ để vui)
   ============================================================ */

var PETPLAY = {idx: -1, hold: 0, ptr: null, floatT: 0};

function petPlayInst() {
  var st = document.querySelector('#pet-play .creature-3d-stage');
  return st && typeof creature3DInstances !== 'undefined' ? creature3DInstances.get(st) : null;
}

function petPlayFloat(icon, n) {
  var host = document.querySelector('#pet-play .pp-art');
  if (!host) return;
  for (var i = 0; i < (n || 1); i++) {
    var f = document.createElement('div');
    f.className = 'care-float';
    f.textContent = icon;
    f.style.left = (25 + Math.random() * 50) + '%';
    f.style.animationDelay = (i * 0.12) + 's';
    host.appendChild(f);
    setTimeout(function(el) { el.remove(); }, 1500 + i * 120, f);
  }
}

function petPlayBars() {
  var c = GS.collection && GS.collection[PETPLAY.idx];
  if (!c || typeof careGet !== 'function') return '';
  var s = careGet(c), md = CARE_MOODS[careMood(c)] || {icon: '', name: ''};
  return '<span class="pp-mood">' + md.icon + ' ' + md.name + '</span>'
    + '<span class="pp-bar"><i>💗</i><b><s style="width:' + Math.round(s.joy) + '%;background:#f48fb1"></s></b></span>'
    + '<span class="pp-bar"><i>⚡</i><b><s style="width:' + Math.round(s.energy) + '%;background:#aed581"></s></b></span>';
}

function petPlayRefresh() {
  var box = document.getElementById('pp-bars');
  if (box) box.innerHTML = petPlayBars();
  var c = GS.collection && GS.collection[PETPLAY.idx];
  var st = document.querySelector('#pet-play .creature-3d-stage');
  if (st && c && typeof careMood === 'function') st.setAttribute('data-mood', careMood(c));
}

function petPlayOpen(idx, opts) {
  var c = GS.collection && GS.collection[idx];
  if (!c) return;
  petPlayClose();
  opts = opts || {};
  PETPLAY.idx = idx;
  var size = Math.round(Math.min(window.innerWidth * 0.94, window.innerHeight * 0.56, 460));
  var el = ELEMENTS[c.element] || ELEMENTS.KIM;
  var mood = typeof careMood === 'function' ? careMood(c) : '';
  var ov = document.createElement('div');
  ov.id = 'pet-play';
  ov.className = 'pet-play el-' + c.element;
  ov.innerHTML = '<div class="pp-top">'
    + '<div class="pp-title"><b>' + c.name + '</b><small>' + el.icon + ' ' + el.name + ' · Lv.' + c.level + '</small></div>'
    + '<button class="pp-close" onclick="petPlayClose()" aria-label="Đóng">✕</button></div>'
    + '<div class="pp-bars" id="pp-bars">' + petPlayBars() + '</div>'
    + '<div class="pp-art">' + renderCreatureArt(c, size, mood) + '</div>'
    + '<div class="pp-hint">Kéo để xoay · Chạm để nhào lộn · Giữ để vuốt ve</div>'
    + '<div class="pp-picker" id="pp-picker"></div>'
    + '<div class="pp-actions">'
    + '<button class="pp-feed" data-t="food" onclick="petPlayPicker(\'food\')"><i>🍚</i>Cho ăn</button>'
    + '<button class="pp-feed" data-t="drink" onclick="petPlayPicker(\'drink\')"><i>💧</i>Cho uống</button>'
    + '<button onclick="petPlayAct(\'pet\')"><i>🤲</i>Vuốt ve</button>'
    + '<button onclick="petPlayAct(\'play\')"><i>🎾</i>Chơi đùa</button>'
    + '<button onclick="petPlayAct(\'flip\')"><i>🤸</i>Nhào lộn</button>'
    + '<button onclick="petPlayAct(\'dance\')"><i>💃</i>Nhảy múa</button>'
    + '<button onclick="petPlayAct(\'aura\')"><i>✨</i>Linh khí</button>'
    + '<button class="pp-eye" onclick="petPlayAct(\'eye\')"><i>👀</i>Đổi mắt<small>🧿' + (typeof eyeBoxCount === 'function' ? eyeBoxCount() : 0) + '</small></button>'
    + '</div>';
  document.body.appendChild(ov);
  var st = ov.querySelector('.creature-3d-stage');
  if (st) {
    st.setAttribute('data-play', '1');
    st.addEventListener('pointerdown', petPlayDown);
    st.addEventListener('pointermove', petPlayMove);
    st.addEventListener('pointerup', petPlayUp);
    st.addEventListener('pointercancel', petPlayUp);
    st.addEventListener('contextmenu', function(e) { e.preventDefault(); });
  }
  if (typeof scanCreatures3D === 'function') scanCreatures3D(ov);
  if (typeof SFX !== 'undefined') SFX.play('click');
  if (opts.feed) petPlayPicker(opts.feed, opts.key);
}

/* ★ v1.98: khay chọn món ăn / thức uống ngay trong màn toàn màn hình */
var PP_PICK = {type: '', key: ''};
function petPlayPicker(type, key) {
  var box = document.getElementById('pp-picker'), c = GS.collection && GS.collection[PETPLAY.idx];
  if (!box || !c) return;
  if (PP_PICK.type === type && box.innerHTML && !key) { PP_PICK.type = ''; box.innerHTML = ''; petPlayFeedTabs(); return; }
  PP_PICK.type = type; PP_PICK.key = key || '';
  petPlayPickerRender();
}
function petPlayPickerRender() {
  var box = document.getElementById('pp-picker'), c = GS.collection && GS.collection[PETPLAY.idx];
  if (!box || !c || !PP_PICK.type) return;
  var tl = {love: '💖 Thích', like: 'Hợp', hate: '😖 Ghét', '': ''};
  box.innerHTML = Object.keys(CARE_ITEMS).filter(function(k) { return CARE_ITEMS[k].type === PP_PICK.type; }).map(function(k) {
    var it = CARE_ITEMS[k], n = careItemCount(k), t = careTaste(c, it);
    return '<button class="pp-item' + (n ? '' : ' empty') + (PP_PICK.key === k ? ' hl' : '') + (t ? ' t-' + t : '') + '" onclick="petPlayFeed(\'' + k + '\')">'
      + '<i>' + it.icon + '</i><span>' + it.name + '</span><b>×' + n + '</b>' + (t ? '<em>' + tl[t] + '</em>' : '') + '</button>';
  }).join('');
  petPlayFeedTabs();
}
function petPlayFeedTabs() {
  document.querySelectorAll('#pet-play .pp-feed').forEach(function(b) { b.classList.toggle('on', b.getAttribute('data-t') === PP_PICK.type); });
}
function petPlayFeed(key) {
  if (typeof careUse !== 'function') return;
  careUse(PETPLAY.idx, key);
  PP_PICK.key = '';
  petPlayPickerRender();
}

function petPlayClose() {
  var ov = document.getElementById('pet-play');
  if (!ov) return;
  clearTimeout(PETPLAY.hold);
  var inst = petPlayInst();
  if (inst) inst.petting = false;
  ov.remove();
  PETPLAY.ptr = null;
  PP_PICK.type = ''; PP_PICK.key = '';
  if (typeof cleanupCreatures3D === 'function') cleanupCreatures3D();
  /* Cập nhật tâm trạng trên bảng chi tiết phía sau */
  var c = GS.collection && GS.collection[PETPLAY.idx];
  var st = document.querySelector('#coll-detail .creature-3d-stage');
  if (st && c && typeof careMood === 'function') st.setAttribute('data-mood', careMood(c));
}

/* ---------- Chạm / kéo / giữ ---------- */
function petPlayDown(e) {
  var inst = petPlayInst();
  if (!inst) return;
  try { e.currentTarget.setPointerCapture(e.pointerId); } catch (err) {}
  PETPLAY.ptr = {id: e.pointerId, x0: e.clientX, x: e.clientX, t: performance.now(), moved: false, pet: false};
  inst.spinVel = 0;
  clearTimeout(PETPLAY.hold);
  PETPLAY.hold = setTimeout(function() {
    var p = PETPLAY.ptr;
    if (!p || p.moved) return;
    p.pet = true;
    inst.petting = true;
    if (typeof carePet === 'function') carePet(PETPLAY.idx, true);
    petPlayFloat('💗', 2);
    PETPLAY.floatT = setInterval(function() { petPlayFloat(Math.random() < 0.7 ? '💗' : '✨'); }, 420);
  }, 420);
}

function petPlayMove(e) {
  var p = PETPLAY.ptr, inst = petPlayInst();
  if (!p || p.id !== e.pointerId || !inst) return;
  var dx = e.clientX - p.x, now = performance.now();
  if (!p.moved && Math.abs(e.clientX - p.x0) > 8 && !p.pet) {
    p.moved = true;
    inst.dragging = true;
    clearTimeout(PETPLAY.hold);
  }
  if (p.moved) {
    var dt = Math.max(1, now - p.t) / 1000;
    inst.userYaw += dx * 0.013;
    inst.spinVel = inst.spinVel * 0.5 + (dx * 0.013 / dt) * 0.5;
  }
  p.x = e.clientX; p.t = now;
}

function petPlayUp(e) {
  var p = PETPLAY.ptr, inst = petPlayInst();
  clearTimeout(PETPLAY.hold);
  clearInterval(PETPLAY.floatT);
  PETPLAY.ptr = null;
  if (!p || !inst) return;
  inst.dragging = false;
  if (performance.now() - p.t > 120) inst.spinVel = 0;   /* dừng tay rồi mới buông → không trôi */
  inst.spinVel = Math.max(-14, Math.min(14, inst.spinVel));
  if (p.pet) { inst.petting = false; return; }
  if (!p.moved) petPlayAct('flip');
}

/* ---------- Nút hành động ---------- */
function petPlayAct(kind) {
  var inst = petPlayInst(), t = performance.now() / 1000;
  var c = GS.collection && GS.collection[PETPLAY.idx];
  if (kind === 'pet') { if (typeof carePet === 'function') carePet(PETPLAY.idx); return; }
  if (kind === 'play') { if (typeof carePlay === 'function') carePlay(PETPLAY.idx); return; }
  if (kind === 'eye') {
    if (typeof eyeBoxCount !== 'function' || eyeBoxCount() <= 0) { showToast('Cần 1 🧿 Linh Nhãn để đổi mắt — ghép 5 Yêu Nhãn 5 hệ trong Hồ Lô › Nguyên liệu.', 3200); return; }
    eyeOpenBox(PETPLAY.idx);
    return;
  }
  if (!inst) return;
  if (kind === 'flip') {
    inst.poke();
    if (typeof SFX !== 'undefined') SFX.play('click');
  } else if (kind === 'dance') {
    inst.danceUntil = t + 3.2;
    inst.happyUntil = t + 3.2;
    petPlayFloat('🎵', 3);
    if (typeof SFX !== 'undefined') SFX.play('chime', 2);
  } else if (kind === 'aura') {
    inst.burstUntil = t + 2.6;
    inst.happyUntil = t + 1.2;
    inst.spinVel = 9;
    var el = c && ELEMENTS[c.element];
    petPlayFloat(el ? el.icon : '✨', 4);
    if (typeof SFX !== 'undefined') SFX.play('upgrade');
  }
}

/* ★ v1.98: chạm linh thú trong bảng chi tiết → mở toàn màn hình.
   Bắt bằng pointerdown/up (không dựa vào click) vì mô hình 3D và khung cuộn
   hay "nuốt" lần chạm đầu. Kéo/cuộn quá 12px thì bỏ qua. */
(function petPlayTapInit() {
  var t0 = null;
  document.addEventListener('pointerdown', function(e) {
    var art = e.target.closest && e.target.closest('#coll-detail .pp-tap');
    t0 = art ? {x: e.clientX, y: e.clientY, t: Date.now(), art: art} : null;
  }, true);
  document.addEventListener('pointerup', function(e) {
    var p = t0; t0 = null;
    if (!p || document.getElementById('pet-play')) return;
    if (Math.abs(e.clientX - p.x) > 12 || Math.abs(e.clientY - p.y) > 12 || Date.now() - p.t > 800) return;
    var idx = Number(p.art.getAttribute('data-idx'));
    if (!isNaN(idx)) petPlayOpen(idx);
  }, true);
})();

document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape' && document.getElementById('pet-play')) petPlayClose();
});
