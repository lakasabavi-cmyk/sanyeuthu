/* creatures.js — Yêu thú DB + sinh + stats
   ★ v1.20: Thêm stat generation ★
   ============================================================ */

var RARITY_COLORS = {common:'#4caf50',rare:'#2196f3',legendary:'#ff9800'};
var RARITY_NAMES = {common:'Thường',rare:'Hiếm',legendary:'Huyền thoại'};

var CREATURE_DB = [
  {id:1,name:'Kim Ưng',element:'KIM',emoji:'🦅',rarity:'common',minLvl:1,maxLvl:10},
  {id:2,name:'Bạch Hổ',element:'KIM',emoji:'🐅',rarity:'rare',minLvl:15,maxLvl:35},
  {id:3,name:'Kim Long',element:'KIM',emoji:'🐲',rarity:'legendary',minLvl:40,maxLvl:80},
  {id:4,name:'Mộc Xà',element:'MOC',emoji:'🐍',rarity:'common',minLvl:1,maxLvl:10},
  {id:5,name:'Thanh Lân',element:'MOC',emoji:'🦎',rarity:'rare',minLvl:15,maxLvl:35},
  {id:6,name:'Mộc Hoàng',element:'MOC',emoji:'🦚',rarity:'legendary',minLvl:40,maxLvl:80},
  {id:7,name:'Thủy Quy',element:'THUY',emoji:'🐢',rarity:'common',minLvl:1,maxLvl:10},
  {id:8,name:'Giao Long',element:'THUY',emoji:'🐉',rarity:'rare',minLvl:15,maxLvl:35},
  {id:9,name:'Huyền Vũ',element:'THUY',emoji:'🐋',rarity:'legendary',minLvl:40,maxLvl:80},
  {id:10,name:'Hỏa Ly',element:'HOA',emoji:'🦊',rarity:'common',minLvl:1,maxLvl:10},
  {id:11,name:'Xích Phượng',element:'HOA',emoji:'🦅',rarity:'rare',minLvl:15,maxLvl:35},
  {id:12,name:'Chu Tước',element:'HOA',emoji:'🐦',rarity:'legendary',minLvl:40,maxLvl:80},
  {id:13,name:'Thổ Giáp',element:'THO',emoji:'🐗',rarity:'common',minLvl:1,maxLvl:10},
  {id:14,name:'Huyền Giáp',element:'THO',emoji:'🦎',rarity:'rare',minLvl:15,maxLvl:35},
  {id:15,name:'Kỳ Lân',element:'THO',emoji:'🦄',rarity:'legendary',minLvl:40,maxLvl:80}
];

function placeCreature(c) {
  var angle = Math.random() * 360;
  var dist = CONFIG.SPAWN_MIN + Math.random() * (CONFIG.SPAWN_MAX - CONFIG.SPAWN_MIN);
  c.lat = playerLat + (dist * Math.cos(angle * Math.PI / 180)) / 111320;
  c.lng = playerLng + (dist * Math.sin(angle * Math.PI / 180)) / (111320 * Math.cos(playerLat * Math.PI / 180));
}

/* ★ v1.87: yêu thú hoang lấy từ 64 loài dân gian (YEU64_DB), mỗi loài mang 1 quẻ;
   hệ bốc ngẫu nhiên 1 trong 5 (64 × 5 = 320 biến thể). CREATURE_DB giờ chỉ là linh thú. */
var YEU_RARITY_W = {common:70, rare:25, legendary:10};
var YEU_ELEMENTS = ['KIM', 'MOC', 'THUY', 'HOA', 'THO'];
/* ★ v1.88: cấp yêu bám theo sức mạnh linh thú của người chơi, không theo cấp nhân vật.
   Mốc R = cấp linh thú đang ra trận (chưa chọn thì linh thú mạnh nhất; chưa có thì cấp nhân vật).
   20% yếu hẳn (R-6..R-3) · 30% hơi yếu (R-2..R-1) · 30% ngang (R..R+2) · 20% mạnh (R+3..R+6) */
var YEU_LEVEL_BANDS = [[0.20, -6, -3], [0.30, -2, -1], [0.30, 0, 2], [0.20, 3, 6]];
function yeuRefLevel() {
  var p = typeof squadSelected === 'function' ? squadSelected() : null;
  if (p && p.level) return p.level;
  var best = 0;
  (GS.collection || []).forEach(function(c) { if ((c.level || 0) > best) best = c.level; });
  return best || GS.level || 1;
}
function yeuRollLevel(R) {
  var r = Math.random(), b = YEU_LEVEL_BANDS[YEU_LEVEL_BANDS.length - 1];
  for (var i = 0; i < YEU_LEVEL_BANDS.length; i++) { if (r < YEU_LEVEL_BANDS[i][0]) { b = YEU_LEVEL_BANDS[i]; break; } r -= YEU_LEVEL_BANDS[i][0]; }
  var lv = R + b[1] + Math.floor(Math.random() * (b[2] - b[1] + 1));
  return Math.max(1, Math.min(CONFIG.MAX_LEVEL || 99, lv));
}
function pickYeuBase(pL) {
  /* loài nào đã tới cấp khởi điểm đều xuất hiện được; vượt dải cấp gốc thì là con mạnh hơn bình thường */
  var cands = YEU64_DB.filter(function(c) { return c.minLvl <= pL; });
  if (!cands.length) cands = YEU64_DB.filter(function(c) { return c.rarity === 'common'; });
  var tot = 0, i;
  for (i = 0; i < cands.length; i++) tot += YEU_RARITY_W[cands[i].rarity] || 1;
  var r = Math.random() * tot;
  for (i = 0; i < cands.length; i++) { r -= YEU_RARITY_W[cands[i].rarity] || 1; if (r <= 0) return cands[i]; }
  return cands[cands.length - 1];
}

function generateCreature() {
  var pL = GS.level;
  var useYeu = typeof YEU64_DB !== 'undefined' && YEU64_DB.length;
  var base, cL;
  if (useYeu) {
    cL = yeuRollLevel(yeuRefLevel());
    base = pickYeuBase(cL);
  } else {
    var cands = CREATURE_DB.filter(function(c) { return c.minLvl <= pL + 5 && c.maxLvl >= pL - 2; });
    base = cands[Math.floor(Math.random() * cands.length)] || CREATURE_DB[0];
    cL = Math.max(base.minLvl, Math.min(base.maxLvl, pL + Math.floor(Math.random() * 8) - 3));
  }

  var c = Object.assign({}, base, {
    element: useYeu ? YEU_ELEMENTS[Math.floor(Math.random() * 5)] : base.element,
    emoji: useYeu ? '👹' : base.emoji,
    level: cL,
    lat: 0, lng: 0,
    escapeChances: CONFIG.ESCAPE_MIN + Math.floor(Math.random() * (CONFIG.ESCAPE_MAX - CONFIG.ESCAPE_MIN + 1)),
    escapeAttemptsUsed: 0
  });

  /* ★ v1.20: Sinh stats ★ */
  c.stats = generateCreatureStats(c);

  placeCreature(c);
  return c;
}
