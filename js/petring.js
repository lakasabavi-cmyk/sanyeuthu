/* ============================================================
   petring.js — Vòng bán cầu chọn thú cưng ra trận
   ★ v1.65: thay hệ thống bùa ném
   - Người chơi nạp tối đa 8 thú cưng (từ menu thú cưng) vào vòng.
   - Vòng bán cầu ở đáy màn hình AR (bánh xe 8 ô, chỉ nửa trên lộ ra:
     ½-1-1-1-½ thú, còn lại chìm dưới vòng); vuốt ngang để xoay, thú nằm
     chính giữa (đỉnh vòng) là thú ra trận. Chạm một thú để xoay tới nó.
   - Nút 🎯 ở tâm vòng: cho thú đang chọn ra trận bắt yêu.
   - Mỗi lần ra trận tốn Thể lực của thú; thú mệt / ngủ đông không ra được.
   - Tỉ lệ bắt: hệ khắc (như bùa cũ) + cấp thú cưng so với cấp yêu thú.
   - Chưa có linh thú → ghép Ngũ Hành Bội (jade.js) để triệu hồi linh thú.
   ============================================================ */

var SQUAD_MAX = 8;
var SQUAD_ENERGY_COST = 15;
/* Bánh xe 8 ô cách nhau 45°: phía trên lộ ½-1-1-1-½ thú, 3 thú còn lại chìm dưới đường chân vòng */
var RING = {pos: 0, target: 0, raf: null, drag: null, sig: '', step: 45, radius: 118};

/* ---------- Dữ liệu đội ra trận ---------- */
function petUid(c) {
  if (!c.uid) c.uid = (c.caughtAt || Date.now()) + '-' + Math.random().toString(36).slice(2, 7);
  return c.uid;
}

function squadFind(uid) {
  var col = GS.collection || [];
  for (var i = 0; i < col.length; i++) if (col[i].uid === uid) return col[i];
  return null;
}

function squadIndexOf(c) {
  return c && GS.squad ? GS.squad.indexOf(petUid(c)) : -1;
}

/* Dọn dữ liệu: gán uid, bỏ thú đã mất khỏi vòng, nạp sẵn lần đầu */
function squadEnsure() {
  if (!GS.collection) GS.collection = [];
  /* Dữ liệu bùa cũ (đã gỡ ở v1.65) */
  if (GS.inventory || GS.selectedBall || GS._pendingBall) { delete GS.inventory; delete GS.selectedBall; delete GS._pendingBall; }
  if (GS.area && 'totalBalls' in GS.area) { delete GS.area.totalBalls; delete GS.area.ballsTaken; }
  if (typeof jadeEnsure === 'function') jadeEnsure();
  if (typeof lootEnsure === 'function') lootEnsure();
  GS.collection.forEach(petUid);
  if (!Array.isArray(GS.squad)) {
    /* Lần đầu có vòng: tự nạp 8 thú cấp cao nhất */
    GS.squad = GS.collection.slice().sort(function(a, b) { return (b.level || 0) - (a.level || 0); })
      .slice(0, SQUAD_MAX).map(function(c) { return c.uid; });
  }
  var seen = {};
  GS.squad = GS.squad.filter(function(uid) {
    if (seen[uid] || !squadFind(uid)) return false;
    seen[uid] = 1; return true;
  }).slice(0, SQUAD_MAX);
  var n = GS.squad.length;
  if (typeof GS.squadSel !== 'number' || GS.squadSel < 0 || GS.squadSel >= n) GS.squadSel = 0;
}

function squadPets() {
  squadEnsure();
  return GS.squad.map(squadFind);
}

function squadSelected() {
  var pets = squadPets();
  return pets.length ? pets[GS.squadSel] : null;
}

