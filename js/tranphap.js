/* ============================================================
   tranphap.js — Ngũ Hành Trận Pháp 64 quẻ
   ★ v1.67 — thay cho tu luyện hiến thú
   - Yêu thú là quẻ đơn thoát khỏi La Kinh. Phục yêu → thu 1 Quẻ ấn
     (quẻ đơn ứng với hệ yêu thú; huyền thoại rơi 2).
   - Mỗi linh thú có 1 quẻ bản mệnh (hạ quái) theo hệ của nó.
   - Chọn thượng quái → hạ + thượng thành 1 trong 64 quẻ = 1 trận pháp.
     Mỗi linh thú có 8 trận pháp.
   - Mỗi trận pháp 6 hào. Thắp 1 hào: 1 Quẻ ấn thượng quái + 1 đan dược
     (phẩm ≥ tier linh thú). Mỗi hào +1 cấp, +1 mọi chỉ số.
     Đủ 6 hào → thành trận: +2 cấp và hiệu quả theo ngũ hành:
       thượng sinh hạ  → Dưỡng trận: −2 Thể lực mỗi lần ra trận
       hạ sinh thượng  → Tụ trận: +5% cơ hội rơi mảnh ngọc
       cùng hệ         → Hợp trận: +5% tỉ lệ khi khắc chế yêu thú
       thượng khắc hạ  → Công trận: +4% tỉ lệ bắt, +2 Thể lực mỗi lần
       hạ khắc thượng  → Thủ trận: bị khắc chỉ còn −5%
       thuần quẻ       → Tuyệt trận: +8% tỉ lệ bắt; phải thành đủ 7 trận kia
   - Gom đủ 64 quẻ (trên nhiều linh thú) → mở dần Thiên Cơ La Kinh.
   ============================================================ */

/* Quẻ đơn: vạch ghi từ dưới lên (1 = dương, 0 = âm) */
var TRIGRAMS = {
  QIAN: {name: 'Càn',  sym: '☰', nat: 'Thiên', el: 'KIM',  lines: '111'},
  DUI:  {name: 'Đoài', sym: '☱', nat: 'Trạch', el: 'KIM',  lines: '110'},
  LI:   {name: 'Ly',   sym: '☲', nat: 'Hỏa',   el: 'HOA',  lines: '101'},
  ZHEN: {name: 'Chấn', sym: '☳', nat: 'Lôi',   el: 'MOC',  lines: '100'},
  XUN:  {name: 'Tốn',  sym: '☴', nat: 'Phong', el: 'MOC',  lines: '011'},
  KAN:  {name: 'Khảm', sym: '☵', nat: 'Thủy',  el: 'THUY', lines: '010'},
  GEN:  {name: 'Cấn',  sym: '☶', nat: 'Sơn',   el: 'THO',  lines: '001'},
  KUN:  {name: 'Khôn', sym: '☷', nat: 'Địa',   el: 'THO',  lines: '000'}
};
var TRIGRAM_KEYS = ['QIAN', 'DUI', 'LI', 'ZHEN', 'XUN', 'KAN', 'GEN', 'KUN'];

