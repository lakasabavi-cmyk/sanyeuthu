/* ============================================================
   alchemy.js — Ngồi thiền (dùng khi thắp hào trận pháp)
   ★ v1.62: bỏ luyện đan · v1.67: bỏ tu luyện hiến thú
   ★ v1.74: bỏ đan dược — thay bằng yêu vật (loot.js)
   ============================================================ */

/* Tier linh thú theo cấp (1–11) */
function getCreatureTier(creature) {
  return Math.min(11, Math.max(1, Math.ceil((creature.level || 1) / 10)));
}

/* ================================================================
   ★★★ NGỒI THIỀN — Meditation Animation ★★★
   Yêu thú khoanh chân chắp tay + khói bốc lên đầu
   ================================================================ */
function showMeditationAnimation(creature, callback) {
  var old = document.getElementById('med-overlay');
  if (old) old.remove();

  /* Colors from element */
  var colors;
  if (typeof getCreatureColors === 'function') {
    colors = getCreatureColors(creature.element, creature.rarity);
  } else {
    colors = {body:'#7c4dff', bodyLight:'#b388ff', bodyDark:'#4a148c', belly:'#e1bee7', feet:'#4a148c', blush:'#FFB6C1'};
  }

  var overlay = document.createElement('div');
  overlay.className = 'med-overlay active';
  overlay.id = 'med-overlay';

  overlay.innerHTML = '<div class="med-box">'
    + '<svg class="med-svg" viewBox="0 0 200 220" width="160" height="176">'

    /* Glow aura */
    + '<defs><radialGradient id="medGlow" cx="50%" cy="50%" r="50%">'
    +   '<stop offset="0%" stop-color="' + colors.glow + '" stop-opacity="0.35"/>'
    +   '<stop offset="100%" stop-color="' + colors.glow + '" stop-opacity="0"/>'
    + '</radialGradient></defs>'
    + '<circle cx="100" cy="115" r="80" fill="url(#medGlow)" class="med-aura"/>'

    /* Shadow */
    + '<ellipse cx="100" cy="188" rx="45" ry="8" fill="rgba(0,0,0,0.2)"/>'

    /* Crossed legs */
    + '<g class="med-legs">'
    +   '<ellipse cx="82" cy="168" rx="26" ry="13" fill="' + colors.body + '" stroke="' + colors.bodyDark + '" stroke-width="1.5"/>'
    +   '<ellipse cx="118" cy="168" rx="26" ry="13" fill="' + colors.body + '" stroke="' + colors.bodyDark + '" stroke-width="1.5"/>'
    +   '<ellipse cx="82" cy="166" rx="18" ry="8" fill="' + colors.bodyLight + '" opacity="0.4"/>'
    +   '<ellipse cx="118" cy="166" rx="18" ry="8" fill="' + colors.bodyLight + '" opacity="0.4"/>'
    + '</g>'

    /* Body */
    + '<g class="med-body">'
    +   '<ellipse cx="100" cy="138" rx="24" ry="30" fill="' + colors.body + '" stroke="' + colors.bodyDark + '" stroke-width="1.5"/>'
    +   '<ellipse cx="100" cy="144" rx="15" ry="20" fill="' + colors.belly + '" opacity="0.45"/>'
    + '</g>'

    /* Arms — prayer position */
    + '<g class="med-arms">'
    +   '<path d="M80,132 Q85,150 98,152" fill="none" stroke="' + colors.bodyDark + '" stroke-width="3.5" stroke-linecap="round"/>'
    +   '<path d="M120,132 Q115,150 102,152" fill="none" stroke="' + colors.bodyDark + '" stroke-width="3.5" stroke-linecap="round"/>'
    +   '<ellipse cx="100" cy="150" rx="9" ry="7" fill="' + colors.bodyLight + '" stroke="' + colors.bodyDark + '" stroke-width="1"/>'
    + '</g>'

    /* Head */
    + '<g class="med-head">'
    +   '<circle cx="100" cy="82" r="32" fill="' + colors.body + '" stroke="' + colors.bodyDark + '" stroke-width="1.5"/>'

    /* Closed eyes (meditation) */
    +   '<path d="M85,86 Q89,82 93,86" fill="none" stroke="#333" stroke-width="2.2" stroke-linecap="round"/>'
    +   '<path d="M107,86 Q111,82 115,86" fill="none" stroke="#333" stroke-width="2.2" stroke-linecap="round"/>'

    /* Peaceful smile */
    +   '<path d="M94,98 Q100,103 106,98" fill="none" stroke="#333" stroke-width="1.8" stroke-linecap="round"/>'

    /* Blush */
    +   '<ellipse cx="80" cy="91" rx="6" ry="3.5" fill="' + colors.blush + '" opacity="0.55"/>'
    +   '<ellipse cx="120" cy="91" rx="6" ry="3.5" fill="' + colors.blush + '" opacity="0.55"/>'

    /* Third eye dot (meditation symbol) */
    +   '<circle cx="100" cy="72" r="3" fill="' + colors.glow + '" opacity="0.6" class="med-third-eye"/>'
    + '</g>'

    /* ★ SMOKE — khói bốc lên ★ */
    + '<g class="med-smoke-group">'
    +   '<path class="med-smoke ms1" d="M90,48 Q87,36 92,26 Q95,18 90,10" fill="none" stroke="rgba(255,255,255,0.25)" stroke-width="3.5" stroke-linecap="round"/>'
    +   '<path class="med-smoke ms2" d="M100,44 Q103,32 98,22 Q96,14 100,5" fill="none" stroke="rgba(255,255,255,0.3)" stroke-width="3" stroke-linecap="round"/>'
    +   '<path class="med-smoke ms3" d="M110,48 Q113,36 108,26 Q105,18 110,8" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="2.5" stroke-linecap="round"/>'
    +   '<path class="med-smoke ms4" d="M84,52 Q80,42 85,32" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="2" stroke-linecap="round"/>'
    +   '<path class="med-smoke ms5" d="M116,52 Q120,42 115,32" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="2" stroke-linecap="round"/>'
    + '</g>'

    /* Floating energy dots */
    + '<circle class="med-dot md1" cx="75" cy="60" r="3" fill="' + colors.glow + '" opacity="0.5"/>'
    + '<circle class="med-dot md2" cx="125" cy="55" r="2.5" fill="' + colors.glow + '" opacity="0.4"/>'
    + '<circle class="med-dot md3" cx="80" cy="40" r="2" fill="' + colors.glow + '" opacity="0.3"/>'
    + '<circle class="med-dot md4" cx="120" cy="38" r="2.5" fill="' + colors.glow + '" opacity="0.35"/>'

    + '</svg>'
    + '<div class="med-text">🧘 Đang tu luyện...</div>'
    + '<div class="med-sub">Yêu thú đang hấp thu linh khí</div>'
    + '</div>';

  document.body.appendChild(overlay);

  setTimeout(function() {
    overlay.classList.remove('active');
    setTimeout(function() {
      overlay.remove();
      if (callback) callback();
    }, 500);
  }, 4500);
}

