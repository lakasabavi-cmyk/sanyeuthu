/* ★ Luật kiểm linh thú của trọng tài.
   - Kiểm tuyệt đối: hệ, độ hiếm, cấp 1–100, chỉ số trong trần (yếu 70 / còn lại 90 / tổng theo độ hiếm).
   - Kiểm tăng trưởng so với lần ghi trước trong sổ: cấp không giảm, không tăng nhanh hơn
     tốc độ Luyện công cho phép; chỉ số không tăng quá mức một lần Luyện công cho mỗi cấp.
   - Bộ chiêu: ô t phải là chiêu bậc t (của hệ bất kỳ).
   Chỉ số trong sổ là chỉ số LUYỆN (chưa tính ±10 chăm sóc); trận xếp hạng dùng đúng chỉ số này. */
import S from '../js/skills.js';

export const ELS = ['KIM', 'MOC', 'THUY', 'HOA', 'THO'];
const KHAC = {KIM: 'MOC', MOC: 'THO', THO: 'THUY', THUY: 'HOA', HOA: 'KIM'};
const RARITIES = ['common', 'rare', 'legendary'];

/* Giới hạn tăng trưởng — chỉnh ở đây */
export const RULE = {
  lvPerDay: 15,     /* tối đa bao nhiêu cấp mỗi ngày (Luyện công tốn ấn + đan, không thể nhanh hơn) */
  lvSlack: 6,       /* cho phép thêm vài cấp bất kể thời gian (2 lần kết quẻ liền nhau) */
  sumPerLv: 17,     /* 1 lần Luyện công: +1 mọi chỉ số (+1 khi Vui) + 2 chỉ số quẻ + tối đa 5 đan = 17, cấp +1 */
  onePerLv: 9,      /* 1 chỉ số tăng tối đa 1+1+2+5 = 9 mỗi cấp */
  minStat: 10,
  lvNewSlack: 10    /* linh thú mới: cấp ≤ cấp cao nhất trong sổ + 10 (thú hoang tối đa +6) */
};

export function weakKey(el) {
  for (const k in KHAC) if (KHAC[k] === el) return S.STAT_OF_EL[k];
  return null;
}
export function capOf(el, k) { return k === weakKey(el) ? S.STAT_CAP.weak : S.STAT_CAP.strong; }

/* Kiểm tuyệt đối. Trả về lý do sai, hoặc null nếu hợp lệ */
export function checkPet(p) {
  if (!p || typeof p !== 'object') return 'dữ liệu rỗng';
  if (typeof p.uid !== 'string' || !p.uid || p.uid.length > 64) return 'mã linh thú sai';
  if (ELS.indexOf(p.el) < 0) return 'hệ không hợp lệ';
  if (RARITIES.indexOf(p.rarity) < 0) return 'độ hiếm không hợp lệ';
  if (!Number.isInteger(p.lv) || p.lv < 1 || p.lv > 100) return 'cấp ngoài 1–100';
  if (!p.stats || typeof p.stats !== 'object') return 'thiếu chỉ số';
  let total = 0;
  for (const k of S.STAT_KEYS) {
    const v = p.stats[k];
    if (!Number.isInteger(v) || v < RULE.minStat) return 'chỉ số ' + k + ' sai';
    if (v > capOf(p.el, k)) return k + ' = ' + v + ' vượt trần ' + capOf(p.el, k);
    total += v;
  }
  const cap = S.STAT_RARITY_CAP[p.rarity];
  if (total > cap) return 'tổng chỉ số ' + total + ' vượt trần ' + cap + ' của độ hiếm';
  return null;
}

