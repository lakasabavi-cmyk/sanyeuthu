/* ============================================================
   HỘP MÙ MẮT LINH THÚ (v1.61)
   - Mỗi linh thú bốc ngẫu nhiên 1 kiểu mắt khi về đội (5 bậc hiếm,
     màu tròng + ấn ngũ hành ngẫu nhiên)
   - Không có vật phẩm riêng: muốn bóc lại phải hy sinh 1 viên đan
     dược (vốn dùng để tu luyện). Kết quả vẫn ngẫu nhiên — có thể
     đẹp hơn, cũng có thể xấu đi. Đan phẩm cao chỉ nhích nhẹ tỉ lệ.
   ============================================================ */
var EYE_TIERS = [
  {name:'Mắt Cúc Áo',    icon:'⚫', color:'#9e9e9e', w:38},
  {name:'Mắt Tròng Ngọc', icon:'🔵', color:'#4fc3f7', w:30},
  {name:'Mắt Lấp Lánh',  icon:'✨', color:'#ba68c8', w:19},
  {name:'Mắt Ấn Ngũ Hành', icon:'🔯', color:'#ffb74d', w:10},
  {name:'Mắt Kim Quang', icon:'🌟', color:'#ffd54f', w:3}
];
var EYE_IRIS = ['#C9852B', '#D9483B', '#3E8FE0', '#1E9E55', '#8E5BD8', '#E0609A', '#1E9E9E', '#D9A02E'];
var EYE_MOTIFS = ['KIM', 'MOC', 'THUY', 'HOA', 'THO'];

/* pillTier: đan dùng để bóc (0 = lần bốc đầu tiên miễn phí) */
function eyeRoll(pillTier) {
  var boost = 1 + Math.max(0, (pillTier || 1) - 1) * 0.08;
  var ws = EYE_TIERS.map(function(t, i) { return t.w * (i >= 2 ? boost : 1); });
  var sum = ws.reduce(function(a, b) { return a + b; }, 0), r = Math.random() * sum, t = 0;
  while (t < ws.length - 1 && r >= ws[t]) { r -= ws[t]; t++; }
  return {
    t:t,
    iris:EYE_IRIS[Math.floor(Math.random() * EYE_IRIS.length)],
    motif:EYE_MOTIFS[Math.floor(Math.random() * EYE_MOTIFS.length)]
  };
}

/* Linh thú cũ chưa có mắt thì bốc lần đầu (miễn phí) */
function eyeGet(c) {
  if (!c) return null;
  if (!c.eyes || c.eyes.t === undefined) c.eyes = eyeRoll(0);
  return c.eyes;
}

function eyeAttr(c) {
  var e = c && c.level !== undefined ? eyeGet(c) : null;
  return e ? e.t + '|' + e.iris + '|' + e.motif : '';
}

/* Đan dược rẻ nhất đang có */
function eyeCheapestPill() {
  if (!GS.pills) return 0;
  var tiers = Object.keys(GS.pills).map(Number).filter(function(t) { return GS.pills[t] > 0; }).sort(function(a, b) { return a - b; });
  return tiers.length ? tiers[0] : 0;
}

function eyeRenderPanel(idx) {
  return '<div class="eye-panel" id="eye-panel">' + eyeRenderPanelInner(idx) + '</div>';
}

function eyeRenderPanelInner(idx) {
  var c = GS.collection && GS.collection[idx];
  if (!c) return '';
  var e = eyeGet(c), tier = EYE_TIERS[e.t];
  var pt = eyeCheapestPill(), pill = pt && typeof getPillInfo === 'function' ? getPillInfo(pt) : null;
  var dots = '';
  for (var i = 0; i < EYE_TIERS.length; i++) dots += '<i class="eye-dot' + (i <= e.t ? ' on' : '') + '" style="' + (i <= e.t ? 'background:' + tier.color : '') + '"></i>';
  var btn = pill
    ? '<button class="eye-btn" onclick="eyeOpenBox(' + idx + ')">🎁 Bóc hộp mắt mới<small>Hiến 1 ' + pill.icon + ' ' + pill.name + ' (còn ' + GS.pills[pt] + ')</small></button>'
    : '<button class="eye-btn" disabled>🎁 Bóc hộp mắt mới<small>Cần 1 viên đan dược — luyện đan từ yêu thú</small></button>';
  return '<div class="eye-head"><span class="eye-name" style="color:' + tier.color + '">' + tier.icon + ' ' + tier.name + '</span>'
    + '<span class="eye-dots">' + dots + '</span>'
    + '<span class="eye-iris" style="background:' + e.iris + '"></span></div>'
    + btn
    + '<div class="eye-note">Hộp mù: kết quả ngẫu nhiên, có thể đẹp hơn hoặc xấu đi. Đan phẩm cao nhích nhẹ tỉ lệ mắt hiếm.</div>';
}

function eyeOpenBox(idx) {
  var c = GS.collection && GS.collection[idx];
  var pt = eyeCheapestPill();
  if (!c || !pt) return;
  var pill = getPillInfo(pt);
  if (!confirm('Hiến 1 ' + pill.name + ' để bóc hộp mắt mới cho ' + c.name + '?\n\nKết quả ngẫu nhiên — mắt hiện tại sẽ bị thay, kể cả khi mắt mới kém hơn.')) return;
  if (!removePill(pt, 1)) return;
  var old = eyeGet(c).t;
  c.eyes = eyeRoll(pt);
  saveState();
  var tier = EYE_TIERS[c.eyes.t];
  var msg = c.eyes.t > old ? 'Lên đời! ' : c.eyes.t < old ? 'Ôi… ' : '';
  if (typeof showToast === 'function') showToast('🎁 ' + msg + c.name + ' nhận được ' + tier.icon + ' ' + tier.name, 3500);
  var panel = document.getElementById('eye-panel');
  if (panel) panel.innerHTML = eyeRenderPanelInner(idx);
  var stage = document.querySelector('#coll-detail .creature-3d-stage');
  if (stage) {
    stage.setAttribute('data-eye', eyeAttr(c));
    if (typeof remountCreature3D === 'function') remountCreature3D(stage);
    if (typeof careReact === 'function') careReact(c.eyes.t > old ? '🤩' : c.eyes.t < old ? '😵' : '👀', true);
  }
}
