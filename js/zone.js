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
    var m; try { m = cleanIn(JSON.parse(ev.data)); } catch (e) { return; }
    if (m.t === 'zone') { ZONE.n = m.n; ZONE.min = m.min; ZONE.boss = m.boss; ZONE.me = m.me; if (m.boss) ZONE.boss.recv = Date.now(); zoneRender(); bcRender(); }
    else if (m.t === 'awake') {
      ZONE.boss = m.boss; ZONE.boss.recv = Date.now(); zoneRender();
      if (ZONE.me) { BC.open = true; bcRender(); }
      if (typeof bossIntro === 'function') bossIntro(m.boss, true);
      showToast('🔥 ' + m.boss.icon + ' ' + m.boss.name + ' thức tỉnh! Trận Ngũ Tinh đã đủ 5 hệ.', 5000);
    }
    else if (m.t === 'info') showToast('ℹ️ ' + m.msg, 3500);
    else if (m.t === 'boss') { ZONE.boss = m.boss; ZONE.boss.recv = Date.now(); ZONE.me = false; zoneAlert(); zoneRender(); }
    else if (m.t === 'bossgone') {
      ZONE.boss = null; ZONE.me = false; zoneRender(); bcHide();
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
  bar.innerHTML = '<div class="zb-ico">' + (typeof bossArt === 'function' ? bossArt(b, 64, b.awake) : typeof bossSvg === 'function' ? bossSvg(b.el, 64, b.awake) : b.icon) + '</div><div class="zb-main">'
    + '<div class="zb-title">⚠️ Yêu thú siêu cấp xuất hiện!</div>'
    + '<div class="zb-name">' + b.name + ' · Lv.' + b.lv + '</div>'
    + '<div class="zb-sub">⏱ <b id="zb-left">' + zoneFmt(zoneLeft()) + '</b> · 🔯 ' + bcFilled(b) + '/5 cánh sao · ' + b.inside + ' Thiên sư</div></div>'
    + (b.awake ? '<button class="zb-btn" onclick="bcOpen()">🔥 Boss<br>thức tỉnh</button>'
      : ZONE.me ? '<button class="zb-btn in" onclick="bcOpen()">🔯 Mở<br>bí cảnh</button>'
      : '<button class="zb-btn" onclick="bcOpen()">⚔️ Vào<br>bí cảnh</button>');
  if (!ZONE.tick) ZONE.tick = setInterval(function() { var e = document.getElementById('zb-left'); if (e) e.textContent = zoneFmt(zoneLeft()); }, 1000);
}
function zoneAlert() {
  var b = ZONE.boss; if (!b || ZONE.seenBoss === b.id) return;
  ZONE.seenBoss = b.id;
  if (typeof bossIntro === 'function') bossIntro(b, false);
  setTimeout(function() { showToast('⚠️ ' + b.icon + ' ' + b.name + ' (Lv.' + b.lv + ') xuất hiện gần bạn! Cần 5 Thiên sư cùng 5 hệ linh thú để hạ.', 6000); }, 3600);
}
function zoneLeave() { if (ZONE.ws) ZONE.ws.send(JSON.stringify({t: 'leave'})); }
function bcFilled(b) { var n = 0; for (var k in (b.slots || {})) if (b.slots[k]) n++; return n; }

/* ================================================================
   ★ Đợt 2: Bí cảnh — trận Ngũ Tinh
   5 cánh sao = 5 hệ (vòng tương sinh Mộc → Hỏa → Thổ → Kim → Thủy, đường sao là tương khắc).
   Mỗi cánh giữ 1 linh thú đúng hệ. Thiếu người thì 1 Thiên sư được giữ tạm cánh thứ 2;
   người mới đến được nhận lại cánh tạm. Đủ 5 cánh → boss thức tỉnh.
   ================================================================ */
