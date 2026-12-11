/* ============================================================
   story.js — Truyền thuyết mở đầu + hướng dẫn chơi
   ★ v1.78: hiện ở lần đầu đăng nhập (sau màn nạp âm dương).
   Mỗi trang: hình minh họa SVG có chuyển động + lời kể.
   Xem lại: Hồ sơ → "📜 Truyền thuyết". Hướng dẫn chơi ở js/tour.js.
   ============================================================ */

var STORY = {i: 0, cb: null};

/* ---------- Bộ vẽ ---------- */
var ST_EL = {
  MOC: '#4caf50', HOA: '#ff5722', THO: '#f2c230', KIM: '#b0b7c0', THUY: '#4dd0e1'
};
var ST_INK = '#f0e8d6';

/* Quẻ đơn: code ghi từ dưới (trong) lên trên (ngoài) */
function stTrigram(cx, cy, code, w, rot, cls, delay) {
  var s = '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (rot || 0) + ')"><g class="' + (cls || '') + '" style="animation-delay:' + (delay || 0) + 's">';
  for (var i = 0; i < 3; i++) {
    var y = -i * 7;
    if (code[i] === '1') s += '<rect x="' + (-w / 2) + '" y="' + (y - 2) + '" width="' + w + '" height="4" rx="1"/>';
    else s += '<rect x="' + (-w / 2) + '" y="' + (y - 2) + '" width="' + (w * 0.42) + '" height="4" rx="1"/><rect x="' + (w * 0.08) + '" y="' + (y - 2) + '" width="' + (w * 0.42) + '" height="4" rx="1"/>';
  }
  return s + '</g></g>';
}

function stTaiji(cx, cy, r, cls) {
  var h = r / 2;
  return '<g class="' + (cls || '') + '" transform="translate(' + cx + ' ' + cy + ')">'
    + '<circle r="' + r + '" fill="#111" stroke="' + ST_INK + '" stroke-width="2"/>'
    + '<path d="M0,' + (-r) + ' A' + r + ',' + r + ' 0 0,1 0,' + r + ' A' + h + ',' + h + ' 0 0,1 0,0 A' + h + ',' + h + ' 0 0,0 0,' + (-r) + 'Z" fill="' + ST_INK + '"/>'
    + '<circle cy="' + (-h) + '" r="' + (r / 7) + '" fill="' + ST_INK + '"/><circle cy="' + h + '" r="' + (r / 7) + '" fill="#111"/>'
    + '</g>';
}

/* Biểu tượng ngũ hành (theo hình tham khảo: lửa, núi, đe, giọt nước, cây) */
function stElIcon(el, x, y, s) {
  var c = ST_EL[el], t = 'translate(' + x + ' ' + y + ') scale(' + (s || 1) + ')';
  if (el === 'HOA') return '<path transform="' + t + '" fill="' + c + '" d="M0,-18 C9,-8 13,-2 13,6 A13,12 0 0,1 -13,6 C-13,-3 -6,-6 -4,-13 C-1,-7 2,-6 0,-18Z"/><path transform="' + t + '" fill="#ffcc80" d="M0,-2 C5,3 6,6 6,9 A6,6 0 0,1 -6,9 C-6,5 -2,3 0,-2Z"/>';
  if (el === 'THO') return '<path transform="' + t + '" fill="' + c + '" d="M-18,12 L-4,-12 L4,0 L9,-6 L19,12Z"/>';
  if (el === 'KIM') return '<path transform="' + t + '" fill="' + c + '" d="M-16,-10 H14 L18,-6 H6 V0 H10 V4 H4 L8,12 H-8 L-4,4 H-10 V0 H-6 V-4 C-12,-4 -16,-7 -16,-10Z"/>';
  if (el === 'THUY') return '<path transform="' + t + '" fill="' + c + '" d="M0,-18 C6,-6 12,0 12,7 A12,12 0 0,1 -12,7 C-12,0 -6,-6 0,-18Z"/>';
  return '<path transform="' + t + '" fill="' + c + '" d="M0,-18 L9,-6 H4 L12,4 H5 L14,13 H-14 L-5,4 H-12 L-4,-6 H-9Z M-2,13 H2 V18 H-2Z"/>';
}

var ST_8 = ['111', '000', '100', '011', '010', '101', '001', '110'];  /* Càn Khôn Chấn Tốn Khảm Ly Cấn Đoài */

function stCompass(cx, cy, r) {
  var s = '<g transform="translate(' + cx + ' ' + cy + ')">'
    + '<circle r="' + r + '" fill="#1b1424" stroke="#c9a54a" stroke-width="3"/>'
    + '<circle r="' + (r * 0.78) + '" fill="none" stroke="#c9a54a" stroke-width="1.2"/>'
    + '<circle r="' + (r * 0.5) + '" fill="none" stroke="#c9a54a" stroke-width="1.2"/>';
  for (var k = 0; k < 24; k++) s += '<line y1="' + (-r) + '" y2="' + (-r * 0.9) + '" stroke="#c9a54a" stroke-width="1.2" transform="rotate(' + (k * 15) + ')"/>';
  s += '<g fill="#c9a54a">';
  for (var j = 0; j < 8; j++) s += stTrigram(0, 0, ST_8[j], r * 0.18, 0, '', 0).replace('translate(0 0) rotate(0)', 'rotate(' + (j * 45) + ') translate(0 ' + (-r * 0.62) + ')');
  s += '</g>' + stTaiji(0, 0, r * 0.3) + '</g>';
  return s;
}

