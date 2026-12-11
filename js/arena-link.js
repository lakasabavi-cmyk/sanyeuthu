/* ================================================================
   arena-link.js — ★ v1.99: nối game với máy chủ trọng tài Đấu trường
   - Tự ghi sổ linh thú (cấp, độ hiếm, chỉ số LUYỆN) lên trọng tài sau khi
     đăng nhập và mỗi khi linh thú thay đổi (bắt mới, Luyện công…).
   - Nút ⚔️ Đấu trường mở trang đấu (sim/arena-sim.html?game).
   Trọng tài chỉ dùng chỉ số trong sổ, nên sửa dữ liệu trên máy không có tác dụng trong trận.
   ================================================================ */
/* Thử ở máy bằng wrangler dev (cổng 8787) thì gọi chính nó */
var ARENA_API = location.port === '8787' ? location.origin : 'https://sanyeuthu.lakasabavi.workers.dev';
var ARENA_SYNC = {sig: '', timer: 0, busy: false, last: null};

/* Gói linh thú để gửi: chỉ số luyện đã ép đúng trần (bản sao, không đụng dữ liệu gốc) */
function arenaPack(c) {
  var st = {};
  STAT_KEYS.forEach(function(k) { st[k] = c.stats ? c.stats[k] : 10; });
  if (typeof statsNormalize === 'function') statsNormalize({element: c.element, rarity: c.rarity, stats: st});
  return {uid: petUid(c), name: (c.name || '').slice(0, 40), el: c.element, rarity: c.rarity || 'common', lv: c.level || 1, stats: st};
}
function arenaPets() {
  var col = (GS.collection || []).filter(function(c) { return c && c.element && c.stats; });
  var fresh = col.some(function(c) { return !c.uid; });
  var list = col.map(arenaPack);
  /* Mã linh thú vừa cấp phải lưu ngay, kẻo tải lại trang sinh mã khác và sổ coi là linh thú mới */
  if (fresh) saveState();
  return list;
}
function arenaSig(list) {
  return list.map(function(p) { return p.uid + ':' + p.lv + ':' + STAT_KEYS.map(function(k) { return p.stats[k]; }).join(','); }).join('|');
}
async function arenaToken() {
  if (!authClient) return null;
  try { var s = (await authClient.auth.getSession()).data.session; return s ? s.access_token : null; } catch (e) { return null; }
}
/* Ghi sổ ngay (force) hoặc chỉ khi có thay đổi */
async function arenaSyncNow(force) {
  if (ARENA_SYNC.busy || !GS.user || !GS.user.id) return null;
  var list = arenaPets(), sig = GS.user.id + '#' + arenaSig(list);
  if (!force && sig === ARENA_SYNC.sig) return ARENA_SYNC.last;
  var tok = await arenaToken();
  if (!tok) return null;
  ARENA_SYNC.busy = true;
  try {
    var r = await fetch(ARENA_API + '/api/pets/sync', {method: 'POST', headers: {'content-type': 'application/json', Authorization: 'Bearer ' + tok}, body: JSON.stringify({pets: list})});
    var j = cleanIn(await r.json());
    if (r.ok) { ARENA_SYNC.sig = sig; ARENA_SYNC.last = j; }
    return j;
  } catch (e) { return null; }
  finally { ARENA_SYNC.busy = false; }
}
function arenaSyncSoon() {
  clearTimeout(ARENA_SYNC.timer);
  ARENA_SYNC.timer = setTimeout(function() { arenaSyncNow(false); }, 15000);
}
/* Mỗi lần lưu game: hẹn ghi sổ sau 15 giây (gộp nhiều thay đổi liền nhau thành 1 lần gửi) */
(function() {
  var orig = window.saveState;
  if (typeof orig !== 'function') return;
  window.saveState = function() { var r = orig.apply(this, arguments); if (GS.user && GS.user.id) arenaSyncSoon(); return r; };
})();

