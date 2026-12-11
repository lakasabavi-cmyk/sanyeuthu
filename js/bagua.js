/* ============================================================
   bagua.js — Gương Bát Quái
   ★ v1.63: một thao tác duy nhất thay cho "Vào bí cảnh" + "Dò yêu"
   - Chạm gương khi ở ngoài → vào bí cảnh và bắt đầu dò yêu ngay.
   - Trong bí cảnh, mũi đỏ trên mép gương chỉ về hướng yêu khí (yêu
     thú) so với hướng điện thoại đang nhìn.
   - Đi đúng hướng gương chỉ thì yêu khí tụ nhanh gấp đôi.
   - Bắt / nhặt xong, đóng bảng kết quả là gương tự dò tiếp.
   - Hết yêu thú trong khu vực → tự rời bí cảnh.
   ★ v1.63: gương nằm giữa màn hình thay dấu cộng định tâm, gồm 3 vòng:
     - Vòng 24 sơn (ngoài cùng): xoay NGƯỢC chiều kim đồng hồ khi dò yêu.
     - Vòng bát quái (giữa): xoay THUẬN chiều kim đồng hồ khi dò yêu.
     - Vòng lưỡng nghi (trong cùng): luôn đứng yên; chạm vào để dò yêu,
       và là vùng khóa bắt yêu — tâm yêu thú lọt vào thì nút 🎯 sáng.
     Ngoài lúc dò yêu, cả gương đứng yên. Mũi đỏ ở mép gương chỉ hướng
     yêu khí khi máy có la bàn.
   ============================================================ */

var BAGUA = {rot: 0, timer: null, near: false};
var _guideHeading = 0;

/* Quẻ Hậu Thiên, theo chiều kim đồng hồ từ đỉnh (Ly ở trên); vạch ghi từ trong ra ngoài */
var BAGUA_TRIGRAMS = ['101', '000', '110', '111', '010', '001', '100', '011'];
/* 24 sơn, theo chiều kim đồng hồ từ đỉnh (Ngọ ở trên, Tý ở dưới), vẽ bằng hình thay chữ Hán:
   - 12 địa chi → 12 con giáp (hình bóng một màu)
   - 8 thiên can → biểu tượng ngũ hành của can (Giáp Ất Mộc, Bính Đinh Hỏa, Canh Tân Kim, Nhâm Quý Thủy)
   - 4 quẻ góc (Càn Khôn Cấn Tốn) → sao bốn cánh */
var BAGUA_24 = [
  {e:'🐎'}, {i:'HOA'}, {e:'🐐'}, {i:'STAR'}, {e:'🐒'}, {i:'KIM'}, {e:'🐓'}, {i:'KIM'},
  {e:'🐕'}, {i:'STAR'}, {e:'🐖'}, {i:'THUY'}, {e:'🐀'}, {i:'THUY'}, {e:'🐃'}, {i:'STAR'},
  {e:'🐅'}, {i:'MOC'}, {e:'🐈'}, {i:'MOC'}, {e:'🐉'}, {i:'STAR'}, {e:'🐍'}, {i:'HOA'}
];
/* Biểu tượng ngũ hành, vẽ quanh gốc (0,0), cỡ ~12 đơn vị */
var BAGUA_ICONS = {
  HOA:  {c:'#ff8a65', d:'M0,-6.5 C3,-2.5 4.8,0 4.8,2.4 A4.8,4.8 0 0,1 -4.8,2.4 C-4.8,-0.2 -2.8,-1.2 -1.6,-3.8 C-0.6,-1.6 0.6,-1.2 0,-6.5 Z'},
  THUY: {c:'#64b5f6', d:'M0,-6.5 C2.6,-2.8 4.6,-0.2 4.6,2.1 A4.6,4.6 0 0,1 -4.6,2.1 C-4.6,-0.2 -2.6,-2.8 0,-6.5 Z'},
  MOC:  {c:'#81c784', d:'M-5,5 C-5,-2 0,-5.8 5.5,-5.8 C5.5,0 1.8,5 -5,5 Z', vein:'M-5,5 L2.6,-2.8'},
  KIM:  {c:'#ffd54f', d:'M-6.5,0 L-3.8,-1.1 C-2.8,-4.4 2.8,-4.4 3.8,-1.1 L6.5,0 C5.4,3.8 -5.4,3.8 -6.5,0 Z'},
  STAR: {c:'#f6f1e1', d:'M0,-4.5 L1.2,-1.2 L4.5,0 L1.2,1.2 L0,4.5 L-1.2,1.2 L-4.5,0 L-1.2,-1.2 Z'}
};
var BAGUA_INK = '#f6f1e1';

