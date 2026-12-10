/* ============================================================
   nguhanh.js — Ngũ hành khắc chế khi thú cưng ra trận bắt yêu
   ★ v1.65: gỡ hoàn toàn hệ thống bùa (balls.js). Thú cưng trong
     Linh thú trận pháp thay bùa: hệ của thú khắc hệ yêu thú thì dễ bắt.
   ★ Kim khắc Mộc, Mộc khắc Thổ, Thổ khắc Thủy, Thủy khắc Hỏa, Hỏa khắc Kim
   ============================================================ */

/* ★ Khắc chế: hệ thú cưng → hệ yêu thú ★ */
function getElementAdvantage(petEl, creatureEl) {
  if (!petEl || !creatureEl) return 0;
  if (KHAC[petEl] === creatureEl) return 0.25;   /* khắc chế: +25% */
  if (KHAC[creatureEl] === petEl) return -0.10;  /* bị khắc: -10% */
  return 0;
}

function getAdvantageLabel(petEl, creatureEl) {
  var adv = getElementAdvantage(petEl, creatureEl);
  if (adv > 0) return {text:'⬆ Khắc chế!', color:'#4caf50', bonus:'+' + Math.round(adv * 100) + '%'};
  if (adv < 0) return {text:'⬇ Bị khắc!', color:'#f44336', bonus:Math.round(adv * 100) + '%'};
  return {text:'— Trung lập', color:'#aaa', bonus:'0%'};
}

/* ================================================================
   ★★★ TỶ LỆ BẮT ★★★
   Gốc 35% + cấp thú cưng so với yêu thú (±2%/cấp) + căn giữa (0~20%) + khắc hệ
   ================================================================ */
function getRate(petEl, creatureEl, creatureLevel, petLevel, accuracy, pet) {
  var rate = 0.35 + ((petLevel || 1) - (creatureLevel || 1)) * 0.02;
  rate = Math.max(0.05, Math.min(0.9, rate));
  rate += (accuracy || 0) * 0.20;
  rate += getElementAdvantage(petEl, creatureEl);
  if (pet && typeof tpRateBonus === 'function') rate += tpRateBonus(pet, creatureEl); /* ★ v1.67 trận pháp */
  return Math.max(0.03, Math.min(0.97, rate));
}
