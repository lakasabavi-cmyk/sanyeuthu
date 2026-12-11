/* ============================================================
   gameflow.js — AR Flow hoàn chỉnh
   ★ v2.0: 1 flow duy nhất
   ★ GPS = area tracking (50m) + hiển thị số lượng + reset timer
   ★ Di chuyển THẬT (DeviceMotion) bắt buộc 30-120s
   ★ Crosshair đỏ → chờ 10-30s → item KHÓA vị trí
   ★ Mũi tên hướng dẫn quay camera về vị trí khóa
   ★ Căn tâm → bắt/nhặt
   ============================================================ */

var FLOW = {
  AREA_CREATURES: 5,
  MAX_ESCAPE: 5,
  MAX_FAILS_PER_CREATURE: 3,
  RESET_MS: 60 * 60 * 1000,
  MOVE_METERS: 50
};

/* ================================================================
   ★★★ AREA STATE — GPS cho 50m area reset ★★★
   ================================================================ */
function initArea() {
  if (!GS.area) {
    GS.area = {caught:0, escaped:0, totalCreatures:FLOW.AREA_CREATURES,
      lastReset:Date.now(), lat:playerLat||0, lng:playerLng||0};
    saveState();
  }
}

function resetArea() {
  GS.area = {caught:0, escaped:0, totalCreatures:FLOW.AREA_CREATURES,
    lastReset:Date.now(), lat:playerLat||0, lng:playerLng||0};
  saveState(); updateAreaStatus();
}

/* ★ v1.99: số yêu thú mỗi khu vực nhân hệ số vận động (giờ vàng, cuối tuần, công viên) */
function areaCap() { return FLOW.AREA_CREATURES * (typeof boostMult === 'function' ? boostMult() : 1); }
function isAreaExhausted() {
  if (!GS.area) return false;
  return GS.area.caught >= areaCap() || GS.area.escaped >= FLOW.MAX_ESCAPE;
}

function isResetDue() {
  return !GS.area || (Date.now() - GS.area.lastReset) >= FLOW.RESET_MS;
}

function hasMovedEnough() {
  if (!GS.area || !GS.area.lat || !GS.area.lng) return true;
  return calcGPSDist(GS.area.lat, GS.area.lng, playerLat, playerLng) >= FLOW.MOVE_METERS;
}

function getTimeUntilReset() {
  return !GS.area ? 0 : Math.max(0, FLOW.RESET_MS - (Date.now() - GS.area.lastReset));
}

