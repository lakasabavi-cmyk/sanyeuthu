/* ============================================================
   ui.js — UI + Auth + Search + Collection + Profile + Avatar
   ★ v1.40: Avatar picker + Account name + HUD mới
   ============================================================ */

/* ===== SCREEN ===== */
function showScreen(id){
  if(typeof SFX!=='undefined') SFX.play('screen');
  var ss=document.querySelectorAll('.screen');
  for(var i=0;i<ss.length;i++)ss[i].classList.remove('active');
  document.getElementById(id).classList.add('active');
  if(id==='screen-ar'){applyDisplayMode(GS.displayMode||'auto');initGPS();updateHUD();petRingRender();
    /* ★ v1.98: chưa dò yêu thì nhắc chạm vòng thái cực (vòng nhấp nháy) */
    clearTimeout(window._arNudgeT);window._arNudgeT=setTimeout(function(){if(typeof baguaNudge==='function'&&typeof _state!=='undefined'&&_state==='idle')baguaNudge();},2500);}
  if(id==='screen-profile'){updateProfile();if(typeof queFillProfile==='function')queFillProfile();}
  if(id==='screen-que'&&typeof queRender==='function')queRender();
  if(id!=='screen-collection'&&typeof EYE_PICK!=='undefined'&&EYE_PICK){EYE_PICK=false;}
  if(id==='screen-collection')updateCollection();
  if(id==='screen-pills')updatePillBag();
  if(id==='screen-nhanx'&&typeof nhanxRender==='function'){if(typeof lootEnsure==='function')lootEnsure();nhanxRender();}
  if(id==='screen-jade'&&typeof jadeRefresh==='function'){if(typeof jadeEnsure==='function')jadeEnsure();jadeRefresh();}
}

/* ★ v2.01: chữ chạy một dòng — dòng nào dài hơn khung thì chạy ngang cho đọc hết.
   Trả về số ms cần để chạy hết một lượt (0 nếu vừa khung). */
function mqFit(el){
  if(!el) return 0;
  var inn=el.firstElementChild&&el.firstElementChild.classList.contains('mq-in')&&el.childNodes.length===1?el.firstElementChild:null;
  if(!inn){inn=document.createElement('span');inn.className='mq-in';while(el.firstChild)inn.appendChild(el.firstChild);el.appendChild(inn);}
  el.classList.remove('mq');
  el._mqOk=el.clientWidth>0;   /* đang ẩn thì chưa đo được, lần sau đo lại */
  var over=inn.scrollWidth-el.clientWidth;
  if(over<=4||!el.clientWidth) return 0;
  var sec=over/45+2.4;
  el.style.setProperty('--mq-d',-(over+6)+'px');
  el.style.setProperty('--mq-t',sec.toFixed(2)+'s');
  void el.offsetWidth;
  el.classList.add('mq');
  return Math.round(sec*850)+600;
}

var _toastTimer=null;
function showToast(m,d){
  d=d||3000;
  var t=document.getElementById('toast');
  t.textContent=m;
  var ar=document.getElementById('screen-ar');
  t.classList.toggle('on-ar',!!(ar&&ar.classList.contains('active')));
  t.classList.remove('mq');
  if(t.classList.contains('on-ar')) d=Math.max(d,mqFit(t));
  t.classList.add('show');
  document.body.classList.add('toast-on');
  clearTimeout(_toastTimer);
  _toastTimer=setTimeout(function(){t.classList.remove('show');document.body.classList.remove('toast-on');},d);
}

function showCompassPrompt(){
  if(displayModeActive!=='camera'||_oriPermissionGranted) return;
  var prompt=document.getElementById('compass-prompt');
  if(prompt) prompt.classList.add('active');
}

function closeCompassPrompt(){
  var prompt=document.getElementById('compass-prompt');
  if(prompt) prompt.classList.remove('active');
}

function enableCompassFromPrompt(){
  closeCompassPrompt();
  activateCompass();
}

