/* ============================================================
   care.js — Chăm sóc linh thú: No, Khát, Vui, Thể lực
   ★ v1.59: Giai đoạn 1 — nhu cầu, cảm xúc, cho ăn/uống/vuốt ve/chơi ★
   ============================================================ */

/* Mỗi hành có 1 món ăn + 1 thức uống. Linh thú thích món có hành SINH ra hành của nó,
   và nhè ra món có hành KHẮC nó. */
var CARE_ITEMS = {
  NGAN_HANH:  {name:'Ngân Hạnh',     icon:'🌰', el:'KIM',  type:'food'},
  LOI_DAO:    {name:'Lôi Đào',       icon:'🍑', el:'MOC',  type:'food'},
  THUY_NHO:   {name:'Thủy Tinh Nho', icon:'🍇', el:'THUY', type:'food'},
  HOA_TAO:    {name:'Hỏa Táo',       icon:'🍎', el:'HOA',  type:'food'},
  LINH_COC:   {name:'Linh Cốc',      icon:'🌾', el:'THO',  type:'food'},
  LINH_NHU:   {name:'Linh Nhũ',      icon:'🥛', el:'KIM',  type:'drink'},
  LINH_TRA:   {name:'Linh Trà',      icon:'🍵', el:'MOC',  type:'drink'},
  LINH_TUYEN: {name:'Linh Tuyền',    icon:'💧', el:'THUY', type:'drink'},
  HONG_LUU:   {name:'Hồng Lựu Thủy', icon:'🧃', el:'HOA',  type:'drink'},
  THACH_MAT:  {name:'Thạch Mật',     icon:'🍯', el:'THO',  type:'drink'}
};

var CARE_MOODS = {
  hibernate:{icon:'💤', name:'Ngủ đông', hint:'Đói khát quá lâu nên ngủ trong ngọc bội. Cho ăn hoặc uống để đánh thức.'},
  sleepy:   {icon:'😪', name:'Mệt mỏi', hint:'Hết thể lực, cần nghỉ ngơi một lúc.'},
  hungry:   {icon:'🍚', name:'Đói bụng', hint:'Cho linh thú ăn nhé!'},
  thirsty:  {icon:'💧', name:'Khát nước', hint:'Cho linh thú uống nhé!'},
  sad:      {icon:'😢', name:'Buồn bã', hint:'Vuốt ve hoặc chơi đùa cùng linh thú.'},
  happy:    {icon:'😊', name:'Vui vẻ', hint:'Tu luyện thành công được cộng thêm chỉ số.'},
  calm:     {icon:'🙂', name:'Bình thường', hint:'Chăm thêm để linh thú vui vẻ.'},
  frozen:   {icon:'❄️', name:'Đóng băng', hint:'Đói, khát, buồn đều cạn nên bị đóng băng. Dùng ⚡ Tầm Sét để phá băng trước khi hết giờ!'}
};

/* ★ v1.98: No, Khát, Vui đều về 0 → linh thú bị ĐÓNG BĂNG. Phải dùng ⚡ Tầm Sét để phá băng.
   Sau 120 giờ không phá băng, linh thú tan biến vĩnh viễn. */
var FREEZE_MS = 120 * 3600000;
function careFrozen(c) { return !!(c && c.care && c.care.frozen); }
function careFrozenLeft(c) { return careFrozen(c) ? Math.max(0, c.care.frozen + FREEZE_MS - Date.now()) : 0; }
function careFmtLeft(ms) {
  var m = Math.ceil(ms / 60000), h = Math.floor(m / 60);
  return h + 'g ' + ('0' + (m % 60)).slice(-2) + 'p';
}

/* ★ v1.99: Tốc độ giảm mỗi giờ — bỏ chơi khoảng 3 ngày (72 giờ) thì No, Khát, Vui mới cạn về 0.
   No/Khát: 100/72 ≈ 1,39 mỗi giờ (Hỏa khát nhanh hơn 10%, Thủy chậm hơn 10%).
   Vui: 1,07 mỗi giờ, nhân đôi khi đói/khát dưới 30 → vẫn cạn quanh mốc 72 giờ. */
var CARE_RATE = {full:1.39, water:1.39, joy:1.07, energyRegen:12};
var CARE_PET_LIMIT = 5;   /* số lần vuốt ve có tác dụng mỗi giờ */