/* Mở Đấu trường: trọng tài phải công nhận toàn bộ linh thú, không thì báo gian lận và không cho vào */
async function arenaOpen() {
  if (!GS.user || !GS.user.id) { showToast('Đăng nhập để vào Đấu trường.', 2500); return; }
  if (!(GS.collection || []).length) { showToast('Cần có linh thú mới vào được Đấu trường.', 2500); return; }
  arenaPets();
  saveState();
  for (var w = 0; w < 25 && ARENA_SYNC.busy; w++) await new Promise(function(ok) { setTimeout(ok, 200); });
  var r = await arenaSyncNow(true);
  if (!r || r.error) { showToast('⚠️ Không kết nối được máy chủ Đấu trường. Thử lại sau.', 3500); return; }
  if (r.rejected && r.rejected.length) { arenaCheatBox(r.rejected); return; }
  try { sessionStorage.setItem('arenaOK', String(Date.now())); } catch (e) {}
  if (typeof thumbsRefresh === 'function') try { thumbsRefresh(); } catch (e) {}
  arenaFrame('sim/arena-sim.html?game');
}

/* ★ v2.01: Đấu trường mở ngay trong game (khung nổi + nút ✕), không rời trang nên không bị
   đăng xuất khi quay lại. Trang đấu cùng tên miền nên dùng chung đăng nhập, dữ liệu. */
function arenaFrame(url) {
  arenaClose();
  var ov = document.createElement('div');
  ov.id = 'arena-ov';
  ov.innerHTML = '<iframe src="' + url + '" title="Đấu trường" allow="autoplay"></iframe>'
    + '<button class="arena-x" onclick="arenaClose()" aria-label="Đóng Đấu trường">✕</button>';
  document.body.appendChild(ov);
}
function arenaClose() {
  var ov = document.getElementById('arena-ov');
  if (!ov) return;
  var f = ov.querySelector('iframe');
  if (f) f.src = 'about:blank';   /* đóng hẳn kết nối phòng đấu */
  ov.remove();
  if (typeof updateHUD === 'function') try { updateHUD(); } catch (e) {}
}
function arenaIsOpen() { return !!document.getElementById('arena-ov'); }
function arenaCheatBox(list) {
  var names = {};
  (GS.collection || []).forEach(function(c) { if (c.uid) names[c.uid] = c.name; });
  var ov = document.createElement('div');
  ov.className = 'ar-modal';
  ov.innerHTML = '<div class="ar-box"><div class="ar-h">🚫 Phát hiện gian lận</div>'
    + '<div class="ar-t">Trọng tài không công nhận dữ liệu linh thú của bạn nên không cho vào Đấu trường:</div>'
    + '<ul class="ar-l">' + list.slice(0, 6).map(function(x) { return '<li><b>' + (names[x.uid] || 'Linh thú') + '</b>: ' + x.reason + '</li>'; }).join('') + '</ul>'
    + '<button class="ar-b" onclick="this.closest(\'.ar-modal\').remove()">Đã hiểu</button></div>';
  document.body.appendChild(ov);
}

