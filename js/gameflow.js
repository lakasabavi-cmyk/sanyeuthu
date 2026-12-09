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
  AREA_BALLS: 5,
  MAX_ESCAPE: 5,
  MAX_FAILS_PER_CREATURE: 3,
  RESET_MS: 60 * 60 * 1000,
  MOVE_METERS: 50
};

/* ================================================================
   ★★★ AREA STATE — GPS cho 50m area reset ★★★
   ================================================================ */
function initArea() {
  if (GS.area && GS.area.totalBalls < FLOW.AREA_BALLS) {
    GS.area.totalBalls = FLOW.AREA_BALLS;
    GS.area.totalCreatures = FLOW.AREA_CREATURES;
    saveState();
  }
  if (!GS.area) {
    GS.area = {caught:0, escaped:0, ballsTaken:0,
      totalBalls:FLOW.AREA_BALLS, totalCreatures:FLOW.AREA_CREATURES,
      lastReset:Date.now(), lat:playerLat||0, lng:playerLng||0};
    saveState();
  }
}

function resetArea() {
  GS.area = {caught:0, escaped:0, ballsTaken:0,
    totalBalls:FLOW.AREA_BALLS, totalCreatures:FLOW.AREA_CREATURES,
    lastReset:Date.now(), lat:playerLat||0, lng:playerLng||0};
  saveState(); updateAreaStatus();
}

function isAreaExhausted() {
  if (!GS.area) return false;
  return GS.area.caught >= FLOW.AREA_CREATURES || GS.area.escaped >= FLOW.MAX_ESCAPE;
}

function isBallAreaExhausted() {
  return !GS.area || GS.area.ballsTaken >= GS.area.totalBalls;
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
    + '<div class="as-row"><span class="as-icon">🎯</span><span class="as-label">Bùa:</span><span class="as-val ball" id="as-balls">2</span></div>'
    + '<div class="as-row"><span class="as-icon">⏱</span><span class="as-label">Reset:</span><span class="as-val reset" id="as-reset">--:--</span></div>';
  var hudTr = document.querySelector('.hud-tr');
  if (hudTr) hudTr.insertBefore(el, hudTr.firstChild);
}

function updateAreaStatus() {
  initArea();
  var cr = document.getElementById('as-creatures');
  if (cr) { var r = Math.max(0, FLOW.AREA_CREATURES - (GS.area.caught + GS.area.escaped)); cr.textContent = r; cr.className = 'as-val creature' + (r <= 0 ? ' empty' : ''); }
  var bl = document.getElementById('as-balls');
  if (bl) { var b = Math.max(0, GS.area.totalBalls - GS.area.ballsTaken); bl.textContent = b; bl.className = 'as-val ball' + (b <= 0 ? ' empty' : ''); }
  var rs = document.getElementById('as-reset');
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
   dò yêu, tự rời khi khu vực đã hết yêu thú và bùa (hoặc đăng xuất). ★ */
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

  initArea();
  var fresh = false;
  if (isResetDue() || hasMovedEnough()) { resetArea(); fresh = true; }

  var cr = FLOW.AREA_CREATURES - (GS.area.caught + GS.area.escaped);
  var bl = GS.area.totalBalls - GS.area.ballsTaken;
  if (cr <= 0 && bl <= 0) {
    showToast('🗺️ Đã hết yêu thú và bùa trong khu vực, vui lòng chờ reset map hoặc chuyển sang khu vực khác (cách tối thiểu 50m) để tiếp tục.', 6000);
    leaveRealm();
    return;
  }
  if (entering || fresh) {
    showToast('☯ ' + (fresh ? 'Khu vực mới! ' : 'Vào bí cảnh! ') + Math.max(0, cr) + ' yêu thú + ' + Math.max(0, bl) + ' bùa. Đi theo mũi đỏ của gương để tìm.', 4500);
  }

  requestDeviceMotion();
  _findType = (bl > 0 && cr <= 0) ? 'ball' : (cr > 0 && bl <= 0) ? 'creature' : (Math.random() < 0.4 ? 'ball' : 'creature');
  _guideHeading = Math.random() * 360;
  _state = 'searching';
  _moveTime = 0;
  _triggerSec = 30 + Math.random() * 90;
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
      hint.textContent = !moving ? 'Hãy di chuyển theo hướng gương bát quái chỉ để tìm yêu'
        : off ? 'Yêu khí yếu dần… quay về hướng mũi đỏ của gương'
        : 'Yêu khí đang mạnh lên, tiếp tục đi theo gương...';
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

  if (_findType === 'creature') spawnCreatureItem();
  else spawnBallItem();
  updateRealmUI();

  startOrientationTracking();
  var txt = _findType === 'ball' ? 'bùa' : 'yêu thú';
  if (displayModeActive === 'screen') showToast('☯ Gương rung lên — phát hiện ' + txt + '!', 4000);
  else {
    if (ring) ring.classList.add('detected');
    showToast('☯ Gương rung lên — ' + txt + ' ở rất gần, xoay camera theo mũi đỏ của gương', 5000);
  }
}

