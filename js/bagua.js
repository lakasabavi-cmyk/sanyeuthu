/* ============================================================
   bagua.js — Gương Bát Quái
   ★ v1.63: một thao tác duy nhất thay cho "Vào bí cảnh" + "Dò yêu"
   - Chạm gương khi ở ngoài → vào bí cảnh và bắt đầu dò yêu ngay.
   - Trong bí cảnh, gương xoay: mũi đỏ trên viền chỉ về hướng yêu
     khí (bùa hoặc yêu thú) so với hướng điện thoại đang nhìn.
   - Đi đúng hướng gương chỉ thì yêu khí tụ nhanh gấp đôi.
   - Bắt / nhặt xong, đóng bảng kết quả là gương tự dò tiếp.
   - Hết yêu thú và bùa trong khu vực → tự rời bí cảnh.
   ★ v1.63: gương nằm giữa màn hình thay dấu cộng định tâm. Mặt gương
     trong cùng (vòng lưỡng nghi) trong suốt, là vùng khóa bắt yêu:
     tâm yêu thú lọt vào vòng này thì nút 🎯 sáng lên.
   ============================================================ */

var BAGUA = {rot: 0, timer: null, near: false};
var _guideHeading = 0;

/* Quẻ Hậu Thiên, theo chiều kim đồng hồ từ đỉnh; vạch ghi từ trong ra ngoài */
var BAGUA_TRIGRAMS = ['101', '000', '110', '111', '010', '001', '100', '011'];

function baguaSvg() {
  var s = '<svg viewBox="0 0 100 100" aria-hidden="true">'
    + '<defs>'
    + '<radialGradient id="bgGlass" cx="40%" cy="35%" r="70%"><stop offset="0%" stop-color="#fffbe6"/><stop offset="45%" stop-color="#e9c76a"/><stop offset="100%" stop-color="#6b4512"/></radialGradient>'
    + '<linearGradient id="bgWood" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#9c5524"/><stop offset="100%" stop-color="#4e220a"/></linearGradient>'
    + '</defs>';
  function oct(r) {
    var p = [];
    for (var i = 0; i < 8; i++) {
      var a = (i * 45 - 22.5 - 90) * Math.PI / 180;
      p.push((50 + r * Math.cos(a)).toFixed(2) + ',' + (50 + r * Math.sin(a)).toFixed(2));
    }
    return p.join(' ');
  }
  /* Khung gỗ khoét tròn ở giữa để nhìn xuyên qua vòng lưỡng nghi */
  s += '<path fill-rule="evenodd" d="M' + oct(42).split(' ').join(' L') + ' Z M28.5,50 A21.5,21.5 0 1,0 71.5,50 A21.5,21.5 0 1,0 28.5,50 Z" fill="url(#bgWood)"/>';
  s += '<polygon points="' + oct(42) + '" fill="none" stroke="#f1c75b" stroke-width="2.2" stroke-linejoin="round"/>';
  s += '<polygon points="' + oct(35.5) + '" fill="none" stroke="#f1c75b" stroke-width=".8" opacity=".7"/>';
  for (var k = 0; k < 8; k++) {
    var code = BAGUA_TRIGRAMS[k];
    s += '<g transform="rotate(' + (k * 45) + ' 50 50)" fill="#ffd77a">';
    for (var l = 0; l < 3; l++) {
      var y = 25.6 - l * 4.1;
      if (code.charAt(l) === '1') s += '<rect x="43" y="' + y + '" width="14" height="2.4" rx=".6"/>';
      else s += '<rect x="43" y="' + y + '" width="5.6" height="2.4" rx=".6"/><rect x="51.4" y="' + y + '" width="5.6" height="2.4" rx=".6"/>';
    }
    s += '</g>';
  }
  /* Vòng lưỡng nghi: mặt gương trong suốt, âm dương mờ làm hình nền */
  s += '<circle cx="50" cy="50" r="21.5" fill="url(#bgGlass)" opacity=".14"/>';
  s += '<g class="bg-taiji" opacity=".22"><circle cx="50" cy="50" r="21.5" fill="#fff"/>'
    + '<path d="M50,28.5 A21.5,21.5 0 0,1 50,71.5 A10.75,10.75 0 0,1 50,50 A10.75,10.75 0 0,0 50,28.5 Z" fill="#3a2410"/>'
    + '<circle cx="50" cy="39.25" r="3" fill="#fff"/><circle cx="50" cy="60.75" r="3" fill="#3a2410"/></g>';
  s += '<path d="M33,42 A18,18 0 0,1 46,31" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".5"/>';
  /* Mũi chỉ hướng */
  s += '<polygon class="bg-pointer" points="50,0.8 43.5,10.5 56.5,10.5" fill="#e53935" stroke="#ffd54f" stroke-width="1.2" stroke-linejoin="round"/>';
  return s + '</svg>';
}

function baguaInit() {
  var d = document.getElementById('bagua-disc');
  if (d && !d.firstChild) d.innerHTML = baguaSvg();
  baguaRefresh();
}