var BC = {open: false, pick: ''};
var BC_ORDER = ['MOC', 'HOA', 'THO', 'KIM', 'THUY'];
function bcPt(i, r) { var a = (-90 + i * 72) * Math.PI / 180; return {x: 150 + r * Math.cos(a), y: 146 + r * Math.sin(a)}; }
function bcThumb(uid) {
  try { var m = JSON.parse(localStorage.getItem('yt_thumbs:' + GS.user.id) || '{}'); return m[uid] && m[uid].u || ''; } catch (e) { return ''; }
}
function bcOpen() {
  if (!ZONE.boss) return;
  BC.open = true; BC.pick = '';
  if (!ZONE.me && ZONE.ws) ZONE.ws.send(JSON.stringify({t: 'join', id: ZONE.boss.id}));
  if (typeof arenaSyncNow === 'function') arenaSyncNow(true);   /* linh thú phải có trong sổ trọng tài */
  if (typeof thumbsRefresh === 'function') setTimeout(function() { try { thumbsRefresh(); bcRender(); } catch (e) {} }, 50);
  bcRender();
}
function bcHide() { BC.open = false; var o = document.getElementById('bc-ov'); if (o) o.remove(); }
function bcQuit() {
  var b = ZONE.boss;
  if (b && b.awake) { bcHide(); return; }
  if (!confirm('Rời bí cảnh? Các cánh sao bạn đang giữ sẽ bỏ trống.')) return;
  zoneLeave(); bcHide();
}
function bcRender() {
  if (!BC.open) return;
  var b = ZONE.boss;
  if (!b) { bcHide(); return; }
  var ov = document.getElementById('bc-ov');
  if (!ov) { ov = document.createElement('div'); ov.id = 'bc-ov'; document.body.appendChild(ov); }
  var S = b.slots || {}, mine = 0, empty = [], h = '';
  BC_ORDER.forEach(function(el) { if (S[el] && S[el].you) mine++; if (!S[el]) empty.push(el); });
  /* vòng tương sinh + sao tương khắc */
  var ring = BC_ORDER.map(function(el, i) { return bcPt(i, 112); });
  h += '<polygon points="' + ring.map(function(p) { return p.x + ',' + p.y; }).join(' ') + '" fill="none" stroke="#ffd54f" stroke-opacity=".35" stroke-width="2"/>';
  h += '<polygon points="' + [0, 2, 4, 1, 3].map(function(i) { return ring[i].x + ',' + ring[i].y; }).join(' ') + '" fill="' + (b.awake ? 'rgba(255,82,82,.12)' : 'rgba(255,213,79,.05)') + '" stroke="' + (b.awake ? '#ff5252' : '#ffb74d') + '" stroke-opacity=".6" stroke-width="2"/>';
  h += '<circle cx="150" cy="150" r="50" fill="' + (b.awake ? 'rgba(255,60,60,.35)' : 'rgba(0,0,0,.45)') + '" class="' + (b.awake ? 'bc-wake' : '') + '"/>'
    + (typeof bossSvg === 'function'
      ? '<g transform="translate(106,104)" opacity="' + (b.awake ? 1 : .6) + '">' + (typeof bossPic === 'function' && b.kind && bossPic(b.kind, b.el) ? '<image href="' + bossPic(b.kind, b.el) + '" x="-8" y="-12" width="104" height="104"/>' : bossSvg(b.el, 88, b.awake).replace('<svg ', '<svg x="0" y="0" ')) + '</g>'
      : '<text x="150" y="160" text-anchor="middle" font-size="40">' + b.icon + '</text>')
    + (b.awake ? '' : '<text x="150" y="200" text-anchor="middle" font-size="10" fill="#bbb">đang ngủ</text>');
  BC_ORDER.forEach(function(el, i) {
    var p = ring[i], s = S[el], E = ELEMENTS[el], pic = s && s.you && s.petUid ? bcThumb(s.petUid) : '';
    h += '<g class="bc-node" onclick="bcTap(\'' + el + '\')">';
    if (!s) {
      h += '<circle cx="' + p.x + '" cy="' + p.y + '" r="30" fill="rgba(255,255,255,.05)" stroke="' + E.color + '" stroke-width="2" stroke-dasharray="5 4"/>'
        + '<text x="' + p.x + '" y="' + (p.y - 4) + '" text-anchor="middle" font-size="18">' + E.icon + '</text>'
        + '<text x="' + p.x + '" y="' + (p.y + 14) + '" text-anchor="middle" font-size="10" font-weight="700" fill="#ffd54f">+ Cử</text>';
    } else {
      h += '<circle cx="' + p.x + '" cy="' + p.y + '" r="30" fill="' + E.color + '33" stroke="' + (s.you ? '#4fc3f7' : E.color) + '" stroke-width="' + (s.you ? 3 : 2) + '"/>'
        + (pic ? '<image href="' + pic + '" x="' + (p.x - 30) + '" y="' + (p.y - 32) + '" width="60" height="60"/>' : '<text x="' + p.x + '" y="' + (p.y + 7) + '" text-anchor="middle" font-size="22">' + E.icon + '</text>')
        + (s.extra ? '<text x="' + (p.x + 24) + '" y="' + (p.y - 22) + '" font-size="9" fill="#ffcc80" font-weight="700">tạm</text>' : '');
    }
    var ly = p.y + 44;
    h += '<text x="' + p.x + '" y="' + ly + '" text-anchor="middle" font-size="10" font-weight="700" fill="' + (s && s.you ? '#4fc3f7' : '#fff') + '">' + (s ? s.name : E.name) + '</text>';
    if (s) h += '<text x="' + p.x + '" y="' + (ly + 12) + '" text-anchor="middle" font-size="9" fill="#ccc">' + s.pet + ' · Lv.' + s.lv + '</text>';
    h += '</g>';
  });
  var msg = b.awake
    ? '<div class="bc-msg wake">🔥 ' + b.name + ' đã thức tỉnh! Trận pháp Ngũ Tinh khởi động — trận chiến sẽ mở ở bản cập nhật tới.</div>'
    : '<div class="bc-msg">Còn thiếu: <b>' + empty.map(function(el) { return ELEMENTS[el].icon + ' ' + ELEMENTS[el].name; }).join(', ') + '</b>'
      + (mine === 0 ? '<br>Chạm một cánh trống để cử linh thú đúng hệ.' : mine === 1 && b.inside < 5 ? '<br>Đang thiếu người: bạn được giữ tạm thêm 1 cánh.' : '') + '</div>';
  ov.innerHTML = '<div class="bc-box">'
    + '<div class="bc-head"><button class="bc-x" onclick="bcHide()" title="Thu nhỏ">▾</button>'
    + '<div class="bc-title">🔯 Bí cảnh · ' + b.icon + ' ' + b.name + ' Lv.' + b.lv + '</div>'
    + '<div class="bc-sub">⏱ <b id="bc-left">' + zoneFmt(zoneLeft()) + '</b> · ' + b.inside + ' Thiên sư trong bí cảnh</div></div>'
    + '<svg class="bc-star" viewBox="0 0 300 300">' + h + '</svg>' + msg
    + (BC.pick ? bcPicker(BC.pick) : '')
    + '<button class="bc-quit" onclick="bcQuit()">' + (b.awake ? 'Đóng' : '🚪 Rời bí cảnh') + '</button></div>';
}
setInterval(function() { var e = document.getElementById('bc-left'); if (e) e.textContent = zoneFmt(zoneLeft()); }, 1000);
function bcTap(el) {
  var b = ZONE.boss; if (!b || b.awake) return;
  var s = b.slots[el];
  if (s && !s.you && !s.extra) { showToast('Cánh ' + ELEMENTS[el].name + ' đã có ' + s.name + ' giữ.', 2500); return; }
  BC.pick = BC.pick === el ? '' : el;
  bcRender();
}
function bcPicker(el) {
  var b = ZONE.boss, s = b.slots[el], E = ELEMENTS[el];
  var pets = (GS.collection || []).filter(function(c) { return c.element === el; }).sort(function(a, c) { return (c.level || 1) - (a.level || 1); });
  var h = '<div class="bc-pick"><div class="bc-pick-t">' + E.icon + ' Cử linh thú hệ ' + E.name + (s && !s.you ? ' <small>(nhận lại cánh tạm của ' + s.name + ')</small>' : '') + '</div>';
  if (!pets.length) h += '<div class="bc-empty">Bạn chưa có linh thú hệ ' + E.name + '.</div>';
  pets.forEach(function(c) {
    var frz = typeof careFrozen === 'function' && careFrozen(c), on = s && s.you && s.petUid === c.uid, pic = bcThumb(c.uid);
    h += '<button class="bc-pet' + (on ? ' on' : '') + '"' + (frz ? ' disabled' : '') + ' onclick="bcSeat(\'' + el + '\',\'' + c.uid + '\')">'
      + (pic ? '<img src="' + pic + '">' : '<span class="bc-pe">' + E.icon + '</span>')
      + '<span class="bc-pn">' + c.name + '<small>Lv.' + (c.level || 1) + ' · ' + (RARITY_NAMES[c.rarity] || 'Thường') + (frz ? ' · ❄️ đóng băng' : '') + '</small></span>'
      + (on ? '<b>✔</b>' : '') + '</button>';
  });
  if (s && s.you) h += '<button class="bc-unseat" onclick="bcUnseat(\'' + el + '\')">Rời cánh ' + E.name + '</button>';
  return h + '</div>';
}
function bcSeat(el, uid) {
  if (!ZONE.ws || !ZONE.boss) return;
  ZONE.ws.send(JSON.stringify({t: 'seat', id: ZONE.boss.id, slot: el, pet: {uid: uid}}));
  BC.pick = ''; bcRender();
}
function bcUnseat(el) { if (ZONE.ws) ZONE.ws.send(JSON.stringify({t: 'unseat', slot: el})); BC.pick = ''; }