/* 64 quẻ: HEX64[thượng][i] với i theo thứ tự TRIGRAM_KEYS của hạ quái → [số Văn Vương, tên] */
var HEX64 = {
  QIAN: [[1,'Thuần Càn'],[10,'Thiên Trạch Lý'],[13,'Thiên Hỏa Đồng Nhân'],[25,'Thiên Lôi Vô Vọng'],[44,'Thiên Phong Cấu'],[6,'Thiên Thủy Tụng'],[33,'Thiên Sơn Độn'],[12,'Thiên Địa Bĩ']],
  DUI:  [[43,'Trạch Thiên Quải'],[58,'Thuần Đoài'],[49,'Trạch Hỏa Cách'],[17,'Trạch Lôi Tùy'],[28,'Trạch Phong Đại Quá'],[47,'Trạch Thủy Khốn'],[31,'Trạch Sơn Hàm'],[45,'Trạch Địa Tụy']],
  LI:   [[14,'Hỏa Thiên Đại Hữu'],[38,'Hỏa Trạch Khuê'],[30,'Thuần Ly'],[21,'Hỏa Lôi Phệ Hạp'],[50,'Hỏa Phong Đỉnh'],[64,'Hỏa Thủy Vị Tế'],[56,'Hỏa Sơn Lữ'],[35,'Hỏa Địa Tấn']],
  ZHEN: [[34,'Lôi Thiên Đại Tráng'],[54,'Lôi Trạch Quy Muội'],[55,'Lôi Hỏa Phong'],[51,'Thuần Chấn'],[32,'Lôi Phong Hằng'],[40,'Lôi Thủy Giải'],[62,'Lôi Sơn Tiểu Quá'],[16,'Lôi Địa Dự']],
  XUN:  [[9,'Phong Thiên Tiểu Súc'],[61,'Phong Trạch Trung Phu'],[37,'Phong Hỏa Gia Nhân'],[42,'Phong Lôi Ích'],[57,'Thuần Tốn'],[59,'Phong Thủy Hoán'],[53,'Phong Sơn Tiệm'],[20,'Phong Địa Quan']],
  KAN:  [[5,'Thủy Thiên Nhu'],[60,'Thủy Trạch Tiết'],[63,'Thủy Hỏa Ký Tế'],[3,'Thủy Lôi Truân'],[48,'Thủy Phong Tỉnh'],[29,'Thuần Khảm'],[39,'Thủy Sơn Kiển'],[8,'Thủy Địa Tỷ']],
  GEN:  [[26,'Sơn Thiên Đại Súc'],[41,'Sơn Trạch Tổn'],[22,'Sơn Hỏa Bí'],[27,'Sơn Lôi Di'],[18,'Sơn Phong Cổ'],[4,'Sơn Thủy Mông'],[52,'Thuần Cấn'],[23,'Sơn Địa Bác']],
  KUN:  [[11,'Địa Thiên Thái'],[19,'Địa Trạch Lâm'],[36,'Địa Hỏa Minh Di'],[24,'Địa Lôi Phục'],[46,'Địa Phong Thăng'],[7,'Địa Thủy Sư'],[15,'Địa Sơn Khiêm'],[2,'Thuần Khôn']]
};

var TP_KINDS = {
  duong: {name: 'Dưỡng trận', icon: '🌱', color: '#81c784', desc: '−2 Thể lực mỗi lần ra trận'},
  tu:    {name: 'Tụ trận',    icon: '🪬', color: '#4dd0e1', desc: '+5% cơ hội rơi mảnh ngọc'},
  hop:   {name: 'Hợp trận',   icon: '🤝', color: '#ffd54f', desc: '+5% tỉ lệ bắt khi khắc chế yêu thú'},
  cong:  {name: 'Công trận',  icon: '⚔️', color: '#ff8a65', desc: '+4% tỉ lệ bắt, tốn thêm ⚡2 Thể lực'},
  thu:   {name: 'Thủ trận',   icon: '🛡️', color: '#90caf9', desc: 'Khi bị khắc chỉ còn −5% thay vì −10%'},
  tuyet: {name: 'Tuyệt trận', icon: '✨', color: '#e1bee7', desc: '+8% tỉ lệ bắt mọi yêu thú'}
};

var TP = {idx: -1, upper: null};

function hexOf(upper, lower) {
  var h = HEX64[upper][TRIGRAM_KEYS.indexOf(lower)];
  return {num: h[0], name: h[1], lines: TRIGRAMS[lower].lines + TRIGRAMS[upper].lines};
}