function careClamp(v) { return Math.max(0, Math.min(100, v)); }

/* Áp dụng thời gian đã trôi qua, trả về c.care */
function careGet(c) {
  var now = Date.now();
  if (!c.care) {
    c.care = {full:75, water:75, joy:65, energy:100, t:now, petHour:0, pets:0};
    return c.care;
  }
  var s = c.care;
  if (s.frozen) { s.full = 0; s.water = 0; s.joy = 0; s.t = now; return s; }
  var h = Math.max(0, (now - (s.t || now)) / 3600000);
  if (h > 0) {
    var thirstRate = c.element === 'HOA' ? CARE_RATE.water * 1.1 : c.element === 'THUY' ? CARE_RATE.water * 0.9 : CARE_RATE.water;
    var t0 = s.t || now, f0 = s.full, w0 = s.water, j0 = s.joy;
    s.full = careClamp(s.full - CARE_RATE.full * h);
    s.water = careClamp(s.water - thirstRate * h);
    var lonely = (s.full < 30 || s.water < 30) ? 2 : 1;
    s.joy = careClamp(s.joy - CARE_RATE.joy * lonely * h);
    s.energy = careClamp(s.energy + CARE_RATE.energyRegen * h);
    s.t = now;
    if (s.full <= 0 && s.water <= 0 && s.joy <= 0) {
      /* Ước thời điểm cả ba cùng cạn (lúc offline lâu thì đồng hồ đã chạy từ trước) */
      var zf = f0 / CARE_RATE.full, zw = w0 / thirstRate, zj = j0 / (CARE_RATE.joy * 2);
      /* Tài khoản cũ: đồng hồ 120 giờ tính sớm nhất từ lúc có tính năng này */
      if (!GS.frzSince) GS.frzSince = now;
      s.frozen = Math.min(now, Math.max(GS.frzSince, t0 + Math.max(zf, zw, zj) * 3600000));
    }
  }
  return s;
}

function careMood(c) {
  if (!c || !c.id) return '';
  var s = careGet(c);
  if (s.frozen) return 'frozen';
  /* ★ v1.99: bỏ trạng thái ngủ đông — chỉ khi cả No, Khát, Vui cùng về 0 mới đóng băng */
  if (s.energy < 20) return 'sleepy';
  if (s.full < 30) return 'hungry';
  if (s.water < 30) return 'thirsty';
  if (s.joy < 30) return 'sad';
  if (s.joy >= 70 && s.full >= 50 && s.water >= 50 && s.energy >= 40) return 'happy';
  return 'calm';
}

/* Ảnh hưởng của tâm trạng tới tu luyện */
function careTrainMod(c) {
  var mood = careMood(c);
  if (mood === 'frozen') return {block:true, rate:0, bonus:0, text:'Đang đóng băng'};
  if (mood === 'happy') return {block:false, rate:0, bonus:1, text:'😊 Vui vẻ: +1 chỉ số khi thành công'};
  if (mood === 'hungry' || mood === 'thirsty' || mood === 'sad' || mood === 'sleepy') {
    return {block:false, rate:-15, bonus:0, text:CARE_MOODS[mood].icon + ' ' + CARE_MOODS[mood].name + ': -15% tỷ lệ'};
  }
  return {block:false, rate:0, bonus:0, text:''};
}

function careItemCount(key) { return (GS.food && GS.food[key]) || 0; }
function careAddItem(key, n) {
  if (!GS.food) GS.food = {};
  GS.food[key] = (GS.food[key] || 0) + (n || 1);
}

/* Quan hệ khẩu vị: 'love' (hành sinh), 'like' (cùng hành), 'hate' (hành khắc), '' */
function careTaste(c, item) {
  if (SINH[item.el] === c.element) return 'love';
  if (item.el === c.element) return 'like';
  if (KHAC[item.el] === c.element) return 'hate';
  return '';
}

/* ===== Vật phẩm rơi ra ===== */
function careRandomKey(filter) {
  var keys = Object.keys(CARE_ITEMS).filter(function(k) { return !filter || filter(CARE_ITEMS[k]); });
  return keys[Math.floor(Math.random() * keys.length)];
}

