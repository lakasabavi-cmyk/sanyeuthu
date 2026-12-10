/* ================================================================
   bossfight-ui.js — ★ Màn trận đánh Yêu thú siêu cấp (xem trận 3D)
   Phát lại nhật ký trận của boss-engine.js trên cảnh 3D (boss3d.js):
   linh thú thật đứng ở 5 cánh sao, boss ở giữa; mỗi chiêu có hiệu ứng
   riêng đúng tên kỹ năng. Lớp HTML phía trên: máu boss, tên + máu
   linh thú dưới chân, số sát thương, băng rôn chiêu, kết quả.
   ================================================================ */
if (typeof ARENA !== "undefined" && typeof SKILL_CATEGORIES !== "undefined" && ARENA.setSkills) ARENA.setSkills(SKILL_CATEGORIES);
var BF = {speed: 1, timer: 0, i: 0, log: null, done: null, pets: {}, boss: null};
var BF_ORDER = ['MOC', 'HOA', 'THO', 'KIM', 'THUY'];
var BF_COL = {KIM: '#ffd54f', MOC: '#76ff03', THUY: '#40c4ff', HOA: '#ff6d00', THO: '#ffb74d', boss: '#ff5252'};
var BF_ICON = {KIM: '⚔️', MOC: '🌿', THUY: '💧', HOA: '🔥', THO: '🏔️'};
var BF_SKSFX = {phong: 'swish', long: 'monsterRoar', thienkiem: 'thunder', vankiem: 'swish', thuykiem: 'swish', hoacau: 'fire', phuong: 'fire', trieu: 'whoosh',
  huyenvu: 'whoosh', hutmau: 'petAttack', re: 'crack', chuong: 'petAttack'};

