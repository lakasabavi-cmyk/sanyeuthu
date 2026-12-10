/* ============================================================
   HỘP MÙ MẮT LINH THÚ (v1.61)
   - Mỗi linh thú bốc ngẫu nhiên 1 kiểu mắt khi về đội: 6 bậc phẩm
     chất, màu tròng (và màu thứ hai) + biến thể ngẫu nhiên
   - Không có vật phẩm riêng: muốn bóc lại phải hy sinh 1 viên đan
     dược (vốn dùng để tu luyện). Kết quả ngẫu nhiên, mắt cũ mất luôn
     — có thể xấu đi, không bảo toàn. Đan phẩm cao chỉ nhích nhẹ tỉ lệ.
   - Người chơi KHÔNG được thấy tên bậc, bậc mắt hay tỉ lệ: chỉ nhìn
     đôi mắt trên mô hình mà tự đánh giá.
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

/* ★ v1.97: mở hộp mắt cần 1 Hộp Yêu Nhãn (ghép từ 5 Yêu Nhãn 5 hệ).
   Hộp quý (5 viên cực hiếm) nên nhích cơ hội mắt đẹp như Yêu Nhãn phẩm Địa cũ. */
var EYE_BOX_BOOST = 5;

function eyeRenderPanel(idx) {
  return '<div class="eye-panel" id="eye-panel">' + eyeRenderPanelInner(idx) + '</div>';
}

function eyeRenderPanelInner(idx) {
  var c = GS.collection && GS.collection[idx];
  if (!c) return '';
  eyeGet(c);
  var nb = typeof eyeBoxCount === 'function' ? eyeBoxCount() : 0;
  var btn = nb
    ? '<button class="eye-btn" onclick="eyeOpenBox(' + idx + ')">🎁 Mở hộp mắt mới<small>Dùng 1 🧿 Linh Nhãn (còn ' + nb + ')</small></button>'
    : '<button class="eye-btn" disabled>🎁 Mở hộp mắt mới<small>Cần 1 🧿 Linh Nhãn — ghép 5 Yêu Nhãn 5 hệ trong Hồ Lô › Nguyên liệu</small></button>';
  return '<div class="eye-head"><span class="eye-name">👀 Hộp mắt bí ẩn</span></div>'
    + btn
    + '<div class="eye-note">Mở hộp là bốc ngẫu nhiên một đôi mắt mới. Đôi mắt hiện tại sẽ mất, mắt mới có thể đẹp hơn hoặc xấu hơn — không bảo toàn.</div>';
}

function eyeOpenBox(idx) {
  var c = GS.collection && GS.collection[idx];
  if (!c || !eyeBoxCount()) return;
  if (!confirm('Dùng 1 🧿 Linh Nhãn để mở hộp mắt mới cho ' + c.name + '?\n\nĐôi mắt hiện tại sẽ mất vĩnh viễn. Mắt mới hoàn toàn ngẫu nhiên và có thể xấu hơn — không bảo toàn, không hoàn lại.')) return;
  eyeBoxAdd(-1);
  c.eyeRolls = (c.eyeRolls || 0) + 1;   /* ★ v1.99: để Thu hồi linh khí trả lại 2/3 Linh Nhãn */
  c.eyes = eyeRoll(EYE_BOX_BOOST);
  saveState();
  /* ★ v1.82: hồi hộp ~1,6 giây (hộp rung, tim đập) rồi mới lộ mắt mới */
  var box = document.getElementById('eye-panel') || document.querySelector('#pet-play .pp-art');
  if (box) box.classList.add('eye-opening');
  if (typeof SFX !== 'undefined') SFX.play('suspense', 1.6);
  setTimeout(function() {
    if (box) box.classList.remove('eye-opening');
    if (typeof SFX !== 'undefined') SFX.play('reveal');
    eyeShowNew(idx);
  }, 1650);
}

function eyeShowNew(idx) {
  var c = GS.collection && GS.collection[idx];
  if (!c) return;
  /* ★ v1.98: mắt từ bậc Hiếm trở lên → pháo hoa chúc mừng */
  var tier = EYE_TIERS[(c.eyes && c.eyes.t) || 0];
  if (c.eyes && c.eyes.t >= 3 && typeof arenaNews === 'function') arenaNews({kind: 'eye', tier: c.eyes.t, pet: c.name});
  if (c.eyes && c.eyes.t >= 3 && typeof celebrate === 'function') celebrate('Chúc mừng bạn nhận được ' + tier.icon + ' ' + tier.name + '!', {sub: c.name + ' có đôi mắt mới thật đẹp'});
  else if (typeof showToast === 'function') showToast('🎁 ' + c.name + ' đã có đôi mắt mới!', 3000);
  var panel = document.getElementById('eye-panel');
  if (panel) panel.innerHTML = eyeRenderPanelInner(idx);
  ['#coll-detail .creature-3d-stage', '#pet-play .creature-3d-stage'].forEach(function(sel) {
    var stage = document.querySelector(sel);
    if (!stage) return;
    stage.setAttribute('data-eye', eyeAttr(c));
    if (typeof remountCreature3D === 'function') remountCreature3D(stage);
  });
  if (typeof careReact === 'function') careReact('👀', true);
  var eb = document.querySelector('#pet-play .pp-eye small');
  if (eb) eb.textContent = '🧿' + eyeBoxCount();
}