function stHouse(x, y, s, fire) {
  var t = 'translate(' + x + ' ' + y + ') scale(' + s + ')';
  return '<g transform="' + t + '"><path d="M-22,0 L0,-18 L22,0Z" fill="#7a5230" stroke="#a1784e" stroke-width="1"/><rect x="-17" y="0" width="34" height="20" fill="#4e3622"/><rect x="-5" y="8" width="10" height="12" fill="#ffb74d" opacity=".55"/>'
    + (fire ? '<g class="st-flame"><path d="M-8,-8 C-4,-22 2,-18 0,-30 C8,-20 10,-14 6,-6Z" fill="#ff7043"/><path d="M-2,-8 C0,-16 3,-15 3,-21 C7,-15 7,-11 4,-7Z" fill="#ffd54f"/></g>' : '')
    + '</g>';
}

function stMonster(x, y, s) {
  return '<g class="st-lurk" transform="translate(' + x + ' ' + y + ') scale(' + s + ')">'
    + '<path d="M-40,30 C-44,-6 -26,-30 0,-32 C26,-30 44,-6 40,30 L30,18 L22,30 L12,18 L0,30 L-12,18 L-22,30 L-30,18Z" fill="#120a1c" stroke="#5e2a7a" stroke-width="2"/>'
    + '<path d="M-26,-24 L-34,-44 L-16,-30Z M26,-24 L34,-44 L16,-30Z" fill="#120a1c" stroke="#5e2a7a" stroke-width="2"/>'
    + '<ellipse class="st-eye" cx="-12" cy="-8" rx="6" ry="4" fill="#ff1744"/><ellipse class="st-eye" cx="12" cy="-8" rx="6" ry="4" fill="#ff1744"/>'
    + '<path d="M-14,8 L-8,4 L-4,10 L0,4 L4,10 L8,4 L14,8" fill="none" stroke="#ff8a80" stroke-width="2"/>'
    + '</g>';
}

function stSvg(inner, defs) {
  return '<svg class="st-svg" viewBox="0 0 320 220" xmlns="http://www.w3.org/2000/svg">' + (defs ? '<defs>' + defs + '</defs>' : '') + inner + '</svg>';
}

/* ---------- Các cảnh (★ v1.80: không nền, không khung, không tiêu đề) ---------- */
function stRnd(seed) {
  return function() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
}

/* Yêu thú dạng cáo lửa và dạng xà, dùng cho cảnh 6–7 */
function stFoxDemon(x, y, s) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><g class="st-lurk">'
    + '<path d="M-34,-34 L-20,-4 L-30,24 C-14,40 14,40 30,24 L20,-4 L34,-34 L10,-14 C4,-18 -4,-18 -10,-14Z" fill="#2a0a0a" stroke="#ff7043" stroke-width="2.4" stroke-linejoin="round"/>'
    + '<path class="st-eye" d="M-16,2 L-6,6 L-16,9Z M16,2 L6,6 L16,9Z" fill="#ffca28"/>'
    + '<path d="M-6,20 L0,26 L6,20" fill="none" stroke="#ff7043" stroke-width="2"/>'
    + '</g></g>';
}
function stSerpent(x, y, s) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><g class="st-lurk">'
    + '<path d="M-30,34 C-50,10 -10,4 -18,-12 C-26,-28 6,-40 14,-26" fill="none" stroke="#1b3a1f" stroke-width="13" stroke-linecap="round"/>'
    + '<path d="M-30,34 C-50,10 -10,4 -18,-12 C-26,-28 6,-40 14,-26" fill="none" stroke="#66bb6a" stroke-width="2" stroke-dasharray="3 5" stroke-linecap="round"/>'
    + '<path d="M6,-34 C18,-44 38,-36 36,-24 C34,-14 16,-14 8,-20Z" fill="#1b3a1f" stroke="#66bb6a" stroke-width="2"/>'
    + '<circle class="st-eye" cx="24" cy="-30" r="3" fill="#ff1744"/>'
    + '<path d="M36,-22 L44,-20 M44,-20 L48,-24 M44,-20 L48,-16" stroke="#ff5252" stroke-width="1.5"/>'
    + '</g></g>';
}
function stFlame(x, y, s, delay) {
  return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><g class="s7-burn" style="animation-delay:' + delay + 's"><g class="st-flame">'
    + '<path d="M-14,0 C-12,-16 -4,-14 -6,-30 C6,-20 4,-26 8,-36 C18,-22 16,-10 14,0Z" fill="#ff5722"/>'
    + '<path d="M-6,0 C-4,-10 2,-10 2,-20 C8,-12 8,-6 6,0Z" fill="#ffd54f"/>'
    + '</g></g></g>';
}
function stPerson(c) {
  return '<g class="st-bob" fill="' + c + '"><circle r="3.2" cy="-13"/><path d="M-2.5,-9.5 L2.5,-9.5 L3.5,0 L6,8 L3.5,8 L0,1.5 L-3.5,8 L-6,8 L-3.5,0Z"/><path d="M-2.5,-8 L-7,-3 M2.5,-8 L7,-4" stroke="' + c + '" stroke-width="1.6"/></g>';
}