/* ===== HUD ===== */
function updateHUD(){
  var r=getRealm(GS.level);
  /* ★ Name + Level ★ */
  var nameEl=document.getElementById('hud-name');
  if(nameEl) nameEl.textContent=getAccountName();
  var lvEl=document.getElementById('hud-level');
  if(lvEl) lvEl.textContent=GS.level;
  /* ★ Realm ★ */
  var realmEl=document.getElementById('hud-realm');
  if(realmEl) realmEl.textContent=r.icon+' '+r.name;
  /* ★ XP bar ★ */
  document.getElementById('hud-xp-fill').style.width=Math.min(100,(GS.xp/xpForLevel(GS.level))*100)+'%';
}

/* ===== ACCOUNT NAME ===== */
function getAccountName(){
  if(GS.user && GS.user.accountName) return GS.user.accountName;
  if(GS.user && GS.user.email){
    return GS.user.email.split('@')[0];
  }
  return 'Người chơi';
}

function updateAccountName(name){
  if(!GS.user) return;
  GS.user.accountName=name||GS.user.email.split('@')[0];
  saveState();
  updateHUD();
  showToast('✅ Đã đổi tên thành: '+getAccountName(),3000);
}

/* ===== LOGOUT ===== */
function logoutOpen(){var m=document.getElementById('logout-prompt');if(m)m.classList.add('show');}
function logoutClose(){var m=document.getElementById('logout-prompt');if(m)m.classList.remove('show');}
function logoutConfirm(){logoutClose();doLogout(true);}
function doLogout(skipConfirm){
  if(!skipConfirm&&!confirm('Đăng xuất khỏi tài khoản?')) return;
  if(!authClient){showToast('Dịch vụ đăng nhập chưa sẵn sàng.');return;}
  /* ★ v2.01: đẩy tiến trình chưa lưu lên máy chủ trước khi đăng xuất */
  (typeof cloudFlush==='function'?cloudFlush():Promise.resolve())
    .then(function(){return authClient.auth.signOut();})
    .then(function(result){
      if(result.error){
        showAuthError('Đăng xuất thất bại',result.error);
        return;
      }
      if(typeof leaveRealm==='function') leaveRealm();
      if(typeof cleanupAfterResult==='function') cleanupAfterResult();
      clearStateForLogout();
      showScreen('screen-login');
      showToast('Đã đăng xuất',2000);
    })
    .catch(function(error){showAuthError('Đăng xuất thất bại',error);});
}

/* ===== PROFILE ===== */
function updateProfile(){
  if(typeof syncSoundSettings==='function') syncSoundSettings();
  var r=getRealm(GS.level);
  var name=getAccountName();

  /* Avatar */
  var avEl=document.getElementById('profile-avatar');
  if(avEl){
    if(GS.user && GS.user.avatarType==='image' && GS.user.avatarData){
      avEl.innerHTML='<img src="'+GS.user.avatarData+'" style="width:100%;height:100%;object-fit:cover;border-radius:50%">';
    }else if(GS.user && GS.user.avatarType==='creature' && GS.user.avatarData){
      avEl.innerHTML='<img src="'+GS.user.avatarData+'" style="width:100%;height:100%;object-fit:cover;border-radius:50%">';
    }else if(GS.user && GS.user.avatar){
      avEl.textContent=GS.user.avatar;
    }else{
      avEl.textContent='🧙';
    }
  }

  /* Name input */
  var nameInput=document.getElementById('profile-name-input');
  if(nameInput) nameInput.value=name;

  /* Email */
  var emailEl=document.getElementById('profile-email');
  if(emailEl) emailEl.textContent=(GS.user&&GS.user.email)?GS.user.email:'';

  /* Realm + Level */
  document.getElementById('profile-realm').textContent=r.icon+' '+r.name;
  document.getElementById('profile-level').textContent='Level '+GS.level+' — '+GS.xp+'/'+xpForLevel(GS.level)+' XP';

  /* XP bar */
  var xpFill=document.getElementById('profile-xp-fill');
  if(xpFill) xpFill.style.width=Math.min(100,(GS.xp/xpForLevel(GS.level))*100)+'%';

  /* Stats */
  document.getElementById('stat-caught').textContent=GS.caught;
  document.getElementById('stat-failed').textContent=GS.failed;
  var t=GS.caught+GS.failed;
  document.getElementById('stat-rate').textContent=(t>0?Math.round(GS.caught/t*100):0)+'%';
  document.getElementById('stat-total-xp').textContent=GS.totalXp;
}

