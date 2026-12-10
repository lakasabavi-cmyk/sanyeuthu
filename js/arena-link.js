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
    var j = await r.json();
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

/* Mở Đấu trường: ghi sổ trước để trận dùng đúng linh thú mới nhất */
async function arenaOpen() {
  if (!GS.user || !GS.user.id) { showToast('Đăng nhập để vào Đấu trường.', 2500); return; }
  if (!(GS.collection || []).length) { showToast('Cần có linh thú mới vào được Đấu trường.', 2500); return; }
  arenaPets();
  saveState();
  showToast('⚔️ Đang ghi sổ linh thú với trọng tài…', 2000);
  await arenaSyncNow(false);
  location.href = 'sim/arena-sim.html?game';
}
