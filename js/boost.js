/* ================================================================
   boost.js — ★ v1.99: Vận động cùng Thiên Sư
   Hệ số nhân số yêu thú gặp được và tỷ lệ rơi vật phẩm:
   - Giờ vàng 5–7h sáng, 17–19h chiều: x2 (ngày thường)
   - Thứ 7, Chủ nhật: x2 giờ thường, x4 giờ vàng
   - Đang ở công viên / quảng trường (GPS tự nhận biết): nhân đôi tất cả
     → Thứ 7 lúc 17–19h ở công viên = x8
   - Ở công viên, quảng trường được bật 🤖 Tự bắt yêu: cứ 5 phút bắt 1 con,
     để máy trong túi mà vận động.
   ================================================================ */
function boostTime(d) {
  d = d || new Date();
  var h = d.getHours(), wk = d.getDay() === 0 || d.getDay() === 6;
  var gold = (h >= 5 && h < 7) || (h >= 17 && h < 19);
  return {gold: gold, weekend: wk, mult: (wk ? 2 : 1) * (gold ? 2 : 1)};
}
function boostMult() { return boostTime().mult * (PARK.in ? 2 : 1); }
/* Kỳ vọng số món nhân theo hệ số: p=0,35 x2 → 0,7 (70% được 1 món); p=1 x2 → chắc chắn 2 món */
function boostRoll(p) {
  var x = p * boostMult(), n = Math.floor(x);
  if (Math.random() < x - n) n++;
  return n;
}
function boostLabel() {
  var t = boostTime(), m = boostMult(), parts = [];
  if (t.gold) parts.push('Giờ vàng');
  if (t.weekend) parts.push('Cuối tuần');
  if (PARK.in) parts.push('🌳 ' + (PARK.name || 'Công viên'));
  return {m: m, text: parts.join(' · ')};
}

/* ---------- Nhận biết công viên / quảng trường bằng bản đồ mở (OpenStreetMap) ---------- */
var PARK = {in: false, name: '', lat: 0, lng: 0, at: 0, busy: false};
var PARK_Q = '[out:json][timeout:10];is_in({LAT},{LNG})->.a;('
  + 'area.a[leisure~"^(park|garden|recreation_ground|playground|pitch|sports_centre|track|stadium|fitness_station|common)$"];'
  + 'area.a[place=square];area.a[highway=pedestrian];area.a[landuse=recreation_ground];area.a[landuse=village_green];'
  + ');out tags 1;';
function parkDist(a, b, c, d) {
  var R = 6371000, x = (d - b) * Math.PI / 180 * Math.cos((a + c) / 2 * Math.PI / 180), y = (c - a) * Math.PI / 180;
  return Math.sqrt(x * x + y * y) * R;
}
function parkCheck(force) {
  var lat = typeof playerLat !== 'undefined' ? playerLat : 0, lng = typeof playerLng !== 'undefined' ? playerLng : 0;
  if (!lat || !lng || PARK.busy) return;
  var moved = parkDist(PARK.lat, PARK.lng, lat, lng);
  if (!force && PARK.at && moved < 60 && Date.now() - PARK.at < 10 * 60000) return;
  PARK.busy = true;
  var q = PARK_Q.replace('{LAT}', lat.toFixed(5)).replace('{LNG}', lng.toFixed(5));
  fetch('https://overpass-api.de/api/interpreter', {method: 'POST', body: 'data=' + encodeURIComponent(q),
    headers: {'Content-Type': 'application/x-www-form-urlencoded'}})
    .then(function(r) { return r.json(); })
    .then(function(j) {
      var el = (j.elements || [])[0], was = PARK.in;
      PARK.in = !!el; PARK.name = el && el.tags ? (el.tags.name || (el.tags.place === 'square' ? 'Quảng trường' : 'Công viên')) : '';
      PARK.lat = lat; PARK.lng = lng; PARK.at = Date.now();
      if (PARK.in && !was && typeof showToast === 'function') showToast('🌳 Bạn đang ở ' + PARK.name + '! Yêu thú và vật phẩm x' + boostMult() + '. Có thể bật 🤖 Tự bắt yêu.', 5000);
      boostRender();
    })
    .catch(function() {})
    .then(function() { PARK.busy = false; });
}

/* ---------- Hiện hệ số trong màn dò yêu ---------- */
function boostRender() {
  var row = document.getElementById('as-boost');
  if (row) {
    var b = boostLabel();
    row.innerHTML = '<span class="as-icon">⚡</span><span class="as-label">Hệ số:</span><span class="as-val' + (b.m > 1 ? ' boost-on' : '') + '">x' + b.m + '</span>'
      + (b.text ? '<div class="as-boost-sub">' + b.text + '</div>' : '<div class="as-boost-sub">Giờ vàng 5–7h, 17–19h</div>');
  }
  var ab = document.getElementById('as-auto');
  if (ab) ab.style.display = PARK.in ? '' : 'none';
}
setInterval(function() {
  var ar = document.getElementById('screen-ar');
  if (ar && ar.classList.contains('active')) { parkCheck(); boostRender(); }
}, 30000);