/* ===== AVATAR PICKER ===== */
var AVATAR_EMOJIS=['🧙','🧙‍♂️','🧙‍♀️','🧝','🧝‍♂️','🧚','🧚‍♂️','🦹','🦸','🧙','👹','👺','👽','🐱','🐶','🦊','🐯','🦁','🐻','🐼','🐨','🦄','🐉','🦅','🦉','🐍','🐢','🦎','🐙','🦑','🦋','🌸','🔥','⚡','🌊','🏔️','⚔️','🛡️','🔮','💊','✨','💎','👑','🌟','🌙'];

function openAvatarPicker(){
  var overlay=document.getElementById('avatar-picker-overlay');
  if(!overlay) return;

  /* Emoji grid */
  var emojiGrid=document.getElementById('ap-emoji-grid');
  emojiGrid.innerHTML='';
  AVATAR_EMOJIS.forEach(function(em){
    var d=document.createElement('div');
    d.className='ap-emoji-item';
    d.textContent=em;
    d.onclick=function(){setAvatar('emoji',em);};
    emojiGrid.appendChild(d);
  });

  /* Creature grid */
  var cGrid=document.getElementById('ap-creature-grid');
  cGrid.innerHTML='';
  var creatures=GS.collection||[];
  if(creatures.length===0){
    cGrid.innerHTML='<div class="ap-empty">Chưa có yêu thú nào</div>';
  }else{
    creatures.forEach(function(c,i){
      var d=document.createElement('div');
      d.className='ap-creature-item';
      d.innerHTML=renderCreatureArt(c,50);
      d.onclick=function(){setAvatar('emoji',c.emoji||'🐾');};
      cGrid.appendChild(d);
    });
  }


  overlay.classList.add('active');
}

function closeAvatarPicker(){
  var overlay=document.getElementById('avatar-picker-overlay');
  if(overlay) overlay.classList.remove('active');
}

function setAvatar(type,data){
  if(!GS.user) GS.user={};
  GS.user.avatarType=type;
  GS.user.avatarData=data;
  if(type==='emoji') GS.user.avatar=data;
  saveState();
  closeAvatarPicker();
  updateProfile();
  showToast('✅ Đã đổi avatar!',2000);
}

function handleAvatarUpload(event){
  var file=event.target.files[0];
  if(!file) return;
  var reader=new FileReader();
  reader.onload=function(e){
    /* ★ v1.90: thu nhỏ về 160px trước khi lưu (ảnh gốc vài MB làm đầy bộ nhớ) */
    shrinkImage(e.target.result,160,function(d){
      if(d) setAvatar('image',d); else showToast('Không đọc được ảnh này.',2500);
    });
  };
  reader.readAsDataURL(file);
}

