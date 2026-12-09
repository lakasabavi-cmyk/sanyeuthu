/* ============================================================
   story.js — Truyền thuyết mở đầu + hướng dẫn chơi
   ★ v1.78: hiện ở lần đầu đăng nhập (sau màn nạp âm dương).
   Mỗi trang: hình minh họa SVG có chuyển động + lời kể.
   Xem lại: Hồ sơ → "📜 Truyền thuyết & hướng dẫn".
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
    + '<circle cy="' + (-h) + '" r="' + (r / 7) + '" fill="#111"/><circle cy="' + h + '" r="' + (r / 7) + '" fill="' + ST_INK + '"/>'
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
  return '<g transform="' + t + '"><path d="M-22,0 L0,-18 L22,0Z" fill="#3a2a1a"/><rect x="-17" y="0" width="34" height="20" fill="#24180e"/><rect x="-5" y="8" width="10" height="12" fill="#0d0905"/>'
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

/* ---------- Các trang ---------- */
var STORY_SLIDES = [
  {chap: 'Truyền thuyết', title: 'Thái Cực', art: function() {
    return stSvg('<rect width="320" height="220" fill="url(#stVoid)"/>'
      + '<circle class="st-pulse" cx="160" cy="110" r="46" fill="url(#stOrb)"/>'
      + '<g class="st-spin" style="transform-origin:160px 110px" fill="none" stroke="' + ST_INK + '" stroke-opacity=".25"><ellipse cx="160" cy="110" rx="90" ry="26"/><ellipse cx="160" cy="110" rx="70" ry="44" transform="rotate(50 160 110)"/><ellipse cx="160" cy="110" rx="80" ry="30" transform="rotate(-40 160 110)"/></g>',
      '<radialGradient id="stOrb"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#f0e8d6"/><stop offset="1" stop-color="#f0e8d6" stop-opacity="0"/></radialGradient><radialGradient id="stVoid"><stop offset="0" stop-color="#2a2238"/><stop offset="1" stop-color="#07060b"/></radialGradient>');
  }, text: 'Thuở trời đất chưa phân, vũ trụ chỉ là một khối hỗn mang gọi là <b>Thái Cực</b>. Trong Thái Cực đã ẩn sẵn hai luồng khí: một nhẹ, một nặng; một sáng, một tối.'},

  {chap: 'Truyền thuyết', title: 'Thái Cực sinh Bát Quái', art: function() {
    var s = stTaiji(160, 110, 40, 'st-spin-slow');
    s += '<g fill="' + ST_INK + '">';
    for (var k = 0; k < 8; k++) {
      var a = k * 45, rad = (a - 90) * Math.PI / 180;
      s += stTrigram((160 + Math.cos(rad) * 82).toFixed(1), (110 + Math.sin(rad) * 82 + 7).toFixed(1), ST_8[k], 30, a, 'st-pop', 0.3 + k * 0.18);
    }
    return stSvg(s + '</g>');
  }, text: 'Thái Cực sinh <b>Lưỡng Nghi</b> là Âm và Dương. Lưỡng Nghi sinh <b>Tứ Tượng</b>, Tứ Tượng sinh <b>Bát Quái</b>: Càn là trời, Khôn là đất, Chấn là sấm, Tốn là gió, Khảm là nước, Ly là lửa, Cấn là núi, Đoài là đầm. Tám quẻ chồng lên nhau thành <b>64 quẻ</b>, ghi lại mọi biến đổi của trời đất.'},

  {chap: 'Truyền thuyết', title: 'Ngũ Hành sinh khắc', art: function() {
    var P = {HOA: [160, 36], THO: [262, 98], KIM: [226, 192], THUY: [94, 192], MOC: [58, 98]};
    var order = ['MOC', 'HOA', 'THO', 'KIM', 'THUY'], star = [['MOC', 'THO'], ['THO', 'THUY'], ['THUY', 'HOA'], ['HOA', 'KIM'], ['KIM', 'MOC']];
    var s = '<circle cx="160" cy="118" r="88" fill="none" stroke="#8a8f99" stroke-width="1.5" stroke-dasharray="4 5" class="st-dash"/>';
    star.forEach(function(p, i) {
      var a = P[p[0]], b = P[p[1]];
      s += '<line class="st-pop" style="animation-delay:' + (1.2 + i * 0.15) + 's" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + (a[0] + (b[0] - a[0]) * 0.82).toFixed(0) + '" y2="' + (a[1] + (b[1] - a[1]) * 0.82).toFixed(0) + '" stroke="#e57373" stroke-width="1.6" marker-end="url(#stArR)"/>';
    });
    order.forEach(function(k, i) {
      var p = P[k], n = {MOC: 'MỘC', HOA: 'HỎA', THO: 'THỔ', KIM: 'KIM', THUY: 'THỦY'}[k];
      s += '<g class="st-pop" style="animation-delay:' + (i * 0.2) + 's"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="24" fill="#16121f" stroke="' + ST_EL[k] + '" stroke-width="2"/>' + stElIcon(k, p[0], p[1] - 2, 0.95)
        + '<text x="' + p[0] + '" y="' + (p[1] + 38) + '" fill="' + ST_INK + '" font-size="11" font-weight="800" text-anchor="middle">' + n + '</text></g>';
    });
    return stSvg(s, '<marker id="stArR" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10Z" fill="#e57373"/></marker>');
  }, text: 'Khí Bát Quái lưu chuyển thành <b>Ngũ Hành</b>. Vòng ngoài là vòng <b>sinh</b>: Mộc sinh Hỏa, Hỏa sinh Thổ, Thổ sinh Kim, Kim sinh Thủy, Thủy sinh Mộc. Ngôi sao đỏ bên trong là vòng <b>khắc</b>: Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim, Kim khắc Mộc.'},

  {chap: 'Truyền thuyết', title: 'Thiên Cơ La Kinh', art: function() {
    return stSvg('<g class="st-spin-slow" style="transform-origin:160px 110px">' + stCompass(160, 110, 92) + '</g>'
      + '<circle cx="160" cy="110" r="100" fill="none" stroke="#ffd54f" stroke-opacity=".35" stroke-width="6" class="st-pulse"/>');
  }, text: 'Tổ sư <b>Phục Yêu môn</b> đúc nên <b>Thiên Cơ La Kinh</b>. Mỗi quẻ được giữ yên trong vòng của nó, nên âm dương cân bằng và người với muôn loài sống yên ổn suốt nghìn năm.'},

  {chap: 'Truyền thuyết', title: 'La Kinh vỡ nát', art: function() {
    var s = '<path class="st-bolt" d="M188,0 L170,52 L186,54 L160,110" fill="none" stroke="#fff59d" stroke-width="4" stroke-linejoin="round"/>';
    var cut = [[-28, -30, -25], [34, -26, 30], [40, 28, -40], [-36, 32, 35], [0, -44, 12], [2, 44, -18]];
    cut.forEach(function(c, i) {
      var a1 = i * 60, a2 = a1 + 60, r = 92, p1 = a1 * Math.PI / 180, p2 = a2 * Math.PI / 180;
      s += '<g class="st-shard" style="--sx:' + c[0] + 'px;--sy:' + c[1] + 'px;--sr:' + c[2] + 'deg;animation-delay:' + (0.4 + i * 0.05) + 's"><clipPath id="stSh' + i + '"><path d="M160,110 L' + (160 + Math.cos(p1) * 110).toFixed(0) + ',' + (110 + Math.sin(p1) * 110).toFixed(0) + ' L' + (160 + Math.cos(p2) * 110).toFixed(0) + ',' + (110 + Math.sin(p2) * 110).toFixed(0) + 'Z"/></clipPath>'
        + '<g clip-path="url(#stSh' + i + ')">' + stCompass(160, 110, r) + '</g></g>';
    });
    return stSvg(s);
  }, text: 'Một đêm nhật thực, thiên lôi giáng xuống và <b>La Kinh vỡ tan</b>. Các mảnh vỡ rơi khắp nhân gian. Các quẻ thoát khỏi vòng của mình, khí Bát Quái từ đó bắt đầu rối loạn.'},

  {chap: 'Truyền thuyết', title: 'Yêu thú ra đời', art: function() {
    var s = '<rect width="320" height="220" fill="url(#stFog)"/>';
    for (var k = 0; k < 6; k++) s += '<g fill="#b388ff" class="st-drift" style="animation-delay:' + (k * 0.4) + 's;opacity:.75">' + stTrigram(40 + k * 48, 40 + (k % 2) * 30, ST_8[k], 22, k * 30 - 60) + '</g>';
    s += stMonster(160, 140, 1.25);
    return stSvg(s, '<radialGradient id="stFog" cx="50%" cy="70%"><stop offset="0" stop-color="#3a1a4a"/><stop offset="1" stop-color="#07060b"/></radialGradient>');
  }, text: 'Quẻ lạc ra khỏi La Kinh thì hóa thành yêu khí, nhập vào cây khô, đá lạnh, thú hoang. Từ đó <b>yêu thú</b> ra đời: mỗi con mang một quẻ loạn trong mình và mang hệ của quẻ ấy.'},

  {chap: 'Truyền thuyết', title: 'Dân làng lâm nạn', art: function() {
    var s = '<rect width="320" height="220" fill="url(#stNight)"/><rect y="170" width="320" height="50" fill="#140e08"/>';
    s += stHouse(60, 160, 1.3, true) + stHouse(130, 168, 1, true) + stHouse(255, 162, 1.2, false) + stHouse(205, 172, 0.8, true);
    s += stMonster(250, 95, 0.9);
    for (var p = 0; p < 4; p++) s += '<g transform="translate(' + (90 + p * 22) + ' 188)"><g class="st-run" style="animation-delay:' + (p * 0.3) + 's" fill="#d7ccc8"><circle r="3" cy="-12"/><path d="M-2,-9 L2,-9 L3,0 L5,8 L3,8 L0,1 L-3,8 L-5,8 L-3,0Z"/></g></g>';
    return stSvg(s, '<linearGradient id="stNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a0f12"/><stop offset="1" stop-color="#5a1f10"/></linearGradient>');
  }, text: 'Yêu thú tràn về các làng. Hỏa yêu đốt mái tranh, Thủy yêu làm đục giếng, Mộc yêu quấn chết lúa non, Thổ yêu lấp đường, Kim yêu phá nông cụ. Dân làng đành bỏ nhà chạy loạn.'},

  {chap: 'Truyền thuyết', title: 'Nữ Oa vá trời', art: function() {
    var s = '<rect width="320" height="220" fill="#0b0a18"/>'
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

  {chap: 'Truyền thuyết', title: 'Linh thú trấn yêu', art: function() {
    var cols = ['MOC', 'HOA', 'THO', 'KIM', 'THUY'], emo = ['🐍', '🦊', '🐗', '🦅', '🐢'], s = '';
    cols.forEach(function(k, i) {
      var x = 40 + i * 60, y = 110 + (i % 2 ? 18 : -8);
      s += '<g transform="translate(' + x + ' ' + y + ')"><g class="st-unpatch" style="animation-delay:' + (0.3 + i * 0.3) + 's"><rect x="-20" y="-16" width="40" height="32" rx="5" fill="' + ST_EL[k] + '"/><rect x="-16" y="-12" width="32" height="24" rx="4" fill="none" stroke="#fff" stroke-dasharray="2 2"/></g>'
        + '<g class="st-beast" style="animation-delay:' + (0.9 + i * 0.3) + 's"><circle r="26" fill="' + ST_EL[k] + '" opacity=".25"/><text y="10" font-size="28" text-anchor="middle">' + emo[i] + '</text></g></g>';
    });
    return stSvg(s);
  }, text: 'Những mảnh vải trời còn dư, Nữ Oa thổi tinh khí Ngũ Hành vào, mỗi mảnh hóa thành một <b>linh thú</b>. Linh thú là chính khí của trời đất, <b>không ai bắt được</b>; chúng chỉ theo người có duyên và giữ khế ước bảo hộ với các đời truyền nhân Phục Yêu môn.'},

  {chap: 'Truyền thuyết', title: 'Thăng Long tứ trấn', art: function() {
    var s = '<rect width="320" height="220" fill="#0d1a14"/>'
      + '<rect x="118" y="68" width="84" height="84" rx="6" fill="none" stroke="' + ST_EL.THO + '" stroke-width="3"/><rect x="128" y="78" width="64" height="64" rx="4" fill="' + ST_EL.THO + '" opacity=".12"/>'
      + '<text x="160" y="118" font-size="30" text-anchor="middle">🐉</text><text x="160" y="146" fill="' + ST_INK + '" font-size="9" text-anchor="middle" font-weight="700">THĂNG LONG · THỔ</text>';
    var T = [
      ['Bắc · Trấn Vũ', '🐢', 160, 28, 'THUY'], ['Đông · Bạch Mã', '🐎', 276, 110, 'MOC'],
      ['Nam · Kim Liên', '🪷', 160, 196, 'HOA'], ['Tây · Voi Phục', '🐘', 44, 110, 'KIM']
    ];
    T.forEach(function(t, i) {
      s += '<g class="st-pop" style="animation-delay:' + (0.3 + i * 0.3) + 's"><circle cx="' + t[2] + '" cy="' + t[3] + '" r="21" fill="#16121f" stroke="' + ST_EL[t[4]] + '" stroke-width="2.5"/>'
        + '<text x="' + t[2] + '" y="' + (t[3] + 8) + '" font-size="22" text-anchor="middle">' + t[1] + '</text>'
        + '<line x1="160" y1="110" x2="' + t[2] + '" y2="' + t[3] + '" stroke="' + ST_EL[t[4]] + '" stroke-opacity=".35" stroke-dasharray="3 4"/>'
        + '<text x="' + t[2] + '" y="' + (t[3] + (i === 0 ? 34 : i === 2 ? -27 : 34)) + '" fill="' + ST_INK + '" font-size="9" font-weight="700" text-anchor="middle">' + t[0] + '</text></g>';
    });
    return stSvg(s);
  }, text: 'Tương truyền ở kinh thành <b>Thăng Long</b>, bốn vị thần trấn giữ bốn phương để yêu khí không lọt vào. Phương Bắc có đền <b>Trấn Vũ</b> (Quán Thánh) với rùa rắn, hành Thủy. Phương Đông có đền <b>Bạch Mã</b> với ngựa trắng, hành Mộc. Phương Nam có đền <b>Kim Liên</b> với sen vàng, hành Hỏa. Phương Tây có đền <b>Voi Phục</b>, hành Kim. Ở giữa là đất rồng, hành Thổ.'},

  {chap: 'Truyền thuyết', title: 'Truyền nhân cuối cùng', art: function() {
    var p = typeof jadePendantSvg === 'function' ? jadePendantSvg() : '';
    var s = '<rect width="320" height="220" fill="url(#stJade)"/><foreignObject x="110" y="40" width="100" height="100"><div xmlns="http://www.w3.org/1999/xhtml" class="st-pendant">' + p + '</div></foreignObject>';
    ['KIM', 'MOC', 'THUY', 'HOA', 'THO'].forEach(function(k, i) {
      var a = (i * 72 - 90) * Math.PI / 180;
      s += '<circle class="st-pop" style="animation-delay:' + (0.4 + i * 0.2) + 's" cx="' + (160 + Math.cos(a) * 80).toFixed(0) + '" cy="' + (95 + Math.sin(a) * 70).toFixed(0) + '" r="11" fill="' + ST_EL[k] + '" stroke="#fff" stroke-width="1.5"/>';
    });
    return stSvg(s, '<radialGradient id="stJade" cx="50%" cy="45%"><stop offset="0" stop-color="#1f5a43"/><stop offset="1" stop-color="#07130e"/></radialGradient>');
  }, text: 'Sau trận đại loạn, các linh thú chìm vào giấc ngủ trong <b>Ngũ Hành Bội</b>, miếng ngọc bội có năm lỗ. Sư phụ trao cho bạn, <b>truyền nhân cuối cùng của Phục Yêu môn</b>, ngọc bội ấy cùng 5 mảnh ngọc. Nhiệm vụ của bạn: phong ấn yêu thú, thu hồi các quẻ đã thất lạc và ghép lại <b>Thiên Cơ La Kinh</b>.'},

  /* ---------- Hướng dẫn ---------- */
  {chap: 'Hướng dẫn', title: '1 · Gọi linh thú', art: function() {
    var p = typeof jadePendantSvg === 'function' ? jadePendantSvg() : '';
    var s = '<circle cx="160" cy="105" r="84" fill="#1d6a4c" stroke="#a0f0c8" stroke-opacity=".5" stroke-width="2"/>';
    ['KIM', 'MOC', 'THUY', 'HOA', 'THO'].forEach(function(k, i) {
      var a = (i * 72 - 90) * Math.PI / 180;
      s += '<circle class="st-pop" style="animation-delay:' + (0.2 + i * 0.25) + 's" cx="' + (160 + Math.cos(a) * 58).toFixed(0) + '" cy="' + (105 + Math.sin(a) * 58).toFixed(0) + '" r="15" fill="' + ST_EL[k] + '" stroke="#fff" stroke-width="2"/>';
    });
    s += '<foreignObject x="128" y="73" width="64" height="64"><div xmlns="http://www.w3.org/1999/xhtml" class="st-pendant">' + p + '</div></foreignObject>'
      + '<g class="st-tap" transform="translate(186 130)"><circle r="10" fill="none" stroke="#fff" stroke-width="2"/><text x="6" y="26" font-size="22">👆</text></g>';
    return stSvg(s);
  }, text: 'Vào 🐾 <b>Linh Thú</b>, đặt 5 mảnh ngọc vào 5 lỗ, đặt tên rồi <b>chạm ngọc bội</b> để gọi linh thú đầu tiên. Mảnh ngọc rơi ra khi phong ấn yêu thú. Linh thú thừa có thể <b>♻️ hoàn ngọc</b>: mỗi 20 cấp đổi được 1 mảnh.'},

  {chap: 'Hướng dẫn', title: '2 · Dò yêu bằng gương Bát Quái', art: function() {
    var s = '<g class="st-spin-slow" style="transform-origin:160px 110px">' + stCompass(160, 110, 86) + '</g>'
      + '<g class="st-point" style="transform-origin:160px 110px"><path d="M160,14 L152,30 L168,30Z" fill="#ff1744"/></g>'
      + '<g class="st-tap" transform="translate(172 124)"><circle r="12" fill="none" stroke="#fff" stroke-width="2"/><text x="6" y="28" font-size="22">👆</text></g>';
    return stSvg(s);
  }, text: '<b>Chạm vào vòng âm dương</b> ở giữa gương để vào bí cảnh và dò yêu. Đi theo <b>mũi đỏ</b> trên mép gương: tiến lại gần thì đếm nhanh, đi xa thì đếm chậm. Khi yêu hiện ra, xoay máy để yêu thú lọt vào <b>vòng âm dương</b>, vòng chuyển xanh là đã khóa.'},

  {chap: 'Hướng dẫn', title: '3 · Ra trận phong ấn', art: function() {
    var s = '<path d="M30,200 A130,130 0 0,1 290,200" fill="#1a1426" stroke="#ffd54f" stroke-opacity=".4" stroke-width="2"/>';
    var els = ['THUY', 'MOC', 'HOA', 'KIM', 'THO'];
    [-90, -45, 0, 45, 90].forEach(function(a, i) {
      var r = (a - 90) * Math.PI / 180, x = 160 + Math.cos(r) * 110, y = 200 + Math.sin(r) * 110;
      s += '<circle cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + (a === 0 ? 24 : 18) + '" fill="#120e1c" stroke="' + ST_EL[els[i]] + '" stroke-width="' + (a === 0 ? 4 : 2) + '"/>';
    });
    s += '<path d="M152,62 L168,62 L160,74Z" fill="#69f0ae"/><text x="160" y="98" font-size="22" text-anchor="middle">🦊</text>'
      + '<g class="st-swipe"><text x="200" y="160" font-size="22">👆</text><path d="M170,150 L240,150" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" marker-end="url(#stArW)"/></g>';
    return stSvg(s, '<marker id="stArW" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10Z" fill="#fff"/></marker>');
  }, text: '<b>Vuốt vòng bán cầu</b> để chọn linh thú. Thú ở đỉnh vòng sẽ ra trận; khi đã khóa yêu thú, <b>chạm vào thú ấy</b> để phong ấn. Chọn thú <b>khắc hệ</b> yêu thú thì dễ thắng hơn. Mỗi lần ra trận tốn ⚡ Thể lực, nên nhớ cho linh thú ăn uống và nghỉ ngơi.'},

  {chap: 'Hướng dẫn', title: '4 · Nhặt yêu vật, luyện trận pháp', art: function() {
    var s = stTaiji(110, 110, 34);
    var items = [['🔮', '#69f0ae'], ['👁️', '#ffd54f'], ['🪬', '#4dd0e1'], ['☲', '#e1c8ff'], ['🍎', '#ffd27a']];
    items.forEach(function(it, i) {
      var a = (i * 72 - 90) * Math.PI / 180;
      s += '<g class="st-pop" style="animation-delay:' + (0.2 + i * 0.15) + 's"><circle cx="' + (110 + Math.cos(a) * 70).toFixed(0) + '" cy="' + (110 + Math.sin(a) * 70).toFixed(0) + '" r="15" fill="#120e1c" stroke="' + it[1] + '" stroke-width="2"/>'
        + '<text x="' + (110 + Math.cos(a) * 70).toFixed(0) + '" y="' + (116 + Math.sin(a) * 70).toFixed(0) + '" font-size="15" text-anchor="middle" fill="#e1c8ff">' + it[0] + '</text></g>';
    });
    s += '<g transform="translate(250 60)">';
    for (var h = 0; h < 6; h++) {
      var yang = '101001'[h] === '1', y = 100 - h * 16, lit = h < 4;
      var col = lit ? '#ffd54f' : '#555';
      s += yang ? '<rect class="' + (lit ? 'st-pop' : '') + '" style="animation-delay:' + (1 + h * 0.2) + 's" x="-30" y="' + y + '" width="60" height="9" rx="2" fill="' + col + '"/>'
        : '<rect class="' + (lit ? 'st-pop' : '') + '" style="animation-delay:' + (1 + h * 0.2) + 's" x="-30" y="' + y + '" width="25" height="9" rx="2" fill="' + col + '"/><rect x="5" y="' + y + '" width="25" height="9" rx="2" fill="' + col + '"/>';
    }
    s += '<text y="128" fill="' + ST_INK + '" font-size="10" text-anchor="middle" font-weight="700">TRẬN PHÁP</text></g>';
    return stSvg(s);
  }, text: 'Phong ấn xong, yêu vật <b>văng ra quanh gương</b>, chạm để nhặt vào bình hồ lô. <b>Yêu Đan</b> cùng <b>Quẻ ấn</b> dùng để thắp hào <b>☯ Trận Pháp</b> giúp linh thú mạnh lên. <b>Yêu Nhãn</b> rất hiếm, dùng để đổi đôi mắt đẹp hơn. Muốn mạnh hay muốn đẹp là do bạn chọn.'}
];

/* ---------- Hiển thị ---------- */
function storyMaybe(cb) {
  if (document.getElementById('story')) return;
  if (!GS.user || GS.storySeen) { if (cb) cb(); return; }
  storyOpen(cb);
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
  ov.innerHTML = '<div class="story-top"><span class="story-chap">' + (sl.chap === 'Hướng dẫn' ? '🎮 ' : '📜 ') + sl.chap + ' · ' + pos + '/' + chapIdx.length + '</span>'
    + '<button class="story-skip" onclick="storyClose()">Bỏ qua ›</button></div>'
    + '<div class="story-card">'
    + '<div class="story-art">' + sl.art() + '</div>'
    + '<div class="story-title">' + sl.title + '</div>'
    + '<div class="story-text">' + sl.text + '</div>'
    + '</div>'
    + '<div class="story-dots">' + dots + '</div>'
    + '<div class="story-nav">'
    + '<button class="story-prev" onclick="storyGo(-1)"' + (STORY.i ? '' : ' disabled') + '>‹</button>'
    + '<button class="story-next" onclick="storyGo(1)">' + (last ? '⚔️ Bắt đầu hành trình' : 'Tiếp ›') + '</button>'
    + '</div>';
  if (typeof SFX !== 'undefined') SFX.play('click');
}

function storyGo(d) {
  var n = STORY_SLIDES.length;
  if (STORY.i + d >= n) { storyClose(true); return; }
  STORY.i = Math.max(0, STORY.i + d);
  storyRender();
}

function storyClose(finished) {
  var ov = document.getElementById('story');
  if (ov) ov.remove();
  if (GS.user && !GS.storySeen) { GS.storySeen = 1; saveState(); }
  var cb = STORY.cb;
  STORY.cb = null;
  if (cb) cb();
  if (typeof jadeIntroShow === 'function' && window._jadeIntroWait) { window._jadeIntroWait = false; setTimeout(jadeIntroShow, 600); }
}