function formatResetTime(ms) {
  var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return (h > 0 ? h + ':' : '') + (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
}

function calcGPSDist(lat1, lng1, lat2, lng2) {
  var R = 6371000, dLat = (lat2 - lat1) * Math.PI / 180, dLng = (lng2 - lng1) * Math.PI / 180;
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/* ================================================================
   ★★★ AREA STATUS WIDGET ★★★
   ================================================================ */
function createAreaStatusWidget() {
  var old = document.getElementById('area-status');
  if (old) old.remove();
  var el = document.createElement('div');
  el.className = 'area-status'; el.id = 'area-status';
  el.innerHTML =
    '<div class="as-row"><span class="as-icon">🐾</span><span class="as-label">Yêu thú:</span><span class="as-val creature" id="as-creatures">2</span></div>'
    + '<div class="as-row"><span class="as-icon">⏱</span><span class="as-label">Reset:</span><span class="as-val reset" id="as-reset">--:--</span></div>'
    + '<div class="as-row as-boost" id="as-boost"></div>'
    + '<div class="as-row" id="as-zone" style="display:none"></div>'
    + '<button class="as-auto" id="as-auto" style="display:none" onclick="autoStart()">🤖 Tự bắt yêu</button>';
  var hudTr = document.querySelector('.hud-tr');
  if (hudTr) hudTr.insertBefore(el, hudTr.firstChild);
}

function updateAreaStatus() {
  initArea();
  var cr = document.getElementById('as-creatures');
  if (cr) { var r = Math.max(0, areaCap() - (GS.area.caught + GS.area.escaped)); cr.textContent = r; cr.className = 'as-val creature' + (r <= 0 ? ' empty' : ''); }
  var rs = document.getElementById('as-reset');
  if (typeof boostRender === 'function') boostRender();
  if (typeof zoneRender === 'function') zoneRender();
  if (typeof zoneTick === 'function' && typeof ZONE !== 'undefined' && !ZONE.ws) setTimeout(zoneTick, 1500);
  if (rs) { var t = getTimeUntilReset(); if (t <= 0) { rs.textContent = 'Sẵn sàng!'; rs.className = 'as-val reset ready'; } else { rs.textContent = formatResetTime(t); rs.className = 'as-val reset'; } }
}

var _areaTimer = null;
function startAreaStatusTimer() {
  createAreaStatusWidget(); updateAreaStatus();
  if (_areaTimer) clearInterval(_areaTimer);
  _areaTimer = setInterval(updateAreaStatus, 1000);
}

/* ================================================================
   ★★★ COMPASS — Manual toggle (GPS cho area) ★★★
   ================================================================ */
var _compassOn = false;

/* ★ v1.63: không còn nút Vào/Rời bí cảnh — gương bát quái tự vào khi
   dò yêu, tự rời khi khu vực đã hết yêu thú (hoặc đăng xuất). ★ */
function enterRealm() {
  if (_compassOn) return;
  _compassOn = true;
  requestDeviceOrientation();
  requestDeviceMotion();
  initArea();
  startAreaStatusTimer();
  if (isResetDue() || hasMovedEnough()) resetArea();
  updateRealmUI();
  saveState();
}

function leaveRealm() {
  if (!_compassOn) return;
  _compassOn = false;
  if (typeof gpsStop === 'function') gpsStop();
  var asEl = document.getElementById('area-status');
  if (asEl) asEl.remove();
  if (_areaTimer) { clearInterval(_areaTimer); _areaTimer = null; }
  if (_state !== 'idle') cleanupAfterResult();
  _fledCreature = null;
  updateRealmUI();
  saveState();
}

function updateRealmUI() {
  var cs = document.getElementById('compass-status');
  if (cs) cs.textContent = _compassOn ? '☯ Trong bí cảnh' : '☯ Ngoài bí cảnh';
  if (typeof baguaRefresh === 'function') baguaRefresh();
  if (typeof petRingInfo === 'function') petRingInfo();
}

/* ★★★ Request DeviceOrientation Permission ★★★ */
var _oriPermissionGranted = false;
var _motionPermissionGranted = false;

function requestDeviceMotion() {
  if (_motionPermissionGranted) return;
  if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
    DeviceMotionEvent.requestPermission()
      .then(function(state) {
        _motionPermissionGranted = state === 'granted';
        if (!_motionPermissionGranted) showToast('⚠️ Chưa được cấp quyền cảm biến chuyển động.', 3000);
      })
      .catch(function() {
        showToast('⚠️ Không thể bật cảm biến chuyển động.', 3000);
      });
  } else {
    _motionPermissionGranted = true;
  }
}

function requestDeviceOrientation() {
  if (_oriPermissionGranted) return;

  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    /* iOS 13+ — cần user gesture */
    DeviceOrientationEvent.requestPermission()
      .then(function(state) {
        if (state === 'granted') {
          _oriPermissionGranted = true;
          setupOrientationListener();
          showToast('✅ La bàn cảm biến OK!', 2000);
        } else {
          showToast('⚠️ Cần cho phép la bàn trong Cài đặt!', 3000);
        }
      })
      .catch(function() {
        showToast('⚠️ Lỗi quyền la bàn!', 3000);
      });
  } else {
    /* Android / Desktop */
    _oriPermissionGranted = true;
    setupOrientationListener();
  }
}

/* ★ Listener nền — luôn ghi heading ★ */
var _globalHeading = 0;
var _globalPitch = 0;
var _orientationLastSeenAt = 0;
var _orientationAbsoluteLastSeenAt = 0;
var _orientationListenersReady = false;
function getScreenOrientationAngle() {
  var angle = window.screen && window.screen.orientation
    ? window.screen.orientation.angle
    : window.orientation;
  return ((angle || 0) % 360 + 360) % 360;
}
function setPitchFromOrientation(beta, gamma) {
  var angle = getScreenOrientationAngle();
  if (angle === 90) _globalPitch = gamma == null ? _globalPitch : gamma;
  else if (angle === 270) _globalPitch = gamma == null ? _globalPitch : -gamma;
  else if (angle === 180) _globalPitch = beta == null ? _globalPitch : -beta;
  else _globalPitch = beta == null ? _globalPitch : beta - 90;
}
function shortestAngleDelta(angle) {
  return ((angle + 180) % 360 + 360) % 360 - 180;
}
/* Orientation sensors use different axes when the Android screen rotates. */
function updateOrientationPitch(e) {
  setPitchFromOrientation(e.beta, e.gamma);
}
function updateOrientation(e, absolute) {
  var hasHeading = e.webkitCompassHeading != null || e.alpha != null;
  if (!hasHeading) return;
  if (absolute) _orientationAbsoluteLastSeenAt = Date.now();
  else if (Date.now() - _orientationAbsoluteLastSeenAt < 2000) return;

  if (e.webkitCompassHeading != null && e.webkitCompassHeading !== undefined) {
    _globalHeading = e.webkitCompassHeading;
  } else if (e.alpha != null) {
    _globalHeading = (360 - e.alpha + 360) % 360;
  }
  updateOrientationPitch(e);
  _orientationLastSeenAt = Date.now();
}
function setupOrientationListener() {
  if (_orientationListenersReady) return;
  _orientationListenersReady = true;
  window.addEventListener('deviceorientationabsolute', function(e) {
    updateOrientation(e, true);
  }, true);
  window.addEventListener('deviceorientation', function(e) {
    updateOrientation(e, false);
  }, true);
}