/* Cảm biến hướng còn sống và đang ở chế độ camera AR */
function baguaHasSensor() {
  return typeof _orientationLastSeenAt !== 'undefined' && _orientationLastSeenAt
    && Date.now() - _orientationLastSeenAt < 3000
    && (typeof displayModeActive === 'undefined' || displayModeActive !== 'screen');
}

/* Lệch giữa hướng mục tiêu và hướng đang nhìn (độ, + là bên phải); null nếu không có hướng */
function baguaTargetDiff() {
  if (!baguaHasSensor()) return null;
  var target = _state === 'searching' ? _guideHeading
    : (_state === 'scanning' || _state === 'detected') ? _lockedHeading : null;
  if (target === null) return null;
  return shortestAngleDelta(target - _globalHeading);
}

function baguaTick() {
  var disc = document.getElementById('bagua-disc');
  var btn = document.getElementById('bagua-btn');
  if (!disc || !btn) return;
  var want, diff = null;
  if (!_compassOn || _state === 'idle' || _state === 'result') {
    want = 0;
  } else {
    diff = baguaTargetDiff();
    if (diff !== null) want = diff;
    else if (_state === 'searching') want = BAGUA.rot + 9; /* không có la bàn: quay dò */
    else want = 0;
  }
  var cur = ((BAGUA.rot % 360) + 360) % 360;
  var step = shortestAngleDelta(want - cur);
  BAGUA.rot += (_state === 'searching' && diff === null && _compassOn) ? 9 : step * 0.3;
  disc.style.transform = 'rotate(' + BAGUA.rot.toFixed(1) + 'deg)';
  BAGUA.near = diff !== null && Math.abs(diff) <= 20;
  btn.classList.toggle('near', BAGUA.near);
  btn.classList.toggle('lock', typeof crosshairLocked !== 'undefined' && crosshairLocked);
}

function baguaRefresh() {
  var btn = document.getElementById('bagua-btn');
  var lbl = document.getElementById('bagua-label');
  var on = typeof _compassOn !== 'undefined' && _compassOn;
  if (btn) {
    btn.classList.toggle('on', on);
    btn.classList.toggle('searching', on && _state === 'searching');
    btn.classList.toggle('scan', on && (_state === 'scanning' || _state === 'detected'));
    btn.title = on ? 'Gương bát quái — đang trong bí cảnh' : 'Gương bát quái — chạm để vào bí cảnh';
  }
  if (lbl) {
    lbl.textContent = !on ? 'Vào bí cảnh'
      : _state === 'searching' ? 'Dò yêu khí…'
      : (_state === 'scanning' || _state === 'detected') ? 'Yêu ở gần!'
      : 'Dò tiếp';
  }
  if (on && !BAGUA.timer) BAGUA.timer = setInterval(baguaTick, 80);
  if (!on && BAGUA.timer) {
    clearInterval(BAGUA.timer); BAGUA.timer = null;
    BAGUA.rot = 0;
    var disc = document.getElementById('bagua-disc');
    if (disc) disc.style.transform = '';
    if (btn) btn.classList.remove('near');
  }
}

/* ★ Thao tác duy nhất ★ */
function baguaTap() {
  if (typeof SFX !== 'undefined') SFX.play('screen');
  if (!_compassOn) { startSearchPhase(); return; }
  if (_state === 'searching') {
    showToast(baguaHasSensor() ? '☯ Gương đang dò yêu khí — đi theo hướng mũi đỏ chỉ.' : '☯ Gương đang dò yêu khí — hãy di chuyển xung quanh.', 3000);
    return;
  }
  if (_state === 'scanning' || _state === 'detected') {
    var item = document.getElementById('ar-creature');
    var shown = item && item.style.visibility !== 'hidden';
    if (_findType === 'ball' && shown && GS._pendingBall) { collectBallItem(GS._pendingBall); return; }
    if (_findType === 'creature' && typeof crosshairLocked !== 'undefined' && crosshairLocked) {
      showToast('☯ Đã khóa yêu thú trong vòng lưỡng nghi — chọn bùa rồi nhấn 🎯 để bắt!', 3000);
      return;
    }
    showToast(_findType === 'creature'
      ? '☯ Xoay máy theo mũi đỏ, đưa yêu thú vào vòng lưỡng nghi của gương.'
      : '☯ Xoay máy theo mũi đỏ để thấy bùa, rồi chạm gương để nhặt.', 3000);
    return;
  }
  startSearchPhase();
}

/* Đóng bảng kết quả xong → gương tự dò tiếp */
function baguaAutoContinue() {
  if (!_compassOn || _state !== 'idle') return;
  var ar = document.getElementById('screen-ar');
  if (!ar || !ar.classList.contains('active')) return;
  setTimeout(function() {
    if (_compassOn && _state === 'idle' && ar.classList.contains('active')) startSearchPhase();
  }, 700);
}

/* Hệ số tụ yêu khí: đi đúng hướng gương chỉ thì nhanh gấp đôi */
function baguaMoveFactor() {
  var diff = baguaTargetDiff();
  if (diff === null) return 1;
  return Math.abs(diff) <= 45 ? 1 : 0.5;
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baguaInit);
else baguaInit();
