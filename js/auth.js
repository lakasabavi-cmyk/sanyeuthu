/* Supabase browser authentication. The publishable key is intended for client use. */
var AUTH_SUPABASE_URL = 'https://uowxoiuyviwhlsvrmbbp.supabase.co';
var AUTH_SUPABASE_KEY = 'sb_publishable_jQeeEO35my8R_9-Tkq9qdg_WUwDme3M';
var authClient = window.supabase
  ? window.supabase.createClient(AUTH_SUPABASE_URL, AUTH_SUPABASE_KEY, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true
      }
    })
  : null;
var _authUserId = null;
var _passwordRecovery = false;

function getAuthRedirectUrl() {
  return window.location.origin + window.location.pathname;
}

function applyAuthUser(user, showWelcome) {
  if (!user) return;
  /* ★ v1.56: Nạp đúng dữ liệu của tài khoản này, không dùng lại đồ của người trước ★ */
  var switched = switchStateToUser(user.id);
  var cloudLocalAt = GS._at || 0;   /* ★ v2.01: mốc lưu của bản trên máy, để so với bản trên máy chủ */
  if (switched) {
    if (typeof leaveRealm === 'function') leaveRealm();
    if (typeof cleanupAfterResult === 'function') cleanupAfterResult();
    _fledCreature = null;
  }
  var previousUser = GS.user;
  var metadata = user.user_metadata || {};
  var name = metadata.display_name || metadata.full_name || metadata.name
    || (user.email ? user.email.split('@')[0] : 'Người chơi');
  var sameUser = previousUser && previousUser.id === user.id;

  GS.user = {
    id: user.id,
    email: user.email || '',
    name: name,
    accountName: sameUser && previousUser.accountName
      ? previousUser.accountName
      : name,
    avatar: sameUser ? previousUser.avatar : undefined,
    avatarType: sameUser ? previousUser.avatarType : undefined,
    avatarData: sameUser ? previousUser.avatarData : undefined,
    provider: user.app_metadata && user.app_metadata.provider
  };
  if (typeof shrinkStoredAvatar === 'function') shrinkStoredAvatar();
  _authUserId = user.id;
  saveState();
  if (switched) {
    if (checkDailyReset()) splashAfter(function() { showToast('🌅 Chúc ngày mới! Thêm đồ ăn uống cho linh thú!', 5000); });
    petRingRender(true);
  }

  if (!document.getElementById('screen-ar').classList.contains('active')) {
    /* ★ v1.77: màn nạp âm dương, nạp xong (tối đa 5 giây) thì vỡ tung ra màn home */
    if (typeof splashShow === 'function') splashShow();
    showScreen('screen-ar');
  } else {
    updateHUD();
  }

  if (showWelcome) {
    /* ★ v1.78: lần đầu đăng nhập xem truyền thuyết + hướng dẫn trước */
    splashAfter(function() { storyMaybe(function() {
      showToast('Đăng nhập thành công! Chào ' + getAccountName() + '!', 3000);
      setTimeout(showCompassPrompt, 500);
    }); });
  } else {
    splashAfter(function() { storyMaybe(); });
  }
  if (typeof cloudSync === 'function') cloudSync(user.id, cloudLocalAt);
}

function initAuth() {
  if (!authClient) {
    console.error('Không tải được Supabase Auth SDK.');
    showToast('Không tải được dịch vụ đăng nhập. Hãy kiểm tra kết nối mạng và tải lại trang.', 5000);
    return;
  }

  authClient.auth.onAuthStateChange(function(event, session) {
    if (event === 'PASSWORD_RECOVERY') {
      /* Bấm link trong thư quên mật khẩu: hiện form đặt mật khẩu mới, chưa vào game */
      _passwordRecovery = true;
      showScreen('screen-login');
      var lf=document.getElementById('login-form'),rf=document.getElementById('register-form'),sf=document.getElementById('reset-form');
      if(lf)lf.style.display='none'; if(rf)rf.style.display='none'; if(sf)sf.style.display='';
      showToast('Hãy đặt mật khẩu mới cho tài khoản của bạn.',5000);
      return;
    }
    if (session && session.user) {
      var isNewLogin = event === 'SIGNED_IN' && _authUserId !== session.user.id;
      applyAuthUser(session.user, isNewLogin);
    } else if (event === 'SIGNED_OUT') {
      _authUserId = null;
      if (typeof cloudReset === 'function') cloudReset();
      if (typeof leaveRealm === 'function') leaveRealm();
      if (typeof cleanupAfterResult === 'function') cleanupAfterResult();
      clearStateForLogout();
      if (!document.getElementById('screen-login').classList.contains('active')) {
        showScreen('screen-login');
      }
    }
  });

  authClient.auth.getSession().then(function(result) {
    if (result.error) {
      console.error('Không thể đọc phiên Supabase:', result.error.message);
      showToast('Không thể khôi phục phiên đăng nhập: ' + result.error.message, 5000);
      return;
    }
    if (result.data.session && !_passwordRecovery) applyAuthUser(result.data.session.user, false);
  }).catch(function(error) {
    console.error('Không thể khôi phục phiên Supabase:', error);
    showToast('Không thể khôi phục phiên đăng nhập. Hãy tải lại trang.', 5000);
  });
}

function setAuthButtonsDisabled(disabled) {
  var buttons = document.querySelectorAll('#screen-login button');
  for (var i = 0; i < buttons.length; i++) buttons[i].disabled = disabled;
}

function showAuthError(prefix, error) {
  var message = error && error.message ? error.message : 'Lỗi không xác định';
  console.error(prefix + ':', error);
  showToast(prefix + ': ' + message, 5000);
}