/* Nạp / gỡ thú khỏi vòng (từ menu thú cưng) */
function squadToggle(idx) {
  var c = GS.collection && GS.collection[idx];
  if (!c) return;
  squadEnsure();
  var uid = petUid(c), at = GS.squad.indexOf(uid);
  if (at >= 0) {
    GS.squad.splice(at, 1);
    if (GS.squadSel >= GS.squad.length) GS.squadSel = Math.max(0, GS.squad.length - 1);
    showToast('Đã gỡ ' + c.name + ' khỏi Linh thú trận pháp (' + GS.squad.length + '/' + SQUAD_MAX + ')', 2500);
  } else {
    if (GS.squad.length >= SQUAD_MAX) {
      showToast('Linh thú trận pháp đã đủ ' + SQUAD_MAX + ' thú. Gỡ bớt một thú trước đã!', 3000);
      return;
    }
    GS.squad.push(uid);
    showToast('⚔️ Đã nạp ' + c.name + ' vào Linh thú trận pháp (' + GS.squad.length + '/' + SQUAD_MAX + ')', 2500);
  }
  saveState();
  var p = document.getElementById('squad-panel');
  if (p) p.innerHTML = squadPanelInner(idx);
  squadStripRefresh();
  if (typeof updateCollection === 'function' && document.getElementById('screen-collection').classList.contains('active')) updateCollection();
  petRingRender(true);
}

/* ★ v1.68: Dải 8 ô Linh thú trận pháp trong màn Linh Thú (trên Ngũ Hành Bội).
   Ô có thú: chạm ảnh để xem chi tiết, ✕ để gỡ. Gỡ bớt mới có chỗ nạp thú khác. */
function squadStripInner() {
  squadEnsure();
  var pets = squadPets(), n = pets.length, h = '';
  for (var i = 0; i < SQUAD_MAX; i++) {
    var c = pets[i];
    if (!c) { h += '<div class="sq-cell empty"><span>＋</span><small>Trống</small></div>'; continue; }
    var el = ELEMENTS[c.element] || ELEMENTS.KIM, idx = GS.collection.indexOf(c);
    var e = typeof careGet === 'function' ? Math.round(careGet(c).energy) : 100;
    h += '<div class="sq-cell" style="--el:' + (el.color || '#fff') + '">'
      + '<button class="sq-ava" onclick="showCreatureDetail(' + idx + ')" title="' + c.name + '">' + renderCreatureArt(c, 44) + '</button>'
      + '<button class="sq-x" onclick="squadToggle(' + idx + ')" title="Gỡ khỏi trận pháp">✕</button>'
      + '<div class="sq-name">' + c.name + '</div>'
      + '<div class="sq-meta">' + el.icon + ' Lv.' + c.level + ' <span class="' + (e < petEnergyCost(c) ? 'low' : '') + '">⚡' + e + '</span></div>'
      + '</div>';
  }
  var hint = n >= SQUAD_MAX ? 'Trận pháp đã đủ ' + SQUAD_MAX + ' thú. Chạm ✕ để gỡ bớt rồi mới nạp được thú khác.'
    : !(GS.collection || []).length ? 'Chưa có linh thú. Ghép Ngũ Hành Bội bên dưới để triệu hồi linh thú.'
    : 'Còn ' + (SQUAD_MAX - n) + ' chỗ trống. Chạm ➕ trên thẻ linh thú bên dưới để nạp.';
  return '<div class="sq-head"><span>⚔️ Linh thú trận pháp</span><small>' + n + '/' + SQUAD_MAX + '</small></div>'
    + '<div class="sq-grid">' + h + '</div><div class="sq-hint">' + hint + '</div>';
}

function squadStripRefresh() {
  var p = document.getElementById('squad-strip');
  if (p) p.innerHTML = squadStripInner();
}

/* Nạp nhanh từ thẻ linh thú (không mở chi tiết) */
function squadQuickAdd(ev, idx) {
  if (ev) ev.stopPropagation();
  squadToggle(idx);
}

/* Ô nạp/gỡ trong bảng chi tiết thú cưng */
function squadPanel(idx) {
  return '<div class="squad-panel" id="squad-panel">' + squadPanelInner(idx) + '</div>';
}

function squadPanelInner(idx) {
  var c = GS.collection && GS.collection[idx];
  if (!c) return '';
  squadEnsure();
  var inRing = squadIndexOf(c) >= 0, n = GS.squad.length;
  var full = !inRing && n >= SQUAD_MAX;
  /* ★ v1.98: một nút gọn — Ra trận / Rời trận */
  return '<button class="squad-btn' + (inRing ? ' on' : '') + (full ? ' full' : '') + '" onclick="squadToggle(' + idx + ')">'
    + (inRing ? '🏳️ Rời trận' : full ? '⚔️ Ra trận <small>(trận pháp đủ ' + SQUAD_MAX + ')</small>' : '⚔️ Ra trận')
    + '</button>';
}