/* Toạ độ trên viewBox 200×200, tâm (100,100), góc 0° ở đỉnh, tăng theo chiều kim đồng hồ */
function bgPt(r, deg) {
  var a = (deg - 90) * Math.PI / 180;
  return [(100 + r * Math.cos(a)).toFixed(2), (100 + r * Math.sin(a)).toFixed(2)];
}
function bgOct(apothem) {
  var R = apothem / Math.cos(Math.PI / 8), p = [];
  for (var i = 0; i < 8; i++) p.push(bgPt(R, i * 45 - 22.5).join(','));
  return p;
}

/* Vòng ngoài: 24 sơn bằng hình con giáp + ngũ hành (không có số phương độ) */
function baguaOuterSvg() {
  var s = '<svg viewBox="0 0 200 200" aria-hidden="true">'
    + '<path fill-rule="evenodd" fill="rgba(8,6,14,.62)" d="M7,100 A93,93 0 1,0 193,100 A93,93 0 1,0 7,100 Z M25,100 A75,75 0 1,0 175,100 A75,75 0 1,0 25,100 Z"/>'
    + '<g fill="none" stroke="' + BAGUA_INK + '"><circle cx="100" cy="100" r="93" stroke-width="1.6"/><circle cx="100" cy="100" r="90" stroke-width=".6"/><circle cx="100" cy="100" r="75" stroke-width="1.2"/></g>'
    + '<g stroke="' + BAGUA_INK + '" stroke-width=".7" opacity=".8">';
  for (var i = 0; i < 24; i++) {
    var p1 = bgPt(75, i * 15 + 7.5), p2 = bgPt(90, i * 15 + 7.5);
    s += '<line x1="' + p1[0] + '" y1="' + p1[1] + '" x2="' + p2[0] + '" y2="' + p2[1] + '"/>';
  }
  /* Bộ lọc biến emoji con giáp thành hình bóng màu ngà */
  s += '</g><defs><filter id="bgSil" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 .965  0 0 0 0 .945  0 0 0 0 .882  0 0 0 1 0"/></filter></defs>';
  for (var k = 0; k < 24; k++) {
    var it = BAGUA_24[k], rot = 'rotate(' + (k * 15) + ' 100 100)';
    if (it.e) {
      s += '<text x="100" y="17.5" font-size="11" text-anchor="middle" dominant-baseline="central" filter="url(#bgSil)" transform="' + rot + '">' + it.e + '</text>';
    } else {
      var ic = BAGUA_ICONS[it.i];
      s += '<g transform="' + rot + ' translate(100 17.5) scale(.95)"><path d="' + ic.d + '" fill="' + ic.c + '"/>'
        + (ic.vein ? '<path d="' + ic.vein + '" stroke="rgba(8,6,14,.7)" stroke-width=".9" fill="none"/>' : '') + '</g>';
    }
  }
  return s + '</svg>';
}

/* Vòng giữa: bát giác 8 quẻ */
function baguaMidSvg() {
  var outer = bgOct(66), outer2 = bgOct(62.5), inner = bgOct(32);
  var s = '<svg viewBox="0 0 200 200" aria-hidden="true">'
    + '<polygon points="' + outer.join(' ') + '" fill="rgba(8,6,14,.62)" stroke="' + BAGUA_INK + '" stroke-width="1.6" stroke-linejoin="round"/>'
    + '<polygon points="' + outer2.join(' ') + '" fill="none" stroke="' + BAGUA_INK + '" stroke-width=".6"/>'
    + '<polygon points="' + inner.join(' ') + '" fill="none" stroke="' + BAGUA_INK + '" stroke-width="1.2" stroke-linejoin="round"/>'
    + '<g stroke="' + BAGUA_INK + '" stroke-width=".8">';
  for (var i = 0; i < 8; i++) {
    var a = inner[i].split(','), b = outer2[i].split(',');
    s += '<line x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
  }
  s += '</g>';
  var apos = [38.5, 47.5, 56.5], h = 6;
  for (var k = 0; k < 8; k++) {
    var code = BAGUA_TRIGRAMS[k];
    s += '<g transform="rotate(' + (k * 45) + ' 100 100)" fill="' + BAGUA_INK + '">';
    for (var l = 0; l < 3; l++) {
      var ap = apos[l], len = 0.8284 * (ap - h / 2) - 5, x = 100 - len / 2, y = 100 - ap - h / 2;
      if (code.charAt(l) === '1') s += '<rect x="' + x.toFixed(2) + '" y="' + y + '" width="' + len.toFixed(2) + '" height="' + h + '"/>';
      else {
        var half = len * 0.41;
        s += '<rect x="' + x.toFixed(2) + '" y="' + y + '" width="' + half.toFixed(2) + '" height="' + h + '"/>'
          + '<rect x="' + (x + len - half).toFixed(2) + '" y="' + y + '" width="' + half.toFixed(2) + '" height="' + h + '"/>';
      }
    }
    s += '</g>';
  }
  return s + '</svg>';
}

