/* ================================================================
   zone.js — ★ v2.0 (đợt 1): Khu vực & Yêu thú siêu cấp
   - Khi đang dò yêu, game nối vào "khu vực" ~1km của mình trên máy chủ.
     Chỉ gửi MÃ Ô bản đồ (làm tròn 0,01°), không gửi toạ độ.
   - Thấy số Thiên sư đang dò yêu quanh đây.
   - Đủ người, máy chủ thả Yêu thú siêu cấp → báo live cho mọi người trong khu vực,
     bấm "Vào bí cảnh" để ghi danh (trận Ngũ Tinh mở ở đợt 2).
   ================================================================ */
var ZONE = {ws: null, cell: '', n: 0, min: 5, boss: null, me: false, tries: 0, timer: 0, tick: 0, seenBoss: ''};
function zoneCell(lat, lng) { return 'c' + Math.floor(lat / 0.01) + '_' + Math.floor(lng / 0.01); }
function zoneActive() {
  var ar = document.getElementById('screen-ar');
  return !!(GS.user && GS.user.id && ar && ar.classList.contains('active') && typeof playerLat !== 'undefined' && playerLat && playerLng);
}
function zoneTopLv() { return (GS.collection || []).reduce(function(m, c) { return Math.max(m, c.level || 1); }, 0); }
function zoneClose() {
  if (ZONE.ws) { var w = ZONE.ws; ZONE.ws = null; try { w.close(); } catch (e) {} }
  ZONE.cell = ''; ZONE.n = 0; ZONE.boss = null; ZONE.me = false;
  zoneRender();
}
function zoneOpen(cell) {
  zoneClose();
  ZONE.cell = cell;
  var ws = new WebSocket(ARENA_API.replace(/^http/, 'ws') + '/api/zone/' + cell);
  ZONE.ws = ws;
  ws.onopen = async function() {
    ZONE.tries = 0;
    var tok = typeof arenaToken === 'function' ? await arenaToken() : null;
    if (!tok && location.port === '8787') tok = 'dev:' + GS.user.id;   /* thử ở máy (wrangler dev) */
    ws.send(JSON.stringify({t: 'hello', token: tok, name: (typeof getAccountName === 'function' ? getAccountName() : GS.user.name) || 'Thiên sư', lv: zoneTopLv()}));
  };
  ws.onclose = function() { if (ZONE.ws === ws) { ZONE.ws = null; ZONE.cell = ''; ZONE.tries++; } };
  ws.onmessage = function(ev) {
    var m; try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.t === 'zone') { ZONE.n = m.n; ZONE.min = m.min; ZONE.boss = m.boss; ZONE.me = m.me; if (m.boss) ZONE.boss.recv = Date.now(); zoneRender(); }
    else if (m.t === 'boss') { ZONE.boss = m.boss; ZONE.boss.recv = Date.now(); ZONE.me = false; zoneAlert(); zoneRender(); }
    else if (m.t === 'bossgone') {
      ZONE.boss = null; ZONE.me = false; zoneRender();
      showToast(m.why === 'timeout' ? '🌫️ ' + m.name + ' đã rời khu vực vì không đủ Thiên sư.' : '🌫️ ' + m.name + ' đã rời đi.', 4000);
    }
    else if (m.t === 'err') showToast('⚠️ ' + m.msg, 3000);
  };
}
/* Mỗi 20 giây: vào/đổi/rời khu vực theo vị trí, báo còn đang dò yêu */
function zoneTick() {
  if (!zoneActive()) { if (ZONE.ws || ZONE.cell) zoneClose(); return; }
  var cell = zoneCell(playerLat, playerLng);
  if (cell !== ZONE.cell || !ZONE.ws) {
    /* mất kết nối nhiều lần thì thưa dần (tối đa 2 phút/lần) */
    if (Date.now() >= (ZONE.next || 0)) { ZONE.next = Date.now() + Math.min(120000, ZONE.tries * 20000); zoneOpen(cell); }
    return;
  }
  if (ZONE.ws.readyState === 1) ZONE.ws.send(JSON.stringify({t: 'ping'}));
}
setInterval(zoneTick, 20000);
document.addEventListener('visibilitychange', function() { if (document.visibilityState === 'visible') setTimeout(zoneTick, 800); });

function zoneLeft() { var b = ZONE.boss; return b ? Math.max(0, b.left - (Date.now() - (b.recv || Date.now()))) : 0; }
function zoneFmt(ms) { var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

/* ---------- Hiện trong màn dò yêu ---------- */
function zoneRender() {
  var row = document.getElementById('as-zone');
  if (row) {
    row.style.display = ZONE.ws ? '' : 'none';
    row.innerHTML = '<span class="as-icon">👥</span><span class="as-label">Quanh đây:</span><span class="as-val">' + ZONE.n + ' Thiên sư</span>';
  }
  var bar = document.getElementById('zone-boss');
  var b = ZONE.boss;
  if (!b) { if (bar) bar.remove(); clearInterval(ZONE.tick); ZONE.tick = 0; return; }
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'zone-boss';
    document.body.appendChild(bar);
  }
  bar.className = 'zb-' + b.el;
  bar.innerHTML = '<div class="zb-ico">' + b.icon + '</div><div class="zb-main">'
    + '<div class="zb-title">⚠️ Yêu thú siêu cấp xuất hiện!</div>'
    + '<div class="zb-name">' + b.name + ' · Lv.' + b.lv + '</div>'
    + '<div class="zb-sub">⏱ <b id="zb-left">' + zoneFmt(zoneLeft()) + '</b> · 🔯 ' + b.inside + '/' + b.need + ' Thiên sư trong bí cảnh</div></div>'
    + (ZONE.me
      ? '<button class="zb-btn in" onclick="zoneLeave()">✔ Đã vào<br><small>Rời</small></button>'
      : '<button class="zb-btn" onclick="zoneJoin()">⚔️ Vào<br>bí cảnh</button>');
  if (!ZONE.tick) ZONE.tick = setInterval(function() { var e = document.getElementById('zb-left'); if (e) e.textContent = zoneFmt(zoneLeft()); }, 1000);
}
function zoneAlert() {
  var b = ZONE.boss; if (!b || ZONE.seenBoss === b.id) return;
  ZONE.seenBoss = b.id;
  if (typeof SFX !== 'undefined') { SFX.play('spawn'); setTimeout(function() { SFX.play('growl'); }, 350); }
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]); } catch (e) {}
  showToast('⚠️ ' + b.icon + ' ' + b.name + ' (Lv.' + b.lv + ') xuất hiện gần bạn! Cần 5 Thiên sư cùng 5 hệ linh thú để hạ.', 6000);
}
function zoneJoin() {
  if (!ZONE.ws || !ZONE.boss) return;
  ZONE.ws.send(JSON.stringify({t: 'join', id: ZONE.boss.id}));
  showToast('🔯 Đã vào bí cảnh. Chờ đủ 5 Thiên sư — trận Ngũ Tinh sẽ mở ở bản cập nhật tới.', 4500);
}
function zoneLeave() { if (ZONE.ws) ZONE.ws.send(JSON.stringify({t: 'leave'})); }