/* ---------- Kết nối sảnh Đấu trường: tin chạy + báo có đối thủ khi đang chờ ---------- */
var ARENA_LB = {ws: null, tries: 0, fTimer: 0, uid: null};
function arenaLobbyTick() {
  var uid = GS.user && GS.user.id;
  if (ARENA_LB.ws && ARENA_LB.uid !== uid) { var w = ARENA_LB.ws; ARENA_LB.ws = null; try { w.close(); } catch (e) {} }
  if (!uid || ARENA_LB.ws || document.hidden) return;
  ARENA_LB.uid = uid;
  var ws = new WebSocket(ARENA_API.replace(/^http/, 'ws') + '/api/lobby');
  ARENA_LB.ws = ws;
  ws.onopen = async function() {
    var tok = await arenaToken();
    if (!tok) { ws.close(); return; }
    ARENA_LB.tries = 0;
    ws.send(JSON.stringify({t: 'hello', token: tok, name: (typeof getAccountName === 'function' ? getAccountName() : '') || 'Người chơi'}));
  };
  ws.onclose = function() { if (ARENA_LB.ws === ws) { ARENA_LB.ws = null; ARENA_LB.tries++; } };
  ws.onmessage = function(ev) {
    var m = cleanIn(JSON.parse(ev.data));
    if (m.t === 'hi') (m.news || []).forEach(function(n) { tickerPush(n.text, n.at); });
    else if (m.t === 'news') m.items.forEach(function(n) { tickerPush(n.text, n.at); });
    else if (arenaIsOpen() && (m.t === 'found' || m.t === 'go' || m.t === 'cancelled')) return;   /* trang Đấu trường đang mở tự xử lý */
    else if (m.t === 'found' && m.confirm) arenaFound(m);
    else if (m.t === 'cancelled') { arenaFoundClose(); showToast(m.msg, 3500); }
    else if (m.t === 'go') {
      arenaFoundClose();
      try { sessionStorage.setItem('arenaOK', String(Date.now())); } catch (e) {}
      if (typeof thumbsRefresh === 'function') try { thumbsRefresh(); } catch (e) {}
      arenaFrame('sim/arena-sim.html?game&room=' + m.room + '&opp=' + encodeURIComponent(m.opp || ''));
    }
  };
}
setInterval(arenaLobbyTick, 4000);
function arenaSend(o) { var ws = ARENA_LB.ws; if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }
/* Tin khoe (mắt đẹp, linh thú cao cấp) lên dòng chữ chạy của mọi người */
function arenaNews(o) { arenaSend(Object.assign({t: 'news'}, o)); }
var ARENA_MODE = {dd: 'Đơn đấu', td: 'Tam đấu', nh: 'Ngũ hành 5 vs 5'};
function arenaFound(m) {
  arenaFoundClose();
  var left = Math.round((m.left || 25000) / 1000);
  var ov = document.createElement('div');
  ov.className = 'ar-modal'; ov.id = 'ar-found';
  ov.innerHTML = '<div class="ar-box"><div class="ar-h">⚔️ Tìm được đối thủ!</div>'
    + '<div class="ar-t"><b>' + m.opp.name + '</b> · Lv.' + m.opp.lv + ' · ' + ARENA_MODE[m.mode] + (m.manual ? ' · 🎮 đấu tay' : '') + '</div>'
    + '<button class="ar-b" onclick="arenaSend({t:\'confirm\',mid:\'' + m.mid + '\',ok:true})">✅ Vào trận (<span id="ar-fl">' + left + '</span>)</button>'
    + '<button class="ar-b ar-n" onclick="arenaSend({t:\'confirm\',mid:\'' + m.mid + '\',ok:false})">Từ chối</button></div>';
  document.body.appendChild(ov);
  if (typeof SFX !== 'undefined' && SFX.play) try { SFX.play('reveal'); } catch (e) {}
  ARENA_LB.fTimer = setInterval(function() { var o = document.getElementById('ar-fl'); if (o && left > 0) o.textContent = --left; }, 1000);
}
function arenaFoundClose() { clearInterval(ARENA_LB.fTimer); var o = document.getElementById('ar-found'); if (o) o.remove(); }
(function() {
  var st = document.createElement('style');
  st.textContent = '.ar-modal{position:fixed;inset:0;z-index:99980;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:20px}'
    + '.ar-box{max-width:340px;width:100%;background:linear-gradient(160deg,#2a1d4a,#140d26);border:1.5px solid #ffd54f88;border-radius:18px;padding:18px;color:#eee;text-align:center;font-family:system-ui,sans-serif}'
    + '.ar-h{font-size:19px;font-weight:800;color:#ffd54f;margin-bottom:8px}.ar-t{font-size:13.5px;margin-bottom:10px}'
    + '.ar-l{text-align:left;font-size:12.5px;color:#ffab91;margin:0 0 12px 18px}'
    + '.ar-b{display:block;width:100%;margin-top:8px;padding:11px;border:0;border-radius:12px;font-weight:800;font-size:14px;background:linear-gradient(135deg,#43e97b,#38f9d7);color:#06281a}'
    + '.ar-b.ar-n{background:rgba(255,255,255,.12);color:#eee}';
  document.head.appendChild(st);
})();