/* Bật cảm biến hướng (từ hộp gợi ý sau đăng nhập) — không tự vào bí cảnh */
function activateCompass() { requestDeviceOrientation(); requestDeviceMotion(); }

/* ================================================================
   ★★★ GAME STATE MACHINE ★★★
   idle → searching → detected → scanning → result → idle
   ================================================================ */
var _state = 'idle';
var _findType = 'creature';
var _lockedHeading = 0;
var _lockedPitch = 0;

/* Độ cao của item so với đường chân trời: tránh chúc thẳng xuống đất hoặc lên trần */
function randomItemPitch() {
  var m = CONFIG.MAX_ITEM_PITCH;
  return (Math.random() * 2 - 1) * m;
}
var _triggerSec = 0;
var _moveTime = 0;
var _lastMotionTs = 0;
var _accelHistory = [];
var _motionFn = null;
var _gpsWatchId = null;
var _orientFn = null;
var _detectTimer = null;

/* ================================================================
   ★★★ GƯƠNG BÁT QUÁI — Search Start ★★★
   ================================================================ */
function setSearchSpinning(on) {
  if (typeof baguaRefresh === 'function') baguaRefresh();
}

function startSearchPhase() {
  if (_state === 'searching') return;
  if (_state === 'detected' || _state === 'scanning') cleanupAfterResult();
  var entering = !_compassOn;
  if (entering) enterRealm();
  if (typeof gpsStart === 'function') gpsStart();   /* ★ v1.98: GPS chỉ bật khi dò yêu */

  initArea();
  var fresh = false;
  if (isResetDue() || hasMovedEnough()) { resetArea(); fresh = true; }

  if (typeof parkCheck === 'function') parkCheck();
  var cr = areaCap() - (GS.area.caught + GS.area.escaped);
  if (cr <= 0) {
    showToast('🗺️ Đã hết yêu thú trong khu vực, vui lòng chờ reset map hoặc chuyển sang khu vực khác (cách tối thiểu 50m) để tiếp tục.', 6000);
    leaveRealm();
    return;
  }
  if (entering || fresh) {
    showToast('☯ ' + (fresh ? 'Khu vực mới! ' : 'Vào bí cảnh! ') + Math.max(0, cr) + ' yêu thú. Đi theo mũi đỏ của gương để tìm.', 4500);
  }

  requestDeviceMotion();
  _findType = 'creature';
  _guideHeading = Math.random() * 360;
  _state = 'searching';
  _moveTime = 0;
  _triggerSec = (30 + Math.random() * 90) / (typeof boostMult === 'function' ? boostMult() : 1);   /* ★ v1.99: gặp yêu nhanh hơn khi có hệ số */
  _accelHistory = [];

  removeRotationGuide();
  showSearchOverlay();
  startMovementDetection();
  startSearchRing();
  setSearchSpinning(true);
  updateRealmUI();
}

/* ================================================================
   ★★★ SEARCH OVERLAY — 🔍 xoay vòng + text ★★★
   ================================================================ */
function showSearchOverlay() {
  removeSearchOverlay();
  var el = document.createElement('div');
  el.className = 'search-overlay';
  el.id = 'search-overlay';
  el.innerHTML =
    '<div class="so-hint" id="so-hint">Hãy di chuyển theo hướng gương bát quái chỉ để tìm yêu</div>';
  document.getElementById('screen-ar').appendChild(el);
  if (typeof mqFit === 'function') mqFit(document.getElementById('so-hint'));
}

function removeSearchOverlay() {
  var el = document.getElementById('search-overlay');
  if (el) el.remove();
}