/* ---------- 🤖 Tự bắt yêu (chỉ ở công viên, quảng trường) ---------- */
var AUTO = {on: false, acc: 0, last: 0, n: 0, timer: 0, lock: null, log: []};
var AUTO_MS = 5 * 60000;
function autoStart() {
  if (!PARK.in) { showToast('🤖 Tự bắt yêu chỉ dùng được ở công viên, quảng trường.', 3000); return; }
  if (typeof squadSelected === 'function' && !squadSelected()) { showToast('Cần có linh thú trong trận pháp để tự bắt yêu.', 3000); return; }
  if (typeof gpsStart === 'function') gpsStart();
  AUTO.on = true; AUTO.acc = 0; AUTO.last = Date.now(); AUTO.n = 0; AUTO.log = [];
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function(l) { AUTO.lock = l; }).catch(function() {}); } catch (e) {}
  var ov = document.createElement('div');
  ov.id = 'auto-ov';
  document.body.appendChild(ov);
  AUTO.timer = setInterval(autoTick, 5000);
  autoRender();
}
function autoStop() {
  AUTO.on = false; clearInterval(AUTO.timer);
  try { if (AUTO.lock) AUTO.lock.release(); } catch (e) {}
  AUTO.lock = null;
  var ov = document.getElementById('auto-ov'); if (ov) ov.remove();
  if (AUTO.n) showToast('🤖 Tự bắt yêu xong: phong ấn ' + AUTO.n + ' yêu thú.', 3500);
  if (typeof updateHUD === 'function') updateHUD();
}
document.addEventListener('visibilitychange', function() {
  if (AUTO.on && document.visibilityState === 'visible' && navigator.wakeLock) navigator.wakeLock.request('screen').then(function(l) { AUTO.lock = l; }).catch(function() {});
});
function autoTick() {
  if (!AUTO.on) return;
  var now = Date.now(), dt = Math.min(15000, now - AUTO.last);   /* máy ngủ thì không tính giờ */
  AUTO.last = now;
  parkCheck();
  if (PARK.in && document.visibilityState === 'visible') AUTO.acc += dt;
  while (AUTO.acc >= AUTO_MS) { AUTO.acc -= AUTO_MS; autoCatchOne(); }
  autoRender();
}
function autoCatchOne() {
  var c = generateCreature(), pet = typeof squadSelected === 'function' ? squadSelected() : null;
  GS.caught++;
  GS.xp += CONFIG.XP_CAPTURE; GS.totalXp += CONFIG.XP_CAPTURE;
  if (typeof checkLevelUp === 'function') checkLevelUp();
  var d = (typeof careDropOnCapture === 'function' ? careDropOnCapture(c) : '')
    + (typeof lootOnCapture === 'function' ? lootOnCapture(c) : '')
    + (typeof jadeDropOnCapture === 'function' ? jadeDropOnCapture(c, pet) : '')
    + (typeof sealDropOnCapture === 'function' ? sealDropOnCapture(c) : '')
    + (typeof tamSetDropOnCapture === 'function' ? tamSetDropOnCapture(c) : '')
    + (typeof renameDropOnCapture === 'function' ? renameDropOnCapture(c) : '');
  if (typeof yeuPhoRecord === 'function') yeuPhoRecord(c);
  if (typeof LOOT_FX !== 'undefined') LOOT_FX.length = 0;
  AUTO.n++;
  AUTO.log.unshift('<div class="au-item">☯ ' + (c.emoji || '👹') + ' <b>' + c.name + '</b> Lv.' + c.level + d.replace(/<br>/g, ' ') + '</div>');
  AUTO.log = AUTO.log.slice(0, 6);
  if (typeof SFX !== 'undefined') SFX.play('success');
  try { if (navigator.vibrate) navigator.vibrate([80, 60, 80]); } catch (e) {}
  saveState();
}
function autoRender() {
  var ov = document.getElementById('auto-ov');
  if (!ov) return;
  var left = Math.max(0, AUTO_MS - AUTO.acc), m = Math.floor(left / 60000), s = Math.floor(left % 60000 / 1000);
  var b = boostLabel();
  ov.innerHTML = '<div class="au-box">'
    + '<div class="au-title">🤖 Tự bắt yêu</div>'
    + '<div class="au-place">' + (PARK.in ? '🌳 ' + (PARK.name || 'Công viên') + ' · x' + b.m : '⚠️ Đã ra khỏi công viên — tạm dừng') + '</div>'
    + '<div class="au-clock">' + m + ':' + ('0' + s).slice(-2) + '</div>'
    + '<div class="au-sub">nữa bắt con tiếp theo · đã phong ấn <b>' + AUTO.n + '</b> yêu thú</div>'
    + '<div class="au-tip">Cứ để màn hình sáng, cất máy vào túi và vận động nhé! Tắt màn hình thì đồng hồ tạm dừng.</div>'
    + '<div class="au-log">' + AUTO.log.join('') + '</div>'
    + '<button class="au-stop" onclick="autoStop()">⏹ Dừng tự bắt</button></div>';
}