function tpKind(upper, lower) {
  if (upper === lower) return 'tuyet';
  var u = TRIGRAMS[upper].el, l = TRIGRAMS[lower].el;
  if (u === l) return 'hop';
  if (SINH[u] === l) return 'duong';
  if (SINH[l] === u) return 'tu';
  if (KHAC[u] === l) return 'cong';
  return 'thu';
}

function trigramOfElement(el) {
  var ks = TRIGRAM_KEYS.filter(function(k) { return TRIGRAMS[k].el === el; });
  return ks[Math.floor(Math.random() * ks.length)] || 'QIAN';
}

/* Quẻ bản mệnh của linh thú (gán một lần rồi giữ) */
function petLowerTrigram(c) {
  if (!c.que || !TRIGRAMS[c.que]) c.que = trigramOfElement(c.element);
  return c.que;
}

function tpHao(c, upper) { return (c.tp && c.tp[upper]) || 0; }
function tpFormed(c, upper) { return tpHao(c, upper) >= 6; }

/* Tuyệt trận (thuần quẻ) cần 7 trận còn lại đã thành */
function tpLocked(c, upper) {
  var lower = petLowerTrigram(c);
  if (upper !== lower) return false;
  return TRIGRAM_KEYS.some(function(k) { return k !== lower && !tpFormed(c, k); });
}

/* Tổng hiệu quả các trận đã thành của 1 linh thú */
function tpEffects(c) {
  var fx = {energy: 0, jade: 0, hop: 0, rate: 0, thu: 0};
  if (!c || !c.tp) return fx;
  var lower = petLowerTrigram(c);
  TRIGRAM_KEYS.forEach(function(k) {
    if (!tpFormed(c, k)) return;
    var kind = tpKind(k, lower);
    if (kind === 'duong') fx.energy -= 2;
    else if (kind === 'tu') fx.jade += 0.05;
    else if (kind === 'hop') fx.hop += 0.05;
    else if (kind === 'cong') { fx.rate += 0.04; fx.energy += 2; }
    else if (kind === 'thu') fx.thu += 0.05;
    else if (kind === 'tuyet') fx.rate += 0.08;
  });
  return fx;
}

/* Cộng hiệu quả trận pháp vào tỉ lệ bắt */
function tpRateBonus(c, creatureEl) {
  var fx = tpEffects(c), b = fx.rate;
  if (c && KHAC[c.element] === creatureEl) b += fx.hop;
  if (c && KHAC[creatureEl] === c.element) b += Math.min(0.10, fx.thu);
  return b;
}

/* Thể lực mỗi lần ra trận (tối thiểu 5) */
function petEnergyCost(c) {
  return Math.max(5, SQUAD_ENERGY_COST + tpEffects(c).energy);
}

/* ---------- Quẻ ấn ---------- */
function sealCount(k) { return (GS.seals && GS.seals[k]) || 0; }
function sealAdd(k, n) {
  if (!GS.seals) GS.seals = {};
  GS.seals[k] = (GS.seals[k] || 0) + n;
}
function sealTotal() { return TRIGRAM_KEYS.reduce(function(n, k) { return n + sealCount(k); }, 0); }

/* Phục yêu: thu Quẻ ấn của yêu thú. Trả về HTML mô tả. */
function sealDropOnCapture(creature) {
  if (!creature) return '';
  var k = creature.que && TRIGRAMS[creature.que] ? creature.que : trigramOfElement(creature.element);
  var n = creature.rarity === 'legendary' ? 2 : 1;
  if (typeof boostRoll === 'function') n = Math.max(1, boostRoll(n));   /* ★ v1.99: hệ số vận động */
  sealAdd(k, n);
  for (var f = 0; f < n; f++) if (typeof lootFxPush === 'function') lootFxPush(TRIGRAMS[k].sym, '#e1c8ff');
  var t = TRIGRAMS[k];
  return '<br><span style="color:#e1c8ff;font-size:12px">Thu quẻ: ' + t.sym + ' Quẻ ấn ' + t.name + (n > 1 ? ' ×' + n : '') + '</span>';
}