/* ================================================================
   ★★★ MOVEMENT DETECTION — Di chuyển THẬT ★★★
   ★ DeviceMotion = cảm biến gia tốc
   ★ GPS = backup (cũng track cho area 50m)
   ================================================================ */
function startMovementDetection() {
  /* Con quay hồi chuyển (rotationRate) + gia tốc: hoạt động tốt trong nhà, không cần GPS */
  var gyroHistory = [];
  _lastMotionTs = 0;
  _motionFn = function(e) {
    if (_state !== 'searching') return;
    var now = Date.now();

    var acc = e.accelerationIncludingGravity || e.acceleration;
    if (acc) {
      var mag = Math.sqrt((acc.x || 0) * (acc.x || 0) + (acc.y || 0) * (acc.y || 0) + (acc.z || 0) * (acc.z || 0));
      _accelHistory.push({t: now, v: mag});
    }
    while (_accelHistory.length > 0 && _accelHistory[0].t < now - 2000) _accelHistory.shift();

    var rr = e.rotationRate;
    if (rr) {
      var gm = Math.sqrt((rr.alpha || 0) * (rr.alpha || 0) + (rr.beta || 0) * (rr.beta || 0) + (rr.gamma || 0) * (rr.gamma || 0));
      gyroHistory.push({t: now, v: gm});
    }
    while (gyroHistory.length > 0 && gyroHistory[0].t < now - 1500) gyroHistory.shift();

    if (!acc && !rr) return;

    var movingGyro = false;
    if (gyroHistory.length > 5) {
      var gs = 0;
      for (var j = 0; j < gyroHistory.length; j++) gs += gyroHistory[j].v;
      movingGyro = (gs / gyroHistory.length) > CONFIG.GYRO_MOVE_DPS;
    }

    var movingAcc = false;
    if (_accelHistory.length > 5) {
      var sum = 0;
      for (var i = 1; i < _accelHistory.length; i++) sum += Math.abs(_accelHistory[i].v - _accelHistory[i - 1].v);
      movingAcc = (sum / (_accelHistory.length - 1)) > 0.15;
    }

    var moving = movingGyro || movingAcc;
    if (moving && _lastMotionTs > 0) _moveTime += Math.min(0.5, (now - _lastMotionTs) / 1000) * (typeof baguaMoveFactor === 'function' ? baguaMoveFactor() : 1);
    _lastMotionTs = now;

    var hint = document.getElementById('so-hint');
    if (hint && !document.body.classList.contains('toast-on')) {
      var off = typeof baguaMoveFactor === 'function' && baguaMoveFactor() < 1;
      var txt = !moving ? 'Hãy di chuyển theo hướng gương bát quái chỉ để tìm yêu'
        : off ? 'Yêu khí yếu dần… quay về hướng mũi đỏ của gương'
        : 'Yêu khí đang mạnh lên, tiếp tục đi theo gương...';
      if (hint.textContent !== txt) { hint.textContent = txt; if (typeof mqFit === 'function') mqFit(hint); }
    }

    if (_moveTime >= _triggerSec) triggerDetection();
  };
  window.addEventListener('devicemotion', _motionFn);

  /* GPS chỉ dùng để theo dõi khu vực (50m), không cộng thời gian di chuyển vì trong nhà tín hiệu kém */
  if (navigator.geolocation) {
    _gpsWatchId = navigator.geolocation.watchPosition(function(pos) {
      playerLat = pos.coords.latitude; playerLng = pos.coords.longitude;
    }, function() {}, {enableHighAccuracy: true, maximumAge: 3000, timeout: 15000});
  }

  /* Fallback: nếu không có DeviceMotion (desktop) */
  var fbTimer = setInterval(function() {
    if (_state !== 'searching') { clearInterval(fbTimer); return; }
    if (_lastMotionTs === 0) {
      _moveTime += 1;
      if (_moveTime >= _triggerSec) { clearInterval(fbTimer); triggerDetection(); }
    }
  }, 1000);
}

function stopMovementDetection() {
  if (_motionFn) { window.removeEventListener('devicemotion', _motionFn); _motionFn = null; }
  if (_gpsWatchId !== null && navigator.geolocation) { navigator.geolocation.clearWatch(_gpsWatchId); _gpsWatchId = null; }
}

/* ================================================================
   ★★★ SEARCH RING — Vòng crosshair đổi màu khi đang tìm ★★★
   ================================================================ */
function startSearchRing() {
  var ring = document.getElementById('crosshair-ring');
  if (ring) { ring.style.borderColor = '#ffa726'; ring.style.boxShadow = '0 0 15px rgba(255,167,38,0.5)'; }
}

