/* ================================================================
   cloudsave.js — ★ v2.01: Lưu tiến trình lên máy chủ theo tài khoản
   - Mỗi lần game lưu (saveState) thì hẹn 20 giây sau đẩy bản mới lên két của
     tài khoản (POST /api/save); rời app / ẩn tab / đăng xuất thì đẩy ngay.
   - Đăng nhập: so bản trên máy và bản trên máy chủ, bản nào mới hơn thì dùng
     bản đó. Máy mới / trình duyệt bị xóa dữ liệu sẽ tự tải tiến trình về.
   - Bản trên máy bị thay thì cất 1 bản dự phòng ở 'yeuthu_bak:<uid>'.
     Máy chủ giữ thêm 6 bản dự phòng (mỗi bản cách nhau ≥ 6 giờ).
   ================================================================ */
var CLOUD = {uid: null, ready: false, busy: false, dirty: false, timer: 0, first: 0, at: 0, fail: 0};
var CLOUD_DELAY = 20000, CLOUD_MAX_WAIT = 90000;

/* Gói lại saveState: ghi mốc thời gian lần lưu, rồi hẹn đẩy lên máy chủ */
(function() {
  if (typeof saveState !== 'function') return;
  var save0 = saveState;
  saveState = function() {
    if (GS.user && GS.user.id) GS._at = Date.now();
    save0.apply(this, arguments);
    cloudMark();
  };
})();

function cloudPets(d) { return d && Array.isArray(d.collection) ? d.collection.length : 0; }

function cloudMark() {
  if (!CLOUD.ready || !GS.user || GS.user.id !== CLOUD.uid) return;
  CLOUD.dirty = true;
  var now = Date.now();
  if (!CLOUD.first) CLOUD.first = now;
  clearTimeout(CLOUD.timer);
  var wait = Math.max(0, Math.min(CLOUD_DELAY, CLOUD.first + CLOUD_MAX_WAIT - now));
  CLOUD.timer = setTimeout(function() { cloudPush(); }, wait);
}

async function cloudToken() { return typeof arenaToken === 'function' ? arenaToken() : null; }
function cloudApi() { return (typeof ARENA_API !== 'undefined' ? ARENA_API : 'https://sanyeuthu.lakasabavi.workers.dev') + '/api/save'; }

/* Đẩy bản hiện tại lên máy chủ. keepalive: dùng khi đang đóng / ẩn app */
async function cloudPush(force, keepalive) {
  if (!CLOUD.ready || CLOUD.busy || !GS.user || GS.user.id !== CLOUD.uid) return null;
  clearTimeout(CLOUD.timer);
  var tok = await cloudToken();
  if (!tok) return null;
  var data; try { data = JSON.stringify(GS); } catch (e) { return null; }
  var body = JSON.stringify({data: data, at: GS._at || Date.now(), force: !!force});
  CLOUD.busy = true; CLOUD.dirty = false; CLOUD.first = 0;
  try {
    var r = await fetch(cloudApi(), {method: 'POST', headers: {'content-type': 'application/json', Authorization: 'Bearer ' + tok},
      body: body, keepalive: !!keepalive && body.length < 60000});
    var j = null; try { j = await r.json(); } catch (e) {}
    if (r.ok && j && j.ok) { CLOUD.at = j.at; CLOUD.fail = 0; return j; }
    if (r.status === 409 && j && j.keep) { CLOUD.busy = false; await cloudPull(true); return j; }   /* máy này đang trắng: tải bản có linh thú về */
    throw new Error((j && j.error) || ('HTTP ' + r.status));
  } catch (e) {
    CLOUD.dirty = true; CLOUD.fail++;
    clearTimeout(CLOUD.timer);
    CLOUD.timer = setTimeout(function() { cloudPush(); }, Math.min(300000, 15000 * CLOUD.fail));   /* mất mạng: thử lại thưa dần */
    return null;
  } finally { CLOUD.busy = false; }
}