/* ★ v1.74: Yêu Đan dùng để thắp hào — phẩm tối thiểu theo cấp linh thú:
   Lv.1–20 Phàm · 21–40 Linh · 41–60 Huyền · 61–80 Địa · 81+ Thiên */
function tpNeedQ(c) { return Math.max(1, Math.min(5, Math.ceil((c.level || 1) / 20))); }
function tpPillFor(c) { return lootLowest('dan', tpNeedQ(c)); }

/* Số quẻ khác nhau đã thành trên mọi linh thú — tiến độ Thiên Cơ La Kinh */
function laKinhProgress() {
  var seen = {};
  (GS.collection || []).forEach(function(c) {
    if (!c.tp) return;
    var lower = petLowerTrigram(c);
    TRIGRAM_KEYS.forEach(function(k) { if (tpFormed(c, k)) seen[hexOf(k, lower).num] = 1; });
  });
  return Object.keys(seen).length;
}

/* ---------- Vẽ quẻ 6 hào ---------- */
function tpHexHtml(lines, lit, cls) {
  var h = '<div class="tp-hex ' + (cls || '') + '">';
  for (var i = 5; i >= 0; i--) {
    h += '<i class="' + (lines[i] === '1' ? 'yang' : 'yin') + (i < lit ? ' lit' : '') + '"><b></b><b></b></i>';
  }
  return h + '</div>';
}

/* ---------- Bảng Trận Pháp ---------- */
function openTranPhap(idx) {
  var c = GS.collection[idx];
  if (!c) return;
  TP.idx = idx;
  var lower = petLowerTrigram(c);
  if (!TP.upper || tpFormed(c, TP.upper) && TP.upper !== lower) {
    TP.upper = TRIGRAM_KEYS.filter(function(k) { return !tpFormed(c, k) && !tpLocked(c, k); })[0] || lower;
  }
  saveState();
  var ov = document.getElementById('tp-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'tp-overlay';
    ov.className = 'tp-overlay';
    ov.onclick = function(e) { if (e.target === ov) closeTranPhap(); };
    document.body.appendChild(ov);
  }
  ov.innerHTML = '<div class="tp-box">' + tpInner(c) + '</div>';
}