function stopSearchRing() {
  var ring = document.getElementById('crosshair-ring');
  if (ring) { ring.style.borderColor = ''; ring.style.boxShadow = ''; }
}

/* ================================================================
   ★★★ DETECTION — Crosshair đỏ → chờ 10-30s ★★★
   ================================================================ */
function triggerDetection() {
  if (_state !== 'searching') return;
  _state = 'detected';
  stopMovementDetection();
  stopSearchRing();
  setSearchSpinning(false);
  removeSearchOverlay();
  startScanning();
}

/* ================================================================
   ★★★ SCANNING — Item KHÓA vị trí, mũi tên hướng dẫn ★★★
   ================================================================ */
function startScanning() {
  _state = 'scanning';

  var ring = document.getElementById('crosshair-ring');
  if (ring) { ring.style.borderColor = ''; ring.style.boxShadow = ''; }
  var pulse = document.getElementById('crosshair-pulse');
  if (pulse) pulse.style.borderColor = '';

  spawnCreatureItem();
  updateRealmUI();

  startOrientationTracking();
  if (displayModeActive === 'screen') showToast('☯ Gương rung lên — phát hiện yêu thú! Xoay vòng chọn thú cưng ra trận.', 4000);
  else {
    if (ring) ring.classList.add('detected');
    showToast('☯ Gương rung lên — yêu thú ở rất gần, xoay camera theo mũi đỏ của gương', 5000);
  }
}

function spawnCreatureItem(existingCreature) {
  var creature = existingCreature || generateCreature();
  GS.currentTarget = creature;
  if (typeof SFX !== 'undefined') { SFX.play('spawn'); setTimeout(function() { SFX.play('growl'); }, 350); }
  saveState();
  removeItemFromAR();

  var el = ELEMENTS[creature.element] || ELEMENTS.KIM;
  var realm = typeof getRealm === 'function' ? getRealm(creature.level) : {icon:'🌀', name:''};

  var overlay = document.createElement('div');
  overlay.className = 'ar-item';
  overlay.id = 'ar-creature';
  overlay.style.left = '50%';
  overlay.innerHTML =
    '<div class="ac-info"><div class="ac-name">' + creature.name + '</div>'
    + '<div class="ac-tags">'
    + '<span class="ac-el" style="background:' + el.bg + '">' + el.icon + ' ' + el.name + '</span>'
    + '<span class="ac-lvl">Lv.' + creature.level + ' ' + realm.icon + '</span></div></div>'
    + '<div class="ac-art">' + renderCreatureArt(creature, 130) + '</div>'
    + '<div class="ac-ground" aria-hidden="true"></div>';

  document.getElementById('screen-ar').appendChild(overlay);
  /* Yêu thú ở đúng hướng gương bát quái đã chỉ; trốn thì sang hướng khác */
  _lockedHeading = existingCreature ? (_guideHeading + 90 + Math.random() * 180) % 360 : _guideHeading;
  _guideHeading = _lockedHeading;
  _lockedPitch = randomItemPitch();

  /* ★ Linh thú trận pháp hiện khắc chế + tỉ lệ của thú đang chọn ★ */
  if (typeof petRingInfo === 'function') petRingInfo();
}

/* ================================================================
   ★★★ ORIENTATION TRACKING — Quay camera → hiện/ẩn item ★★★
   ★ Item ở locked heading, mũi tên hướng quay về
   ================================================================ */
/* ================================================================
   ★ v1.97: YÊU NHẢY — khi đã thấy yêu, cứ 3 giây yêu nhảy sang chỗ mới,
   người chơi phải xoay theo để khóa lại vào vòng lưỡng nghi.
   Yêu càng hiếm nhảy càng xa. Không nhảy khi đang chiến đấu, khi chơi ở
   chế độ màn hình (không xoay được máy) hoặc khi cảm biến chưa chạy.
   ================================================================ */
var YEU_HOP_MS = 3000;
var YEU_HOP_STEP = {common:[14, 20], rare:[18, 26], legendary:[24, 34]};
var _yeuHop = {timer:0, next:0, anim:0, hinted:false};

function yeuHopStop() {
  clearInterval(_yeuHop.timer); _yeuHop.timer = 0;
  cancelAnimationFrame(_yeuHop.anim); _yeuHop.anim = 0;
  _yeuHop.next = 0;
}

function yeuHopStart() {
  yeuHopStop();
  _yeuHop.timer = setInterval(yeuHopTick, 200);
}