/* Kiểm tăng trưởng so với bản ghi cũ trong sổ (prev). now: mili giây */
export function checkGrowth(prev, p, now) {
  if (!prev) return null;
  if (prev.el !== p.el) return 'đổi hệ';
  if (prev.rarity !== p.rarity) return 'đổi độ hiếm';
  const dLv = p.lv - prev.lv;
  if (dLv < 0) return 'cấp giảm';
  /* Tính từ mốc ghi sổ lần đầu, để gửi dồn nhiều lần cũng không cộng dồn phần dư */
  const days = Math.max(0, (now - Date.parse(prev.base_at)) / 86400000);
  const maxLv = Math.min(100, prev.base_lv + Math.floor(RULE.lvPerDay * days) + RULE.lvSlack);
  if (p.lv > maxLv) return 'lên Lv.' + p.lv + ' sau ' + days.toFixed(2) + ' ngày kể từ Lv.' + prev.base_lv + ' (tối đa Lv.' + maxLv + ')';
  let sum = 0;
  for (const k of S.STAT_KEYS) {
    const d = p.stats[k] - prev.stats[k];
    if (d > RULE.onePerLv * dLv) return k + ' tăng ' + d + ' khi chỉ lên ' + dLv + ' cấp';
    if (d > 0) sum += d;
  }
  if (sum > RULE.sumPerLv * dLv) return 'tổng chỉ số tăng ' + sum + ' khi chỉ lên ' + dLv + ' cấp';
  return null;
}

/* Linh thú MỚI (chưa có trong sổ, khi sổ đã có con khác): phải giống con game sinh ra.
   - Cấp: thú hoang sinh quanh cấp con mạnh nhất (tối đa +6), Ngọc bội ra Lv.1 → cấp ≤ cấp cao nhất trong sổ + lvNewSlack.
   - Tổng chỉ số lúc sinh = min(trần độ hiếm lúc sinh, 100 + 4·(cấp−1)); cho thêm 1 lần Luyện công trước khi kịp ghi sổ. */
const BORN_CAP = {common: 300, rare: 400, legendary: 450};
export function checkNew(p, topLv) {
  if (topLv == null) return null;
  const maxLv = Math.min(100, topLv + RULE.lvNewSlack);
  if (p.lv > maxLv) return 'linh thú mới Lv.' + p.lv + ' cao hơn mức có thể gặp (tối đa Lv.' + maxLv + ')';
  const born = Math.min(BORN_CAP[p.rarity], 100 + 4 * (p.lv - 1)) + RULE.sumPerLv;
  let total = 0;
  for (const k of S.STAT_KEYS) total += p.stats[k];
  if (total > born) return 'linh thú mới Lv.' + p.lv + ' có tổng chỉ số ' + total + ' (tối đa ' + born + ')';
  return null;
}

/* Bộ chiêu: ô t phải là chiêu bậc t. Ô sai thì thay bằng chiêu của hệ mình */
const TIER = {};
for (const el of ELS) S.SKILL_CATEGORIES[el].skills.forEach(function(s, t) { TIER[s.id] = t; });
export function cleanSkills(el, ids) {
  const def = S.SKILL_CATEGORIES[el].skills.map(function(s) { return s.id; });
  const out = def.slice();
  if (Array.isArray(ids)) for (let t = 0; t < 4; t++) if (TIER[ids[t]] === t) out[t] = ids[t];
  return out;
}

/* Luật đội theo chế độ: dd 1 con · td 3 con khác hệ · nh đủ 5 hệ */
export function checkTeam(mode, pets) {
  const need = {dd: 1, td: 3, nh: 5}[mode];
  if (!need) return 'chế độ không hợp lệ';
  if (pets.length !== need) return 'cần đúng ' + need + ' linh thú';
  const uids = new Set(pets.map(function(p) { return p.uid; }));
  if (uids.size !== pets.length) return 'một linh thú cử hai lần';
  if (mode !== 'dd') {
    const els = new Set(pets.map(function(p) { return p.el; }));
    if (els.size !== pets.length) return mode === 'nh' ? 'trận Ngũ Hành phải đủ 5 hệ' : 'Tam Đấu cần 3 hệ khác nhau';
  }
  return null;
}