function spawnCreatureItem(existingCreature) {
  var creature = existingCreature || generateCreature();
  GS.currentTarget = creature;
  if (typeof SFX !== 'undefined') SFX.play('spawn');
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

  /* ★ Không còn hàng advantage riêng — gộp vào ball buttons ★ */
  updateBallButtonsWithAdvantage(creature.element);
}

function updateBallButtonsWithAdvantage(creatureElement) {
  var row = document.getElementById('ar-balls-row');
  if (!row) return;
  if (!GS.inventory) GS.inventory = {};
  if (!GS.selectedBall) GS.selectedBall = 'KIM';

  var html = '';
  var bk = BALL_KEYS || ['KIM','MOC','THUY','HOA','THO'];
  for (var i = 0; i < bk.length; i++) {
    var key = bk[i];
    var b = BALLS[key];
    var count = GS.inventory[key] || 0;
    var sel = GS.selectedBall === key ? ' selected' : '';
    var empty = count <= 0 ? ' empty' : '';
    /* ★ Advantage text trên ball button ★ */
    var adv = creatureElement ? getAdvantageLabel(key, creatureElement) : {color:'#aaa', bonus:'—'};
    html += '<div class="ball-item' + sel + empty + '" onclick="selectBall(\'' + key + '\')">';
    html += '<div class="ball-icon">' + b.icon + '</div>';
    html += '<div class="ball-name" style="color:' + b.color + '">' + b.name.replace('Bùa ','') + '</div>';
    html += '<div class="ball-count">' + count + '</div>';
    if (creatureElement) {
      html += '<div class="ball-adv" style="color:' + adv.color + '">' + adv.bonus + '</div>';
    }
    html += '</div>';
  }
  row.innerHTML = html;
}

function spawnBallItem() {
  initArea();
  var bk = BALL_KEYS || ['KIM', 'MOC', 'THUY', 'HOA', 'THO'];
  var ballKey = bk[Math.floor(Math.random() * bk.length)];
  var ball = BALLS[ballKey];
  GS._pendingBall = ballKey;

  removeItemFromAR();

  var overlay = document.createElement('div');
  overlay.className = 'ar-item ar-ball';
  overlay.id = 'ar-creature';
  overlay.style.left = '50%';
  overlay.onclick = function(ev) { ev.stopPropagation(); collectBallItem(GS._pendingBall); };
  overlay.innerHTML =
    '<div class="bp-art"><svg viewBox="0 0 100 100" width="110" height="110">'
    + '<defs><radialGradient id="bpG" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="' + ball.color + '" stop-opacity="0.5"/><stop offset="100%" stop-color="' + ball.color + '" stop-opacity="0"/></radialGradient></defs>'
    + '<circle cx="50" cy="50" r="45" fill="url(#bpG)" class="bp-glow"/>'
    + '<circle cx="50" cy="50" r="28" fill="' + ball.color + '" opacity="0.85" stroke="#fff" stroke-width="2"/>'
    + '<text x="50" y="58" text-anchor="middle" font-size="26">' + ball.icon + '</text></svg></div>'
    + '<div class="bp-name" style="color:' + ball.color + '">' + ball.icon + ' ' + ball.name + '</div>'
    + '<div class="ac-ground" aria-hidden="true"></div>';
  document.getElementById('screen-ar').appendChild(overlay);
  _lockedHeading = _guideHeading;
  _lockedPitch = randomItemPitch();
  showSearchOverlay();
  setBallHint(false);
}

