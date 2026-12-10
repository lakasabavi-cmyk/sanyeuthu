/* ============================================================
   arena-engine.js — Bộ máy mô phỏng Đấu trường (bản thử nghiệm)
   Dùng chung cho trang mô phỏng và cho game sau này.
   - Sát thương dạng chia: Uy lực × (60 + Công) / (60 + Thủ)
   - Lượt đi theo thanh lượt: mỗi nhịp +100 + Tốc độ, đầy 1000 thì đi
   - Ngũ hành: khắc ×1.09, bị khắc ×0.92
   - Kỹ năng thật của 5 hệ (SKILL_CATEGORIES trong js/skills.js):
     tấn công, hồi máu, buff Công/Thủ, khiên, phản đòn, né tránh,
     choáng, thiêu đốt, hút máu, hóa giải buff
   - Ngũ Hành Trận 5-5: tương sinh liên hoàn, nội khắc, khắc làn,
     mắt trận ở đỉnh trong + Trận khí
   ============================================================ */
var ARENA = (function() {
  var RING = ['MOC', 'HOA', 'THO', 'KIM', 'THUY'];           /* vòng tương sinh */
  var SINH = {MOC: 'HOA', HOA: 'THO', THO: 'KIM', KIM: 'THUY', THUY: 'MOC'};
  var KHAC = {KIM: 'MOC', MOC: 'THO', THO: 'THUY', THUY: 'HOA', HOA: 'KIM'};
  var STAT_OF = {KIM: 'ATK', MOC: 'SPD', THUY: 'SKI', HOA: 'HP', THO: 'DEF'};
  var EL_INFO = {
    KIM: {name: 'Kim', icon: '⚔️', color: '#FFD54F'},
    MOC: {name: 'Mộc', icon: '🌿', color: '#66BB6A'},
    THUY: {name: 'Thủy', icon: '💧', color: '#42A5F5'},
    HOA: {name: 'Hỏa', icon: '🔥', color: '#EF5350'},
    THO: {name: 'Thổ', icon: '🏔️', color: '#A1887F'}
  };
  /* Hệ số — chỉnh ở đây */
  var K = {
    /* ★ Máu và sát thương theo cấp: g(lv) = 1 + lv/10 (Lv.1 ×1.1 · Lv.10 ×2 · Lv.50 ×6 · Lv.100 ×11)
       Máu tối đa = (200 + 6×Máu) × g · Công A = (40 + Công) × g · Thủ D = (40 + Thủ) × g
       Sát thương = uy lực × 0.0131 × A² / (A + D) → cùng cấp ~10 đòn hạ gục; chênh cấp lớn chỉ 1 đòn */
    lvK: 10, hpBase: 200, hpPer: 6, statBase: 40, dmgC: 0.0131, fxHp: 0.721, spread: 0.12,
    crit: 0.12, critM: 1.5, critCap: 0.35, critMCap: 1.8,
    khac: 1.09, biKhac: 0.92, sinhMe: 1,
    basic: 80,        /* đòn thường */
    aoe: 0.6,         /* chiêu đánh toàn địch: mỗi mục tiêu nhận 60% (đấu đội) */
    fx: 1.0,          /* hệ số hồi máu, khiên, thiêu đốt (giữ ngắn trận) */
    maxActs: 24,
    chain: 0.10,      /* tương sinh liên hoàn: +10% sát thương gây ra, nhận vào chia 1.10 */
    lane: 1.13,       /* khắc làn: thêm ×1.13 lên đối thủ cùng làn mà mình khắc */
    qiPerLink: 3,     /* Trận khí mỗi lượt đi của con hộ trận × số dây sinh còn nguyên */
    qiMax: 100, ultPower: 75,
    skillPow: {moc_1: 0.57, moc_2: 1.11, moc_3: 0.52, moc_4: 0.58, hoa_1: 1.2, hoa_2: 2.54, hoa_3: 1.62, hoa_4: 1.07, tho_1: 1.13, tho_2: 1.35,
               tho_3: 0.74, tho_4: 1.35, kim_1: 1.05, kim_2: 0.64, kim_3: 1.38, kim_4: 1.44, thuy_1: 1.22, thuy_2: 0.41, thuy_3: 1.17, thuy_4: 0.83},     /* cân bằng từng chiêu (máy tự cân): nhân uy lực, hồi máu, khiên, % hiệu ứng */
    affinity: 1.1,    /* chiêu cùng hệ với linh thú: hiệu quả ×1.1 */
    innerKhac: 0.15,  /* nội khắc: con bị đồng đội khắc gây ít hơn và nhận nhiều sát thương hơn */
    guard: 0.10,      /* hộ trận: 4 con trên 2 đường của mắt trận nhận ít sát thương hơn; con thứ 5 lộ trận */
    /* Cân bằng từng hệ (máy tự cân bằng ở chế độ không khắc) */
    elemPow: {KIM: 0.914, MOC: 0.991, THUY: 0.997, HOA: 1.092, THO: 1.031},
    /* Đơn đấu / Tam Đấu (1-1) cân riêng: hồi máu, khiên mạnh yếu khác hẳn khi chỉ có 1 con */
    skillPow1: {moc_1: 1.98, moc_2: 0.83, moc_3: 1.19, moc_4: 1.34, hoa_1: 0.79, hoa_2: 1.19, hoa_3: 0.82, hoa_4: 0.93, tho_1: 1.25, tho_2: 1.22, tho_3: 2.12, tho_4: 1.33, kim_1: 0.69, kim_2: 0.93, kim_3: 0.5, kim_4: 0.86, thuy_1: 0.75, thuy_2: 0.89, thuy_3: 0.98, thuy_4: 0.71},
    /* Luật khắc 1-1: mọi buff đỡ (thủ, khiên, né, phản đòn) trước đòn của hệ khắc mình chỉ còn 80% tác dụng,
       và khắc mạnh hơn hẳn → bên bị khắc phải có chỉ số (công, máu) cao hơn mới thắng được */
    suppress: 0.8,
    furyAfter: 8, furyStep: 0.15, maxActs1: 40,  /* sát khí 1-1: sau 8 lượt mỗi con, sát thương +15%/lượt, hồi máu và khiên giảm tương ứng */
    /* hệ số khắc 1-1 theo từng cặp (máy tự cân): bên bị khắc dù chọn chiêu phòng thủ tốt nhất vẫn phải mạnh hơn ~×1.25 */
    khacPair1: {KIM: 1.43, MOC: 1.065, THUY: 1.091, HOA: 1.324, THO: 1.45},
    elemPow1: {MOC: 1.1, HOA: 0.88, THO: 0.87, KIM: 1.06, THUY: 1.12}
  };

  /* Bộ kỹ năng: lấy từ game (SKILL_CATEGORIES) nếu có */
  var SKILLS = (typeof SKILL_CATEGORIES !== 'undefined') ? SKILL_CATEGORIES : null;
  var CUR = {sp: {}, ep: {}};
  function setSkills(cats) { SKILLS = cats; }
  /* ★ Kỹ năng riêng: 20 chiêu chia 4 bậc (Lv.1/10/25/50); ô bậc k nhận chiêu bậc k của bất kỳ hệ nào */
  function skillById(id) {
    if (!SKILLS || !id) return null;
    for (var el in SKILLS) { var f = SKILLS[el].skills.filter(function(x) { return x.id === id; })[0]; if (f) return f; }
    return null;
  }
  function skillEl(s) { var p = s.id.split('_')[0].toUpperCase(); return p; }
  function skillTier(el, k) { return SKILLS && SKILLS[el] ? SKILLS[el].skills[k] : null; }
  function defaultSkills(el) { return SKILLS && SKILLS[el] ? SKILLS[el].skills.map(function(x) { return x.id; }) : []; }

  function weakOf(el) { for (var k in KHAC) if (KHAC[k] === el) return STAT_OF[k]; return null; }

  /* Linh thú mẫu theo sức mạnh s (40–90): chỉ số chính của hệ +10, chỉ số yếu ≤70 */
  function makePet(el, s, lv) {
    var st = {ATK: s, DEF: s, HP: s, SPD: s, SKI: s};
    st[STAT_OF[el]] = Math.min(100, s + 10);
    var w = weakOf(el); st[w] = Math.min(70, Math.round(s * 0.8));
    return {el: el, st: st, lv: lv || 50};
  }

  function rngOf(seed) {
    var s = (seed >>> 0) || 1;
    return function() { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }

  function elemMult(a, d) {
    if (KHAC[a] === d) return K.khac;
    if (KHAC[d] === a) return K.biKhac;
    if (SINH[d] === a) return K.sinhMe;
    return 1;
  }

  function mkUnit(p, side, pos, pw) {
    var f = Math.sqrt(pw || 1);
    var lv = p.lv || 50, g = 1 + lv / K.lvK;
    var hp = (K.hpBase + K.hpPer * p.st.HP) * g * f;
    var sk = (p.skills || defaultSkills(p.el)).map(skillById).filter(function(s) { return s && lv >= s.levelReq; });
    return {el: p.el, side: side, pos: pos, atk: p.st.ATK, def: p.st.DEF, ski: p.st.SKI, spd: p.st.SPD,
            maxHp: hp, hp: hp, g: g, lv: lv, gauge: 0, dmgF: f, alive: true, acts: 0,
            skills: sk.map(function(s) { return {s: s, cd: s.type === 'ultimate' ? s.cooldown : Math.floor(s.cooldown / 2)}; }),
            sh: 0, shT: 0, atkB: 0, atkT: 0, defB: 0, defT: 0, dodge: 0, dodgeT: 0, ctr: 0, ctrT: 0,
            stun: 0, stunImm: 0, burn: 0, burnT: 0};
  }
  function idOf(u) { return u.side + ':' + (u.el === 'EYE' ? 'E' : u.pos); }
  function L(st, ev) { if (st.log) st.log.push(ev); }
  function hasBuff(u) { return u.sh > 0 || u.atkT > 0 || u.defT > 0 || u.dodgeT > 0 || u.ctrT > 0; }
  function purge(st, u) {
    if (!hasBuff(u)) return;
    u.sh = 0; u.shT = 0; u.atkT = 0; u.atkB = 0; u.defT = 0; u.defB = 0; u.dodgeT = 0; u.dodge = 0; u.ctrT = 0; u.ctr = 0;
    L(st, {t: 'buff', d: idOf(u), txt: '🔮 mất buff', clear: true});
  }

  /* ★ Mắt trận đặt ở đỉnh ngũ giác bên trong. Đỉnh trong j là giao điểm
     2 đường chéo (j, j+2) và (j+1, j+3); mắt trận hóa giải nội khắc trên 2
     đường này. Đỉnh ngoài j+4 là đỉnh duy nhất không nằm trên 2 đường. */
  function eyeLines(j) { return [[j % 5, (j + 2) % 5], [(j + 1) % 5, (j + 3) % 5]]; }
  function eyeMembers(j) { return [j % 5, (j + 1) % 5, (j + 2) % 5, (j + 3) % 5]; }
  function eyeAlive(team, j) { return eyeMembers(j).some(function(p) { return team[p].alive; }); }
  function dissolved(j, a, b) {
    return eyeLines(j).some(function(l) { return (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a); });
  }
  function innerHits(st, u) {
    if (!st.mode5 || u.el === 'EYE') return 0;
    var team = st.teams[u.side], j = st.side[u.side].eye, on = eyeAlive(team, j), n = 0;
    team.forEach(function(x) {
      if (x === u || !x.alive || KHAC[x.el] !== u.el) return;
      if (on && dissolved(j, x.pos, u.pos)) return;
      n++;
    });
    return n;
  }
  function linked(team, u) {
    if (team.length < 5 || u.el === 'EYE') return false;
    var m = team[(u.pos + 4) % 5];
    return m.alive && SINH[m.el] === u.el;
  }
  function links(team) { return team.filter(function(u) { return u.alive && linked(team, u); }).length; }

  function pickTarget(foes, u, mode5) {
    var alive = foes.filter(function(x) { return x.alive; });
    if (!alive.length) return null;
    if (!mode5) return alive[0];
    var lane = foes[u.pos];
    if (lane.alive) return lane;
    alive.sort(function(a, b) {
      var da = Math.min(Math.abs(a.pos - u.pos), 5 - Math.abs(a.pos - u.pos));
      var db = Math.min(Math.abs(b.pos - u.pos), 5 - Math.abs(b.pos - u.pos));
      return da - db || a.hp / a.maxHp - b.hp / b.maxHp;
    });
    return alive[0];
  }

  function kill(st, d) { d.hp = 0; d.alive = false; }

  /* Một đòn đánh. o: {power, magic, crit, critM, ls (hút máu %), noDodge} → sát thương thật */
  function hit(st, a, d, o) {
    if (!d.alive) return 0;
    var sup = !st.mode5 && KHAC[a.el] === d.el ? K.suppress : 1;   /* bị áp chế: buff đỡ chỉ còn 80% */
    if (!o.noDodge && d.dodgeT > 0 && st.r() < d.dodge * sup) { L(st, {t: 'miss', a: idOf(a), d: idOf(d)}); return 0; }
    var off = o.magic ? a.ski : a.atk;
    var dfn = o.magic ? (d.def + d.ski) / 2 : d.def;
    var A = (K.statBase + off) * a.g, D = (K.statBase + dfn) * d.g;
    var dmg = o.power * K.dmgC * A * A / (A + D);
    if (a.el !== 'EYE') dmg *= st.mode5 ? elemMult(a.el, d.el) : (KHAC[a.el] === d.el ? K.khacPair1[a.el] : KHAC[d.el] === a.el ? Math.pow(K.khacPair1[d.el], -0.6) : 1);
    if (a.atkT > 0) dmg *= 1 + a.atkB;
    if (d.defT > 0) dmg /= 1 + d.defB * sup;
    if (st.mode5) {
      if (a.pos === d.pos && KHAC[a.el] === d.el) dmg *= K.lane;
      if (linked(st.teams[a.side], a)) dmg *= 1 + K.chain;
      if (linked(st.teams[d.side], d)) dmg /= 1 + K.chain;
      dmg *= Math.pow(1 - K.innerKhac, innerHits(st, a)) * Math.pow(1 + K.innerKhac, innerHits(st, d));
      if (eyeMembers(st.side[d.side].eye).indexOf(d.pos) >= 0 && eyeAlive(st.teams[d.side], st.side[d.side].eye)) dmg *= 1 - K.guard;
    }
    dmg *= 1 + (st.r() * 2 - 1) * K.spread;
    var cc = Math.min(K.critCap, o.crit != null ? o.crit : K.crit);
    var crit = st.r() < cc;
    if (crit) dmg *= Math.min(K.critMCap, o.critM || K.critM);
    dmg *= a.dmgF * (CUR.ep[a.el] || 1) * (st.fury || 1);
    var absorbed = Math.min(d.sh, dmg * sup); d.sh -= absorbed; var real = dmg - absorbed;
    d.hp -= real;
    if (d.hp <= 0) kill(st, d);
    L(st, {t: 'hit', a: idOf(a), d: idOf(d), v: Math.round(dmg), crit: crit, kill: !d.alive, hp: d.hp / d.maxHp, hv: Math.max(0, Math.round(d.hp)), sh: absorbed > 0});
    if (o.ls && a.alive && a.el !== 'EYE') {
      var hl = dmg * o.ls; a.hp = Math.min(a.maxHp, a.hp + hl);
      L(st, {t: 'heal', a: idOf(a), d: idOf(a), v: Math.round(hl), hp: a.hp / a.maxHp, hv: Math.max(0, Math.round(a.hp))});
    }
    /* Phản đòn */
    if (d.alive && d.ctrT > 0 && a.alive && a.el !== 'EYE') {
      var back = dmg * d.ctr * sup;
      a.hp -= back; if (a.hp <= 0) kill(st, a);
      L(st, {t: 'hit', a: idOf(d), d: idOf(a), v: Math.round(back), counter: true, kill: !a.alive, hp: a.hp / a.maxHp, hv: Math.max(0, Math.round(a.hp))});
    }
    return dmg;
  }

  function scaleFx(u, base, stat) { return base * K.fx * K.fxHp * u.g * (0.6 + stat / 100) * u.dmgF * (CUR.ep[u.el] || 1); }

  /* Dùng 1 kỹ năng */
  function useSkill(st, u, s, tg) {
    var allies = st.teams[u.side].filter(function(x) { return x.alive; });
    var foes = st.teams[1 - u.side].filter(function(x) { return x.alive; });
    L(st, {t: 'skill', a: idOf(u), id: s.id, name: s.name, icon: s.icon, ult: s.type === 'ultimate'});
    var aff = (skillEl(s) === u.el ? K.affinity : 1) * (CUR.sp[s.id] || 1);
    var pct = function(v, cap) { return Math.min(cap, v * (CUR.sp[s.id] || 1)); };
    var many = s.target === 'all';
    var targets = many ? foes : [tg];
    var aoe = many && foes.length > 1 ? K.aoe : 1;
    if (s.damage) {
      targets.forEach(function(d) {
        hit(st, u, d, {power: s.damage * (s.magicBonus || 1) * aoe * aff, magic: !!s.magicBonus,
                       crit: s.critChance != null ? s.critChance / 100 : undefined, critM: s.critDamage,
                       ls: s.lifestealPercent ? s.lifestealPercent / 100 : 0});
        if (!d.alive) return;
        if (s.burnChance && st.r() * 100 < pct(s.burnChance, 90)) {
          d.burn = scaleFx(u, s.burnDamage, u.ski) * aff; d.burnT = s.burnTurns;
          L(st, {t: 'buff', d: idOf(d), txt: '🔥 thiêu đốt', debuff: true});
        }
        if (s.stunChance && d.stunImm <= 0 && st.r() * 100 < pct(s.stunChance, 80)) {
          d.stun = s.stunTurns || 1;
          L(st, {t: 'buff', d: idOf(d), txt: '💫 choáng', debuff: true});
        }
        if (s.removeBuff) purge(st, d);
      });
    } else if (s.removeBuff) targets.forEach(function(d) { purge(st, d); });
    if (s.heal) {
      var hs = many ? allies : [allies.slice().sort(function(a, b) { return a.hp / a.maxHp - b.hp / b.maxHp; })[0]];
      hs.forEach(function(x) {
        var v = scaleFx(u, s.heal, u.ski) * aff / (st.fury || 1);
        x.hp = Math.min(x.maxHp, x.hp + v);
        L(st, {t: 'heal', a: idOf(u), d: idOf(x), v: Math.round(v), hp: x.hp / x.maxHp, hv: Math.max(0, Math.round(x.hp))});
      });
    }
    if (s.buffAtk || s.buffDef) {
      allies.forEach(function(x) {
        if (s.buffAtk) { x.atkB = pct(s.buffAtk, 60) / 100; x.atkT = 3; }
        if (s.buffDef) { x.defB = pct(s.buffDef, 60) / 100; x.defT = 3; }
        L(st, {t: 'buff', d: idOf(x), txt: (s.buffAtk ? '⚔️↑' : '') + (s.buffDef ? '🛡️↑' : '')});
      });
    }
    if (s.shieldValue) {
      (many ? allies : [u]).forEach(function(x) {
        x.sh = Math.max(x.sh, scaleFx(u, s.shieldValue, u.def) * aff / (st.fury || 1)); x.shT = s.shieldTurns || 2;
        L(st, {t: 'buff', d: idOf(x), txt: '🛡️ khiên'});
      });
    }
    if (s.counterPercent) {
      (many ? allies : [u]).forEach(function(x) {
        x.ctr = pct(s.counterPercent, 70) / 100; x.ctrT = s.counterTurns || 2;
        L(st, {t: 'buff', d: idOf(x), txt: '🪨 phản đòn'});
      });
    }
    if (s.dodgeBuff) {
      u.dodge = pct(s.dodgeBuff, 60) / 100; u.dodgeT = s.turns || 2;
      L(st, {t: 'buff', d: idOf(u), txt: '👻 né tránh'});
    }
  }

  /* Máy chọn kỹ năng: chiêu cuối → hồi máu khi cần → buff/khiên khi chưa có → hóa giải khi địch có buff → đòn mạnh nhất */
  var SUP = {heal: 1, shield: 1, counter: 1, illusion: 1};
  function chooseSkill(st, u, tg) {
    var ready = u.skills.filter(function(x) { return x.cd <= 0; });
    if (!ready.length) { u.lastSup = false; return null; }
    var allies = st.teams[u.side].filter(function(x) { return x.alive; });
    var low = allies.filter(function(x) { return x.hp / x.maxHp < 0.6; }).length;
    var pick = null;
    ready.forEach(function(x) {
      var s = x.s, sc = 0;
      if (s.type === 'ultimate') sc = 100;
      else if (s.type === 'heal') sc = (s.target === 'all' ? low >= 2 : low >= 1) ? 80 : 0;
      else if (s.type === 'shield') sc = (s.target === 'all' ? allies.some(function(a) { return a.sh <= 0; }) : u.sh <= 0) ? 60 : 0;
      else if (s.type === 'counter') sc = u.ctrT <= 0 ? 55 : 0;
      else if (s.type === 'illusion') sc = u.dodgeT <= 0 ? 55 : 0;
      else if (s.type === 'purify') sc = hasBuff(tg) ? 70 : 10;
      else sc = 40 + (s.damage || 0) / 10;
      /* 1-1: vừa dùng chiêu hỗ trợ (khiên, hồi máu, buff) thì lượt này phải ra đòn */
      if (!st.mode5 && u.lastSup && SUP[s.type]) sc = 0;
      if (sc > 0 && (!pick || sc > pick.sc)) pick = {x: x, sc: sc};
    });
    u.lastSup = !!(pick && SUP[pick.x.s.type]);
    return pick ? pick.x : null;
  }

  function tick(u) {
    if (u.shT > 0 && --u.shT <= 0) u.sh = 0;
    if (u.atkT > 0) u.atkT--;
    if (u.defT > 0) u.defT--;
    if (u.dodgeT > 0) u.dodgeT--;
    if (u.ctrT > 0) u.ctrT--;
    if (u.stunImm > 0) u.stunImm--;
    u.skills.forEach(function(x) { if (x.cd > 0) x.cd--; });
  }

  /* Phần đầu lượt: thiêu đốt, choáng, chọn mục tiêu → trả mục tiêu, hoặc null nếu mất lượt */
  function actPre(st, u) {
    var foes = st.teams[1 - u.side];
    L(st, {t: 'act', a: idOf(u)});
    tick(u);
    if (u.burnT > 0) {
      u.hp -= u.burn; u.burnT--;
      L(st, {t: 'burn', d: idOf(u), v: Math.round(u.burn), kill: u.hp <= 0, hp: Math.max(0, u.hp) / u.maxHp, hv: Math.max(0, Math.round(u.hp))});
      if (u.hp <= 0) { kill(st, u); return; }
    }
    if (u.stun > 0) { u.stun--; u.stunImm = 2; L(st, {t: 'stunned', d: idOf(u)}); return; }
    return pickTarget(foes, u, st.mode5) || null;
  }
  /* Các lựa chọn cho người đấu tay: chiêu đã hồi + đòn thường */
  function choicesOf(st, u) {
    var out = u.skills.map(function(x) {
      var lock = !st.mode5 && u.lastSup && SUP[x.s.type];
      return {id: x.s.id, name: x.s.name, icon: x.s.icon, type: x.s.type, cd: x.cd, ready: x.cd <= 0 && !lock, lock: !!lock, ult: x.s.type === 'ultimate', desc: x.s.desc};
    });
    out.unshift({id: 'basic', name: 'Đòn thường', icon: '🖐️', ready: true, cd: 0});
    return out;
  }
  /* Phần ra đòn. choice: undefined = máy tự chọn · 'basic' = đòn thường · id chiêu */
  function actDo(st, u, tg, choice) {
    var allies = st.teams[u.side], foes = st.teams[1 - u.side];
    u.acts++;
    var x = null;
    if (choice === 'basic') { u.lastSup = false; }
    else if (choice) {
      var ok = choicesOf(st, u).filter(function(c) { return c.id === choice && c.ready; })[0];
      x = ok ? u.skills.filter(function(y) { return y.s.id === choice; })[0] : chooseSkill(st, u, tg);
      if (ok) u.lastSup = !!SUP[x.s.type];
    } else x = chooseSkill(st, u, tg);
    if (x) { x.cd = x.s.cooldown; useSkill(st, u, x.s, tg); }
    else hit(st, u, tg, {power: K.basic, magic: u.el === 'THUY'});
    /* Trận khí chỉ tích từ 4 con hộ trận của mắt trận */
    if (st.mode5) {
      var side = st.side[u.side];
      if (eyeMembers(side.eye).indexOf(u.pos) >= 0) side.qi += K.qiPerLink * links(allies);
      if (side.qi >= K.qiMax && eyeAlive(allies, side.eye)) {
        side.qi = 0;
        var mem = eyeMembers(side.eye).map(function(p) { return allies[p]; }).filter(function(m) { return m.alive; });
        var avg = mem.reduce(function(t, m) { return t + m.ski; }, 0) / mem.length;
        var eye = {el: 'EYE', side: u.side, pos: -1, atk: avg, ski: avg, g: mem.reduce(function(t, m) { return t + m.g; }, 0) / mem.length, dmgF: allies[0].dmgF, alive: true};
        L(st, {t: 'ult', a: u.side + ':E'});
        foes.forEach(function(f) { if (f.alive) hit(st, eye, f, {power: K.ultPower, magic: true, crit: 0, noDodge: true}); });
      }
    }
  }

  function act(st, u) { var tg = actPre(st, u); if (tg) actDo(st, u, tg); }

  /* teams: [[pet...],[pet...]]; opts: {mode5, eyes:[i,j], pw:[a,b], seed, log, manual:[bool,bool]}
     Chạy từng bước: start() → run(st) dừng ở lượt của bên đấu tay (st.wait) → run(st, lựa chọn) … đến st.done */
  function battle(petsA, petsB, opts) {
    var st = start(petsA, petsB, opts); run(st);
    return {win: st.win, log: st.log, teams: st.teams};
  }
  function start(petsA, petsB, opts) {
    opts = opts || {};
    var pw = opts.pw || [1, 1];
    var st = {
      r: (CUR = opts.mode5 ? {sp: K.skillPow, ep: K.elemPow} : {sp: K.skillPow1, ep: K.elemPow1}, rngOf(opts.seed || 1)), mode5: !!opts.mode5, log: opts.log ? [] : null,
      teams: [petsA.map(function(p, i) { return mkUnit(p, 0, i, pw[0]); }), petsB.map(function(p, i) { return mkUnit(p, 1, i, pw[1]); })],
      side: [{qi: 0, eye: (opts.eyes || [0, 0])[0]}, {qi: 0, eye: (opts.eyes || [0, 0])[1]}]
    };
    st.all = st.teams[0].concat(st.teams[1]);
    st.cap = (st.mode5 ? K.maxActs : K.maxActs1) * st.all.length; st.n = 0;
    st.fury = 1; st.manual = opts.manual || [false, false]; st.wait = null; st.done = false;
    return st;
  }
  function dead(st, t) { return st.teams[t].every(function(u) { return !u.alive; }); }
  function run(st, choice) {
    CUR = st.mode5 ? {sp: K.skillPow, ep: K.elemPow} : {sp: K.skillPow1, ep: K.elemPow1};
    if (st.done) return st;
    if (st.wait) { var w = st.wait; st.wait = null; actDo(st, w.u, w.tg, choice || undefined); }
    var all = st.all;
    while (!dead(st, 0) && !dead(st, 1) && st.n < st.cap) {
      /* đến lượt con có thanh đầy sớm nhất; trùng nhau thì bốc thăm đều (không thiên vị bên nào) */
      var best = null, bt = Infinity, ties = [];
      all.forEach(function(u) {
        if (!u.alive) return;
        var t = (1000 - u.gauge) / (100 + u.spd);
        if (t < bt - 1e-9) { bt = t; ties = [u]; } else if (Math.abs(t - bt) <= 1e-9) ties.push(u);
      });
      best = ties[Math.floor(st.r() * ties.length)];
      all.forEach(function(u) { if (u.alive) u.gauge += bt * (100 + u.spd); });
      best.gauge = 0;
      st.fury = st.mode5 ? 1 : 1 + Math.max(0, st.n / all.length - K.furyAfter) * K.furyStep;
      st.n++;
      if (st.manual[best.side]) {
        var tg = actPre(st, best);
        if (tg) { st.wait = {u: best, tg: tg, side: best.side, choices: choicesOf(st, best)}; return st; }
      } else act(st, best);
    }
    var win;
    if (dead(st, 1) && !dead(st, 0)) win = 0;
    else if (dead(st, 0) && !dead(st, 1)) win = 1;
    else {
      var hpf = function(t) { return st.teams[t].reduce(function(s, u) { return s + u.hp / u.maxHp; }, 0); };
      win = hpf(0) >= hpf(1) ? 0 : 1;
    }
    st.win = win; st.done = true;
    return st;
  }

  function winRate(petsA, petsB, opts, n) {
    var w = 0; n = n || 200;
    for (var i = 0; i < n; i++) {
      var o = Object.assign({}, opts, {seed: (opts && opts.seed || 7) * 7919 + i * 104729 + 1});
      if (battle(petsA, petsB, o).win === 0) w++;
    }
    return w / n;
  }

  /* Hệ số vượt cấp: đối thủ mạnh gấp k lần (sức mạnh ∝ máu × sát thương) mà A vẫn thắng 50% */
  function edgeFactor(petsA, petsB, opts, n) {
    var lo = 0.25, hi = 6;
    for (var it = 0; it < 14; it++) {
      var mid = Math.sqrt(lo * hi);
      var r = winRate(petsA, petsB, Object.assign({}, opts, {pw: [1, mid]}), n || 160);
      if (r > 0.5) lo = mid; else hi = mid;
    }
    return Math.sqrt(lo * hi);
  }

  /* Tam Đấu: 3 trận đơn theo thứ tự, thắng 2 là thắng */
  function tamDau(orderA, orderB, opts) {
    var wa = 0, wb = 0, res = [];
    for (var i = 0; i < 3 && wa < 2 && wb < 2; i++) {
      var r = battle([orderA[i]], [orderB[i]], Object.assign({}, opts, {seed: ((opts && opts.seed) || 1) * 31 + i}));
      res.push(r.win); if (r.win === 0) wa++; else wb++;
    }
    return {win: wa >= 2 ? 0 : 1, duels: res};
  }
  function tamDauRate(orderA, orderB, n, pw) {
    var w = 0; n = n || 200;
    for (var i = 0; i < n; i++) if (tamDau(orderA, orderB, {seed: i * 7717 + 3, pw: pw}).win === 0) w++;
    return w / n;
  }

  function perms(arr) {
    if (arr.length <= 1) return [arr.slice()];
    var out = [];
    arr.forEach(function(x, i) {
      var rest = arr.slice(0, i).concat(arr.slice(i + 1));
      perms(rest).forEach(function(p) { out.push([x].concat(p)); });
    });
    return out;
  }

  return {RING: RING, SINH: SINH, KHAC: KHAC, STAT_OF: STAT_OF, EL_INFO: EL_INFO, K: K,
          makePet: makePet, battle: battle, start: start, run: run, winRate: winRate, edgeFactor: edgeFactor, setSkills: setSkills, skillById: skillById, skillEl: skillEl, skillTier: skillTier, defaultSkills: defaultSkills,
          tamDau: tamDau, eyeLines: eyeLines, eyeMembers: eyeMembers, tamDauRate: tamDauRate, perms: perms,
          linked: linked, elemMult: elemMult, weakOf: weakOf};
})();
if (typeof module !== 'undefined') module.exports = ARENA;
