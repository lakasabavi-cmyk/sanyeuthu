/* ============================================================
   tour.js — ★ v1.79: Hướng dẫn trực quan
   Làm tối màn hình, khoanh sáng đúng nút thật trong game và
   yêu cầu người chơi bấm vào. Bấm trúng thì sang bước tiếp.
   Bước kiểu 'next' chỉ giải thích, bấm "Hiểu rồi" để đi tiếp.
   Hiện ngay sau truyền thuyết ở lần đầu; xem lại trong Hồ sơ.
   ============================================================ */

var TOUR = {i: 0, on: false, cb: null, tgt: null, raf: 0, poll: 0, lock: false};

function tourHasPet() { return (GS.collection || []).length > 0; }
function tourCanFuse() { return !tourHasPet() && typeof jadeCanSummon === 'function' && jadeCanSummon(); }

var TOUR_STEPS = [
  /* ★ v1.97b: triệu hồi linh thú bằng cách mở 💠 Ngọc bội trong Hồ Lô › Bảo vật */
  {sel: '#btn-holo', act: 'click',
   text: 'Đây là <b>Hồ Lô Bảo Vật</b>: nơi cất đan dược, thảo dược, bảo vật và nguyên liệu ghép. Bấm vào để mở.'},
  {sel: '.holo-cell[data-k="pendant"]', act: 'click',
   skip: function() { if (!tourCanFuse()) return true; if (typeof HOLO !== 'undefined' && HOLO.tab !== 'bao') { HOLO.tab = 'bao'; holoRender(); } return false; },
   text: 'Tab <b>💎 Bảo vật</b>: sư phụ tặng bạn 2 💠 Ngọc bội. Chạm <b>Ngọc bội</b> để mở và triệu hồi linh thú đầu tiên.'},
  {sel: '#pn-input', act: 'next', free: true, skip: function() { return !document.getElementById('pn-modal'); },
   text: 'Ô này để <b>đặt tên</b> cho linh thú. Gõ tên bạn thích, hoặc để trống thì sẽ có tên ngẫu nhiên.'},
  {sel: '#pn-ok', act: 'click', skip: function() { return !document.getElementById('pn-modal'); },
   text: 'Bấm <b>Triệu hồi linh thú</b> để ngọc bội thức tỉnh linh thú.'},
  {sel: '.jfx-ok', act: 'click', wait: 12000, skip: function() { return !document.getElementById('jade-fx') && !(JADE && JADE.busy); },
   text: 'Linh thú đã thức tỉnh và tự vào Linh thú trận pháp. Bấm <b>Nhận linh thú</b>.'},
  {sel: '#squad-strip', act: 'next', skip: function() { return !document.getElementById('screen-collection').classList.contains('active'); },
   text: 'Đây là trang <b>🐾 Linh Thú</b>. Trên cùng là <b>Linh thú trận pháp</b> (tối đa 8 con): chạm ✕ để gỡ, chạm ô trống để thêm. Bên dưới là danh sách linh thú hiện có.'},
  {sel: '#screen-collection .scr-close', act: 'click', skip: function() { return !document.getElementById('screen-collection').classList.contains('active'); },
   text: 'Bấm <b>✕</b> ở góc trên bên phải để quay về gương Bát Quái.'},
  {sel: '#pet-ring', act: 'next',
   text: '<b>Linh thú trận pháp</b>: vuốt ngang để chọn linh thú, con ở đỉnh vòng sẽ ra trận. Khi đã khóa được yêu thú, <b>chạm vào con ở đỉnh</b> để phong ấn. Chọn thú <b>khắc hệ</b> thì dễ thắng hơn.'},
  {sel: '.pr-hub', act: 'next',
   text: 'Giữa vòng là thông tin của bạn: tên, cấp, cảnh giới, thanh kinh nghiệm và trạng thái bí cảnh.'},
  {sel: '#btn-holo', act: 'click',
   text: 'Mở lại <b>Hồ Lô</b> để xem các tab còn lại.'},
  {sel: '.holo-tab[data-t="nl"]', act: 'click',
   text: 'Chạm tab <b>🧩 Nguyên liệu</b>.'},
  {sel: '.holo-acts', act: 'next',
   text: 'Phong ấn yêu sẽ rơi <b>mảnh ngọc</b> và <b>Yêu Nhãn</b> theo hệ của yêu. Đủ 5 mảnh 5 hệ → <b>🪬 Ghép Ngũ Hành Bội</b> ra 1 💠 Ngọc bội. Đủ 5 Yêu Nhãn 5 hệ → <b>🧿 Ghép Linh Nhãn</b>. Thừa hệ nào thì chạm ô đó để đổi hệ (mảnh 2 lấy 1, Yêu Nhãn 3 lấy 1).'},
  {sel: '.holo-tabs', act: 'next',
   text: '<b>💊 Đan dược</b>: Yêu Đan thắp hào Trận Pháp giúp linh thú mạnh lên. <b>🌿 Thảo dược</b>: đồ ăn uống cho linh thú. <b>🧿 Linh Nhãn</b> trong tab Bảo vật: chạm rồi chọn linh thú để mở hộp mắt bí ẩn.'},
  {sel: '#screen-pills .scr-close', act: 'click',
   text: 'Bấm <b>✕</b> để đóng Hồ Lô.'},
  {sel: '.side-nav .sn-btn:nth-child(1)', act: 'click',
   text: 'Đây là <b>👤 Hồ sơ</b>. Bấm vào để xem thành tích và cài đặt.'},
  {sel: '.story-replays', act: 'next',
   text: 'Muốn đọc lại <b>📜 truyền thuyết</b> hay xem lại <b>🎮 hướng dẫn</b> này thì bấm ở đây.'},
  {sel: '#screen-profile .scr-close', act: 'click',
   text: 'Bấm <b>✕</b> để về gương.'},
  {sel: '.bagua-hit', act: 'click',
   text: 'Cuối cùng: <b>chạm vào lưỡng nghi</b> giữa gương để vào bí cảnh dò yêu. Đi theo <b>mũi đỏ</b> trên mép gương, xoay máy cho yêu thú lọt vào vòng âm dương rồi ra trận!'}
];

