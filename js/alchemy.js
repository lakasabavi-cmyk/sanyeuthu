/* ============================================================
   alchemy.js — Đan dược + Tu Luyện Yêu Thú
   ★ v1.62: bỏ luyện đan — đan dược rơi ngẫu nhiên khi thu phục yêu thú
   ★ v1.67: tu luyện hiến thú đã bỏ — thay bằng trận pháp 64 quẻ (tranphap.js)
   ★ v1.31: Animation ngồi thiền tu luyện
   ★ Notification: "Tu luyện thành công nhận được yêu thú cấp X"
   ★ Notification: "Tu luyện thất bại, mất vật phẩm"
   ============================================================ */

/* ================================================================
   ★★★ PILL DATABASE ★★★
   ================================================================ */
var PILL_DB = [
  {tier:1,  name:'Nhất Phẩm Đan', icon:'💊', color:'#9e9e9e', desc:'Đan dược hạ phẩm'},
  {tier:2,  name:'Nhị Phẩm Đan', icon:'💊', color:'#8bc34a', desc:'Đan dược trung hạ'},
  {tier:3,  name:'Tam Phẩm Đan', icon:'💊', color:'#03a9f4', desc:'Đan dược trung phẩm'},
  {tier:4,  name:'Tứ Phẩm Đan', icon:'💊', color:'#3f51b5', desc:'Đan dược trung thượng'},
  {tier:5,  name:'Ngũ Phẩm Đan', icon:'🔮', color:'#9c27b0', desc:'Đan dược thượng phẩm'},
  {tier:6,  name:'Lục Phẩm Đan', icon:'🔮', color:'#e91e63', desc:'Đan dược tinh phẩm'},
  {tier:7,  name:'Thất Phẩm Đan', icon:'🔮', color:'#f44336', desc:'Đan dược cực phẩm'},
  {tier:8,  name:'Bát Phẩm Đan', icon:'💎', color:'#ff5722', desc:'Đan dược tuyệt phẩm'},
  {tier:9,  name:'Cửu Phẩm Đan', icon:'💎', color:'#ffc107', desc:'Đan dược vô thượng'},
  {tier:10, name:'Tiên Đan',     icon:'✨', color:'#ffd700', desc:'Tiên gia đan dược — siêu hiếm'},
  {tier:11, name:'Đế Đan',       icon:'👑', color:'#ff1744', desc:'Đế gia đan dược — vô địch'}
];

function getPillInfo(tier) {
  return PILL_DB[Math.max(1, Math.min(11, tier)) - 1] || PILL_DB[0];
}

/* ================================================================
   ★★★ TIER SYSTEM ★★★
   ================================================================ */
function getCreatureTier(creature) {
  return Math.min(11, Math.max(1, Math.ceil((creature.level || 1) / 10)));
}

/* Phẩm đan rơi ra theo tier + độ hiếm của yêu thú vừa thu phục */
function pillTierFor(creature) {
  var base = getCreatureTier(creature);
  var bonus = creature.rarity === 'legendary' ? 2 : creature.rarity === 'rare' ? 1 : 0;
  var rand = Math.floor(Math.random() * 3) - 1;
  return Math.max(1, Math.min(11, base + bonus + rand));
}

/* ================================================================
   ★★★ PILL INVENTORY ★★★
   ================================================================ */
function getPillCount(tier) {
  return (GS.pills && GS.pills[tier]) || 0;
}

function addPill(tier, count) {
  if (!GS.pills) GS.pills = {};
  GS.pills[tier] = (GS.pills[tier] || 0) + (count || 1);
  saveState();
}

function removePill(tier, count) {
  if (!GS.pills || !GS.pills[tier] || GS.pills[tier] < (count || 1)) return false;
  GS.pills[tier] -= (count || 1);
  if (GS.pills[tier] <= 0) delete GS.pills[tier];
  saveState();
  return true;
}

/* ================================================================
   ★★★ ĐAN DƯỢC RƠI KHI THU PHỤC ★★★
   Thường 35% · Hiếm 55% · Huyền thoại 100%
   ================================================================ */
var PILL_DROP_RATE = {common:0.35, rare:0.55, legendary:1};