/* ===== COLLECTION ===== */
var currentFilter='all';
function updateCollection(){
  var grid=document.getElementById('coll-grid');
  var countEl=document.getElementById('coll-count');
  var creatures=GS.collection||[];
  countEl.textContent=creatures.length+' con';
  if(typeof squadStripRefresh==='function')squadStripRefresh();
  if(typeof eyePickBanner==='function')eyePickBanner();
  if(typeof jadeEnsure==='function')jadeEnsure();
  var jsub=document.getElementById('jade-open-sub');
  if(jsub&&typeof jadePendants==='function')jsub.textContent=jadeTotal()+' mảnh · 💠 '+jadePendants()+' ngọc bội'+(jadeCanSummon()?' · triệu hồi được linh thú!':'');
  var jbtn=document.getElementById('btn-jade-open');
  if(jbtn&&typeof jadeCanSummon==='function')jbtn.classList.toggle('ready',jadeCanSummon());

  if(!creatures.length){
    grid.innerHTML='<div class="coll-empty"><div class="coll-empty-icon">🪬</div><div class="coll-empty-text">Chưa có linh thú nào!</div><div class="coll-empty-hint">Mở 💠 Ngọc bội trong Hồ Lô › Bảo vật để triệu hồi linh thú</div></div>';
    return;
  }

  var f=currentFilter==='all'?creatures:creatures.filter(function(c){return c.element===currentFilter;});
  if(!f.length){
    grid.innerHTML='<div class="coll-empty"><div class="coll-empty-icon">🔍</div><div class="coll-empty-text">Không có linh thú hệ này</div></div>';
    return;
  }

  /* ★ v1.99: sắp xếp theo cấp hoặc độ hiếm (giữ lựa chọn trong máy) */
  var srt=collSortMode();
  if(srt!=='new'){
    var RR={legendary:3,rare:2,common:1};
    f=f.slice().sort(function(a,b){
      var ra=RR[a.rarity]||0,rb=RR[b.rarity]||0,la=a.level||1,lb=b.level||1;
      return srt==='lv'?(lb-la)||(rb-ra):(rb-ra)||(lb-la);
    });
  }
  grid.innerHTML='';
  for(var i=0;i<f.length;i++){
    grid.innerHTML+=renderCreatureCard(f[i], creatures.indexOf(f[i]));
  }
  /* ★ v1.99: thu hồi nhiều linh thú → nhận lại 2/3 nguyên liệu */
  grid.innerHTML+='<button class="coll-recall" onclick="recallOpen()">🌀 Thu hồi linh khí</button>';
}

function collSortMode(){try{return localStorage.getItem('yt_collSort')||'new';}catch(e){return 'new';}}
function sortCollection(mode,btn){
  try{localStorage.setItem('yt_collSort',mode);}catch(e){}
  document.querySelectorAll('.coll-sb').forEach(function(b){b.classList.toggle('active',b===btn);});
  updateCollection();
}
document.addEventListener('DOMContentLoaded',function(){var m=collSortMode();document.querySelectorAll('.coll-sb').forEach(function(b){b.classList.toggle('active',b.dataset.sort===m);});});
function filterCollection(el,btn){
  currentFilter=el;
  document.querySelectorAll('.coll-fb').forEach(function(b){b.classList.remove('active');});
  btn.classList.add('active');
  updateCollection();
}

function showCreatureDetail(idx){
  var c=GS.collection[idx];if(!c)return;
  var m=document.getElementById('coll-detail');if(m)m.remove();
  var modal=document.createElement('div');
  modal.className='coll-detail active';
  modal.id='coll-detail';
  modal.innerHTML=renderCreatureDetail(c, idx);
  document.body.appendChild(modal);
  if(typeof eyePickAfterDetail==='function')eyePickAfterDetail(idx);
}

function closeCreatureDetail(){
  var m=document.getElementById('coll-detail');if(m)m.remove();
  var cs=document.getElementById('screen-collection');
  if(cs&&cs.classList.contains('active'))updateCollection();
}

/* ★ v1.98: iPhone mở từ icon màn hình chính — bàn phím đóng xong, iOS để trang
   bị đẩy lên (body position:fixed) nên chỗ chạm lệch khỏi nút Đăng nhập.
   Bàn phím đóng / ô nhập mất focus → kéo trang về đúng vị trí. */