/* Vòng trong: lưỡng nghi (âm dương) — luôn đứng yên */
function baguaCoreSvg() {
  return '<svg viewBox="0 0 200 200" aria-hidden="true">'
    + '<circle cx="100" cy="100" r="28" fill="' + BAGUA_INK + '"/>'
    + '<path d="M100,72 A28,28 0 0,0 100,128 A14,14 0 0,0 100,100 A14,14 0 0,1 100,72 Z" fill="#111018"/>'
    + '<circle cx="100" cy="86" r="4.6" fill="#111018"/><circle cx="100" cy="114" r="4.6" fill="' + BAGUA_INK + '"/>'
    + '<circle cx="100" cy="100" r="28.8" fill="none" stroke="' + BAGUA_INK + '" stroke-width="1.4"/>'
    + '</svg>';
}

/* Mũi đỏ chỉ hướng yêu khí, nằm ở mép ngoài gương */
function baguaPointerSvg() {
  return '<svg viewBox="0 0 200 200" aria-hidden="true">'
    + '<polygon points="100,0.5 94,9 106,9" fill="#e53935" stroke="#ffd54f" stroke-width="1" stroke-linejoin="round"/>'
    + '</svg>';
}

function baguaInit() {
  var parts = {'bagua-outer': baguaOuterSvg, 'bagua-mid': baguaMidSvg, 'bagua-core': baguaCoreSvg, 'bagua-pointer': baguaPointerSvg};
  for (var id in parts) {
    var el = document.getElementById(id);
    if (el && !el.firstChild) el.innerHTML = parts[id]();
  }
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

/* Chỉ mũi đỏ xoay theo hướng yêu khí; vòng bát quái / 24 sơn xoay bằng CSS khi dò yêu */
function baguaTick() {
  var ptr = document.getElementById('bagua-pointer');
  var box = document.getElementById('bagua-btn');
  if (!ptr || !box) return;
  var diff = (_compassOn && _state !== 'idle') ? baguaTargetDiff() : null;
  if (diff !== null) {
    var cur = ((BAGUA.rot % 360) + 360) % 360;
    BAGUA.rot += shortestAngleDelta(diff - cur) * 0.3;
    ptr.style.transform = 'rotate(' + BAGUA.rot.toFixed(1) + 'deg)';
  }
  box.classList.toggle('has-dir', diff !== null);
  BAGUA.near = diff !== null && Math.abs(diff) <= 20;
  box.classList.toggle('near', BAGUA.near);
  box.classList.toggle('lock', typeof crosshairLocked !== 'undefined' && crosshairLocked);
}

function baguaRefresh() {
  var box = document.getElementById('bagua-btn');
  var lbl = document.getElementById('bagua-label');
  var on = typeof _compassOn !== 'undefined' && _compassOn;
  if (box) {
    box.classList.toggle('on', on);
    box.classList.toggle('searching', on && _state === 'searching');
    box.classList.toggle('scan', on && (_state === 'scanning' || _state === 'detected'));
  }
  if (lbl) {
    lbl.textContent = !on ? 'Chạm lưỡng nghi để dò yêu'
      : _state === 'searching' ? 'Dò yêu khí…'
      : (_state === 'scanning' || _state === 'detected') ? 'Yêu ở gần!'
      : 'Dò tiếp';
  }
  if (on && !BAGUA.timer) BAGUA.timer = setInterval(baguaTick, 80);
  if (!on && BAGUA.timer) {
    clearInterval(BAGUA.timer); BAGUA.timer = null;
    BAGUA.rot = 0;
    var ptr = document.getElementById('bagua-pointer');
    if (ptr) ptr.style.transform = '';
    if (box) box.classList.remove('near', 'has-dir', 'lock');
  }
}

/* ★ Thao tác duy nhất ★ */
function baguaTap() {
  if (typeof SFX !== 'undefined') SFX.play('screen');
  if (!_compassOn) { baguaCamOn(); startSearchPhase(); return; }
  /* ★ v2.01: đang dò mà nhấn lần nữa → tắt dò yêu (tắt GPS, cảm biến, camera) */
  if (_state === 'searching') { baguaScanOff(); return; }
  if (_state === 'scanning' || _state === 'detected') {
    if (typeof crosshairLocked !== 'undefined' && crosshairLocked) {
      showToast('☯ Đã khóa yêu thú trong vòng lưỡng nghi — xoay vòng chọn thú cưng rồi nhấn 🎯 để ra trận!', 3000);
      return;
    }
    showToast('☯ Xoay máy theo mũi đỏ, đưa yêu thú vào vòng lưỡng nghi của gương.', 3000);
    return;
  }
  baguaCamOn();
  startSearchPhase();
}

/* ★ v2.01: tắt dò yêu — rời bí cảnh, tắt GPS, cảm biến chuyển động và camera để đỡ tốn pin */
function baguaScanOff() {
  if (typeof leaveRealm === 'function') leaveRealm();
  if (typeof stopMovementDetection === 'function') stopMovementDetection();
  if (typeof gpsStop === 'function') gpsStop();
  if (typeof stopCamera === 'function') stopCamera();
  showToast('☯ Đã tắt dò yêu. Nhấn Thái Cực để dò tiếp.', 3000);
}
/* Bật lại camera nếu đã tắt khi dừng dò */
function baguaCamOn() {
  if (typeof displayModeActive !== 'undefined' && displayModeActive === 'camera' && typeof startCamera === 'function') startCamera();
}

/* ★ v1.66: Phục yêu thành công — yêu thú xoáy vào vòng lưỡng nghi rồi tan biến */
function baguaSealAnim() {
  var item = document.getElementById('ar-creature');
  var core = document.getElementById('bagua-core');
  var box = document.getElementById('bagua-btn');
  if (!item || !core) return;
  var r = item.getBoundingClientRect(), c = core.getBoundingClientRect();
  item.id = 'ar-sealing';
  document.body.appendChild(item);
  item.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;bottom:auto;width:' + r.width + 'px;'
    + 'transform:none;opacity:1;visibility:visible;z-index:9000;pointer-events:none;'
    + 'transition:transform .85s cubic-bezier(.55,0,.85,.35),opacity .85s ease-in,filter .85s';
  var dx = c.left + c.width / 2 - (r.left + r.width / 2), dy = c.top + c.height / 2 - (r.top + r.height / 2);
  requestAnimationFrame(function() {
    requestAnimationFrame(function() {
      item.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) rotate(540deg) scale(.04)';
      item.style.opacity = '0';
      item.style.filter = 'brightness(2.6) saturate(0)';
    });
  });
  if (box) box.classList.add('sealing');
  setTimeout(function() { item.remove(); if (box) box.classList.remove('sealing'); }, 1000);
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

/* ★ v1.83: nhắc chạm vòng thái cực để gương dò yêu
   - sau khi bắt/trượt xong mà gương đứng yên
   - hoặc 3 phút không thao tác trên màn gương */
var BAGUA_NUDGE = {last: Date.now(), timer: null};
function baguaNudge(force) {
  var ar = document.getElementById('screen-ar');
  if (!ar || !ar.classList.contains('active')) return;
  if (typeof _state !== 'undefined' && _state !== 'idle') return;
  if (document.querySelector('#result-modal.active, #story, #tour, #jade-fx, #splash')) return;
  var box = document.getElementById('bagua-btn');
  if (box) {
    box.classList.remove('nudge');
    void box.offsetWidth;
    box.classList.add('nudge');
    setTimeout(function() { box.classList.remove('nudge'); }, 6200);
  }
  if (typeof showToast === 'function') showToast('☯ Chạm vào vòng thái cực giữa gương để bắt đầu dò yêu' + (typeof gpsOn === 'function' && !gpsOn() ? ' (GPS chỉ bật khi dò yêu để tiết kiệm pin)' : ''), 4500);
  if (typeof SFX !== 'undefined') SFX.play('chime', 4);
  BAGUA_NUDGE.last = Date.now();
}
(function baguaNudgeInit() {
  ['pointerdown', 'keydown'].forEach(function(t) {
    document.addEventListener(t, function() { BAGUA_NUDGE.last = Date.now(); }, true);
  });
  BAGUA_NUDGE.timer = setInterval(function() {
    if (document.hidden) return;
    if (Date.now() - BAGUA_NUDGE.last >= 180000) baguaNudge();
  }, 15000);
})();