function tourMaybe(cb) {
  if (!GS.user || GS.tourSeen) { if (cb) cb(); return; }
  tourStart(cb);
}

function tourStart(cb) {
  if (TOUR.on) return;
  TOUR.on = true;
  TOUR.i = -1;
  TOUR.cb = cb || null;
  if (typeof showScreen === 'function' && !document.getElementById('screen-ar').classList.contains('active')) showScreen('screen-ar');
  var root = document.createElement('div');
  root.id = 'tour';
  root.className = 'tour';
  root.innerHTML = '<div class="tour-blk" data-b="t"></div><div class="tour-blk" data-b="b"></div><div class="tour-blk" data-b="l"></div><div class="tour-blk" data-b="r"></div>'
    + '<div class="tour-blk tour-cover"></div>'
    + '<div class="tour-hole"></div><div class="tour-finger">👆</div><div class="tour-tip"></div>';
  document.body.appendChild(root);
  document.addEventListener('click', tourOnClick, true);
  tourNext();
  tourLoop();
}

function tourNext() {
  clearTimeout(TOUR.poll);
  TOUR.i++;
  TOUR.tgt = null;
  TOUR.lock = false;
  if (TOUR.i >= TOUR_STEPS.length) { tourEnd(true); return; }
  var st = TOUR_STEPS[TOUR.i];
  if (st.skip && st.skip()) { tourNext(); return; }
  tourFind(st, Date.now());
}

function tourVisible(el) {
  if (!el) return false;
  var r = el.getBoundingClientRect();
  return r.width > 2 && r.height > 2 && el.offsetParent !== null;
}

function tourFind(st, t0) {
  var root = document.getElementById('tour');
  if (!root) return;
  var list = document.querySelectorAll(st.sel), el = null;
  for (var k = 0; k < list.length; k++) if (tourVisible(list[k])) { el = list[k]; break; }
  if (!el) {
    root.classList.add('wait');
    if (Date.now() - t0 > (st.wait || 4000)) { tourNext(); return; }
    TOUR.poll = setTimeout(function() { tourFind(st, t0); }, 200);
    return;
  }
  var r = el.getBoundingClientRect();
  if (el.closest('.screen:not(#screen-ar)') && !el.classList.contains('btn-back') && !el.classList.contains('scr-close')) el.scrollIntoView({block: 'center', behavior: 'smooth'});
  else if (r.top < 0 || r.bottom > innerHeight) el.scrollIntoView({block: 'center', behavior: 'smooth'});
  TOUR.tgt = el;
  root.classList.remove('wait');
  root.classList.toggle('act-next', st.act === 'next');
  root.classList.toggle('free', !!st.free);
  var n = TOUR_STEPS.length;
  root.querySelector('.tour-tip').innerHTML = '<div class="tour-step">🎮 Hướng dẫn · ' + (TOUR.i + 1) + '/' + n + '</div>'
    + '<div class="tour-text">' + st.text + '</div>'
    + '<div class="tour-btns"><button class="tour-skip" onclick="tourEnd(false)">Bỏ hướng dẫn</button>'
    + (st.act === 'next' ? '<button class="tour-ok" onclick="tourNext()">Hiểu rồi ›</button>' : '<span class="tour-hint">Bấm vào chỗ sáng</span>')
    + '</div>';
  root.querySelector('.tour-tip').classList.remove('pop');
  void root.offsetWidth;
  root.querySelector('.tour-tip').classList.add('pop');
  tourPlace();
}

