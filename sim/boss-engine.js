/* ============================================================
   boss-engine.js — Bộ máy đánh Yêu thú siêu cấp (trận Ngũ Tinh)
   Dùng chung cho máy chủ (trọng tài) và máy khách (xem trận).
   - 5 linh thú ở 5 cánh sao (Mộc, Hỏa, Thổ, Kim, Thủy) đánh 1 boss.
   - Công thức sát thương, máu, kỹ năng thật lấy từ bộ máy Đấu trường (ARENA).
   - Kỹ năng hỗ trợ có tác dụng lên đồng đội thật: hồi máu, tăng công/thủ,
     khiên, phản đòn; choáng và thiêu đốt lên boss (boss kháng choáng).
   - Trận Ngũ Tinh: 5 cánh kề nhau là tương sinh → mọi linh thú còn đứng
     cạnh linh thú sinh ra mình được +10% sát thương.
   - Boss 3 đầu 6 tay đánh trả: Tam Đầu Phun (cả trận), Lục Thủ Liên Kích
     (6 đòn ngẫu nhiên), Địa Chấn (cả trận + choáng), Nghiến Nát (1 con).
     Còn dưới 50% máu thì Cuồng Nộ (nhanh hơn), dưới 20% Bạo Tẩu (mạnh hơn).
   - Linh thú gục → chủ nhân thay linh thú dự bị cùng hệ; hết dự bị thì cánh
     đó bỏ trống (chủ nhân xem trận). Cả 5 cánh trống → thua.
   - Quá giờ (số lượt tối đa) mà boss chưa gục → thua.
   ============================================================ */