/* ---------- Vòng bán cầu ---------- */
function petRingSlotsHtml(pets) {
  var html = '';
  for (var i = 0; i < pets.length; i++) {
    var c = pets[i], el = ELEMENTS[c.element] || ELEMENTS.KIM;
    var mood = typeof careMood === 'function' ? careMood(c) : '';
    html += '<div class="pr-slot" data-i="' + i + '" style="--el:' + (el.color || '#fff') + '">'
      + '<div class="pr-ava">' + renderCreatureArt(c, 46, mood) + '</div>'
      + '<div class="pr-lv">Lv.' + c.level + '</div>'
      + '<div class="pr-elm" style="background:' + (el.bg || el.color) + '" title="' + el.name + '">' + el.icon + '</div>'
      + '<div class="pr-en"><i></i></div>'
      + '<div class="pr-low"></div>'
      + '</div>';
  }
  return html;
}

function petRingRender(force) {
  var ring = document.getElementById('pet-ring');
  if (!ring) return;
  var slots = document.getElementById('pr-slots');
  var pets = squadPets();
  var sig = pets.map(function(c) { return c.uid + ':' + c.level; }).join('|');
  if (force || sig !== RING.sig || !slots.firstChild) {
    RING.sig = sig;
    slots.innerHTML = pets.length ? petRingSlotsHtml(pets) : '';
    if (typeof scanCreatures3D === 'function') scanCreatures3D(slots);
    RING.pos = RING.target = GS.squadSel || 0;
  }
  ring.classList.toggle('empty', !pets.length);
  petRingLayout();
  petRingInfo();
  if (typeof jadeIntroToast === 'function') jadeIntroToast();
}

function petRingWrap(k, n) {
  k = ((k % n) + n) % n;
  return k >= n / 2 ? k - n : k;
}

function petRingLayout() {
  var slots = document.querySelectorAll('#pr-slots .pr-slot');
  var n = slots.length;
  if (!n) return;
  var cx = 150, cy = 160, R = RING.radius;
  for (var i = 0; i < n; i++) {
    var k = n > 1 ? petRingWrap(i - RING.pos, n) : 0;
    var deg = k * RING.step, rad = deg * Math.PI / 180;
    var x = cx + R * Math.sin(rad), y = cy - R * Math.cos(rad);
    var center = Math.max(0, 1 - Math.abs(k));
    var sc = 0.82 + 0.38 * center;
    var el = slots[i];
    el.style.transform = 'translate(' + (x - 28).toFixed(1) + 'px,' + (y - 28).toFixed(1) + 'px) scale(' + sc.toFixed(3) + ')';
    el.style.zIndex = String(10 + Math.round(center * 10));
    el.classList.toggle('sel', Math.abs(k) < 0.5);
  }
  /* Thanh thể lực */
  var pets = squadPets();
  for (var j = 0; j < n && j < pets.length; j++) {
    var e = typeof careGet === 'function' ? careGet(pets[j]).energy : 100;
    var bar = slots[j].querySelector('.pr-en i');
    if (bar) bar.style.width = Math.round(e) + '%';
    slots[j].classList.toggle('tired', e < petEnergyCost(pets[j]));
    /* ★ v2.01: chỉ số nào dưới 30 thì hiện biểu tượng tương ứng dưới linh thú */
    var low = slots[j].querySelector('.pr-low');
    if (low && typeof careGet === 'function') {
      var s = careGet(pets[j]), ic = (s.full < 30 ? '🍚' : '') + (s.water < 30 ? '💧' : '') + (s.joy < 30 ? '💗' : '') + (s.energy < 30 ? '⚡' : '');
      if (low.textContent !== ic) low.textContent = ic;
    }
  }
}

/* Dòng thông tin thú đang chọn + tỉ lệ bắt khi có yêu thú */
/* Trận pháp đã thành của linh thú: biểu tượng từng trận + số trận /8 */
function petRingTranHtml(c) {
  if (typeof tpFormed !== 'function') return '';
  var lower = petLowerTrigram(c), icons = '', n = 0;
  TRIGRAM_KEYS.forEach(function(k) {
    if (!tpFormed(c, k)) return;
    var kind = TP_KINDS[tpKind(k, lower)];
    icons += '<i title="' + hexOf(k, lower).name + ' · ' + kind.name + '">' + kind.icon + '</i>';
    n++;
  });
  return '<span class="pr-tp' + (n ? '' : ' none') + '">☯' + (n ? ' ' + icons : '') + ' ' + n + '/8</span>';
}