/* Đọc bản trên máy chủ; apply=true thì luôn dùng bản đó (nếu có) */
async function cloudGet() {
  var tok = await cloudToken();
  if (!tok) return null;
  try {
    var r = await fetch(cloudApi(), {headers: {Authorization: 'Bearer ' + tok}});
    return r.ok ? await r.json() : null;
  } catch (e) { return null; }
}
async function cloudPull(apply) {
  var c = await cloudGet();
  if (c && c.data && apply) cloudApply(c);
  return c;
}

/* Dùng bản trên máy chủ: cất bản trên máy làm dự phòng, giữ thông tin đăng nhập hiện tại */
function cloudApply(c) {
  var d; try { d = JSON.parse(c.data); } catch (e) { return false; }
  if (!d || !d.user || !GS.user || d.user.id !== GS.user.id) return false;
  try { localStorage.setItem('yeuthu_bak:' + GS.user.id, JSON.stringify(GS)); } catch (e) {}
  var me = GS.user;
  applyStoredState(d);
  GS.user = Object.assign({}, d.user, {id: me.id, email: me.email, name: me.name, provider: me.provider});
  GS._at = c.at;
  var ready = CLOUD.ready; CLOUD.ready = false;   /* lưu xuống máy, không đẩy ngược lên */
  saveState();
  GS._at = c.at;
  try { localStorage.setItem(stateKeyFor(me.id), JSON.stringify(GS)); } catch (e) {}
  CLOUD.ready = ready; CLOUD.at = c.at; CLOUD.dirty = false;
  /* tải lại trang để mọi phần của game dựng lại từ dữ liệu mới */
  try { sessionStorage.setItem('cloudLoaded', String(cloudPets(d))); } catch (e) {}
  location.reload();
  return true;
}
(function() {
  var n = null; try { n = sessionStorage.getItem('cloudLoaded'); sessionStorage.removeItem('cloudLoaded'); } catch (e) {}
  if (n !== null) setTimeout(function() { showToast('☁️ Đã tải tiến trình của bạn từ máy chủ (' + n + ' linh thú).', 4500); }, 6000);
})();

/* Gọi khi đăng nhập xong. localAt: mốc lưu của bản trên máy trước khi đăng nhập */
async function cloudSync(uid, localAt) {
  if (!uid || CLOUD.uid === uid) return;
  CLOUD.uid = uid; CLOUD.ready = false; CLOUD.dirty = false; CLOUD.first = 0; clearTimeout(CLOUD.timer);
  var c = await cloudGet();
  if (!GS.user || GS.user.id !== uid) return;   /* đã đổi tài khoản trong lúc chờ */
  if (!c) { CLOUD.uid = null; setTimeout(function() { if (GS.user && GS.user.id === uid) cloudSync(uid, localAt); }, 30000); return; }   /* mất mạng: thử lại */
  CLOUD.ready = true;
  if (c.none) { cloudPush(); return; }
  var localPets = cloudPets(GS);
  var useCloud = localAt ? c.at > localAt
    : c.pets >= localPets;   /* bản trên máy cũ (chưa có mốc lưu): lấy bản nhiều linh thú hơn */
  if (useCloud) { if (c.at !== localAt) cloudApply(c); }
  else cloudPush();
}

/* Đẩy ngay phần chưa lưu (trước khi đăng xuất) */
async function cloudFlush() {
  if (CLOUD.ready && CLOUD.dirty) { try { await cloudPush(); } catch (e) {} }
}
function cloudReset() { CLOUD.uid = null; CLOUD.ready = false; CLOUD.dirty = false; clearTimeout(CLOUD.timer); }

/* Ẩn app / đóng tab: đẩy ngay */
document.addEventListener('visibilitychange', function() { if (document.hidden && CLOUD.dirty) cloudPush(false, true); });
window.addEventListener('pagehide', function() { if (CLOUD.dirty) cloudPush(false, true); });