/* Khi bắt thành công: 1 món cùng hành yêu thú + 35% thêm 1 món ngẫu nhiên. Trả về HTML mô tả. */
function careDropOnCapture(creature) {
  var got = [];
  var k1 = careRandomKey(function(it) { return it.el === creature.element; });
  /* ★ v1.99: nhân hệ số vận động (giờ vàng, cuối tuần, công viên) */
  for (var a = typeof boostRoll === 'function' ? boostRoll(1) : 1; k1 && a > 0; a--) got.push(k1);
  for (var b = (typeof boostRoll === 'function' ? boostRoll(0.35) : (Math.random() < 0.35 ? 1 : 0)); b > 0; b--) got.push(careRandomKey());
  got.forEach(function(k) { careAddItem(k, 1); if (typeof lootFxPush === 'function') lootFxPush(CARE_ITEMS[k].icon, '#ffd27a'); });
  if (!got.length) return '';
  return '<br><span style="color:#ffd27a;font-size:12px">Rơi ra: ' + got.map(function(k) {
    return CARE_ITEMS[k].icon + ' ' + CARE_ITEMS[k].name;
  }).join(', ') + '</span>';
}

/* Quà mỗi ngày */
function careDailyGift() {
  careAddItem('LINH_COC', 2);
  careAddItem('LINH_TUYEN', 2);
  careAddItem(careRandomKey(), 1);
}

/* ===== Đóng băng: chặn chăm sóc, phá băng, tan biến ===== */
function careFrozenBlock(c, silent) {
  if (!careFrozen(c)) return false;
  if (!silent) showToast('❄️ ' + c.name + ' đang bị đóng băng — dùng ⚡ Tầm Sét để phá băng (còn ' + careFmtLeft(careFrozenLeft(c)) + ').', 3200);
  return true;
}
function tamSetCount() { return GS.tamSet || 0; }
var TAMSET_DROP = 0.03;   /* 3% mỗi lần phong ấn */
function tamSetDropOnCapture() {
  var n = (typeof boostRoll === 'function' ? boostRoll(TAMSET_DROP) : (Math.random() < TAMSET_DROP ? 1 : 0));
  if (n <= 0) return '';
  GS.tamSet = tamSetCount() + n;
  if (typeof lootFxPush === 'function') lootFxPush('⚡', '#fff176');
  return '<br><span style="color:#fff176;font-size:12px">Hiếm! Rơi ra: ⚡ Tầm Sét (phá băng linh thú)</span>';
}
function careThaw(idx) {
  var c = careFind(idx);
  if (!c || !careFrozen(c)) return;
  if (tamSetCount() <= 0) { showToast('Cần 1 ⚡ Tầm Sét để phá băng. Tầm Sét rơi hiếm (3%) khi phong ấn yêu thú.', 3200); return; }
  if (!confirm('Dùng 1 ⚡ Tầm Sét để phá băng cho ' + c.name + '?')) return;
  GS.tamSet = tamSetCount() - 1;
  var s = c.care;
  s.frozen = 0; s.full = 40; s.water = 40; s.joy = 30; s.t = Date.now();
  saveState();
  if (typeof SFX !== 'undefined') SFX.play('upgrade');
  if (typeof celebrate === 'function') celebrate('⚡ ' + c.name + ' đã được phá băng!', {sub: 'Nhớ cho ăn uống và chơi cùng nhé', shots: 5});
  else showToast('⚡ ' + c.name + ' đã được phá băng!', 3000);
  careRefresh(idx);
  if (document.getElementById('coll-detail') && typeof showCreatureDetail === 'function') showCreatureDetail(idx);
  if (typeof updateCollection === 'function' && document.getElementById('screen-collection').classList.contains('active')) updateCollection();
  if (typeof holoRender === 'function') holoRender();
}
/* Hết 120 giờ: linh thú tan biến vĩnh viễn */
function careFreezeSweep() {
  if (!GS.collection || !GS.collection.length) return;
  var gone = [];
  for (var i = GS.collection.length - 1; i >= 0; i--) {
    var c = GS.collection[i];
    careGet(c);
    if (careFrozen(c) && careFrozenLeft(c) <= 0) { gone.push(c.name); GS.collection.splice(i, 1); }
  }
  if (!gone.length) return;
  if (typeof squadEnsure === 'function') squadEnsure();
  saveState();
  if (typeof showToast === 'function') showToast('💔 ' + gone.join(', ') + ' bị đóng băng quá 120 giờ và đã tan biến vĩnh viễn…', 6000);
  if (typeof updateCollection === 'function' && document.getElementById('screen-collection').classList.contains('active')) updateCollection();
  if (typeof petRingRender === 'function') petRingRender(true);
}
/* Cập nhật đồng hồ đếm ngược trên thẻ linh thú */
function careFreezeTick() {
  document.querySelectorAll('[data-frz]').forEach(function(el) {
    var c = GS.collection && GS.collection[Number(el.getAttribute('data-frz'))];
    if (!c || !careFrozen(c)) return;
    var left = careFrozenLeft(c);
    var bar = el.querySelector('i'), txt = el.querySelector('span');
    if (bar) bar.style.width = (left / FREEZE_MS * 100).toFixed(1) + '%';
    if (txt) txt.textContent = '❄️ ' + careFmtLeft(left);
  });
}

