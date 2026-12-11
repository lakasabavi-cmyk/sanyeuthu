/* ============================================================
   config.js — Cấu hình + Ngũ hành + State
   ★ v1.06: Inventory x1 mỗi loại + daily reset +1 ★
   ============================================================ */

var CONFIG={
  SPAWN_MIN:2, SPAWN_MAX:5,
  CAPTURE_RANGE:5, CROSSHAIR_LOCK_PX:32, FOV:90, GYRO_MOVE_DPS:8,
  MAX_ITEM_PITCH:30, ARROW_STYLE:3, ARROW_RADIUS:84,
  XP_CAPTURE:100, XP_FAIL:-30,
  ESCAPE_MIN:1, ESCAPE_MAX:3,
  /* ★ v1.97 THỬ NGHIỆM: true = mỗi lần vào game, Hồ Lô được nạp đủ 999 mỗi thứ
     (Yêu Đan 5 phẩm, thảo dược, mảnh ngọc, Yêu Nhãn, Ngọc bội, Linh Nhãn).
     ★ v2.01: chỉ áp dụng cho các tài khoản thử trong TEST_ACCOUNTS; tài khoản khác từng được nạp
     999 sẽ tự làm rỗng Hồ Lô một lần. */
  TEST_FILL:true, TEST_FILL_N:999,
  TEST_ACCOUNTS:['admin@test.com','ongtroi@gmail.com']
};

/* ★ v2.00: lọc mọi dữ liệu nhận từ máy chủ / người chơi khác (tên người, tên linh thú…) trước khi hiển thị:
   bỏ ký tự < > & " ' ` ở mọi chuỗi để không chèn được mã HTML. Ảnh data:image base64 không chứa các ký tự này nên không bị ảnh hưởng. */