/* ================================================================
   ★★★ ORIENTATION TRACKING — Quay camera → hiện/ẩn item ★★★
   ★ Item ở locked heading, mũi tên hướng quay về
   ================================================================ */
function startOrientationTracking() {
  stopOrientationTracking();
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

    /* Ball: gợi ý nhấn vào bùa khi bùa đang trong khung hình */
    if (_findType === 'ball') setBallHint(visible);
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
  } else {
    setBallHint(true);
  }
}

function setBallHint(found) {
  var hint = document.getElementById('so-hint');
  if (!hint) return;
  if (found) {
    var ball = BALLS[GS._pendingBall];
    var el = ball ? ball.name.replace(/^Bùa\s+/, '') : '';
    hint.textContent = 'Phát hiện bùa hệ ' + el + ', chạm gương bát quái hoặc vào bùa để nhặt';
  } else {
    hint.textContent = 'Hãy di chuyển theo hướng gương bát quái chỉ để tìm yêu';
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
   ★★★ COLLECT BALL — 100% không trừ bùa ★★★
   ================================================================ */
function collectBallItem(ballKey) {
  initArea();
  if (!GS.inventory) GS.inventory = {};
  GS.inventory[ballKey] = (GS.inventory[ballKey] || 0) + 1;
  GS.area.ballsTaken++;

  cleanupAfterResult();
  saveState(); renderBalls(); updateAreaStatus();

  var ball = BALLS[ballKey];
  showResult('🎯', 'Đã nhận được bùa!', 'Nhận được <strong style="color:' + ball.color + '">1 ' + ball.name + '</strong>', 'ok');

  setTimeout(function() {
    var cr = FLOW.AREA_CREATURES - (GS.area.caught + GS.area.escaped);
    var bl = GS.area.totalBalls - GS.area.ballsTaken;
    if (cr <= 0 && bl <= 0) setTimeout(showAreaExhausted, 1500);
  }, 2000);
}

/* ================================================================
   ★★★ CLEANUP — Về idle, mũi tên biến mất ★★★
   ================================================================ */
function cleanupAfterResult() {
  _state = 'idle';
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
  setTimeout(function() { if (typeof SFX !== 'undefined') SFX.play('success'); }, 350);
  initArea(); GS.area.caught++;
  cleanupAfterResult();
  saveState(); updateAreaStatus();
  showToast('✅ Đã bắt được ' + creature.name + '!', 4000);
  setTimeout(function() {
    if (isAreaExhausted() && isBallAreaExhausted()) setTimeout(showAreaExhausted, 1500);
  }, 2000);
}

function onCaptureFail(creature) {
  setTimeout(function() { if (typeof SFX !== 'undefined') SFX.play('fail'); }, 350);
  initArea();

  /* Chưa đủ số lần trượt: yêu thú trốn sang chỗ khác, chưa trừ số lượng */
  if ((creature.fails || 0) < FLOW.MAX_FAILS_PER_CREATURE) {
    cleanupAfterResult();
    _fledCreature = creature;
    saveState(); updateAreaStatus();
    showToast('💨 Yêu thú trốn sang chỗ khác! Còn ' + (FLOW.MAX_FAILS_PER_CREATURE - creature.fails) + ' lần thử.', 4000);
    return;
  }

  GS.area.escaped++;
  cleanupAfterResult();
  saveState(); updateAreaStatus();
  showToast('💔 Yêu thú đã chạy thoát! Gương bát quái sẽ dò tiếp.', 4000);
  setTimeout(function() {
    if (isAreaExhausted() && isBallAreaExhausted()) setTimeout(showAreaExhausted, 1500);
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
  showToast('👀 Yêu thú xuất hiện ở hướng khác, hãy tìm lại!', 4000);
}

/* ================================================================
   ★★★ HẾT KHU VỰC ★★★
   ================================================================ */
function showAreaExhausted() {
  leaveRealm();
  var m = document.getElementById('result-modal');
  if (!m) return;
  document.getElementById('result-icon').innerHTML = '🗺️';
  document.getElementById('result-title').innerHTML = 'Đã hết yêu thú và bùa!';
  document.getElementById('result-sub').innerHTML = 'Vui lòng chờ reset map hoặc chuyển sang khu vực khác (cách tối thiểu <strong>50m</strong>) để tiếp tục.';
  document.getElementById('result-btn').className = 'result-btn fail';
  m.classList.add('active');
}