/* ===== Hành động ===== */
function careFind(idx) { return GS.collection && GS.collection[idx]; }

function careReact(icon, big) {
  var root = document.getElementById('pet-play') ? '#pet-play' : '#coll-detail';
  var stage = document.querySelector(root + ' .creature-3d-stage');
  var host = document.querySelector(root + (root === '#pet-play' ? ' .pp-art' : ' .coll-detail-art'));
  if (stage && typeof creature3DInstances !== 'undefined') {
    var inst = creature3DInstances.get(stage);
    if (inst && big) (inst.poke || inst.onTap)();
  }
  if (host && icon) {
    var f = document.createElement('div');
    f.className = 'care-float';
    f.textContent = icon;
    f.style.left = (35 + Math.random() * 30) + '%';
    host.appendChild(f);
    setTimeout(function() { f.remove(); }, 1300);
  }
}

function careUse(idx, key) {
  var c = careFind(idx), item = CARE_ITEMS[key];
  if (!c || !item) return;
  if (careFrozenBlock(c)) return;
  if (careItemCount(key) <= 0) { showToast('Hết ' + item.name + '!'); return; }
  var s = careGet(c);
  var stat = item.type === 'food' ? 'full' : 'water';
  var taste = careTaste(c, item);
  if (taste === 'hate') {
    s.joy = careClamp(s.joy - 5);
    careReact('😖', false);
    showToast(c.name + ' nhè ' + item.name + ' ra! (' + ELEMENTS[item.el].name + ' khắc ' + ELEMENTS[c.element].name + ')');
    careRefresh(idx);
    return;
  }
  if (s[stat] >= 95) {
    showToast(c.name + (stat === 'full' ? ' no căng rồi!' : ' uống đủ rồi!'));
    return;
  }
  GS.food[key]--;
  if (GS.food[key] <= 0) delete GS.food[key];
  s[stat] = careClamp(s[stat] + (item.type === 'food' ? 35 : 40));
  var joy = taste === 'love' ? 15 : taste === 'like' ? 8 : 4;
  s.joy = careClamp(s.joy + joy);
  careReact(taste === 'love' ? '💖' : item.icon, true);
  if (taste === 'love') showToast('💖 ' + c.name + ' rất thích ' + item.name + '!', 2000);
  careRefresh(idx);
}

function carePet(idx, silent) {
  var c = careFind(idx);
  if (!c) return;
  if (careFrozenBlock(c, silent)) return;
  var s = careGet(c);
  var hour = Math.floor(Date.now() / 3600000);
  if (s.petHour !== hour) { s.petHour = hour; s.pets = 0; }
  if (s.pets >= CARE_PET_LIMIT) {
    if (!silent) showToast(c.name + ' được vuốt ve đủ rồi, lát nữa nhé~');
    careReact('😌', false);
    return;
  }
  s.pets++;
  s.joy = careClamp(s.joy + 4);
  careReact('💗', !silent);
  careRefresh(idx);
}

function carePlay(idx) {
  var c = careFind(idx);
  if (!c) return;
  if (careFrozenBlock(c)) return;
  var s = careGet(c);
  var mood = careMood(c);
  if (s.energy < 20) { showToast(c.name + ' mệt rồi, để nó nghỉ chút nhé.'); return; }
  if (s.full < 15 || s.water < 15) { showToast(c.name + ' đói khát quá, không muốn chơi.'); return; }
  s.energy = careClamp(s.energy - 20);
  s.full = careClamp(s.full - 6);
  s.water = careClamp(s.water - 8);
  s.joy = careClamp(s.joy + 18);
  careReact('🎵', true);
  careRefresh(idx);
}