(function iosKeyboardFix() {
  if (!/iPhone|iPad|iPod/i.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform))) return;
  function reset() {
    if (window.scrollY || document.documentElement.scrollTop || document.body.scrollTop) {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }
  document.addEventListener('focusout', function(e) {
    var t = e.target;
    if (!t || !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
    setTimeout(function() {
      var a = document.activeElement;
      if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) reset();
    }, 60);
  }, true);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', function() {
      if (window.visualViewport.height >= window.innerHeight - 1) reset();
    });
  }
  /* Bấm nút ngay khi bàn phím còn mở: chạm đầu chỉ đóng bàn phím → chạy luôn hành động */
  document.addEventListener('touchend', function(e) {
    var btn = e.target && e.target.closest && e.target.closest('#screen-login .btn');
    var a = document.activeElement;
    if (!btn || !a || a.tagName !== 'INPUT') return;
    e.preventDefault();
    a.blur();
    reset();
    btn.click();
  }, {passive: false});
})();

/* ===== AUTH ===== */
function toggleRegister(){
  var l=document.getElementById('login-form'),r=document.getElementById('register-form');
  if(l.style.display==='none'){l.style.display='';r.style.display='none';}
  else{l.style.display='none';r.style.display='';}
}

function handleLogin(){
  var e=document.getElementById('input-email').value.trim();
  var p=document.getElementById('input-password').value;
  if(!e||!p){showToast('Nhập email và mật khẩu');return;}
  if(!authClient){showToast('Dịch vụ đăng nhập chưa sẵn sàng. Hãy tải lại trang.');return;}
  setAuthButtonsDisabled(true);
  authClient.auth.signInWithPassword({email:e,password:p})
    .then(function(result){
      if(result.error) showAuthError('Đăng nhập thất bại',result.error);
    })
    .catch(function(error){showAuthError('Đăng nhập thất bại',error);})
    .then(function(){setAuthButtonsDisabled(false);});
}

function handleRegister(){
  var n=document.getElementById('reg-name').value.trim();
  var e=document.getElementById('reg-email').value.trim();
  var p=document.getElementById('reg-password').value;
  if(!n||!e||!p){showToast('Điền tên, email và mật khẩu');return;}
  if(!authClient){showToast('Dịch vụ đăng nhập chưa sẵn sàng. Hãy tải lại trang.');return;}
  setAuthButtonsDisabled(true);
  authClient.auth.signUp({
    email:e,
    password:p,
    options:{data:{display_name:n},emailRedirectTo:getAuthRedirectUrl()}
  })
    .then(function(result){
      if(result.error){
        showAuthError('Đăng ký thất bại',result.error);
      }else if(!result.data.session){
        showToast('Đăng ký thành công. Hãy mở email để xác nhận tài khoản.',5000);
      }
    })
    .catch(function(error){showAuthError('Đăng ký thất bại',error);})
    .then(function(){setAuthButtonsDisabled(false);});
}

function handleSocialLogin(provider){
  if(provider!=='google'&&provider!=='apple'){
    showToast('Nhà cung cấp đăng nhập không được hỗ trợ.');
    return;
  }
  if(!authClient){showToast('Dịch vụ đăng nhập chưa sẵn sàng. Hãy tải lại trang.');return;}
  setAuthButtonsDisabled(true);
  authClient.auth.signInWithOAuth({
    provider:provider,
    options:{redirectTo:getAuthRedirectUrl()}
  })
    .then(function(result){
      if(result.error){
        showAuthError('Không thể đăng nhập bằng '+(provider==='google'?'Google':'Apple'),result.error);
        setAuthButtonsDisabled(false);
      }
    })
    .catch(function(error){
      showAuthError('Không thể đăng nhập bằng '+(provider==='google'?'Google':'Apple'),error);
      setAuthButtonsDisabled(false);
    });
}

function handleGoogleLogin(){handleSocialLogin('google');}

/* ===== QUÊN MẬT KHẨU ===== */
function handleForgotPassword(){
  var e=document.getElementById('input-email').value.trim();
  if(!e){showToast('Nhập email của bạn rồi bấm Quên mật khẩu');document.getElementById('input-email').focus();return;}
  if(!authClient){showToast('Dịch vụ đăng nhập chưa sẵn sàng. Hãy tải lại trang.');return;}
  setAuthButtonsDisabled(true);
  authClient.auth.resetPasswordForEmail(e,{redirectTo:getAuthRedirectUrl()})
    .then(function(result){
      if(result.error) showAuthError('Gửi thư đặt lại mật khẩu thất bại',result.error);
      else showToast('Đã gửi thư đặt lại mật khẩu tới '+e+'. Mở thư và bấm link để đặt mật khẩu mới.',6000);
    })
    .catch(function(error){showAuthError('Gửi thư đặt lại mật khẩu thất bại',error);})
    .then(function(){setAuthButtonsDisabled(false);});
}