function cleanIn(o,d){
  d=d||0;
  if(typeof o==='string')return o.replace(/[<>&"'`]/g,'');
  if(!o||typeof o!=='object'||d>8)return o;
  if(Array.isArray(o)){for(var i=0;i<o.length;i++)o[i]=cleanIn(o[i],d+1);return o;}
  for(var k in o)if(Object.prototype.hasOwnProperty.call(o,k))o[k]=cleanIn(o[k],d+1);
  return o;
}
function escHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}

var ELEMENTS={
  KIM:{name:'Kim',icon:'⚔️',color:'#FFD700',bg:'linear-gradient(135deg,#B8860B,#FFD700)',primary:'#FFD700',glow:'#FFF8DC'},
  MOC:{name:'Mộc',icon:'🌿',color:'#228B22',bg:'linear-gradient(135deg,#006400,#228B22)',primary:'#228B22',glow:'#90EE90'},
  THUY:{name:'Thủy',icon:'💧',color:'#1E90FF',bg:'linear-gradient(135deg,#0052CC,#1E90FF)',primary:'#1E90FF',glow:'#87CEEB'},
  HOA:{name:'Hỏa',icon:'🔥',color:'#FF4500',bg:'linear-gradient(135deg,#CC2200,#FF4500)',primary:'#FF4500',glow:'#FFA07A'},
  THO:{name:'Thổ',icon:'🏔️',color:'#8B4513',bg:'linear-gradient(135deg,#5C2E00,#8B4513)',primary:'#8B4513',glow:'#DEB887'}
};
var SINH={KIM:'THUY',THUY:'MOC',MOC:'HOA',HOA:'THO',THO:'KIM'};
var KHAC={KIM:'MOC',MOC:'THO',THO:'THUY',THUY:'HOA',HOA:'KIM'};

var REALMS=[{name:'Luyện Khí',min:1,icon:'🌀'},{name:'Trúc Cơ',min:11,icon:'🏗️'},{name:'Kết Đan',min:21,icon:'💎'},{name:'Nguyên Anh',min:31,icon:'👶'},{name:'Hóa Thần',min:41,icon:'⚡'},{name:'Luyện Hư',min:51,icon:'🌌'},{name:'Hợp Thể',min:61,icon:'☯️'},{name:'Đại Thừa',min:71,icon:'🏔️'},{name:'Độ Kiếp',min:81,icon:'🌩️'},{name:'Tiên Nhân',min:91,icon:'✨'}];
function getRealm(l){for(var i=REALMS.length-1;i>=0;i--)if(l>=REALMS[i].min)return REALMS[i];return REALMS[0];}
function xpForLevel(l){return Math.floor(100*Math.pow(1.15,l-1));}


/* ===== GAME STATE ===== */
var GS={
  user:null, level:1, xp:0, totalXp:0, caught:0, failed:0,
  collection:[], currentTarget:null,
  /* ★ v1.65: Linh thú trận pháp — tối đa 8 thú cưng (uid), squadSel = thú ở giữa vòng ★ */
  squad:null, squadSel:0,
  displayMode:'auto',
  /* ★ v1.59: Túi đồ ăn uống cho linh thú (gói khởi đầu) ★ */
  food:{LINH_COC:3,LINH_TUYEN:3,NGAN_HANH:1,LOI_DAO:1,THUY_NHO:1,HOA_TAO:1,LINH_TRA:1,LINH_NHU:1,HONG_LUU:1,THACH_MAT:1},
  /* ★ v1.06: Track daily reset ★ */
  lastResetDate:'',
  /* ★ v1.91: Thông tin sinh cho Reo quẻ {name,gender:'nam'|'nu',dob:'YYYY-MM-DD'} ★ */
  birth:null
};

/* ★ v1.56: Mỗi tài khoản một khóa lưu riêng ('yeuthu_v2:<userId>').
   'yeuthu_v2' (khóa cũ) chỉ còn dùng để chuyển dữ liệu cũ sang đúng tài khoản. ★ */
var STATE_KEY_LEGACY='yeuthu_v2';
var STATE_KEY_LAST_UID='yeuthu_last_uid';
var GS_DEFAULTS=JSON.stringify(GS);

function stateKeyFor(uid){return uid?STATE_KEY_LEGACY+':'+uid:STATE_KEY_LEGACY;}

function readStoredState(key){
  try{var s=localStorage.getItem(key);return s?JSON.parse(s):null;}catch(e){return null;}
}

function resetGameState(){
  for(var k in GS) delete GS[k];
  var d=JSON.parse(GS_DEFAULTS);
  for(var k2 in d) GS[k2]=d[k2];
}

function applyStoredState(d){
  resetGameState();
  if(d) for(var k in d) GS[k]=d[k];
}

/* Lúc mở game: nạp dữ liệu của tài khoản đăng nhập gần nhất (nếu có) */
function loadState(){
  var uid=null;
  try{uid=localStorage.getItem(STATE_KEY_LAST_UID);}catch(e){}
  if(uid){applyStoredState(readStoredState(stateKeyFor(uid)));return;}
  /* Bản cũ: chuyển 'yeuthu_v2' sang khóa của chủ tài khoản */
  var legacy=readStoredState(STATE_KEY_LEGACY);
  applyStoredState(legacy);
  if(legacy&&legacy.user&&legacy.user.id){
    try{
      localStorage.setItem(stateKeyFor(legacy.user.id),JSON.stringify(legacy));
      localStorage.setItem(STATE_KEY_LAST_UID,legacy.user.id);
      localStorage.removeItem(STATE_KEY_LEGACY);
    }catch(e){}
  }
}

/* Gọi khi biết tài khoản đang đăng nhập. Trả về true nếu đã đổi sang dữ liệu khác. */
function switchStateToUser(uid){
  if(!uid) return false;
  if(GS.user&&GS.user.id===uid) return false;
  var d=readStoredState(stateKeyFor(uid));
  if(!d){
    /* Dữ liệu cũ (trước v1.56) chỉ được chuyển cho đúng chủ của nó */
    var legacy=readStoredState(STATE_KEY_LEGACY);
    if(legacy&&legacy.user&&legacy.user.id===uid){
      d=legacy;
      try{localStorage.removeItem(STATE_KEY_LEGACY);}catch(e){}
    }
  }
  applyStoredState(d);
  try{localStorage.setItem(STATE_KEY_LAST_UID,uid);}catch(e){}
  return true;
}

/* Đăng xuất: xóa dữ liệu khỏi màn hình, dữ liệu tài khoản vẫn nằm trong khóa riêng */
function clearStateForLogout(){
  resetGameState();
  try{localStorage.removeItem(STATE_KEY_LAST_UID);}catch(e){}
}

/* ★ v1.83: lưu an toàn — trước đây ảnh đại diện gốc (vài MB) làm đầy bộ nhớ
   (giới hạn ~5MB), setItem ném lỗi QuotaExceeded và mọi lần lưu sau đều hỏng. ★ */
var _saveWarned=false;
function saveState(){
  if(!GS.user||!GS.user.id) return; /* chưa đăng nhập: không ghi đè dữ liệu của ai */
  var key=stateKeyFor(GS.user.id),data;
  try{data=JSON.stringify(GS);}catch(e){return;}
  try{localStorage.setItem(key,data);_saveWarned=false;return;}catch(e){}
  /* Đầy bộ nhớ: dọn rác rồi thử lại; vẫn đầy thì bỏ ảnh đại diện tải lên */
  storageCleanup();
  try{localStorage.setItem(key,data);return;}catch(e){}
  if(GS.user.avatarType==='image'&&GS.user.avatarData&&GS.user.avatarData.length>40000){
    GS.user.avatarType='emoji';GS.user.avatarData=GS.user.avatar||'🧙';
    try{localStorage.setItem(key,JSON.stringify(GS));showToast('⚠️ Bộ nhớ đầy: đã gỡ ảnh đại diện lớn để lưu tiến trình.',4000);return;}catch(e){}
  }
  if(!_saveWarned&&typeof showToast==='function'){_saveWarned=true;showToast('⚠️ Bộ nhớ trình duyệt đầy, chưa lưu được tiến trình!',5000);}
}

/* Xóa dữ liệu thừa: khóa cũ, dữ liệu thử nghiệm */
function storageCleanup(){
  try{
    var del=[];
    for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k===STATE_KEY_LEGACY||k.indexOf('zz-test')>=0)del.push(k);}
    del.forEach(function(k){localStorage.removeItem(k);});
  }catch(e){}
}