/* ===== Giao diện ===== */
function careBar(icon, label, v, color) {
  var low = v < 30 ? ' low' : '';
  return '<div class="care-bar' + low + '"><span class="care-bar-icon">' + icon + '</span>'
    + '<span class="care-bar-label">' + label + '</span>'
    + '<span class="care-bar-track"><span class="care-bar-fill" style="width:' + Math.round(v) + '%;background:' + color + '"></span></span>'
    + '<span class="care-bar-val">' + Math.round(v) + '</span></div>';
}

function careRenderPanelInner(idx) {
  var c = careFind(idx);
  if (!c) return '';
  var s = careGet(c), mood = careMood(c), md = CARE_MOODS[mood];
  if (careFrozen(c)) {
    var left = careFrozenLeft(c);
    return '<div class="care-frozen"><div class="cf-ico">❄️</div><b>' + c.name + ' đang bị đóng băng</b>'
      + '<small>Đói, khát, buồn đều cạn. Còn <span>' + careFmtLeft(left) + '</span> để phá băng — hết giờ linh thú sẽ tan biến vĩnh viễn.</small>'
      + '<div class="cf-bar"><i style="width:' + (left / FREEZE_MS * 100).toFixed(1) + '%"></i></div>'
      + '<button class="cf-btn' + (tamSetCount() ? '' : ' off') + '" onclick="careThaw(' + idx + ')">⚡ Phá băng <small>Tầm Sét ×' + tamSetCount() + '</small></button></div>';
  }
  var html = '<div class="care-mood"><span class="care-mood-icon">' + md.icon + '</span>'
    + '<span class="care-mood-text"><strong>' + md.name + '</strong><small>' + md.hint + '</small></span></div>';
  html += '<div class="care-bars">'
    + careBar('🍚', 'No', s.full, '#ffb74d')
    + careBar('💧', 'Khát', s.water, '#4fc3f7')
    + careBar('💗', 'Vui', s.joy, '#f48fb1')
    + careBar('⚡', 'Thể lực', s.energy, '#aed581')
    + '</div>';
  html += '<div class="care-actions">'
    + '<button class="care-btn" onclick="careTogglePicker(' + idx + ',\'food\')">🍚 Cho ăn</button>'
    + '<button class="care-btn" onclick="careTogglePicker(' + idx + ',\'drink\')">💧 Cho uống</button>'
    + '<button class="care-btn" onclick="carePet(' + idx + ')">🤲 Vuốt ve</button>'
    + '<button class="care-btn" onclick="carePlay(' + idx + ')">🎾 Chơi đùa</button>'
    + '</div><div class="care-picker" id="care-picker"></div>';
  return html;
}

function careRenderPanel(idx) {
  return '<div class="care-panel" id="care-panel" data-idx="' + idx + '">' + careRenderPanelInner(idx) + '</div>';
}

var _carePickerType = '';
function careTogglePicker(idx, type) {
  var box = document.getElementById('care-picker');
  if (!box) return;
  if (_carePickerType === type && box.innerHTML) { box.innerHTML = ''; _carePickerType = ''; return; }
  _carePickerType = type;
  careRenderPicker(idx);
}

function careRenderPicker(idx) {
  var box = document.getElementById('care-picker'), c = careFind(idx);
  if (!box || !c || !_carePickerType) return;
  var tasteLabel = {love:'<em class="t-love">💖 Thích</em>', like:'<em class="t-like">Hợp</em>', hate:'<em class="t-hate">😖 Ghét</em>', '':''};
  var html = '';
  Object.keys(CARE_ITEMS).forEach(function(k) {
    var it = CARE_ITEMS[k];
    if (it.type !== _carePickerType) return;
    var n = careItemCount(k);
    html += '<button class="care-item' + (n ? '' : ' empty') + '" onclick="careUse(' + idx + ',\'' + k + '\')">'
      + '<span class="ci-icon">' + it.icon + '</span><span class="ci-name">' + it.name + '</span>'
      + '<span class="ci-count">x' + n + '</span>' + tasteLabel[careTaste(c, it)] + '</button>';
  });
  box.innerHTML = '<div class="care-items">' + html + '</div>';
}