function pillDropOnCapture(creature) {
  if (!creature || Math.random() >= (PILL_DROP_RATE[creature.rarity] || PILL_DROP_RATE.common)) return '';
  var tier = pillTierFor(creature), pill = getPillInfo(tier);
  addPill(tier, 1);
  return '<br><span style="color:' + pill.color + ';font-size:12px">Rơi ra: ' + pill.icon + ' ' + pill.name + '</span>';
}

/* ================================================================
   ★★★ NGỒI THIỀN — Meditation Animation ★★★
   Yêu thú khoanh chân chắp tay + khói bốc lên đầu
   ================================================================ */
function showMeditationAnimation(creature, callback) {
  var old = document.getElementById('med-overlay');
  if (old) old.remove();

  /* Colors from element */
  var colors;
  if (typeof getCreatureColors === 'function') {
    colors = getCreatureColors(creature.element, creature.rarity);
  } else {
    colors = {body:'#7c4dff', bodyLight:'#b388ff', bodyDark:'#4a148c', belly:'#e1bee7', feet:'#4a148c', blush:'#FFB6C1'};
  }

  var overlay = document.createElement('div');
  overlay.className = 'med-overlay active';
  overlay.id = 'med-overlay';

  overlay.innerHTML = '<div class="med-box">'
    + '<svg class="med-svg" viewBox="0 0 200 220" width="160" height="176">'

    /* Glow aura */
    + '<defs><radialGradient id="medGlow" cx="50%" cy="50%" r="50%">'
    +   '<stop offset="0%" stop-color="' + colors.glow + '" stop-opacity="0.35"/>'
    +   '<stop offset="100%" stop-color="' + colors.glow + '" stop-opacity="0"/>'
    + '</radialGradient></defs>'
    + '<circle cx="100" cy="115" r="80" fill="url(#medGlow)" class="med-aura"/>'

    /* Shadow */
    + '<ellipse cx="100" cy="188" rx="45" ry="8" fill="rgba(0,0,0,0.2)"/>'

    /* Crossed legs */
    + '<g class="med-legs">'
    +   '<ellipse cx="82" cy="168" rx="26" ry="13" fill="' + colors.body + '" stroke="' + colors.bodyDark + '" stroke-width="1.5"/>'
    +   '<ellipse cx="118" cy="168" rx="26" ry="13" fill="' + colors.body + '" stroke="' + colors.bodyDark + '" stroke-width="1.5"/>'
    +   '<ellipse cx="82" cy="166" rx="18" ry="8" fill="' + colors.bodyLight + '" opacity="0.4"/>'
    +   '<ellipse cx="118" cy="166" rx="18" ry="8" fill="' + colors.bodyLight + '" opacity="0.4"/>'
    + '</g>'

    /* Body */
    + '<g class="med-body">'
    +   '<ellipse cx="100" cy="138" rx="24" ry="30" fill="' + colors.body + '" stroke="' + colors.bodyDark + '" stroke-width="1.5"/>'
    +   '<ellipse cx="100" cy="144" rx="15" ry="20" fill="' + colors.belly + '" opacity="0.45"/>'
    + '</g>'

    /* Arms — prayer position */
    + '<g class="med-arms">'
    +   '<path d="M80,132 Q85,150 98,152" fill="none" stroke="' + colors.bodyDark + '" stroke-width="3.5" stroke-linecap="round"/>'
    +   '<path d="M120,132 Q115,150 102,152" fill="none" stroke="' + colors.bodyDark + '" stroke-width="3.5" stroke-linecap="round"/>'
    +   '<ellipse cx="100" cy="150" rx="9" ry="7" fill="' + colors.bodyLight + '" stroke="' + colors.bodyDark + '" stroke-width="1"/>'
    + '</g>'

    /* Head */
    + '<g class="med-head">'
    +   '<circle cx="100" cy="82" r="32" fill="' + colors.body + '" stroke="' + colors.bodyDark + '" stroke-width="1.5"/>'

    /* Closed eyes (meditation) */
    +   '<path d="M85,86 Q89,82 93,86" fill="none" stroke="#333" stroke-width="2.2" stroke-linecap="round"/>'
    +   '<path d="M107,86 Q111,82 115,86" fill="none" stroke="#333" stroke-width="2.2" stroke-linecap="round"/>'

    /* Peaceful smile */
    +   '<path d="M94,98 Q100,103 106,98" fill="none" stroke="#333" stroke-width="1.8" stroke-linecap="round"/>'

    /* Blush */
    +   '<ellipse cx="80" cy="91" rx="6" ry="3.5" fill="' + colors.blush + '" opacity="0.55"/>'
    +   '<ellipse cx="120" cy="91" rx="6" ry="3.5" fill="' + colors.blush + '" opacity="0.55"/>'

    /* Third eye dot (meditation symbol) */
    +   '<circle cx="100" cy="72" r="3" fill="' + colors.glow + '" opacity="0.6" class="med-third-eye"/>'
    + '</g>'

    /* ★ SMOKE — khói bốc lên ★ */
    + '<g class="med-smoke-group">'
    +   '<path class="med-smoke ms1" d="M90,48 Q87,36 92,26 Q95,18 90,10" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="3.5" stroke-linecap="round"/>'
    +   '<path class="med-smoke ms2" d="M100,44 Q103,32 98,22 Q96,14 100,5" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="3" stroke-linecap="round"/>'
    +   '<path class="med-smoke ms3" d="M110,48 Q113,36 108,26 Q105,18 110,8" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2.5" stroke-linecap="round"/>'
    +   '<path class="med-smoke ms4" d="M84,52 Q80,42 85,32" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="2" stroke-linecap="round"/>'
    +   '<path class="med-smoke ms5" d="M116,52 Q120,42 115,32" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="2" stroke-linecap="round"/>'
    + '</g>'

    /* Floating energy dots */
    + '<circle class="med-dot md1" cx="75" cy="60" r="3" fill="' + colors.glow + '" opacity="0.5"/>'
    + '<circle class="med-dot md2" cx="125" cy="55" r="2.5" fill="' + colors.glow + '" opacity="0.4"/>'
    + '<circle class="med-dot md3" cx="80" cy="40" r="2" fill="' + colors.glow + '" opacity="0.3"/>'
    + '<circle class="med-dot md4" cx="120" cy="38" r="2.5" fill="' + colors.glow + '" opacity="0.35"/>'

    + '</svg>'
    + '<div class="med-text">🧘 Đang tu luyện...</div>'
    + '<div class="med-sub">Yêu thú đang hấp thu linh khí</div>'
    + '</div>';

  document.body.appendChild(overlay);

  setTimeout(function() {
    overlay.classList.remove('active');
    setTimeout(function() {
      overlay.remove();
      if (callback) callback();
    }, 500);
  }, 4500);
}