function bfSfx(n) { try { if (typeof SFX !== 'undefined') SFX.play(n); } catch (e) {} }
function bfEsc(s) { return String(s == null ? '' : s).replace(/[<>&"]/g, ''); }

/* log: nhật ký từ BOSSFIGHT.fight · opts: {onEnd(win)} */
function bossFightPlay(log, opts) {
  opts = opts || {};
  bossFightClose();
  BF.log = log; BF.i = 0; BF.done = opts.onEnd || null; BF.pets = {};
  var st = log[0];
  BF.boss = {el: st.boss.el, name: st.boss.name, lv: st.boss.lv, hp: 1, maxHp: st.boss.maxHp};
  var ov = document.createElement('div');
  ov.id = 'bf-ov';
  ov.className = 'bf-el-' + st.boss.el;
  ov.innerHTML = '<div class="bf-scene" id="bf-scene"></div>'
    + '<div class="bf-top">'
    + '<div class="bf-bname">' + bfEsc(st.boss.name) + ' <small>Lv.' + st.boss.lv + '</small> <span id="bf-phase"></span></div>'
    + '<div class="bf-bhp"><i id="bf-bhp-lag"></i><i id="bf-bhp-bar"></i><span id="bf-bhp-txt"></span></div></div>'
    + '<div class="bf-labs" id="bf-labs"></div>'
    + '<div class="bf-bottom"><div class="bf-log" id="bf-log"></div>'
    + '<div class="bf-ctl"><button onclick="bossFightSpeed()" id="bf-spd">⏩ x1</button><button onclick="bossFightSkip()">⏭ Bỏ qua</button><button onclick="bossFightClose()">✕</button></div></div>'
    + '<div class="bf-fx" id="bf-fx"></div><div class="bf-flash" id="bf-flash"></div><div class="bf-banner" id="bf-banner"></div>';
  document.body.appendChild(ov);
  st.pets.forEach(function(p) { if (p) bfLabel(p, st.bench[p.slot] || 0); });
  var ok = typeof b3Init === 'function' && b3Init(document.getElementById('bf-scene'), st);
  if (!ok) bfLog('⚠️ Máy không hỗ trợ 3D — chỉ hiện diễn biến trận.');
  bfBossHp(1);
  bfBanner('⚔️ TRẬN NGŨ TINH', st.boss.el, 1400);
  bfSfx('bossAwake');
  BF.i = 1;
  BF.timer = setTimeout(bfStep, 1800 / BF.speed);
}
function bossFightClose() { clearTimeout(BF.timer); if (typeof b3Close === 'function') b3Close(); var o = document.getElementById('bf-ov'); if (o) o.remove(); }
function bossFightSpeed() { BF.speed = BF.speed === 1 ? 2 : BF.speed === 2 ? 3 : 1; var b = document.getElementById('bf-spd'); if (b) b.textContent = '⏩ x' + BF.speed; }
function bossFightSkip() {
  clearTimeout(BF.timer);
  var L = BF.log;
  for (; BF.i < L.length; BF.i++) { var e = L[BF.i]; if (e.t === 'end') break; bfApplySilent(e); }
  bfStep();
}

/* ---------- nhãn tên + máu dưới chân linh thú (không khung tròn) ---------- */
function bfLabel(p, bench) {
  var box = document.getElementById('bf-labs'), d = document.getElementById('bf-p-' + p.slot);
  if (!d) { d = document.createElement('div'); d.id = 'bf-p-' + p.slot; box.appendChild(d); }
  d.className = 'bf-lab bf-c-' + p.el;
  d.innerHTML = '<div class="bf-nm">' + bfEsc(p.name) + ' <small>Lv.' + p.lv + '</small><b class="bf-badge" id="bf-bd-' + p.slot + '"></b></div>'
    + '<div class="bf-hp"><i style="width:' + (p.hp * 100) + '%"></i></div>'
    + '<div class="bf-ow">' + bfEsc(p.owner || '') + (bench ? ' · dự bị ' + bench : '') + '</div>';
  BF.pets[p.slot] = {p: p, bench: bench, hp: p.hp};
}
function bfSetHp(slot, f) {
  var d = document.getElementById('bf-p-' + slot); if (!d) return;
  var bar = d.querySelector('.bf-hp i'); if (bar) { bar.style.width = Math.max(0, f * 100) + '%'; bar.style.background = f > .5 ? '#7CFFB2' : f > .25 ? '#ffd54f' : '#ff6e6e'; }
}
function bfBossHp(f) {
  BF.boss.hp = f;
  var bar = document.getElementById('bf-bhp-bar'), lag = document.getElementById('bf-bhp-lag'), t = document.getElementById('bf-bhp-txt');
  if (bar) bar.style.width = Math.max(0, f * 100) + '%';
  if (lag) setTimeout(function() { lag.style.width = Math.max(0, f * 100) + '%'; }, 450);
  if (t) t.textContent = Math.max(0, Math.round(f * BF.boss.maxHp)).toLocaleString('vi-VN') + ' / ' + BF.boss.maxHp.toLocaleString('vi-VN');
}

/* ---------- lớp hiệu ứng HTML ---------- */
function bfFx(html, x, y, cls, ms) {
  var fx = document.getElementById('bf-fx'); if (!fx) return null;
  var e = document.createElement('div'); e.className = cls; e.innerHTML = html || '';
  e.style.left = x + 'px'; e.style.top = y + 'px';
  fx.appendChild(e);
  setTimeout(function() { e.remove(); }, ms || 1000);
  return e;
}
function bfFlash(color, op) {
  var f = document.getElementById('bf-flash'); if (!f) return;
  f.style.background = color; f.style.setProperty('--op', op || .6);
  f.classList.remove('on'); void f.offsetWidth; f.classList.add('on');
}
function bfBanner(txt, el) {
  var b = document.getElementById('bf-banner'); if (!b) return;
  b.textContent = txt; b.style.setProperty('--bc', BF_COL[el] || '#ffd54f');
  b.classList.remove('on'); void b.offsetWidth; b.classList.add('on');
}
function bfNum(id, txt, color, big) {
  var s = typeof b3ScreenOf === 'function' && b3ScreenOf(id);
  if (!s) { var n = document.getElementById(id === 'boss' ? 'bf-bhp-txt' : 'bf-p-' + id); if (!n) return; var r = n.getBoundingClientRect(); s = {x: r.left + r.width / 2, y: r.top}; }
  var e = bfFx(txt, s.x + (Math.random() * 44 - 22), s.y - (id === 'boss' ? 10 : 0), 'bf-num' + (big ? ' big' : ''), 1300);
  if (e) e.style.color = color;
}
function bfShake(p) { if (typeof b3Shake === 'function') b3Shake(p); }

/* ---------- phát từng sự kiện ---------- */
function bfLog(h) {
  var l = document.getElementById('bf-log'); if (!l) return;
  var d = document.createElement('div'); d.innerHTML = h; l.insertBefore(d, l.firstChild);
  while (l.children.length > 3) l.lastChild.remove();
}
function bfName(id) { return id === 'boss' ? BF.boss.name : (BF.pets[id] ? BF.pets[id].p.name : id); }
function bfElOf(id) { return id === 'boss' ? BF.boss.el : (BF.pets[id] ? BF.pets[id].p.el : 'KIM'); }
var BF_CUR = null;   /* đòn đang đánh (để hiệu ứng trúng đúng kiểu) */
function bfApplySilent(e) {
  var has3 = typeof B3 !== 'undefined' && B3;
  if (e.t === 'hit' || e.t === 'heal' || e.t === 'burn') { if (e.d === 'boss') bfBossHp(e.hp); else bfSetHp(e.d, e.hp); }
  if (e.t === 'ko') { var d = document.getElementById('bf-p-' + e.d); if (d) d.classList.add('bf-dead'); if (has3) b3Ko(e.d); }
  if (e.t === 'sub') { bfLabel(e.pet, Math.max(0, (BF.pets[e.d] ? BF.pets[e.d].bench : 1) - 1)); var nd = document.getElementById('bf-p-' + e.d); if (nd) nd.classList.remove('bf-dead'); if (has3) b3PetAdd(e.pet, false); }
  if (e.t === 'out') { var o = document.getElementById('bf-p-' + e.d); if (o) o.classList.add('bf-out'); if (has3) b3Out(e.d); }
  if (e.t === 'phase') { var ph = document.getElementById('bf-phase'); if (ph) ph.textContent = e.txt; if (has3) B3.boss.phase = e.n; }
}
function bfStep() {
  if (!document.getElementById('bf-ov')) return;
  var e = BF.log[BF.i++]; if (!e) return;
  var wait = bfShow(e);
  if (e.t === 'end') return;
  BF.timer = setTimeout(bfStep, wait / BF.speed);
}
function bfShow(e) {
  var has3 = typeof B3 !== 'undefined' && B3;
  switch (e.t) {
    case 'atk':
      BF_CUR = {a: e.a, kind: 'basic', el: bfElOf(e.a)};
      if (has3) b3Attack(e.a); bfSfx('swish');
      return 340;
    case 'skill':
      var kind = (typeof B3_SKFX !== 'undefined' && B3_SKFX[e.id]) || 'chuong';
      var sup = /heal|shield|counter|illusion|dodge|purify|control/.test(e.type) && !e.ult;
      BF_CUR = {a: e.a, kind: e.ult ? 'ult' : 'skill', el: bfElOf(e.a), sup: sup, fx: kind};
      bfLog('<b style="color:' + BF_COL[bfElOf(e.a)] + '">' + bfEsc(bfName(e.a)) + '</b> dùng ' + e.icon + ' ' + bfEsc(e.name));
      var dur = has3 ? b3Skill(e.a, e.id, e.ult) : 500;
      if (e.ult) { bfFlash(BF_COL[bfElOf(e.a)], .5); bfBanner(e.icon + ' ' + e.name, bfElOf(e.a)); }
      bfSfx(e.ult && kind !== 'thienkiem' ? 'thunder' : BF_SKSFX[kind] || 'shimmer');
      return dur * (sup ? .55 : .85) + (e.ult ? 200 : 0);
    case 'bmove':
      BF_CUR = {a: 'boss', kind: e.key, el: BF.boss.el, n: 0};
      if (has3) b3BossMove(e.key, [e.tg]);
      bfBanner(e.icon + ' ' + e.name, 'boss');
      bfLog('<b style="color:#ff8a80">' + bfEsc(BF.boss.name) + '</b> tung ' + e.icon + ' ' + bfEsc(e.name) + '!');
      bfFlash('#ff1744', .22);
      bfSfx(e.key === 'slam' ? 'bossSlam' : e.key === 'breath' ? 'fire' : 'monsterRoar');
      return e.key === 'combo' ? 450 : e.key === 'slam' ? 750 : e.key === 'breath' ? 450 : 550;
    case 'hit':
      if (e.d === 'boss') {
        bfBossHp(e.hp);
        var big = e.crit || (BF_CUR && BF_CUR.kind === 'ult');
        if (has3) b3Impact('boss', BF_COL[e.counter ? bfElOf(e.a) : (BF_CUR ? BF_CUR.el : 'KIM')] || '#fff', big);
        bfNum('boss', (e.crit ? '💥 ' : '') + '-' + e.v.toLocaleString('vi-VN') + (e.crit ? '!' : ''), e.crit ? '#ffd54f' : '#fff', big);
        bfShake(big ? 1.4 : e.counter ? .5 : .6);
        bfSfx(big ? 'bossHit' : e.counter ? 'clash' : 'crack');
        if (e.kill) return 200;
        return big ? 650 : 360;
      }
      bfSetHp(e.d, e.hp);
      var k = BF_CUR && BF_CUR.kind;
      if (has3) b3BossHit(e.d, k, false);
      if (k === 'combo') bfSfx('swish'); else if (k === 'crush') bfSfx('bossHit'); else bfSfx('crack');
      bfNum(e.d, '-' + e.v.toLocaleString('vi-VN') + (e.sh ? '🛡️' : ''), '#ff8a80', k === 'crush');
      return k === 'combo' ? 170 : k === 'crush' ? 650 : 130;
    case 'miss':
      if (has3) b3Miss(e.d); bfNum(e.d, '👻 né', '#ce93d8'); return 280;
    case 'heal':
      if (e.d === 'boss') { bfBossHp(e.hp); return 100; }
      bfSetHp(e.d, e.hp);
      if (has3) { b3Heal(e.d); if (e.a && e.a !== e.d && e.a !== 'boss') b3BuffBeam(e.a, e.d, '#69f0ae'); }
      bfNum(e.d, '+' + e.v.toLocaleString('vi-VN'), '#a5d6a7');
      return 150;
    case 'buff':
      if (e.d === 'boss') { bfNum('boss', e.txt, '#ff8a65', true); return 380; }
      if (has3 && e.a && e.a !== e.d && !(BF_CUR && /thanh|kylan/.test(BF_CUR.fx))) b3BuffBeam(e.a, e.d, '#ffd54f');
      var bd2 = document.getElementById('bf-bd-' + e.d); if (bd2) bd2.textContent = e.txt.split(' ')[0];
      bfNum(e.d, e.txt, e.debuff ? '#ff8a65' : '#80deea');
      return 110;
    case 'burn':
      bfBossHp(e.hp); bfNum('boss', '🔥-' + e.v.toLocaleString('vi-VN'), '#ff7043'); if (has3) b3Impact('boss', '#ff6d00', false); bfSfx('fire');
      return 420;
    case 'stunned':
      bfNum(e.d, '💫 choáng', '#ffcc80', e.d === 'boss'); return 450;
    case 'ko':
      var kd = document.getElementById('bf-p-' + e.d); if (kd) kd.classList.add('bf-dead');
      if (has3) b3Ko(e.d);
      bfLog('💀 <b>' + bfEsc(e.name) + '</b> gục ngã!'); bfSfx('shatter');
      return 700;
    case 'sub':
      bfLabel(e.pet, Math.max(0, (BF.pets[e.d] ? BF.pets[e.d].bench : 1) - 1));
      var nd = document.getElementById('bf-p-' + e.d); if (nd) nd.classList.remove('bf-dead');
      if (has3) b3PetAdd(e.pet, true);
      bfLog('🔄 ' + bfEsc(e.pet.owner || '') + ' triệu hồi <b>' + bfEsc(e.pet.name) + '</b> Lv.' + e.pet.lv + ' thay vào!'); bfSfx('whoosh');
      return 1000;
    case 'out':
      var od = document.getElementById('bf-p-' + e.d); if (od) od.classList.add('bf-out');
      if (has3) b3Out(e.d);
      bfLog('Cánh ' + BF_ICON[e.d] + ' hết linh thú dự bị — chủ nhân chuyển sang xem trận.');
      return 500;
    case 'phase':
      var ph = document.getElementById('bf-phase'); if (ph) ph.textContent = e.txt;
      document.getElementById('bf-ov').classList.add('bf-rage' + e.n);
      if (has3) b3Phase(e.n);
      bfFlash('#ff1744', .6); bfBanner(e.txt, 'boss'); bfSfx('bossAwake');
      return 1500;
    case 'timeout':
      bfBanner('⌛ HẾT GIỜ', 'boss'); return 1200;
    case 'end':
      if (e.win) { if (has3) b3BossDie(); bfSfx('bossSlam'); bfFlash('#fff', .8); }
      setTimeout(function() { bfEnd(e.win); }, (e.win ? 2200 : 800) / BF.speed);
      return 0;
  }
  return 60;
}
function bfEnd(win) {
  var ov = document.getElementById('bf-ov'); if (!ov) return;
  var d = document.createElement('div'); d.className = 'bf-end ' + (win ? 'win' : 'lose');
  d.innerHTML = '<div class="bf-end-t">' + (win ? '🏆 CHIẾN THẮNG!' : '💀 THẤT BẠI') + '</div>'
    + '<div class="bf-end-s">' + (win ? bfEsc(BF.boss.name) + ' đã bị phong ấn! Vật phẩm rơi ra được chia đều cho cả nhóm.' : bfEsc(BF.boss.name) + ' quá mạnh… Hãy mang thêm linh thú dự bị lần sau.') + '</div>'
    + '<button onclick="bossFightClose()">Đóng</button>';
  ov.appendChild(d);
  bfSfx(win ? 'levelUp' : 'fail');
  if (BF.done) BF.done(win);
}