/* Chỉ cho bấm đúng nút đang khoanh sáng */
function tourOnClick(e) {
  if (!TOUR.on || !TOUR.tgt || TOUR.lock) return;
  var st = TOUR_STEPS[TOUR.i];
  if (!st || st.act !== 'click') return;
  if (TOUR.tgt.contains(e.target)) {
    TOUR.lock = true;
    var root = document.getElementById('tour');
    if (root) root.classList.add('wait');
    setTimeout(tourNext, 450);
  }
}

function tourPlace() {
  var root = document.getElementById('tour');
  if (!root || !TOUR.tgt) return;
  if (!document.body.contains(TOUR.tgt)) {   /* nút bị vẽ lại: tìm lại */
    var st = TOUR_STEPS[TOUR.i];
    TOUR.tgt = null;
    if (st) tourFind(st, Date.now());
    return;
  }
  var r = TOUR.tgt.getBoundingClientRect(), pad = 8;
  var x = Math.max(0, r.left - pad), y = Math.max(0, r.top - pad);
  var w = Math.min(innerWidth - x, r.width + pad * 2), h = Math.min(innerHeight - y, r.height + pad * 2);
  var round = Math.abs(r.width - r.height) < 6 ? '50%' : '16px';
  var hole = root.querySelector('.tour-hole');
  hole.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;border-radius:' + round;
  var b = root.querySelectorAll('.tour-blk');
  b[0].style.cssText = 'left:0;top:0;width:100%;height:' + y + 'px';
  b[1].style.cssText = 'left:0;top:' + (y + h) + 'px;width:100%;bottom:0';
  b[2].style.cssText = 'left:0;top:' + y + 'px;width:' + x + 'px;height:' + h + 'px';
  b[3].style.cssText = 'left:' + (x + w) + 'px;top:' + y + 'px;right:0;height:' + h + 'px';
  b[4].style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
  var f = root.querySelector('.tour-finger');
  f.style.left = (x + w / 2 - 4) + 'px';
  f.style.top = (y + h / 2 + 2) + 'px';
  /* Khung chữ: đặt phía có nhiều chỗ hơn */
  var tip = root.querySelector('.tour-tip');
  var th = tip.offsetHeight || 140, below = innerHeight - (y + h), tw = Math.min(340, innerWidth - 24);
  tip.style.width = tw + 'px';
  tip.style.left = Math.max(12, Math.min(innerWidth - tw - 12, x + w / 2 - tw / 2)) + 'px';
  if (below > th + 24 || below > y) tip.style.top = Math.min(innerHeight - th - 12, y + h + 16) + 'px';
  else tip.style.top = Math.max(12, y - th - 16) + 'px';
}

function tourLoop() {
  if (!TOUR.on) return;
  tourPlace();
  TOUR.raf = requestAnimationFrame(tourLoop);
}

function tourEnd(done) {
  TOUR.on = false;
  clearTimeout(TOUR.poll);
  cancelAnimationFrame(TOUR.raf);
  document.removeEventListener('click', tourOnClick, true);
  var root = document.getElementById('tour');
  if (root) root.remove();
  if (GS.user && !GS.tourSeen) { GS.tourSeen = 1; saveState(); }
  if (done) showToast('🎉 Xong hướng dẫn! Chúc truyền nhân phục yêu thuận lợi.', 3000);
  var cb = TOUR.cb;
  TOUR.cb = null;
  if (cb) cb();
  if (typeof jadeIntroShow === 'function' && window._jadeIntroWait) { window._jadeIntroWait = false; setTimeout(jadeIntroShow, 800); }
}