var BOSSFIGHT = (function(E) {
  var ORDER = ['MOC', 'HOA', 'THO', 'KIM', 'THUY'];
  var BK = {
    hpMul: 5,            /* máu boss = máu 1 linh thú cùng cấp × hpMul × độ khó(cấp) × (số người / 5, ít nhất 0.6) */
    /* độ khó theo cấp (máy tự cân): 5 cánh cùng cấp, mỗi cánh 1 linh thú dự bị → thắng ~70%;
       không dự bị gần như thua, 2 dự bị gần như thắng. Cấp cao có chiêu cuối nên boss phải mạnh hơn. */
    diff: [[0, 0.9], [12, 0.85], [20, 0.9], [30, 1.02], [40, 1.1], [50, 1.42], [60, 1.53], [75, 1.59], [100, 1.65]],
    stat: 6,             /* chỉ số boss = trung bình chỉ số 5 linh thú ra trận + stat */
    spd: 95,             /* tốc độ boss */
    rageSpd: 40,         /* Cuồng Nộ: +tốc độ */
    berserk: 1.3,        /* Bạo Tẩu: ×sát thương */
    moves: {
      breath: {name: 'Tam Đầu Phun', icon: '🌋', power: 62, all: true},
      combo:  {name: 'Lục Thủ Liên Kích', icon: '👐', power: 46, hits: 6},
      slam:   {name: 'Địa Chấn', icon: '💥', power: 50, all: true, stun: 0.25},
      crush:  {name: 'Nghiến Nát', icon: '🦷', power: 175}
    },
    stunResist: 0.5,     /* boss chỉ dính choáng với 50% xác suất gốc, sau đó miễn 3 lượt */
    maxTurns: 240,       /* tổng lượt tối đa (cả boss và linh thú) */
    dmg: 1.4,            /* hệ số sát thương của boss (nhân thêm độ khó theo cấp) */
    chain: 0.10
  };
  var K = E.K;
  function rngOf(seed) {
    var s = (seed >>> 0) || 1;
    return function() { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  }
  function g(lv) { return 1 + lv / K.lvK; }
  function mkPet(p, slot) {
    var lv = p.lv || 1, gg = g(lv), hp = (K.hpBase + K.hpPer * p.st.HP) * gg;
    var sk = (p.skills && p.skills.length ? p.skills : E.defaultSkills(p.el)).map(E.skillById).filter(function(s) { return s && lv >= s.levelReq; });
    return {id: slot, slot: slot, el: p.el, name: p.name, owner: p.owner, uid: p.uid, rarity: p.rarity, cid: p.cid, eye: p.eye, lv: lv, g: gg,
            atk: p.st.ATK, def: p.st.DEF, ski: p.st.SKI, spd: p.st.SPD, maxHp: hp, hp: hp, alive: true, gauge: 0,
            skills: sk.map(function(s) { return {s: s, cd: Math.floor(s.cooldown / 2)}; }),
            sh: 0, shT: 0, atkB: 0, atkT: 0, defB: 0, defT: 0, dodge: 0, dodgeT: 0, ctr: 0, ctrT: 0, stun: 0, burn: 0, burnT: 0};
  }
  function diffOf(lv) {
    var D = BK.diff;
    for (var i = 1; i < D.length; i++) if (lv <= D[i][0]) { var a = D[i - 1], c = D[i]; return a[1] + (c[1] - a[1]) * (lv - a[0]) / (c[0] - a[0]); }
    return D[D.length - 1][1];
  }
  function mkBoss(b, n, avg) {
    var lv = b.lv || 1, gg = g(lv), st = Math.min(100, (avg || 60) + BK.stat), m = diffOf(lv);
    var hp = (K.hpBase + K.hpPer * st) * gg * BK.hpMul * m * Math.max(0.6, (n || 5) / 5);
    return {id: 'boss', el: b.el, name: b.name, lv: lv, g: gg, atk: st, def: st, ski: st, spd: BK.spd, maxHp: hp, hp: hp, alive: true, gauge: 0,
            sh: 0, atkT: 0, defT: 0, defB: 0, atkB: 0, dodgeT: 0, ctrT: 0, stun: 0, stunImm: 0, burn: 0, burnT: 0, phase: 0, cd: {}, dm: m};
  }
  function L(st, ev) { st.log.push(ev); }
  function hpf(u) { return Math.max(0, u.hp) / u.maxHp; }
  /* linh thú được linh thú hệ sinh ra mình (cánh kề trước) đứng cạnh → tương sinh liên hoàn */
  function linked(st, u) {
    var i = ORDER.indexOf(u.slot), prev = st.pets[ORDER[(i + 4) % 5]];
    return !!(prev && prev.alive);
  }
  function dmgOf(st, a, d, power, magic) {
    var off = magic ? a.ski : a.atk, dfn = magic ? (d.def + d.ski) / 2 : d.def;
    var A = (K.statBase + off) * a.g, D = (K.statBase + dfn) * d.g;
    var v = power * K.dmgC * A * A / (A + D);
    v *= E.elemMult(a.el, d.el);
    if (a.atkT > 0) v *= 1 + a.atkB;
    if (d.defT > 0) v /= 1 + d.defB;
    return v * (1 + (st.r() * 2 - 1) * K.spread);
  }
  function hurt(st, a, d, v, o) {
    o = o || {};
    if (!d.alive) return 0;
    if (d.dodgeT > 0 && st.r() < d.dodge) { L(st, {t: 'miss', a: a.id, d: d.id}); return 0; }
    var crit = !o.noCrit && st.r() < Math.min(K.critCap, o.crit != null ? o.crit : K.crit);
    if (crit) v *= Math.min(K.critMCap, o.critM || K.critM);
    var abs = Math.min(d.sh, v); d.sh -= abs; var real = v - abs;
    d.hp -= real;
    var kill = d.hp <= 0;
    if (kill) { d.hp = 0; d.alive = false; }
    L(st, {t: 'hit', a: a.id, d: d.id, v: Math.round(v), crit: crit, sh: abs > 0, hp: hpf(d), kill: kill, kind: o.kind});
    if (o.ls && a.alive) { var hl = v * o.ls; a.hp = Math.min(a.maxHp, a.hp + hl); L(st, {t: 'heal', a: a.id, d: a.id, v: Math.round(hl), hp: hpf(a)}); }
    if (!kill && d.ctrT > 0 && a.alive && a.id === 'boss') {
      var back = v * d.ctr; a.hp -= back;
      L(st, {t: 'hit', a: d.id, d: a.id, v: Math.round(back), counter: true, hp: hpf(a), kill: a.hp <= 0});
      if (a.hp <= 0) { a.hp = 0; a.alive = false; }
    }
    if (kill && d.id !== 'boss') ko(st, d);
    return v;
  }
  function fx(u, base, stat) { return base * K.fx * K.fxHp * u.g * (0.6 + stat / 100); }
  function petsAlive(st) { return ORDER.map(function(s) { return st.pets[s]; }).filter(function(p) { return p && p.alive; }); }

  /* ---------- linh thú gục & thay quân ---------- */
  function ko(st, p) {
    L(st, {t: 'ko', d: p.slot, name: p.name});
    var bench = st.bench[p.slot] || [];
    if (!bench.length) { L(st, {t: 'out', d: p.slot}); return; }
    st.pendingSub.push(p.slot);
  }
  function doSubs(st) {
    while (st.pendingSub.length) {
      var slot = st.pendingSub.shift(), bench = st.bench[slot] || [];
      if (!bench.length) { L(st, {t: 'out', d: slot}); continue; }
      var nx = mkPet(bench.shift(), slot);
      nx.gauge = 500;
      st.pets[slot] = nx;
      L(st, {t: 'sub', d: slot, pet: pubPet(nx)});
    }
  }
  function pubPet(p) { return {slot: p.slot, el: p.el, name: p.name, owner: p.owner, uid: p.uid, lv: p.lv, rarity: p.rarity, cid: p.cid, eye: p.eye, hp: hpf(p), maxHp: Math.round(p.maxHp)}; }

  /* ---------- lượt linh thú ---------- */
  function petSkill(st, u) {
    var ready = u.skills.filter(function(x) { return x.cd <= 0; });
    if (!ready.length) return null;
    var allies = petsAlive(st), boss = st.boss, pick = null;
    var low = allies.filter(function(x) { return hpf(x) < 0.6; }).length;
    ready.forEach(function(x) {
      var s = x.s, sc;
      if (s.type === 'ultimate') sc = 100;
      else if (s.type === 'heal') sc = (s.target === 'all' ? low >= 2 : low >= 1) ? 85 : 0;
      else if (s.type === 'shield') sc = allies.some(function(a) { return a.sh <= 0; }) ? 60 : 0;
      else if (s.type === 'counter') sc = u.ctrT <= 0 ? 50 : 0;
      else if (s.type === 'illusion' || s.type === 'dodge') sc = u.dodgeT <= 0 ? 50 : 0;
      else if (s.type === 'purify') sc = boss.atkT > 0 ? 70 : (s.damage ? 35 : 0);
      else if (s.buffAtk || s.buffDef) sc = allies.some(function(a) { return a.atkT <= 0 && a.defT <= 0; }) ? 65 : 20;
      else sc = 40 + (s.damage || 0) / 10;
      if (sc > 0 && (!pick || sc > pick.sc)) pick = {x: x, sc: sc};
    });
    return pick && pick.x;
  }
  function petAct(st, u) {
    var boss = st.boss, x = petSkill(st, u);
    var chain = linked(st, u) ? 1 + BK.chain : 1;
    if (!x) {
      L(st, {t: 'atk', a: u.id});
      hurt(st, u, boss, dmgOf(st, u, boss, K.basic, u.el === 'THUY') * chain, {kind: 'basic'});
      return;
    }
    var s = x.s; x.cd = s.cooldown;
    var aff = (E.skillEl(s) === u.el ? K.affinity : 1) * ((K.skillPow && K.skillPow[s.id]) || 1);
    var allies = petsAlive(st);
    L(st, {t: 'skill', a: u.id, id: s.id, name: s.name, icon: s.icon, ult: s.type === 'ultimate', type: s.type});
    if (s.damage) {
      /* chiêu đánh toàn địch dồn hết vào boss (chỉ 1 mục tiêu) */
      hurt(st, u, boss, dmgOf(st, u, boss, s.damage * (s.magicBonus || 1) * aff, !!s.magicBonus) * chain,
           {crit: s.critChance != null ? s.critChance / 100 : undefined, critM: s.critDamage, ls: s.lifestealPercent ? s.lifestealPercent / 100 : 0, kind: s.type === 'ultimate' ? 'ult' : 'skill', el: u.el});
      if (boss.alive && s.burnChance && st.r() * 100 < Math.min(90, s.burnChance)) {
        boss.burn = fx(u, s.burnDamage, u.ski) * aff * 1.6; boss.burnT = s.burnTurns;
        L(st, {t: 'buff', d: 'boss', txt: '🔥 thiêu đốt', debuff: true});
      }
      if (boss.alive && s.stunChance && boss.stunImm <= 0 && st.r() * 100 < s.stunChance * BK.stunResist) {
        boss.stun = 1; boss.stunImm = 4;
        L(st, {t: 'buff', d: 'boss', txt: '💫 choáng', debuff: true});
      }
    }
    if (s.removeBuff && boss.atkT > 0) { boss.atkT = 0; boss.atkB = 0; L(st, {t: 'buff', d: 'boss', txt: '🔮 mất cuồng nộ', debuff: true}); }
    if (s.heal) {
      var hs = s.target === 'all' ? allies : [allies.slice().sort(function(a, b) { return hpf(a) - hpf(b); })[0]];
      hs.forEach(function(t) {
        var v = fx(u, s.heal, u.ski) * aff; t.hp = Math.min(t.maxHp, t.hp + v);
        L(st, {t: 'heal', a: u.id, d: t.id, v: Math.round(v), hp: hpf(t)});
      });
    }
    if (s.buffAtk || s.buffDef) allies.forEach(function(t) {
      if (s.buffAtk) { t.atkB = Math.min(60, s.buffAtk) / 100; t.atkT = 3; }
      if (s.buffDef) { t.defB = Math.min(60, s.buffDef) / 100; t.defT = 3; }
      L(st, {t: 'buff', a: u.id, d: t.id, txt: (s.buffAtk ? '⚔️↑' : '') + (s.buffDef ? '🛡️↑' : '')});
    });
    if (s.shieldValue) (s.target === 'all' ? allies : [u]).forEach(function(t) {
      t.sh = Math.max(t.sh, fx(u, s.shieldValue, u.def) * aff); t.shT = s.shieldTurns || 2;
      L(st, {t: 'buff', a: u.id, d: t.id, txt: '🛡️ khiên'});
    });
    if (s.counterPercent) (s.target === 'all' ? allies : [u]).forEach(function(t) {
      t.ctr = Math.min(70, s.counterPercent) / 100; t.ctrT = s.counterTurns || 2;
      L(st, {t: 'buff', a: u.id, d: t.id, txt: '🪨 phản đòn'});
    });
    if (s.dodgeBuff) { u.dodge = Math.min(60, s.dodgeBuff) / 100; u.dodgeT = s.turns || 2; L(st, {t: 'buff', a: u.id, d: u.id, txt: '👻 né tránh'}); }
  }
  function tickPet(u) {
    if (u.shT > 0 && --u.shT <= 0) u.sh = 0;
    if (u.atkT > 0) u.atkT--;
    if (u.defT > 0) u.defT--;
    if (u.dodgeT > 0) u.dodgeT--;
    if (u.ctrT > 0) u.ctrT--;
    u.skills.forEach(function(x) { if (x.cd > 0) x.cd--; });
  }

  /* ---------- lượt boss ---------- */
  function bossMove(st, b) {
    var alive = petsAlive(st), r = st.r();
    var ready = function(k) { return !(b.cd[k] > 0); };
    if (b.phase >= 1 && ready('slam') && r < 0.35) return 'slam';
    if (ready('breath') && alive.length >= 3 && r < 0.6) return 'breath';
    if (ready('combo') && r < 0.85) return 'combo';
    return 'crush';
  }
  function bossAct(st, b) {
    if (b.burnT > 0) {
      b.hp -= b.burn; b.burnT--;
      L(st, {t: 'burn', d: 'boss', v: Math.round(b.burn), hp: hpf(b), kill: b.hp <= 0});
      if (b.hp <= 0) { b.hp = 0; b.alive = false; return; }
    }
    if (b.stunImm > 0) b.stunImm--;
    if (b.atkT > 0) b.atkT--;
    for (var k in b.cd) if (b.cd[k] > 0) b.cd[k]--;
    if (b.stun > 0) { b.stun--; L(st, {t: 'stunned', d: 'boss'}); return; }
    var alive = petsAlive(st); if (!alive.length) return;
    var key = bossMove(st, b), mv = BK.moves[key], mul = (b.phase >= 2 ? BK.berserk : 1) * BK.dmg * b.dm;
    b.cd[key] = key === 'crush' ? 0 : key === 'combo' ? 2 : 3;
    L(st, {t: 'bmove', key: key, name: mv.name, icon: mv.icon, tg: key === 'crush' ? alive.slice().sort(function(a, c) { return hpf(a) - hpf(c); })[0].id : null});
    if (mv.all) {
      alive.forEach(function(p) {
        hurt(st, b, p, dmgOf(st, b, p, mv.power * mul, key === 'breath'), {kind: key, noCrit: true});
        if (p.alive && mv.stun && st.r() < mv.stun) { p.stun = 1; L(st, {t: 'buff', d: p.id, txt: '💫 choáng', debuff: true}); }
      });
    } else if (mv.hits) {
      for (var i = 0; i < mv.hits; i++) {
        var al = petsAlive(st); if (!al.length) break;
        var t = al[Math.floor(st.r() * al.length)];
        hurt(st, b, t, dmgOf(st, b, t, mv.power * mul, false), {kind: 'combo', i: i});
      }
    } else {
      var tg = alive.slice().sort(function(a, c) { return hpf(a) - hpf(c); })[0];
      hurt(st, b, tg, dmgOf(st, b, tg, mv.power * mul, false), {kind: 'crush', crit: 0.2, critM: 1.5});
    }
  }
  function phaseCheck(st) {
    var b = st.boss, f = hpf(b);
    if (b.phase < 1 && f < 0.5) { b.phase = 1; b.spd += BK.rageSpd; L(st, {t: 'phase', n: 1, txt: '😡 CUỒNG NỘ'}); }
    if (b.phase < 2 && f < 0.2) { b.phase = 2; L(st, {t: 'phase', n: 2, txt: '🔥 BẠO TẨU'}); }
  }

  /* ---------- chạy trận ----------
     boss: {el, name, lv}; slots: {MOC: [pet chính, dự bị 1, ...], ...}
     pet: {el, name, owner, uid, rarity, lv, st:{ATK,DEF,HP,SPD,SKI}, skills} */
  function fight(boss, slots, opts) {
    opts = opts || {};
    var st = {r: rngOf(opts.seed || 1), log: [], pets: {}, bench: {}, pendingSub: [], n: 0};
    var owners = {};
    ORDER.forEach(function(s) {
      var list = (slots[s] || []).slice();
      if (list.length) { st.pets[s] = mkPet(list.shift(), s); owners[st.pets[s].owner] = 1; }
      st.bench[s] = list;
    });
    var ps = ORDER.map(function(s) { return st.pets[s]; }).filter(Boolean);
    var avg = ps.reduce(function(t, p) { return t + (p.atk + p.def + p.ski + p.spd + (p.maxHp / p.g - K.hpBase) / K.hpPer) / 5; }, 0) / Math.max(1, ps.length);
    st.boss = mkBoss(boss, Object.keys(owners).length, avg);
    L(st, {t: 'start', boss: {el: boss.el, kind: boss.kind || 1, name: boss.name, lv: st.boss.lv, maxHp: Math.round(st.boss.maxHp)},
           pets: ORDER.map(function(s) { return st.pets[s] ? pubPet(st.pets[s]) : null; }),
           bench: ORDER.reduce(function(o, s) { o[s] = st.bench[s].length; return o; }, {})});
    var win = 0;
    while (st.n < BK.maxTurns) {
      var units = petsAlive(st); if (st.boss.alive) units.push(st.boss);
      if (!st.boss.alive) { win = 1; break; }
      if (!petsAlive(st).length) { win = 0; break; }
      var best = null, bt = Infinity;
      units.forEach(function(u) { var t = (1000 - u.gauge) / (100 + u.spd); if (t < bt) { bt = t; best = u; } });
      units.forEach(function(u) { u.gauge += bt * (100 + u.spd); });
      best.gauge = 0; st.n++;
      if (best.id === 'boss') bossAct(st, best);
      else {
        tickPet(best);
        if (best.stun > 0) { best.stun--; L(st, {t: 'stunned', d: best.id}); }
        else petAct(st, best);
      }
      phaseCheck(st);
      doSubs(st);
    }
    if (st.n >= BK.maxTurns && st.boss.alive) { win = 0; L(st, {t: 'timeout'}); }
    L(st, {t: 'end', win: win});
    return {win: win, log: st.log, turns: st.n, bossHp: hpf(st.boss)};
  }
  return {ORDER: ORDER, BK: BK, fight: fight};
})(typeof ARENA !== 'undefined' ? ARENA : require('./arena-engine.js'));
if (typeof module !== 'undefined') module.exports = BOSSFIGHT;