function yeuHopTick() {
  if (_state !== 'scanning' || _findType !== 'creature' || displayModeActive === 'screen') return;
  if (typeof _battling !== 'undefined' && _battling) { _yeuHop.next = 0; return; }
  if (!_orientationLastSeenAt || Date.now() - _orientationLastSeenAt > 3000) return;
  var now = Date.now();
  /* Đồng hồ 3 giây chỉ chạy khi yêu đang trong khung hình */
  if (!creatureOnScreen) return;
  if (!_yeuHop.next) {
    _yeuHop.next = now + YEU_HOP_MS;
    if (!_yeuHop.hinted) { _yeuHop.hinted = true; showToast('⚡ Yêu thú nhảy liên tục — xoay theo để khóa rồi bắt nhanh!', 3500); }
    return;
  }
  if (now >= _yeuHop.next) { yeuHopJump(); _yeuHop.next = now + YEU_HOP_MS; }
}

function yeuHopJump() {
  var c = GS.currentTarget || {};
  var st = YEU_HOP_STEP[c.rarity] || YEU_HOP_STEP.common;
  var dh = (st[0] + Math.random() * (st[1] - st[0])) * (Math.random() < 0.5 ? -1 : 1);
  var m = CONFIG.MAX_ITEM_PITCH;
  var dp = (Math.random() * 2 - 1) * 8;
  if (_lockedPitch + dp > m || _lockedPitch + dp < -m) dp = -dp;
  var h0 = _lockedHeading, p0 = _lockedPitch, t0 = performance.now(), dur = 420;
  var art = document.querySelector('#ar-creature .ac-art');
  if (art) { art.classList.remove('yeu-hop'); void art.offsetWidth; art.classList.add('yeu-hop'); }
  if (typeof SFX !== 'undefined') SFX.play('click');
  cancelAnimationFrame(_yeuHop.anim);
  (function step() {
    var k = Math.min(1, (performance.now() - t0) / dur);
    var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    _lockedHeading = (h0 + dh * e + 360) % 360;
    _lockedPitch = p0 + dp * e;
    if (_orientFn && _state === 'scanning') _orientFn();
    if (k < 1) _yeuHop.anim = requestAnimationFrame(step);
    else { _yeuHop.anim = 0; _guideHeading = _lockedHeading; }
  })();
}

function startOrientationTracking() {
  stopOrientationTracking();
  yeuHopStart();
  var pitchOrigin = _globalPitch;

  /* ★ Item starts hidden until its compass bearing enters the camera view ★ */
  var item = document.getElementById('ar-creature');
  if (item) { item.style.opacity = '0'; item.style.visibility = 'hidden'; }

  if (displayModeActive === 'screen') {
    showItemAtScreenCenter();
    return;
  }

  /* ★ Check định kỳ — dùng _globalHeading ★ */
  _orientFn = function() {
    if (_state !== 'scanning') return;

    var heading = _globalHeading;
    var diff = ((_lockedHeading - heading + 540) % 360) - 180;
    var absDiff = Math.abs(diff);

    var itemEl = document.getElementById('ar-creature');
    if (!itemEl) return;

    var screen = document.getElementById('screen-ar');
    var screenWidth = screen ? screen.clientWidth : window.innerWidth;
    var screenHeight = screen ? screen.clientHeight : window.innerHeight;
    var pxPerDeg = screenWidth / CONFIG.FOV;
    var pitchDiff = _lockedPitch - shortestAngleDelta(_globalPitch - pitchOrigin);
    var itemX = screenWidth / 2 + diff * pxPerDeg;
    var itemY = screenHeight / 2 - pitchDiff * pxPerDeg;
    var visible = itemX >= 0 && itemX <= screenWidth && itemY >= 0 && itemY <= screenHeight;
    itemEl.style.left = Math.max(0, Math.min(screenWidth, itemX)) + 'px';
    itemEl.style.top = Math.max(0, Math.min(screenHeight, itemY)) + 'px';
    itemEl.style.bottom = 'auto';
    itemEl.style.transform = 'translate(-50%,' + (_findType === 'creature' ? '-58%' : '-40%') + ')';

    if (visible) {
      itemEl.style.opacity = '1';
      itemEl.style.visibility = 'visible';
    } else {
      itemEl.style.opacity = '0';
      itemEl.style.visibility = 'hidden';
    }

    /* Rotation guide: mũi tên 8 hướng, chỉ hiện khi item ngoài khung hình */
    updateRotationGuide(diff, pitchDiff, visible);

    /* Enable capture — CHỈ creature */
    if (_findType === 'creature') {
      var art = itemEl.querySelector('.ac-art');
      var ringEl = document.getElementById('crosshair-ring');
      var artRect = art ? art.getBoundingClientRect() : null;
      var ringRect = ringEl ? ringEl.getBoundingClientRect() : null;
      var targetX = artRect ? artRect.left + artRect.width / 2 : itemX;
      var targetY = artRect ? artRect.top + artRect.height / 2 : itemY;
      var centerX = ringRect ? ringRect.left + ringRect.width / 2 : screenWidth / 2;
      var centerY = ringRect ? ringRect.top + ringRect.height / 2 : screenHeight / 2;
      var screenOffset = Math.sqrt(Math.pow(targetX - centerX, 2) + Math.pow(targetY - centerY, 2));
      /* ☯ Vùng khóa = vòng lưỡng nghi của gương bát quái */
      var lockPx = ringRect && ringRect.width ? ringRect.width / 2 : CONFIG.CROSSHAIR_LOCK_PX;
      creatureOnScreen = visible;
      crosshairLocked = visible && screenOffset <= lockPx;
      currentAccuracy = crosshairLocked
        ? Math.max(0.5, 1 - screenOffset / (lockPx * 2))
        : Math.max(0, 1 - screenOffset / (lockPx * 3));
      if (ringEl) ringEl.classList.toggle('locked', crosshairLocked);
      var capBtn = document.getElementById('capture-btn');
      if (capBtn) {
        if (crosshairLocked) capBtn.classList.remove('disabled');
        else capBtn.classList.add('disabled');
      }
    } else {
      creatureOnScreen = false;
      crosshairLocked = false;
      currentAccuracy = 0;
      var capBtn = document.getElementById('capture-btn');
      if (capBtn) capBtn.classList.add('disabled');
    }

  };

  /* ★ Check mỗi 200ms; fall back to a centered, ground-anchored item if no sensor responds ★ */
  var scanStartedAt = Date.now();
  var checkInterval = setInterval(function() {
    if (_state !== 'scanning') { clearInterval(checkInterval); return; }
    if (_orientationLastSeenAt && Date.now() - _orientationLastSeenAt < 3000) {
      _orientFn();
    } else if (Date.now() - scanStartedAt >= 5000) {
      showItemAtScreenCenter();
    }
  }, 200);
}