var STORY_SLIDES = [
  /* 1 · Bụi vũ trụ tụ về hai cực trắng đen, quấn lấy nhau thành Thái Cực */
  {chap: 'Truyền thuyết', art: function() {
    var rnd = stRnd(7), s = '<g class="s1-dance">';
    [[116, 110, '#f6f0e2', '#ffffff'], [204, 110, '#141120', '#8f98c8']].forEach(function(p, pi) {
      s += '<g transform="translate(' + p[0] + ' ' + p[1] + ')"><g class="s1-pole s1-p' + pi + '">';
      for (var i = 0; i < 38; i++) {
        var a = rnd() * Math.PI * 2, d = 70 + rnd() * 150;
        s += '<circle class="s1-dust" r="' + (0.7 + rnd() * 1.9).toFixed(1) + '" fill="' + p[3] + '" style="--x:' + (Math.cos(a) * d).toFixed(0) + 'px;--y:' + (Math.sin(a) * d * 0.75).toFixed(0) + 'px;animation-delay:' + (rnd() * 0.9).toFixed(2) + 's"/>';
      }
      s += '<circle class="s1-orb" r="19" fill="' + p[2] + '" stroke="' + (pi ? '#8f98c8' : 'none') + '" stroke-width="1.5" filter="url(#s1Glow)"/></g></g>';
    });
    s += '</g><g transform="translate(160 110)"><g class="s1-taiji"><g class="s1-spin">' + stTaiji(0, 0, 50) + '</g></g></g>';
    return stSvg(s, '<filter id="s1Glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>');
  }, text: 'Thuở trời đất chưa phân, vũ trụ chỉ là một khối hỗn mang gọi là <b>Thái Cực</b>. Trong Thái Cực đã ẩn sẵn hai luồng khí: một nhẹ, một nặng; một sáng, một tối.'},

  /* 2 · Thái Cực đang xoay, 8 quẻ từ các mép màn hình chạy vào ôm lấy */
  {chap: 'Truyền thuyết', art: function() {
    var s = '<g class="s2-taiji">' + stTaiji(160, 110, 42) + '</g><g class="s2-ring" fill="' + ST_INK + '">';
    for (var k = 0; k < 8; k++) {
      var a = k * 45, rad = (a - 90) * Math.PI / 180;
      s += stTrigram((160 + Math.cos(rad) * 84).toFixed(1), (110 + Math.sin(rad) * 84 + 7).toFixed(1), ST_8[k], 32, a, 's2-fly', 0.5 + k * 0.22);
    }
    return stSvg(s + '</g>');
  }, text: 'Thái Cực sinh <b>Lưỡng Nghi</b> là Âm và Dương. Lưỡng Nghi sinh <b>Tứ Tượng</b>, Tứ Tượng sinh <b>Bát Quái</b>: Càn là trời, Khôn là đất, Chấn là sấm, Tốn là gió, Khảm là nước, Ly là lửa, Cấn là núi, Đoài là đầm. Tám quẻ chồng lên nhau thành <b>64 quẻ</b>, ghi lại mọi biến đổi của trời đất.'},

  /* 3 · Từng hành hiện theo vòng sinh, nối thành ngôi sao khắc, rồi mới hiện vòng tròn */
  {chap: 'Truyền thuyết', art: function() {
    var P = {HOA: [160, 30], THO: [246, 92], KIM: [213, 192], THUY: [107, 192], MOC: [74, 92]};
    var order = ['MOC', 'HOA', 'THO', 'KIM', 'THUY'], star = ['MOC', 'THO', 'THUY', 'HOA', 'KIM', 'MOC'];
    var s = '<circle class="s3-ring" cx="160" cy="118" r="88" fill="none" stroke="#c9b98a" stroke-width="2" stroke-dasharray="553" stroke-dashoffset="553" transform="rotate(-90 160 118)"/>';
    for (var i = 0; i < 5; i++) {
      var a = P[star[i]], b = P[star[i + 1]], len = Math.hypot(b[0] - a[0], b[1] - a[1]).toFixed(0);
      s += '<line class="s3-line" style="animation-delay:' + (2.7 + i * 0.35) + 's" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" stroke="#e57373" stroke-width="2" stroke-dasharray="' + len + '" stroke-dashoffset="' + len + '"/>';
    }
    order.forEach(function(k, i) {
      var p = P[k], n = {MOC: 'MỘC', HOA: 'HỎA', THO: 'THỔ', KIM: 'KIM', THUY: 'THỦY'}[k];
      s += '<g class="st-pop" style="animation-delay:' + (0.3 + i * 0.5) + 's"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="24" fill="#16121f" stroke="' + ST_EL[k] + '" stroke-width="2.5"/>' + stElIcon(k, p[0], p[1] - 2, 0.95)
        + '<text x="' + p[0] + '" y="' + (p[1] + (k === 'HOA' ? -30 : 38)) + '" fill="' + ST_INK + '" font-size="11" font-weight="800" text-anchor="middle">' + n + '</text></g>';
    });
    return stSvg(s);
  }, text: 'Khí Bát Quái lưu chuyển thành <b>Ngũ Hành</b>. Vòng ngoài là vòng <b>sinh</b>: Mộc sinh Hỏa, Hỏa sinh Thổ, Thổ sinh Kim, Kim sinh Thủy, Thủy sinh Mộc. Ngôi sao đỏ bên trong là vòng <b>khắc</b>: Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim, Kim khắc Mộc.'},

  /* 4 · Thiên Cơ La Kinh */
  {chap: 'Truyền thuyết', art: function() {
    return stSvg('<g class="st-spin-slow" style="transform-origin:160px 110px">' + stCompass(160, 110, 92) + '</g>'
      + '<circle cx="160" cy="110" r="100" fill="none" stroke="#ffd54f" stroke-opacity=".35" stroke-width="6" class="st-pulse"/>');
  }, text: 'Tổ sư <b>Phục Yêu môn</b> đúc nên <b>Thiên Cơ La Kinh</b>. Mỗi quẻ được giữ yên trong vòng của nó, nên âm dương cân bằng và người với muôn loài sống yên ổn suốt nghìn năm.'},

  /* 5 · Sét đánh trúng La Kinh, mảnh vỡ văng ra khỏi màn hình */
  {chap: 'Truyền thuyết', art: function() {
    var s = '<g class="s5-shake">';
    for (var i = 0; i < 6; i++) {
      var a1 = i * 60, a2 = a1 + 60, p1 = a1 * Math.PI / 180, p2 = a2 * Math.PI / 180, m = (a1 + 30) * Math.PI / 180;
      s += '<g class="s5-shard" style="--sx:' + (Math.cos(m) * 380).toFixed(0) + 'px;--sy:' + (Math.sin(m) * 340).toFixed(0) + 'px;--sr:' + (i % 2 ? 260 : -220) + 'deg;animation-delay:' + (1.05 + i * 0.04).toFixed(2) + 's">'
        + '<clipPath id="stSh' + i + '"><path d="M160,110 L' + (160 + Math.cos(p1) * 110).toFixed(0) + ',' + (110 + Math.sin(p1) * 110).toFixed(0) + ' L' + (160 + Math.cos(p2) * 110).toFixed(0) + ',' + (110 + Math.sin(p2) * 110).toFixed(0) + 'Z"/></clipPath>'
        + '<g clip-path="url(#stSh' + i + ')">' + stCompass(160, 110, 92) + '</g></g>';
    }
    s += '</g>'
      + '<path class="s5-bolt" d="M196,-120 L172,-40 L190,-36 L164,40 L182,44 L160,110" fill="none" stroke="#fff59d" stroke-width="5" stroke-linejoin="round" filter="url(#s5Glow)"/>'
      + '<circle class="s5-flash" cx="160" cy="110" r="60" fill="url(#s5Fl)"/>';
    return stSvg(s, '<filter id="s5Glow" x="-1" y="-1" width="3" height="3"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
      + '<radialGradient id="s5Fl"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff59d" stop-opacity=".8"/><stop offset="1" stop-color="#fff59d" stop-opacity="0"/></radialGradient>');
  }, text: 'Một đêm nhật thực, thiên lôi giáng xuống và <b>La Kinh vỡ tan</b>. Các mảnh vỡ rơi khắp nhân gian. Các quẻ thoát khỏi vòng của mình, khí Bát Quái từ đó bắt đầu rối loạn.'},

  /* 6 · Từ bóng tối sâu thẳm, 3 yêu thú hiện ra mờ rồi rõ dần */
  {chap: 'Truyền thuyết', art: function() {
    var s = '', defs = '';
    for (var k = 0; k < 6; k++) s += '<g fill="#b388ff" class="st-drift" style="animation-delay:' + (k * 0.4) + 's;opacity:.35">' + stTrigram(30 + k * 52, 30 + (k % 2) * 26, ST_8[k], 20, k * 30 - 60) + '</g>';
    var M = [stFoxDemon(66, 128, 0.95), stMonster(160, 112, 1.15), stSerpent(256, 132, 1)];
    M.forEach(function(m, i) {
      var d = (0.4 + i * 1).toFixed(1);
      defs += '<filter id="s6B' + i + '" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="16"><animate attributeName="stdDeviation" values="16;0" begin="' + d + 's" dur="2s" fill="freeze"/></feGaussianBlur></filter>';
      s += '<g filter="url(#s6B' + i + ')"><g class="s6-rise" style="animation-delay:' + d + 's">' + m + '</g></g>';
    });
    return stSvg(s, defs);
  }, text: 'Quẻ lạc ra khỏi La Kinh thì hóa thành yêu khí, nhập vào cây khô, đá lạnh, thú hoang. Từ đó <b>yêu thú</b> ra đời: <b>64 quẻ</b> hóa thành <b>64 loài yêu</b>, mỗi loài mang một quẻ loạn in trên trán. Yêu nhiễm khí hành nào thì vết nứt trên thân rực lên màu của hành ấy.'},

  /* 7 · 5 ngôi nhà hiện ra, 3 yêu thú phun lửa đốt mái, dân làng chạy ra */
  {chap: 'Truyền thuyết', art: function() {
    var H = [36, 98, 160, 222, 284], s = '';
    H.forEach(function(x, i) {
      s += '<g transform="translate(' + x + ' 182)"><g class="st-pop" style="animation-delay:' + (0.1 + i * 0.12).toFixed(2) + 's">' + stHouse(0, 0, 1, false) + '</g></g>';
    });
    var mon = [[stFoxDemon(46, 46, 0.5), 46, 60, 36], [stMonster(160, 38, 0.55), 160, 52, 160], [stSerpent(274, 50, 0.55), 262, 36, 284]];
    mon.forEach(function(m, i) {
      s += '<g class="st-pop" style="animation-delay:' + (0.9 + i * 0.15).toFixed(2) + 's">' + m[0] + '</g>';
      s += '<g class="s7-breath" style="animation-delay:' + (1.6 + i * 0.2).toFixed(1) + 's"><path d="M' + m[1] + ',' + m[2] + ' Q' + ((m[1] + m[3]) / 2 + (i - 1) * 20) + ',' + (m[2] + 60) + ' ' + m[3] + ',160" fill="none" stroke="#ff7043" stroke-width="7" stroke-linecap="round" stroke-dasharray="12 7" class="st-dash"/>'
        + '<path d="M' + m[1] + ',' + m[2] + ' Q' + ((m[1] + m[3]) / 2 + (i - 1) * 20) + ',' + (m[2] + 60) + ' ' + m[3] + ',160" fill="none" stroke="#ffd54f" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="6 9" class="st-dash"/></g>';
      s += stFlame(m[3], 166, 1, (2.1 + i * 0.2).toFixed(1));
    });
    /* Lửa lan sang 2 nhà còn lại */
    s += stFlame(98, 166, 0.8, 3.2) + stFlame(222, 166, 0.8, 3.4);
    /* Dân làng từ cửa nhà chạy ra hai phía */
    var C = ['#ffe0b2', '#d7ccc8', '#ffccbc', '#f0e8d6'];
    H.forEach(function(x, i) {
      [-1, 1].forEach(function(dir, j) {
        s += '<g transform="translate(' + x + ' 200)"><g class="s7-run" style="--dx:' + (dir * (150 + i * 14)) + 'px;animation-delay:' + (2.4 + i * 0.25 + j * 0.5).toFixed(2) + 's">' + stPerson(C[(i + j) % 4]) + '</g></g>';
      });
    });
    return stSvg(s);
  }, text: 'Yêu thú tràn về các làng. Hỏa yêu đốt mái tranh, Thủy yêu làm đục giếng, Mộc yêu quấn chết lúa non, Thổ yêu lấp đường, Kim yêu phá nông cụ. Dân làng đành bỏ nhà chạy loạn.'},

  /* 8 · Nữ Oa vá trời */
  {chap: 'Truyền thuyết', art: function() {
    var s = ''
      + '<path d="M40,40 L120,70 L150,30 L200,80 L260,45 L285,95" fill="none" stroke="#000" stroke-width="18"/>'
      + '<path d="M40,40 L120,70 L150,30 L200,80 L260,45 L285,95" fill="none" stroke="#ff5252" stroke-opacity=".5" stroke-width="3" stroke-dasharray="6 6" class="st-dash"/>';
    var cols = ['MOC', 'HOA', 'THO', 'KIM', 'THUY'];
    cols.forEach(function(k, i) {
      var x = 62 + i * 46, y = [52, 66, 46, 66, 62][i];
      s += '<g class="st-patch" style="animation-delay:' + (0.3 + i * 0.35) + 's"><rect x="' + (x - 16) + '" y="' + (y - 13) + '" width="32" height="26" rx="4" fill="' + ST_EL[k] + '" opacity=".9" transform="rotate(' + (i % 2 ? 8 : -6) + ' ' + x + ' ' + y + ')"/>'
        + '<rect x="' + (x - 13) + '" y="' + (y - 10) + '" width="26" height="20" rx="3" fill="none" stroke="#fff" stroke-width="1" stroke-dasharray="2 2" transform="rotate(' + (i % 2 ? 8 : -6) + ' ' + x + ' ' + y + ')"/></g>';
    });
    /* Nữ Oa: dáng người áo dài tay rộng, tóc búi, tay cầm kim chỉ */
    s += '<g transform="translate(160 150)"><g class="st-float" fill="#f0e8d6">'
      + '<circle cy="-38" r="9"/><circle cy="-50" r="5"/><path d="M-4,-56 L0,-64 L4,-56Z"/>'
      + '<path d="M-10,-28 C-30,-20 -44,-6 -56,-16 C-46,0 -30,0 -16,-6 L-22,52 H22 L16,-6 C30,0 46,0 56,-16 C44,-6 30,-20 10,-28Z" fill="url(#stRobe)"/>'
      + '<line x1="54" y1="-18" x2="70" y2="-60" stroke="#fff" stroke-width="1.5"/><path d="M70,-60 C80,-90 100,-100 120,-112" fill="none" stroke="#ffd54f" stroke-width="1.2" stroke-dasharray="3 3" class="st-dash"/>'
      + '</g></g>';
    return stSvg(s, '<linearGradient id="stRobe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0e8d6"/><stop offset="1" stop-color="#b388ff"/></linearGradient>');
  }, text: 'Khí loạn xé toạc cả bầu trời. <b>Nữ Oa</b> giáng trần, lấy mây năm sắc của Ngũ Hành dệt thành <b>vải trời</b> rồi khâu lại từng vết rách. Từng mũi kim của bà gom yêu khí về lại một mối.'},

  /* 9 · Mảnh vải trời bay xuống, xoay tan rồi hóa linh thú (mờ → rõ) */
  {chap: 'Truyền thuyết', art: function() {
    var cols = ['MOC', 'HOA', 'THO', 'KIM', 'THUY'], emo = ['🐍', '🦊', '🐗', '🦅', '🐢'], s = '', defs = '';
    cols.forEach(function(k, i) {
      var x = 40 + i * 60, y = 120 + (i % 2 ? 16 : -10), d = 0.3 + i * 0.35, b = (d + 1.3).toFixed(2);
      defs += '<filter id="s9B' + i + '" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="10"><animate attributeName="stdDeviation" values="10;0" begin="' + b + 's" dur="1.2s" fill="freeze"/></feGaussianBlur></filter>';
      s += '<g transform="translate(' + x + ' ' + y + ')">'
        + '<g class="s9-fall" style="animation-delay:' + d.toFixed(2) + 's"><g class="st-unpatch" style="animation-delay:' + (d + 1.1).toFixed(2) + 's"><rect x="-20" y="-16" width="40" height="32" rx="5" fill="' + ST_EL[k] + '"/><rect x="-16" y="-12" width="32" height="24" rx="4" fill="none" stroke="#fff" stroke-dasharray="2 2"/></g></g>'
        + '<circle class="s9-burst" style="animation-delay:' + (d + 1.15).toFixed(2) + 's" r="30" fill="none" stroke="' + ST_EL[k] + '" stroke-width="3"/>'
        + '<g filter="url(#s9B' + i + ')"><g class="st-beast" style="animation-delay:' + b + 's"><circle r="27" fill="' + ST_EL[k] + '" opacity=".25"/><text y="10" font-size="28" text-anchor="middle">' + emo[i] + '</text></g></g></g>';
    });
    return stSvg(s, defs);
  }, text: 'Những mảnh vải trời còn dư, Nữ Oa thổi tinh khí Ngũ Hành vào, mỗi mảnh hóa thành một <b>linh thú</b>. Linh thú là chính khí của trời đất, <b>không ai bắt được</b>; chúng chỉ theo người có duyên và giữ khế ước bảo hộ với các đời truyền nhân Phục Yêu môn.'},

  /* 10 · Đất rồng hiện giữa, bốn thần trấn từ bốn mép màn hình bay vào, nối mạch, dựng vòng bảo hộ */
  {chap: 'Truyền thuyết', art: function() {
    var s = '<circle class="s10-ring" cx="160" cy="110" r="104" fill="none" stroke="#ffd54f" stroke-width="2.5" stroke-dasharray="654" stroke-dashoffset="654" transform="rotate(-90 160 110)"/>'
      + '<g class="s10-core"><rect x="118" y="68" width="84" height="84" rx="6" fill="none" stroke="' + ST_EL.THO + '" stroke-width="3"/><rect x="128" y="78" width="64" height="64" rx="4" fill="' + ST_EL.THO + '" opacity=".12"/>'
      + '<text x="160" y="118" font-size="30" text-anchor="middle">🐉</text><text x="160" y="146" fill="' + ST_INK + '" font-size="7.5" text-anchor="middle" font-weight="700">THĂNG LONG · THỔ</text></g>';
    var T = [
      ['Bắc · Trấn Vũ', '🐢', 160, 28, 'THUY', 0, -260], ['Đông · Bạch Mã', '🐎', 276, 110, 'MOC', 260, 0],
      ['Nam · Kim Liên', '🪷', 160, 196, 'HOA', 0, 260], ['Tây · Voi Phục', '🐘', 44, 110, 'KIM', -260, 0]
    ];
    T.forEach(function(t, i) {
      var len = Math.hypot(t[2] - 160, t[3] - 110).toFixed(0);
      s += '<line class="s3-line" style="animation-delay:' + (2.6 + i * 0.25) + 's" x1="160" y1="110" x2="' + t[2] + '" y2="' + t[3] + '" stroke="' + ST_EL[t[4]] + '" stroke-width="2" stroke-opacity=".7" stroke-dasharray="' + len + '" stroke-dashoffset="' + len + '"/>';
    });
    T.forEach(function(t, i) {
      s += '<g class="s10-fly" style="--fx:' + t[5] + 'px;--fy:' + t[6] + 'px;animation-delay:' + (0.8 + i * 0.35) + 's"><circle cx="' + t[2] + '" cy="' + t[3] + '" r="21" fill="#16121f" stroke="' + ST_EL[t[4]] + '" stroke-width="2.5"/>'
        + '<text x="' + t[2] + '" y="' + (t[3] + 8) + '" font-size="22" text-anchor="middle">' + t[1] + '</text>'
        + '<text x="' + t[2] + '" y="' + (t[3] + (i === 2 ? -27 : 34)) + '" fill="' + ST_INK + '" font-size="9" font-weight="700" text-anchor="middle">' + t[0] + '</text></g>';
    });
    return stSvg(s);
  }, text: 'Phục Yêu môn đưa các linh thú về kinh thành <b>Thăng Long</b>, đặt mỗi hành một linh thú trấn giữ một phương, gọi là <b>Thăng Long Tứ Trấn</b>. Bắc là đền <b>Trấn Vũ</b> (Quán Thánh), hành Thủy. Đông là đền <b>Bạch Mã</b>, hành Mộc. Nam là đền <b>Kim Liên</b>, hành Hỏa. Tây là đền <b>Voi Phục</b>, hành Kim. Giữa là <b>Núi Nùng</b> / <b>Điện Kính Thiên</b>, thế đất rồng thiêng, hành Thổ. Năm hành nối nhau thành trận, yêu khí không lọt vào kinh thành.'},

  /* 11 · Ngọc bội từ trên giáng xuống, 5 mảnh ngọc từ ngoài màn hình bay vào vây quanh */
  {chap: 'Truyền thuyết', art: function() {
    var p = typeof jadePendantSvg === 'function' ? jadePendantSvg() : '';
    var s = '<circle class="s11-halo" cx="160" cy="95" r="62" fill="url(#s11G)"/>'
      + '<g class="s11-drop"><foreignObject x="110" y="45" width="100" height="100"><div xmlns="http://www.w3.org/1999/xhtml" class="st-pendant">' + p + '</div></foreignObject></g>';
    ['KIM', 'MOC', 'THUY', 'HOA', 'THO'].forEach(function(k, i) {
      var a = (i * 72 - 90) * Math.PI / 180;
      s += '<g class="s11-gem" style="--fx:' + (Math.cos(a) * 300).toFixed(0) + 'px;--fy:' + (Math.sin(a) * 260).toFixed(0) + 'px;animation-delay:' + (1.2 + i * 0.25) + 's"><circle cx="' + (160 + Math.cos(a) * 82).toFixed(0) + '" cy="' + (95 + Math.sin(a) * 72).toFixed(0) + '" r="11" fill="' + ST_EL[k] + '" stroke="#fff" stroke-width="1.5"/></g>';
    });
    return stSvg(s, '<radialGradient id="s11G"><stop offset="0" stop-color="#69f0ae" stop-opacity=".45"/><stop offset="1" stop-color="#69f0ae" stop-opacity="0"/></radialGradient>');
  }, text: 'Nhưng mảnh La Kinh còn thất lạc, yêu khí mỗi năm một dày. Trận Tứ Trấn yếu dần, các linh thú kiệt sức, rút về ngủ trong <b>Ngũ Hành Bội</b>, miếng ngọc bội có năm lỗ. Sư phụ trao cho bạn, <b>truyền nhân cuối cùng của Phục Yêu môn</b>, ngọc bội ấy cùng 5 mảnh ngọc. Nhiệm vụ của bạn: đánh thức linh thú, phong ấn yêu thú, thu hồi các quẻ thất lạc, ghép lại <b>Thiên Cơ La Kinh</b> và dựng lại trận trấn Thăng Long.'}
];