function tpInner(c) {
  var lower = petLowerTrigram(c), lt = TRIGRAMS[lower], el = ELEMENTS[c.element];
  var formed = TRIGRAM_KEYS.filter(function(k) { return tpFormed(c, k); }).length;
  var h = '<button class="tp-x" onclick="closeTranPhap()">✕</button>'
    + '<div class="tp-title">☯ Trận Pháp · ' + c.name + '</div>'
    + '<div class="tp-sub">Bản mệnh <b>' + lt.sym + ' ' + lt.name + '</b> (' + lt.nat + ' · ' + el.icon + ' ' + el.name + ') · Lv.' + c.level
    + ' · Thành ' + formed + '/8 trận · La Kinh ' + laKinhProgress() + '/64</div>';

  /* Kho Quẻ ấn */
  h += '<div class="tp-seals">' + TRIGRAM_KEYS.map(function(k) {
    var t = TRIGRAMS[k];
    return '<span class="tp-seal' + (sealCount(k) ? '' : ' none') + '" style="--sc:' + ELEMENTS[t.el].color + '">' + t.sym + '<small>' + t.name + '</small><b>' + sealCount(k) + '</b></span>';
  }).join('') + '</div>';

  /* 8 trận pháp */
  h += '<div class="tp-grid">' + TRIGRAM_KEYS.map(function(k) {
    var hx = hexOf(k, lower), kind = TP_KINDS[tpKind(k, lower)], n = tpHao(c, k);
    var cls = 'tp-card' + (k === TP.upper ? ' sel' : '') + (n >= 6 ? ' done' : '') + (tpLocked(c, k) ? ' locked' : '');
    return '<button class="' + cls + '" style="--kc:' + kind.color + '" onclick="tpSelect(\'' + k + '\')">'
      + tpHexHtml(hx.lines, n, 'sm')
      + '<span class="tp-cn">' + hx.name.replace(/^(Thuần|Thiên|Trạch|Hỏa|Lôi|Phong|Thủy|Sơn|Địa) (Thiên|Trạch|Hỏa|Lôi|Phong|Thủy|Sơn|Địa) /, '') + '</span>'
      + '<span class="tp-ck">' + kind.icon + ' ' + (n >= 6 ? 'Đã thành' : tpLocked(c, k) ? '🔒' : n + '/6') + '</span>'
      + '</button>';
  }).join('') + '</div>';

  /* Chi tiết trận đang chọn */
  var up = TP.upper, ut = TRIGRAMS[up], hx = hexOf(up, lower), kind = TP_KINDS[tpKind(up, lower)], n = tpHao(c, up);
  h += '<div class="tp-detail">'
    + tpHexHtml(hx.lines, n, 'lg')
    + '<div class="tp-dinfo">'
    + '<div class="tp-dname">Quẻ ' + hx.num + ' · ' + hx.name + '</div>'
    + '<div class="tp-dsub">' + ut.sym + ' ' + ut.name + ' (' + ut.nat + ') trên ' + lt.sym + ' ' + lt.name + ' (' + lt.nat + ')</div>'
    + '<div class="tp-kind" style="color:' + kind.color + '">' + kind.icon + ' ' + kind.name + ': ' + kind.desc + '</div>';
  if (n >= 6) {
    h += '<div class="tp-done">✅ Trận pháp đã thành</div>';
  } else if (tpLocked(c, up)) {
    h += '<div class="tp-note">🔒 Tuyệt trận: phải thành đủ 7 trận pháp còn lại trước.</div>';
  } else {
    var pt = tpPillFor(c), need = tpNeedQ(c);
    var okSeal = sealCount(up) > 0;
    h += '<div class="tp-cost">Luyện công hào ' + (n + 1) + '/6: '
      + '<span class="' + (okSeal ? 'ok' : 'no') + '">' + ut.sym + ' 1 Quẻ ấn ' + ut.name + '</span> + '
      + '<span class="' + (pt ? 'ok' : 'no') + '">' + LOOT_TYPES.dan.icon + ' 1 ' + lootQName('dan', pt || need) + (pt ? '' : ' trở lên') + '</span></div>'
      + '<div class="tp-note">Mỗi hào +1 cấp, +1 mọi chỉ số, thêm <b>+' + (2 + ((typeof STAT_PILL_BONUS !== 'undefined' && STAT_PILL_BONUS[pt || need]) || 0)) + ' ' + (typeof STAT_INFO !== 'undefined' ? STAT_INFO[STAT_OF_EL[ut.el]].icon + ' ' + STAT_INFO[STAT_OF_EL[ut.el]].name : '') + '</b> (quẻ hệ ' + ELEMENTS[ut.el].name + '). Đủ 6 hào thành trận: thêm +2 cấp.</div>'
      + '<button class="tp-go" onclick="tpLightHao()"' + (okSeal && pt ? '' : ' disabled') + '>☯ Luyện công</button>';
    if (!okSeal) h += '<div class="tp-note">Phục yêu hệ ' + ELEMENTS[ut.el].name + ' để thu Quẻ ấn ' + ut.name + '.</div>';
  }
  h += '</div></div>';
  return h;
}

function tpSelect(k) {
  TP.upper = k;
  var c = GS.collection[TP.idx];
  var box = document.querySelector('#tp-overlay .tp-box');
  if (c && box) box.innerHTML = tpInner(c);
}

function closeTranPhap() {
  var ov = document.getElementById('tp-overlay');
  if (ov) ov.remove();
}