function showItemAtScreenCenter() {
  var item = document.getElementById('ar-creature');
  if (item) {
    item.style.left = '50%';
    item.style.top = '50%';
    item.style.bottom = 'auto';
    item.style.transform = 'translate(-50%,' + (_findType === 'creature' ? '-58%' : '-40%') + ')';
    item.style.opacity = '1';
    item.style.visibility = 'visible';
  }
  if (displayModeActive === 'screen') removeRotationGuide();
  else updateRotationGuide(0, 0, true);
  if (_findType === 'creature') {
    creatureOnScreen = true;
    crosshairLocked = true;
    currentAccuracy = 1;
    var ringC = document.getElementById('crosshair-ring');
    if (ringC) ringC.classList.add('locked');
    var capBtn = document.getElementById('capture-btn');
    if (capBtn) capBtn.classList.remove('disabled');
  }
}

function stopOrientationTracking() {
  /* Interval đã handle cleanup */
}

function stopOrientationTracking() {
  if (_orientFn) { window.removeEventListener('deviceorientation', _orientFn); _orientFn = null; }
}

/* ================================================================
   ★★★ ROTATION GUIDE — Một mũi tên 8 hướng quanh Crosshair ★★★
   dx: lệch ngang (độ, + là bên phải), dy: lệch dọc (độ, + là phía trên)
   ================================================================ */
function updateRotationGuide(dx, dy, visible) {
  var wrap = document.querySelector('.crosshair');
  var ring = document.getElementById('crosshair-ring');
  if (!wrap) return;
  var el = document.getElementById('rg-arrow');
  if (_state !== 'scanning') { removeRotationGuide(); return; }
  if (visible) {
    if (el) el.remove();
    if (ring) ring.classList.remove('detected');
    return;
  }
  if (ring) ring.classList.add('detected');

  var sector = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
  if (!el) {
    el = document.createElement('div');
    el.id = 'rg-arrow';
    el.className = 'rg-arrow';
    el.innerHTML = '<div class="rg-in">' + getArrowSvg(CONFIG.ARROW_STYLE) + '</div>';
    wrap.appendChild(el);
  }
  if (el.getAttribute('data-sector') === String(sector)) return;
  el.setAttribute('data-sector', sector);
  var ang = sector * 45;
  var rad = ang * Math.PI / 180;
  var R = CONFIG.ARROW_RADIUS;
  el.style.transform = 'translate(-50%,-50%) translate(' + (Math.cos(rad) * R).toFixed(1) + 'px,' + (-Math.sin(rad) * R).toFixed(1) + 'px) rotate(' + (-ang) + 'deg)';
}