/* ★ v1.82: âm thanh từng cảnh [giây, tên, tham số] — khớp với hoạt cảnh */
var STORY_SFX = [
  [[0, 'shimmer'], [0.9, 'shimmer'], [2.4, 'whoosh'], [3.8, 'gong']],
  [[0, 'gong'], [0.5, 'swish'], [0.72, 'swish'], [0.94, 'swish'], [1.16, 'swish'], [1.38, 'swish'], [1.6, 'swish'], [1.82, 'swish'], [2.04, 'swish']],
  [[0.3, 'chime', 0], [0.8, 'chime', 1], [1.3, 'chime', 2], [1.8, 'chime', 3], [2.3, 'chime', 4], [2.7, 'swish'], [4.6, 'shimmer']],
  [[0.1, 'gong']],
  [[0.55, 'thunder'], [1.0, 'shatter']],
  [[0.4, 'growl'], [1.4, 'growl'], [2.4, 'growl']],
  [[0.1, 'drum'], [0.9, 'growl'], [1.6, 'fire'], [2.1, 'fire'], [3.2, 'fire'], [2.5, 'drum']],
  [[0.3, 'chime', 0], [0.65, 'chime', 1], [1.0, 'chime', 2], [1.35, 'chime', 3], [1.7, 'chime', 4], [2.1, 'shimmer']],
  [[0.3, 'swish'], [1.45, 'reveal'], [2.5, 'chime', 5], [2.85, 'chime', 6], [3.2, 'chime', 7]],
  [[0.2, 'drum'], [0.8, 'whoosh'], [1.15, 'whoosh'], [1.5, 'whoosh'], [1.85, 'whoosh'], [2.6, 'chime', 3], [3.8, 'gong']],
  [[0, 'whoosh'], [1.2, 'chime', 0], [1.45, 'chime', 1], [1.7, 'chime', 2], [1.95, 'chime', 3], [2.2, 'chime', 4], [2.6, 'reveal']]
];
function storySfxStop() { (STORY.sfxT || []).forEach(clearTimeout); STORY.sfxT = []; }
function storySfxPlay(i) {
  storySfxStop();
  if (typeof SFX === 'undefined') return;
  (STORY_SFX[i] || []).forEach(function(x) { STORY.sfxT.push(setTimeout(function() { SFX.play(x[1], x[2]); }, x[0] * 1000)); });
}