/* ================================================================
   ★★★ PILL INVENTORY DISPLAY ★★★
   ================================================================ */
function renderPillInventory() {
  if (!GS.pills || !Object.keys(GS.pills).length) {
    return '<div class="pill-inv"><div class="pill-inv-title">💊 Đan Dược</div><div class="pill-empty">Chưa có đan dược. Thu phục yêu thú để có cơ hội nhận!</div></div>';
  }
  var html = '<div class="pill-inv"><div class="pill-inv-title">💊 Đan Dược</div><div class="pill-grid">';
  for (var t in GS.pills) {
    if (GS.pills[t] <= 0) continue;
    var p = getPillInfo(parseInt(t));
    html += '<div class="pill-item" style="border-color:' + p.color + '">'
      + '<div class="pill-icon">' + p.icon + '</div>'
      + '<div class="pill-name" style="color:' + p.color + '">' + p.name + '</div>'
      + '<div class="pill-count">x' + GS.pills[t] + '</div></div>';
  }
  html += '</div></div>';
  return html;
}

function updatePillBag() {
  var total = 0;
  for (var t in (GS.pills || {})) total += GS.pills[t] > 0 ? GS.pills[t] : 0;
  var cnt = document.getElementById('pill-count');
  if (cnt) cnt.textContent = total + ' viên';
  var wrap = document.getElementById('pill-bag-wrap');
  if (wrap) wrap.innerHTML = renderPillInventory();
}