function tpLightHao() {
  var c = GS.collection[TP.idx], up = TP.upper;
  if (!c || !up) return;
  if (typeof careTrainMod === 'function' && careTrainMod(c).block) {
    showToast('❄️ ' + c.name + ' đang đóng băng. Dùng ⚡ Tầm Sét phá băng trước đã!', 3000);
    return;
  }
  var n = tpHao(c, up), pt = tpPillFor(c);
  if (n >= 6 || tpLocked(c, up) || sealCount(up) <= 0 || !pt) return;
  var mod = typeof careTrainMod === 'function' ? careTrainMod(c) : {bonus: 0};
  GS.seals[up]--;
  lootRemove('dan', pt);
  if (!c.tp) c.tp = {};
  c.tp[up] = n + 1;
  var formed = c.tp[up] >= 6;
  var gain = 1 + (formed ? 2 : 0);
  c.level = Math.min(100, (c.level || 1) + gain);
  /* ★ v1.98: +1 mọi chỉ số (+1 nữa khi Vui vẻ), +2 chỉ số của hệ quẻ, Yêu Đan phẩm cao cộng thêm vào chỉ số đó */
  var gains = {};
  if (typeof statsAdd === 'function') {
    var qk = STAT_OF_EL[TRIGRAMS[up].el];
    STAT_KEYS.forEach(function(k) { gains[k] = statsAdd(c, k, 1 + (mod.bonus || 0)); });
    gains[qk] += statsAdd(c, qk, 2 + (STAT_PILL_BONUS[pt] || 0));
  }
  TP.gains = gains;
  saveState();
  closeTranPhap();
  var hx = hexOf(up, petLowerTrigram(c));
  var go = function() { tpShowResult(c, hx, n + 1, formed); };
  if (typeof showMeditationAnimation === 'function') showMeditationAnimation(c, go, {hex: hx, lit: n + 1, upper: up}); else go();
}

function tpShowResult(c, hx, lit, formed) {
  var kind = TP_KINDS[tpKind(TP.upper, petLowerTrigram(c))];
  var ov = document.createElement('div');
  ov.id = 'tp-result';
  ov.className = 'tp-result' + (formed ? ' formed' : '');
  ov.innerHTML = '<div class="tp-rbox">'
    + tpHexHtml(hx.lines, lit, 'lg glow')
    + '<div class="tp-rt">' + (formed ? '✨ Thành trận ' + hx.name + '!' : hx.name + ' · Hào ' + lit + '/6') + '</div>'
    + '<div class="tp-rs">' + c.name + ' lên Lv.' + c.level + tpGainsHtml(TP.gains) + (formed ? '<br><span style="color:' + kind.color + '">' + kind.icon + ' ' + kind.name + ': ' + kind.desc + '</span>' : '') + '</div>'
    + '<button class="tp-go" onclick="tpCloseResult()">OK</button></div>';
  document.body.appendChild(ov);
  if (typeof SFX !== 'undefined') { SFX.play('upgrade'); if (formed) setTimeout(function() { SFX.play('gong'); }, 700); }
}

function tpGainsHtml(g) {
  if (!g || typeof STAT_INFO === 'undefined') return '';
  var a = STAT_KEYS.filter(function(k) { return g[k] > 0; }).map(function(k) { return STAT_INFO[k].icon + ' +' + g[k]; });
  return a.length ? '<div class="tp-gains">' + a.join(' &nbsp;') + '</div>' : '<div class="tp-gains dim">Chỉ số đã chạm trần</div>';
}

function tpCloseResult() {
  var r = document.getElementById('tp-result');
  if (r) r.remove();
  if (typeof updateCollection === 'function') updateCollection();
  if (typeof petRingRender === 'function') petRingRender(true);
  if (TP.idx >= 0 && GS.collection[TP.idx]) {
    if (typeof showCreatureDetail === 'function') showCreatureDetail(TP.idx);
    openTranPhap(TP.idx);
  }
}