/* ---------- Hiển thị ---------- */
function storyMaybe(cb) {
  if (document.getElementById('story')) return;
  if (!GS.user) { if (cb) cb(); return; }
  /* ★ v1.79: đọc truyền thuyết xong thì vào hướng dẫn trực quan */
  var tour = function() { if (typeof tourMaybe === 'function') tourMaybe(cb); else if (cb) cb(); };
  if (GS.storySeen) { tour(); return; }
  storyOpen(tour);
}

function storyOpen(cb) {
  STORY.i = 0;
  STORY.cb = cb || null;
  var ov = document.getElementById('story');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'story';
    ov.className = 'story';
    document.body.appendChild(ov);
  }
  storyRender();
}

function storyRender() {
  var ov = document.getElementById('story');
  if (!ov) return;
  var sl = STORY_SLIDES[STORY.i], n = STORY_SLIDES.length, last = STORY.i === n - 1;
  var chapIdx = STORY_SLIDES.filter(function(x) { return x.chap === sl.chap; });
  var pos = chapIdx.indexOf(sl) + 1;
  var dots = STORY_SLIDES.map(function(x, i) { return '<i class="' + (i === STORY.i ? 'on' : '') + (x.chap === 'Hướng dẫn' ? ' g' : '') + '"></i>'; }).join('');
  ov.innerHTML = '<div class="story-top"><span class="story-chap">' + '📜 ' + sl.chap + ' · ' + pos + '/' + chapIdx.length + '</span>'
    + '<button class="story-skip" onclick="storyClose()">Bỏ qua ›</button></div>'
    + '<div class="story-card">'
    + '<div class="story-art">' + sl.art() + '</div>'
    + '<div class="story-text typing" onclick="storyTypeDone()"><div class="st-ghost">' + sl.text + '</div><div class="st-typed" id="st-typed" data-noi18n></div></div>'
    + '</div>'
    + '<div class="story-dots">' + dots + '</div>'
    + '<div class="story-nav">'
    + '<button class="story-prev" onclick="storyGo(-1)"' + (STORY.i ? '' : ' disabled') + '>‹</button>'
    + '<button class="story-next" onclick="storyGo(1)">' + (last ? (GS.tourSeen ? '⚔️ Bắt đầu hành trình' : '🎮 Vào hướng dẫn') : 'Tiếp ›') + '</button>'
    + '</div>';
  storySfxPlay(STORY.i);
  storyType(sl.text);
}