function petRingInfo() {
  var info = document.getElementById('pr-info');
  if (!info) return;
  var c = squadSelected();
  if (!c) {
    var msg = (GS.collection || []).length ? 'Linh thú trận pháp trống — vào 🐾 Linh Thú để nạp linh thú'
      : 'Chưa có linh thú — vào 🐾 Linh Thú ghép Ngũ Hành Bội để triệu hồi linh thú';
    /* ★ v2.01: chữ chạy một dòng; không viết lại khi nội dung không đổi để chữ chạy không bị giật */
    if (info.textContent !== msg || !info._mqOk) { info.textContent = msg; if (typeof mqFit === 'function') mqFit(info); }
    return;
  }
  var el = ELEMENTS[c.element] || ELEMENTS.KIM;
  var e = typeof careGet === 'function' ? Math.round(careGet(c).energy) : 100;
  /* ★ v1.70: <Tên> <Thể lực> <trận pháp ngũ hành đã thành> */
  var html = '<b>' + c.name + '</b>'
    + ' <span class="pr-e' + (e < petEnergyCost(c) ? ' low' : '') + '">⚡' + e + '</span>'
    + ' ' + petRingTranHtml(c);
  var t = GS.currentTarget;
  if (t && typeof _state !== 'undefined' && (_state === 'scanning' || _state === 'detected')) {
    var adv = getAdvantageLabel(c.element, t.element);
    var rate = getRate(c.element, t.element, t.level, c.level, 1, c);
    html += '<br><span style="color:' + adv.color + '">' + adv.text + ' ' + adv.bonus + '</span> · Tỉ lệ tối đa ~' + Math.round(rate * 100) + '%';
  }
  info.innerHTML = html;
}

function petRingAnimate() {
  if (RING.raf) return;
  var step = function() {
    var d = RING.target - RING.pos;
    if (Math.abs(d) < 0.004) {
      RING.pos = RING.target;
      RING.raf = null;
      petRingLayout();
      var n = (GS.squad || []).length;
      if (n) {
        var sel = ((Math.round(RING.target) % n) + n) % n;
        if (sel !== GS.squadSel) {
          GS.squadSel = sel; saveState();
          if (typeof SFX !== 'undefined') SFX.play('screen');
        }
        RING.pos = RING.target = sel;
      }
      petRingInfo();
      return;
    }
    RING.pos += d * 0.22;
    petRingLayout();
    RING.raf = requestAnimationFrame(step);
  };
  RING.raf = requestAnimationFrame(step);
}

function petRingGoto(i) {
  var n = (GS.squad || []).length;
  if (!n) return;
  /* Đi đường ngắn nhất quanh vòng */
  RING.target = RING.pos + petRingWrap(i - RING.pos, n);
  petRingAnimate();
}

/* Ra trận: chỉ khi vòng lưỡng nghi đã khóa yêu thú */
function petRingFire() {
  var sp = typeof squadSelected === 'function' ? squadSelected() : null;
  if (sp && typeof careFrozenBlock === 'function' && careFrozenBlock(sp)) return;
  var btn = document.getElementById('capture-btn');
  if (!btn || btn.classList.contains('disabled')) {
    showToast(GS.currentTarget ? 'Đưa yêu thú vào vòng lưỡng nghi ☯ rồi chạm thú ở đỉnh vòng để ra trận!' : 'Chạm gương bát quái ☯ để dò yêu trước đã!', 2600);
    return;
  }
  doCapture();
}

/* Thú ở đỉnh vòng sáng lên khi đã khóa được yêu thú */
function petRingWatchArm() {
  var btn = document.getElementById('capture-btn'), ring = document.getElementById('pet-ring');
  if (!btn || !ring || typeof MutationObserver === 'undefined') return;
  var sync = function() { ring.classList.toggle('armed', !btn.classList.contains('disabled')); };
  new MutationObserver(sync).observe(btn, {attributes: true, attributeFilter: ['class']});
  sync();
}