function handleResetPassword(){
  var p=document.getElementById('reset-password').value;
  var p2=document.getElementById('reset-password2').value;
  if(!p||p.length<6){showToast('Mật khẩu mới cần ít nhất 6 ký tự');return;}
  if(p!==p2){showToast('Hai mật khẩu chưa khớp');return;}
  if(!authClient){showToast('Dịch vụ đăng nhập chưa sẵn sàng. Hãy tải lại trang.');return;}
  setAuthButtonsDisabled(true);
  authClient.auth.updateUser({password:p})
    .then(function(result){
      if(result.error){showAuthError('Đặt mật khẩu mới thất bại',result.error);return;}
      _passwordRecovery=false;
      var sf=document.getElementById('reset-form'),lf=document.getElementById('login-form');
      if(sf)sf.style.display='none'; if(lf)lf.style.display='';
      showToast('Đã đặt mật khẩu mới. Chào mừng bạn trở lại!',4000);
      if(result.data&&result.data.user) applyAuthUser(result.data.user,false);
    })
    .catch(function(error){showAuthError('Đặt mật khẩu mới thất bại',error);})
    .then(function(){setAuthButtonsDisabled(false);});
}

/* ===== XÓA TÀI KHOẢN ===== */
function deleteAccountOpen(){var m=document.getElementById('delete-account-prompt');if(m)m.classList.add('show');}
function deleteAccountClose(){var m=document.getElementById('delete-account-prompt');if(m)m.classList.remove('show');}
async function deleteAccountConfirm(){
  deleteAccountClose();
  if(!authClient||!GS.user||!GS.user.id){showToast('Chưa đăng nhập');return;}
  var uid=GS.user.id;
  showToast('Đang xóa tài khoản...',4000);
  try{
    var tok=typeof arenaToken==='function'?await arenaToken():null;
    if(!tok) throw new Error('Phiên đăng nhập đã hết hạn, hãy đăng nhập lại');
    var api=(typeof ARENA_API!=='undefined'?ARENA_API:'https://sanyeuthu.lakasabavi.workers.dev')+'/api/account/delete';
    var r=await fetch(api,{method:'POST',headers:{Authorization:'Bearer '+tok}});
    var j=null; try{j=await r.json();}catch(e){}
    if(!r.ok||!j||!j.ok) throw new Error((j&&j.error)||('HTTP '+r.status));
    /* Xóa dữ liệu trên máy của tài khoản này */
    try{localStorage.removeItem(stateKeyFor(uid));localStorage.removeItem('yeuthu_bak:'+uid);}catch(e){}
    if(typeof cloudReset==='function')cloudReset();
    await authClient.auth.signOut().catch(function(){});
    clearStateForLogout();
    showScreen('screen-login');
    showToast('Đã xóa tài khoản và toàn bộ dữ liệu.',5000);
  }catch(error){showAuthError('Xóa tài khoản thất bại',error);}
}

/* ===== SEARCH (delegate to gameflow) ===== */
function startSearch(){
  if(typeof startSearchPhase==='function') startSearchPhase();
}

/* ===== NOTIF ===== */
function closeNotifFound(){document.getElementById('notif-found').classList.remove('show');}

/* ================================================================
   ★★★ INIT ★★★
   ================================================================ */
loadState();
initAuth();
if(checkDailyReset()){showToast('🌅 Chúc ngày mới! Thêm đồ ăn uống cho linh thú!',5000);}
petRingInit();
renderAR();

