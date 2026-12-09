/* ============================================================
   HỘP MÙ MẮT LINH THÚ (v1.61)
   - Mỗi linh thú bốc ngẫu nhiên 1 kiểu mắt khi về đội: 6 bậc phẩm
     chất, màu tròng (và màu thứ hai) + biến thể ngẫu nhiên
   - Không có vật phẩm riêng: muốn bóc lại phải hy sinh 1 viên đan
     dược (vốn dùng để tu luyện). Kết quả vẫn ngẫu nhiên — có thể
     đẹp hơn, cũng có thể xấu đi. Đan phẩm cao chỉ nhích nhẹ tỉ lệ.
   ============================================================ */
/* Thang phẩm chất — tỉ lệ gốc 45 / 30 / 15 / 7 / 2,5 / 0,5 % */
var EYE_TIERS = [
  {name:'Mắt Thường',     icon:'⚪', color:'#9e9e9e', w:45,  desc:'Mắt in tròn 1 chấm sáng, hoặc mắt hí lờ đờ'},
  {name:'Mắt Khá',        icon:'🟢', color:'#81c784', w:30,  desc:'Chấm sáng đôi, viền đậm'},
  {name:'Mắt Tốt',        icon:'🔵', color:'#4fc3f7', w:15,  desc:'Oval dọc long lanh, tròng ombré, vệt sáng đáy'},
  {name:'Mắt Hiếm',       icon:'🟣', color:'#ba68c8', w:7,   desc:'Chấm sáng hình hoạ tiết theo hệ, kim tuyến nhẹ'},
  {name:'Mắt Huyền Thoại', icon:'🟠', color:'#ffb74d', w:2.5, desc:'Tròng hai màu: galaxy, đồng tử sao hoặc tim'},
  {name:'Mắt Thần',       icon:'🌟', color:'#ffd54f', w:0.5, desc:'Phát sáng, hoạ tiết hệ, đồng tử nhìn theo bạn'}
];
/* Số biến thể mỗi bậc (bậc 0: tròn / hí; bậc 4: galaxy / sao / tim) */
var EYE_VARIANTS = [2, 1, 1, 1, 3, 1];
var EYE_IRIS = ['#C9852B', '#D9483B', '#3E8FE0', '#1E9E55', '#8E5BD8', '#E0609A', '#1E9E9E', '#D9A02E'];

/* pillTier: đan dùng để bóc (0 = lần bốc đầu tiên miễn phí) */
function eyeRoll(pillTier) {
  var boost = 1 + Math.max(0, (pillTier || 1) - 1) * 0.08;
  var ws = EYE_TIERS.map(function(t, i) { return t.w * (i >= 3 ? boost : 1); });
  var sum = ws.reduce(function(a, b) { return a + b; }, 0), r = Math.random() * sum, t = 0;
  while (t < ws.length - 1 && r >= ws[t]) { r -= ws[t]; t++; }
  var i1 = Math.floor(Math.random() * EYE_IRIS.length);
  var i2 = (i1 + 1 + Math.floor(Math.random() * (EYE_IRIS.length - 1))) % EYE_IRIS.length;
  return {s:2, t:t, v:Math.floor(Math.random() * EYE_VARIANTS[t]), iris:EYE_IRIS[i1], iris2:EYE_IRIS[i2]};
}

/* Linh thú cũ chưa có mắt thì bốc lần đầu (miễn phí) */
function eyeGet(c) {
  if (!c) return null;
  if (!c.eyes || c.eyes.t === undefined) c.eyes = eyeRoll(0);
  if (c.eyes.iris2 === undefined) c.eyes.iris2 = EYE_IRIS[(EYE_IRIS.indexOf(c.eyes.iris) + 4) % EYE_IRIS.length];
  if (c.eyes.v === undefined) c.eyes.v = 0;
  return c.eyes;
}

function eyeAttr(c) {
  var e = c && c.level !== undefined ? eyeGet(c) : null;
  return e ? e.t + '|' + e.iris + '|' + e.iris2 + '|' + e.v : '';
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
    + '<span class="eye-iris" style="background:' + (e.t >= 4 ? 'linear-gradient(' + e.iris2 + ',' + e.iris + ')' : e.iris) + '"></span></div>'
    + '<div class="eye-desc">' + tier.desc + '</div>'
    + btn
    + '<div class="eye-note">Hộp mù: kết quả ngẫu nhiên, có thể đẹp hơn hoặc xấu đi. Tỉ lệ: Thường 45% · Khá 30% · Tốt 15% · Hiếm 7% · Huyền Thoại 2,5% · Thần 0,5%. Đan phẩm cao nhích nhẹ tỉ lệ từ Hiếm trở lên.</div>';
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