function petRingInitDrag() {
  var ring = document.getElementById('pet-ring');
  if (!ring || ring._dragReady) return;
  ring._dragReady = true;
  ring.addEventListener('pointerdown', function(e) {
    if (e.target.closest('#capture-btn, .hud-logout')) return;
    RING.drag = {x: e.clientX, pos: RING.pos, moved: 0, id: e.pointerId};
    if (RING.raf) { cancelAnimationFrame(RING.raf); RING.raf = null; }
    try { ring.setPointerCapture(e.pointerId); } catch (er) {}
  });
  ring.addEventListener('pointermove', function(e) {
    if (!RING.drag || e.pointerId !== RING.drag.id) return;
    var dx = e.clientX - RING.drag.x;
    RING.drag.moved = Math.max(RING.drag.moved, Math.abs(dx));
    /* Vuốt sang phải → vòng quay theo chiều kim đồng hồ (thú bên trái vào giữa) */
    RING.pos = RING.drag.pos - dx / 46;
    petRingLayout();
  });
  var end = function(e) {
    if (!RING.drag || e.pointerId !== RING.drag.id) return;
    var d = RING.drag; RING.drag = null;
    if (d.moved < 6) {
      var slot = e.target.closest && e.target.closest('.pr-slot');
      if (!slot) {
        var hit = document.elementFromPoint(e.clientX, e.clientY);
        slot = hit && hit.closest ? hit.closest('.pr-slot') : null;
      }
      if (slot) {
        var si = parseInt(slot.getAttribute('data-i'), 10);
        /* ★ v1.67: chạm thú đang ở đỉnh vòng = ra trận (thay quả cầu 🎯) */
        if (si === GS.squadSel && Math.abs(RING.pos - Math.round(RING.pos)) < 0.05) { petRingFire(); return; }
        petRingGoto(si); return;
      }
    }
    RING.target = Math.round(RING.pos);
    petRingAnimate();
  };
  ring.addEventListener('pointerup', end);
  ring.addEventListener('pointercancel', end);
}

/* Hiệu ứng thú lao lên bắt yêu */
function petRingLaunch() {
  var sel = document.querySelector('#pr-slots .pr-slot.sel .pr-ava');
  if (!sel) return;
  var r = sel.getBoundingClientRect();
  var fly = document.createElement('div');
  fly.className = 'pr-fly';
  fly.innerHTML = sel.innerHTML;
  fly.style.left = r.left + 'px';
  fly.style.top = r.top + 'px';
  document.body.appendChild(fly);
  var dy = window.innerHeight / 2 - (r.top + r.height / 2), dx = window.innerWidth / 2 - (r.left + r.width / 2);
  requestAnimationFrame(function() {
    fly.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(1.8)';
    fly.style.opacity = '0';
  });
  setTimeout(function() { fly.remove(); }, 650);
}

/* Kiểm tra thú có ra trận được không; trả về lời nhắc nếu không */
function squadCannotFight(c) {
  if (!c) return (GS.collection || []).length ? 'Linh thú trận pháp trống! Vào 🐾 Linh Thú để nạp linh thú.' : 'Chưa có linh thú! Vào 🐾 Linh Thú ghép Ngũ Hành Bội để triệu hồi linh thú.';
  if (typeof careTrainMod === 'function' && careTrainMod(c).block) return '❄️ ' + c.name + ' đang đóng băng. Dùng ⚡ Tầm Sét phá băng rồi mới ra trận được!';
  if (typeof careGet === 'function' && careGet(c).energy < petEnergyCost(c)) return '😴 ' + c.name + ' mệt rồi (⚡ dưới ' + petEnergyCost(c) + '). Xoay vòng chọn thú khác!';
  return '';
}

function petRingInit() {
  petRingWatchArm();
  petRingInitDrag();
  petRingRender(true);
  /* Thể lực hồi theo thời gian → làm mới thanh mỗi 20 giây */
  if (!RING.timer) RING.timer = setInterval(function() {
    var ar = document.getElementById('screen-ar');
    if (ar && ar.classList.contains('active') && !RING.drag && !RING.raf) { petRingLayout(); petRingInfo(); }
  }, 20000);
}