/* ★ v1.90: Ẩn khung trình duyệt trên điện thoại
   - Android Chrome/Edge/Samsung: chạm lần đầu là bật toàn màn hình (Fullscreen API),
     thoát ra (vuốt/nút Back) thì chạm lần sau tự bật lại; khóa màn hình dọc.
   - Có nút "Cài đặt" để thêm vào màn hình chính (manifest display: fullscreen).
   - iPhone/iPad Safari không cho web tự ẩn khung: hiện hướng dẫn "Thêm vào MH chính",
     mở từ icon đó thì không còn thanh địa chỉ.
   - Mở trong Zalo/Facebook/Messenger…: nhắc mở bằng Chrome/Safari. */
var PWA = {prompt: null};
function pwaIsMobile() { return /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)); }
function pwaIsIOS() { return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)); }
function pwaInApp() { return /FBAN|FBAV|FB_IAB|Instagram|Zalo|Line\/|Messenger|TikTok|musical_ly/i.test(navigator.userAgent); }
function pwaStandalone() {
  return (window.matchMedia && (matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches))
    || navigator.standalone || (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
}

(function autoFullscreen() {
  var el = document.documentElement;
  var req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!pwaIsMobile() || pwaStandalone() || !req) return;
  function enter(e) {
    if (document.fullscreenElement || document.webkitFullscreenElement) return;
    if (e && e.target && e.target.closest && e.target.closest('.pwa-bar')) return;
    try {
      var p = req.call(el, {navigationUI: 'hide'});
      if (p && p.then) p.then(function() {
        try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('portrait').catch(function() {}); } catch (x) {}
      }).catch(function() {});
    } catch (x) {}
  }
  ['touchend', 'click'].forEach(function(t) { document.addEventListener(t, enter, true); });
})();

window.addEventListener('beforeinstallprompt', function(e) {
  e.preventDefault();
  PWA.prompt = e;
  pwaBar();
});
window.addEventListener('appinstalled', function() { pwaBarClose(true); });

function pwaBar() {
  if (pwaStandalone() || !pwaIsMobile()) return;
  if (localStorage.getItem('pwaBarOff')) return;
  var msg, btn = '';
  if (pwaInApp()) {
    msg = '🌐 Bạn đang mở trong ứng dụng khác. Bấm <b>⋮ / ···</b> → <b>Mở bằng trình duyệt</b> (Chrome/Safari) để chơi toàn màn hình.';
  } else if (pwaIsIOS()) {
    msg = '📲 Chơi toàn màn hình trên iPhone: bấm nút <b>Chia sẻ</b> <span class="pwa-share">⬆︎</span> rồi chọn <b>Thêm vào MH chính</b>. Mở game từ icon ☯ đó.';
  } else if (PWA.prompt) {
    msg = '📲 Cài <b>Phục Yêu</b> lên màn hình chính để mở toàn màn hình, không còn thanh địa chỉ.';
    btn = '<button class="pwa-go" onclick="pwaInstall()">Cài đặt</button>';
  } else return;
  var bar = document.getElementById('pwa-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'pwa-bar';
    bar.className = 'pwa-bar';
    document.body.appendChild(bar);
  }
  bar.innerHTML = '<div class="pwa-msg">' + msg + '</div>' + btn + '<button class="pwa-x" onclick="pwaBarClose()" aria-label="Đóng">✕</button>';
}

function pwaInstall() {
  if (!PWA.prompt) return;
  PWA.prompt.prompt();
  PWA.prompt.userChoice.then(function(r) { if (r && r.outcome === 'accepted') pwaBarClose(true); });
  PWA.prompt = null;
}

function pwaBarClose(forever) {
  var bar = document.getElementById('pwa-bar');
  if (bar) bar.remove();
  localStorage.setItem('pwaBarOff', forever ? '2' : '1');
}

setTimeout(pwaBar, 1500);
console.log('🔮 THIÊN SƯ PHỤC YÊU v' + (typeof APP_VERSION !== 'undefined' ? APP_VERSION : ''));