function careRefresh(idx) {
  if (typeof petPlayRefresh === 'function') petPlayRefresh();
  if (typeof petPlayPickerRender === 'function') petPlayPickerRender();
  var c = careFind(idx);
  if (c) careGet(c);
  saveState();
  var panel = document.getElementById('care-panel');
  if (panel) {
    var keepType = _carePickerType;
    panel.innerHTML = careRenderPanelInner(idx);
    _carePickerType = keepType;
    careRenderPicker(idx);
  }
  var stage = document.querySelector('#coll-detail .creature-3d-stage');
  if (stage && c) stage.setAttribute('data-mood', careMood(c));
}

/* Chạm vào mô hình trong bảng chi tiết = vuốt ve */
document.addEventListener('pointerdown', function(e) {
  var stage = e.target.closest && e.target.closest('#coll-detail .creature-3d-stage');
  var panel = document.getElementById('care-panel');
  if (!stage || !panel) return;
  carePet(Number(panel.getAttribute('data-idx')), true);
}, true);

/* ★ v1.98: nhắc chăm sóc — No / Khát / Vui dưới 10% thì hiện thông báo,
   chạm vào thông báo mở màn chơi toàn màn hình. Mỗi linh thú nhắc tối đa 15 phút/lần. */
var CARE_ALERT = {seen: {}, LOW: 10, GAP: 15 * 60000};
function careNeeds(c) {
  var s = careGet(c), n = [];
  if (s.full < CARE_ALERT.LOW) n.push('đói');
  if (s.water < CARE_ALERT.LOW) n.push('khát nước');
  if (s.joy < CARE_ALERT.LOW) n.push('buồn');
  return n;
}
function careAlertCheck() {
  if (GS.user && GS.collection) { careFreezeSweep(); careFreezeTick(); }
  if (!GS.user || !GS.collection || !GS.collection.length || document.hidden) return;
  if (document.getElementById('care-alert') || document.getElementById('pet-play')) return;
  if (document.querySelector('#splash, .splash, #story, #tour, #jade-fx, #pn-modal')) return;
  var now = Date.now();
  for (var i = 0; i < GS.collection.length; i++) {
    var c = GS.collection[i];
    if (typeof careFrozen === 'function' && careFrozen(c)) continue;
    var needs = careNeeds(c);
    if (!needs.length) continue;
    var key = (typeof petUid === 'function' ? petUid(c) : i) + ':' + needs.join(',');
    if (CARE_ALERT.seen[key] && now - CARE_ALERT.seen[key] < CARE_ALERT.GAP) continue;
    CARE_ALERT.seen[key] = now;
    careAlertShow(i, needs);
    return;
  }
}
function careAlertShow(idx, needs) {
  var c = GS.collection[idx];
  var s = careGet(c);
  var feed = s.full < CARE_ALERT.LOW ? 'food' : s.water < CARE_ALERT.LOW ? 'drink' : '';
  var icon = needs[0] === 'đói' ? '🍚' : needs[0] === 'khát nước' ? '💧' : '😢';
  var txt = needs.length > 1 ? needs.slice(0, -1).join(', ') + ' và ' + needs[needs.length - 1] : needs[0];
  var b = document.createElement('button');
  b.id = 'care-alert';
  b.className = 'care-alert';
  b.innerHTML = '<i>' + icon + '</i><span><b>' + c.name + ' đang ' + txt + '!</b><small>Hãy vào chăm sóc — chạm để chăm ngay</small></span><em>›</em>';
  b.onclick = function() { b.remove(); petPlayOpen(idx, {feed: feed}); };
  document.body.appendChild(b);
  if (typeof SFX !== 'undefined') SFX.play('chime', 3);
  setTimeout(function() { if (b.isConnected) { b.classList.add('out'); setTimeout(function() { b.remove(); }, 400); } }, 9000);
}
setTimeout(function() { careAlertCheck(); setInterval(careAlertCheck, 20000); }, 6000);

/* Cập nhật tâm trạng định kỳ khi đang mở bảng chi tiết */
setInterval(function() {
  var panel = document.getElementById('care-panel');
  if (!panel || document.hidden) return;
  var idx = Number(panel.getAttribute('data-idx'));
  var c = careFind(idx);
  if (!c) return;
  var stage = document.querySelector('#coll-detail .creature-3d-stage');
  if (stage) stage.setAttribute('data-mood', careMood(c));
}, 30000);