function removeRotationGuide() {
  var el = document.getElementById('rg-arrow');
  if (el) el.remove();
  var ring = document.getElementById('crosshair-ring');
  if (ring) ring.classList.remove('detected');
}

/* ================================================================
   ★★★ CLEANUP — Về idle, mũi tên biến mất ★★★
   ================================================================ */
function cleanupAfterResult() {
  _state = 'idle';
  stopMovementDetection();   /* ★ v2.01: tắt cả GPS / cảm biến của lượt dò đang dở */
  if (typeof gpsStop === 'function') gpsStop();
  yeuHopStop();
  clearTimeout(_detectTimer); _detectTimer = null;
  setSearchSpinning(false); stopOrientationTracking(); stopSearchRing();
  removeSearchOverlay(); removeRotationGuide(); removeItemFromAR();
  var ring = document.getElementById('crosshair-ring');
  if (ring) { ring.style.borderColor = ''; ring.style.boxShadow = ''; ring.classList.remove('locked'); }
  var pulse = document.getElementById('crosshair-pulse');
  if (pulse) pulse.style.borderColor = '';
  updateRealmUI();
}

function removeItemFromAR() {
  var el = document.getElementById('ar-creature');
  if (el) el.remove();
  var bpBtn = document.getElementById('bp-pickup-btn');
  if (bpBtn) bpBtn.remove();
  var capBtn = document.getElementById('capture-btn');
  if (capBtn) capBtn.classList.add('disabled');
  creatureOnScreen = false; crosshairLocked = false;
  var ringL = document.getElementById('crosshair-ring');
  if (ringL) ringL.classList.remove('locked');
}

function removeCreatureOnAR() { removeItemFromAR(); }

/* ================================================================
   ★★★ KẾT QUẢ BẮT ★★★
   ================================================================ */
function onCaptureSuccess(creature) {
  setTimeout(function() { if (typeof SFX !== 'undefined') SFX.play('success'); }, 1150);
  initArea(); GS.area.caught++;
  cleanupAfterResult();
  saveState(); updateAreaStatus();
  showToast('☯ Đã phong ấn ' + creature.name + ' vào Bát Quái!', 3000);
  setTimeout(function() {
    if (isAreaExhausted()) setTimeout(showAreaExhausted, 1500);
  }, 2000);
}

function onCaptureFail(creature) {
  setTimeout(function() { if (typeof SFX !== 'undefined') SFX.play('fail'); }, 1000);
  initArea();

  /* Chưa đủ số lần trượt: yêu thú trốn sang chỗ khác, chưa trừ số lượng */
  if ((creature.fails || 0) < FLOW.MAX_FAILS_PER_CREATURE) {
    cleanupAfterResult();
    _fledCreature = creature;
    saveState(); updateAreaStatus();
    return;
  }

  GS.area.escaped++;
  cleanupAfterResult();
  saveState(); updateAreaStatus();
  showToast('💔 Yêu thú đã chạy thoát! Gương bát quái sẽ dò tiếp.', 4000);
  setTimeout(function() {
    if (isAreaExhausted()) setTimeout(showAreaExhausted, 1500);
  }, 2000);
}

var _fledCreature = null;

/* Gọi sau khi đóng bảng kết quả: đặt lại yêu thú đã trốn ở hướng mới */
function respawnFledCreature() {
  var creature = _fledCreature;
  _fledCreature = null;
  if (!creature || !_compassOn) return;
  _findType = 'creature';
  _state = 'scanning';
  spawnCreatureItem(creature);
  startOrientationTracking();
  updateRealmUI();
}

/* ================================================================
   ★★★ HẾT KHU VỰC ★★★
   ================================================================ */
function showAreaExhausted() {
  leaveRealm();
  var m = document.getElementById('result-modal');
  if (!m) return;
  document.getElementById('result-icon').innerHTML = '🗺️';
  document.getElementById('result-title').innerHTML = 'Đã hết yêu thú!';
  document.getElementById('result-sub').innerHTML = 'Vui lòng chờ reset map hoặc chuyển sang khu vực khác (cách tối thiểu <strong>50m</strong>) để tiếp tục.';
  document.getElementById('result-btn').className = 'result-btn fail';
  m.classList.add('active');
}