/* Thu nhỏ ảnh (dataURL) về tối đa size px, JPEG — ảnh đại diện chỉ cần ~160px */
function shrinkImage(dataUrl,size,cb){
  var img=new Image();
  img.onload=function(){
    var s=Math.min(1,size/Math.max(img.width,img.height)),w=Math.max(1,Math.round(img.width*s)),h=Math.max(1,Math.round(img.height*s));
    var c=document.createElement('canvas');c.width=w;c.height=h;
    c.getContext('2d').drawImage(img,0,0,w,h);
    try{cb(c.toDataURL('image/jpeg',0.82));}catch(e){cb(null);}
  };
  img.onerror=function(){cb(null);};
  img.src=dataUrl;
}

/* Dữ liệu cũ đã lỡ lưu ảnh lớn: thu nhỏ một lần */
function shrinkStoredAvatar(){
  if(!GS.user||GS.user.avatarType!=='image'||!GS.user.avatarData||GS.user.avatarData.length<40000) return;
  shrinkImage(GS.user.avatarData,160,function(d){
    if(d){GS.user.avatarData=d;}else{GS.user.avatarType='emoji';GS.user.avatarData=GS.user.avatar||'🧙';}
    saveState();
    if(typeof updateHUD==='function')updateHUD();
  });
}

/* ================================================================
   ★★★ DAILY RESET — Mỗi ngày tặng đồ ăn uống cho linh thú ★★★
   ================================================================ */
function checkDailyReset(){
  var today=new Date().toDateString();
  if(GS.lastResetDate!==today){
    if(typeof careDailyGift==='function') careDailyGift();
    GS.lastResetDate=today;
    saveState();
    return true;
  }
  return false;
}