/* ★ v1.80: chữ hiện từng ký tự kiểu đánh máy; chạm vào chữ hoặc bấm Tiếp để hiện hết */
var STORY_TYPE_MS = 42;
function storyTypeSlice(html, n) {
  var out = '', c = 0, i = 0;
  while (i < html.length && c < n) {
    var ch = html.charAt(i);
    if (ch === '<') { var j = html.indexOf('>', i); out += html.slice(i, j + 1); i = j + 1; continue; }
    if (ch === '&') { var k = html.indexOf(';', i); out += html.slice(i, k + 1); i = k + 1; c++; continue; }
    out += ch; i++; c++;
  }
  return out;
}
function storyType(html) {
  clearInterval(STORY.tw);
  if (typeof i18nHtml === 'function') html = i18nHtml(html);
  var total = html.replace(/<[^>]*>/g, '').replace(/&[^;]+;/g, '_').length, n = 0;
  STORY.typing = true;
  STORY.full = html;
  STORY.tw = setInterval(function() {
    var el = document.getElementById('st-typed');
    if (!el) { clearInterval(STORY.tw); STORY.typing = false; return; }
    n++;
    el.innerHTML = storyTypeSlice(html, n);
    if (n % 2 === 0 && typeof SFX !== 'undefined') SFX.play('type');
    if (n >= total) storyTypeDone();
  }, STORY_TYPE_MS);
}
function storyTypeDone() {
  clearInterval(STORY.tw);
  STORY.typing = false;
  var el = document.getElementById('st-typed');
  if (el) { el.innerHTML = STORY.full || ''; el.parentNode.classList.remove('typing'); }
}

function storyGo(d) {
  if (d > 0 && STORY.typing) { storyTypeDone(); return; }
  var n = STORY_SLIDES.length;
  if (STORY.i + d >= n) { storyClose(true); return; }
  STORY.i = Math.max(0, STORY.i + d);
  storyRender();
}

function storyClose(finished) {
  clearInterval(STORY.tw);
  storySfxStop();
  STORY.typing = false;
  var ov = document.getElementById('story');
  if (ov) ov.remove();
  if (GS.user && !GS.storySeen) { GS.storySeen = 1; saveState(); }
  var cb = STORY.cb;
  STORY.cb = null;
  if (cb) cb();
  if (typeof jadeIntroShow === 'function' && window._jadeIntroWait) { window._jadeIntroWait = false; setTimeout(jadeIntroShow, 600); }
}
