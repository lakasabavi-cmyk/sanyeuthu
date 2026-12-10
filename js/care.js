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
  calm:     {icon:'🙂', name:'Bình thường', hint:'Chăm thêm để linh thú vui vẻ.'}
};

/* Tốc độ giảm mỗi giờ (no từ đầy xuống 0 khoảng 1 ngày) */
var CARE_RATE = {full:4, water:5, joy:2.5, energyRegen:12};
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
  var h = Math.max(0, (now - (s.t || now)) / 3600000);
  if (h > 0) {
    var thirstRate = c.element === 'HOA' ? CARE_RATE.water * 1.3 : c.element === 'THUY' ? CARE_RATE.water * 0.7 : CARE_RATE.water;
    s.full = careClamp(s.full - CARE_RATE.full * h);
    s.water = careClamp(s.water - thirstRate * h);
    var lonely = (s.full < 30 || s.water < 30) ? 2 : 1;
    s.joy = careClamp(s.joy - CARE_RATE.joy * lonely * h);
    s.energy = careClamp(s.energy + CARE_RATE.energyRegen * h);
    s.t = now;
  }
  return s;
}

function careMood(c) {
  if (!c || !c.id) return '';
  var s = careGet(c);
  if (s.full <= 0 && s.water <= 0) return 'hibernate';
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
  if (mood === 'hibernate') return {block:true, rate:0, bonus:0, text:'Đang ngủ đông'};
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
  if (k1) got.push(k1);
  if (Math.random() < 0.35) got.push(careRandomKey());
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
  var s = careGet(c);
  var hour = Math.floor(Date.now() / 3600000);
  if (s.petHour !== hour) { s.petHour = hour; s.pets = 0; }
  if (careMood(c) === 'hibernate') { if (!silent) showToast(c.name + ' đang ngủ đông…'); return; }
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
  var s = careGet(c);
  var mood = careMood(c);
  if (mood === 'hibernate') { showToast(c.name + ' đang ngủ đông…'); return; }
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
