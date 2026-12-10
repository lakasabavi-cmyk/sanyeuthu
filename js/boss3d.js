/* ================================================================
   boss3d.js — ★ Cảnh 3D trận Ngũ Tinh (Three.js, dùng chung bộ dựng
   hình với linh thú ở creature-3d.js)
   - Sàn pháp trận ngôi sao 5 cánh, boss 3 đầu 6 tay đứng giữa.
   - 5 linh thú THẬT (đúng mô hình 3D, màu, mắt) đứng ở 5 cánh sao.
   - Hiệu ứng chiêu đúng tên kỹ năng: kiếm phi, sét, chưởng, rồng,
     phượng hoàng, sóng thủy triều, rễ cây, khiên đất, kỳ lân…
   - Chiêu boss: phun lửa 3 đầu, 6 tay chém liên hoàn, dậm đất, nghiến.
   ================================================================ */
var B3 = null;
var B3_R = 2.45;                      /* bán kính ngôi sao */
var B3_PET_H = 1.45;                  /* chiều cao linh thú */
var B3_ORDER = ['MOC', 'HOA', 'THO', 'KIM', 'THUY'];
var B3_COL = {KIM: '#ffd54f', MOC: '#76ff03', THUY: '#40c4ff', HOA: '#ff6d00', THO: '#ffb74d'};
/* hiệu ứng theo từng kỹ năng (giống Đấu trường) */
var B3_SKFX = {kim_1: 'phong', kim_2: 'long', kim_3: 'thienkiem', kim_4: 'vankiem', moc_1: 'la', moc_2: 're', moc_3: 'hoisinh', moc_4: 'cay',
  thuy_1: 'thuykiem', thuy_2: 'hoagiai', thuy_3: 'trieu', thuy_4: 'huyenvu', hoa_1: 'hoacau', hoa_2: 'aoanh', hoa_3: 'hutmau', hoa_4: 'phuong',
  tho_1: 'giap', tho_2: 'phandon', tho_3: 'thanh', tho_4: 'kylan'};
var B3_DUR = {chuong: 480, phong: 560, long: 900, thienkiem: 900, vankiem: 1300, la: 800, re: 850, hoisinh: 900, cay: 1300, thuykiem: 520, hoagiai: 700,
  trieu: 950, huyenvu: 1300, hoacau: 620, aoanh: 650, hutmau: 800, phuong: 1300, giap: 650, phandon: 650, thanh: 800, kylan: 1300};

function b3Ok() { try { return !!(window.THREE && typeof getSharedRenderer === 'function' && getSharedRenderer()); } catch (e) { return false; } }
function b3V(x, y, z) { return new THREE.Vector3(x, y, z); }
function b3C(c) { return new THREE.Color(c); }
function b3Now() { return performance.now(); }
function b3Sp() { return (typeof BF !== 'undefined' && BF.speed) || 1; }

/* ---------- kết cấu dùng chung ---------- */
var B3TEX = {};
function b3Tex(key, w, h, draw) {
  if (B3TEX[key]) return B3TEX[key];
  var c = document.createElement('canvas'); c.width = w; c.height = h || w;
  draw(c.getContext('2d'), c.width, c.height);
  var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.userData.keep = true;
  return (B3TEX[key] = t);
}
function b3Glow() {
  return b3Tex('glow', 128, 128, function(g, w) {
    var r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.75)'); r.addColorStop(.6, 'rgba(255,255,255,.18)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
}
function b3RingTex() {
  return b3Tex('ring', 256, 256, function(g, w) {
    var r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(.62, 'rgba(255,255,255,0)'); r.addColorStop(.8, 'rgba(255,255,255,1)'); r.addColorStop(.88, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, w);
  });
}
function b3FloorTex(el) {
  return b3Tex('floor' + el, 1024, 1024, function(g, w) {
    var c = w / 2, R = w * 0.5 * B3_R / (B3_R + 1.5);
    var bg = g.createRadialGradient(c, c, 0, c, c, c);
    bg.addColorStop(0, 'rgba(60,20,40,.95)'); bg.addColorStop(.7, 'rgba(25,10,30,.85)'); bg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = bg; g.fillRect(0, 0, w, w);
    function P(i, r) { var a = (-90 + i * 72) * Math.PI / 180; return [c + (r || R) * Math.cos(a), c + (r || R) * Math.sin(a)]; }
    g.lineCap = 'round'; g.shadowBlur = 24;
    /* vòng ngoài + chữ cổ */
    g.shadowColor = '#ffb300'; g.strokeStyle = 'rgba(255,213,79,.75)'; g.lineWidth = 5;
    g.beginPath(); g.arc(c, c, R * 1.28, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(c, c, R * 1.2, 0, Math.PI * 2); g.stroke();
    g.font = 'bold 30px serif'; g.fillStyle = 'rgba(255,224,130,.8)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var runes = '金木水火土乾坤震巽坎離艮兌陰陽天地';
    for (var k = 0; k < 32; k++) { var a = k / 32 * Math.PI * 2; g.save(); g.translate(c + Math.cos(a) * R * 1.24, c + Math.sin(a) * R * 1.24); g.rotate(a + Math.PI / 2); g.fillText(runes[k % runes.length], 0, 0); g.restore(); }
    /* ngũ giác tương sinh */
    g.strokeStyle = 'rgba(255,213,79,.9)'; g.lineWidth = 6; g.beginPath();
    for (var i = 0; i <= 5; i++) { var p = P(i % 5); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke();
    /* ngôi sao tương khắc */
    g.shadowColor = '#ff1744'; g.strokeStyle = 'rgba(255,82,82,.85)'; g.lineWidth = 5; g.beginPath();
    [0, 2, 4, 1, 3, 0].forEach(function(i, j) { var p = P(i); j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke();
    /* vòng boss ở giữa */
    g.shadowColor = '#ff6d00'; g.strokeStyle = 'rgba(255,138,101,.8)'; g.lineWidth = 4;
    g.beginPath(); g.arc(c, c, R * 0.42, 0, Math.PI * 2); g.stroke();
    /* đế 5 cánh theo màu hệ */
    B3_ORDER.forEach(function(e, i) {
      var p = P(i); g.shadowColor = B3_COL[e]; g.strokeStyle = B3_COL[e]; g.lineWidth = 6;
      g.beginPath(); g.arc(p[0], p[1], R * 0.2, 0, Math.PI * 2); g.stroke();
      g.fillStyle = B3_COL[e] + '30'; g.fill();
      g.font = 'bold 44px serif'; g.fillStyle = B3_COL[e]; g.fillText({KIM: '金', MOC: '木', THUY: '水', HOA: '火', THO: '土'}[e], p[0], p[1] + R * 0.3);
    });
  });
}

/* ---------- vật thể nhỏ ---------- */
function b3Spr(color, size, op) {
  var m = new THREE.SpriteMaterial({map: b3Glow(), color: b3C(color), transparent: true, opacity: op == null ? 1 : op, blending: THREE.AdditiveBlending, depthWrite: false});
  var s = new THREE.Sprite(m); s.scale.set(size, size, 1); return s;
}
function b3Mat(color, o) {
  return new THREE.MeshStandardMaterial(Object.assign({color: b3C(color), roughness: .45, metalness: .3}, o || {}));
}
function b3Basic(color, op, add) {
  return new THREE.MeshBasicMaterial({color: b3C(color), transparent: true, opacity: op == null ? 1 : op, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide});
}
function b3Mesh(geo, mat, pos, scl, rot, parent) {
  var m = new THREE.Mesh(geo, mat);
  if (pos) m.position.set(pos[0], pos[1], pos[2]);
  if (scl) { if (typeof scl === 'number') m.scale.setScalar(scl); else m.scale.set(scl[0], scl[1], scl[2]); }
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  if (parent) parent.add(m);
  return m;
}
/* thanh kiếm dọc trục +Y, mũi ở trên */
function b3Sword(color, len, glowC) {
  var g = new THREE.Group(), L = len || 1;
  var blade = b3Mat(color, {metalness: .95, roughness: .12, emissive: b3C(glowC || color), emissiveIntensity: .6});
  b3Mesh(new THREE.BoxGeometry(.09 * L, .72 * L, .022 * L), blade, [0, .36 * L, 0], null, null, g);
  b3Mesh(new THREE.ConeGeometry(.064 * L, .2 * L, 4), blade, [0, .82 * L, 0], [1, 1, .35], [0, Math.PI / 4, 0], g);
  b3Mesh(new THREE.BoxGeometry(.3 * L, .045 * L, .06 * L), b3Mat('#ffd54f', {metalness: 1, roughness: .2}), [0, 0, 0], null, null, g);
  b3Mesh(new THREE.CylinderGeometry(.03 * L, .03 * L, .2 * L, 8), b3Mat('#5d4037'), [0, -.12 * L, 0], null, null, g);
  var gl = b3Spr(glowC || color, .9 * L, .55); gl.position.y = .4 * L; gl.scale.set(.35 * L, 1.1 * L, 1); g.add(gl);
  return g;
}
function b3Dispose(o) {
  o.traverse(function(x) {
    if (x.geometry && !(x.geometry.userData && x.geometry.userData.shared)) x.geometry.dispose();
    if (x.material) (Array.isArray(x.material) ? x.material : [x.material]).forEach(function(m) { m.dispose(); });   /* ảnh (map) dùng chung với game nên không xóa */
  });
}
/* đường hướng bay giữa 2 điểm: trả về vị trí theo p (0..1), có độ vồng */
function b3Arc(a, b, p, h) { var v = a.clone().lerp(b, p); v.y += Math.sin(p * Math.PI) * (h || 0); return v; }
function b3Ease(p) { return p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }

/* ---------- vòng đời hiệu ứng ---------- */
function b3Fx(obj, dur, upd, end) {
  if (!B3) return;
  if (obj) B3.scene.add(obj);
  B3.fx.push({o: obj, t0: b3Now(), dur: dur / b3Sp(), upd: upd, end: end});
}
function b3Later(ms, fn) { if (!B3) return; B3.later.push({t: b3Now() + ms / b3Sp(), fn: fn}); }

/* hạt bắn tung tóe */
function b3Burst(pos, color, n, spd, size, grav, dur) {
  var g = new THREE.Group(), parts = [];
  for (var i = 0; i < n; i++) {
    var s = b3Spr(color, (size || .22) * (.6 + Math.random() * .8));
    s.position.copy(pos); g.add(s);
    var a = Math.random() * Math.PI * 2, e = Math.random() * Math.PI - Math.PI / 2, v = (spd || 3) * (.4 + Math.random() * .8);
    parts.push({s: s, v: b3V(Math.cos(a) * Math.cos(e) * v, Math.abs(Math.sin(e)) * v + 1, Math.sin(a) * Math.cos(e) * v)});
  }
  var last = 0;
  b3Fx(g, dur || 700, function(p, f) {
    var dt = Math.min(.05, (p - last) * f.dur / 1000); last = p;
    parts.forEach(function(q) { q.v.y -= (grav == null ? 6 : grav) * dt; q.s.position.addScaledVector(q.v, dt); q.s.material.opacity = 1 - p; });
  });
}
/* sóng xung kích tròn trên mặt đất */
function b3Shock(pos, color, r, dur, y) {
  var m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map: b3RingTex(), color: b3C(color), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}));
  m.rotation.x = -Math.PI / 2; m.position.set(pos.x, (y == null ? .03 : y), pos.z);
  b3Fx(m, dur || 700, function(p) { var s = .3 + r * 2 * b3Ease(p); m.scale.set(s, s, 1); m.material.opacity = 1 - p; });
}
/* cột sáng */
function b3Pillar(pos, color, h, w, dur) {
  var m = new THREE.Mesh(new THREE.CylinderGeometry(w, w * 1.3, h, 24, 1, true), b3Basic(color, .5, true));
  m.position.set(pos.x, h / 2, pos.z);
  b3Fx(m, dur, function(p) { m.material.opacity = .55 * Math.sin(p * Math.PI); m.scale.x = m.scale.z = .6 + p * .6; });
}
/* tia nối 2 điểm (hồi máu, buff, hút máu) */
function b3Beam(a, b, color, w, dur, drops) {
  var mid = a.clone().lerp(b, .5); mid.y += .5;
  var curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  var tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, w || .04, 6), b3Basic(color, .85, true));
  var g = new THREE.Group(); g.add(tube);
  var dd = [];
  for (var k = 0; k < (drops || 0); k++) { var s = b3Spr(color, .22); g.add(s); dd.push(s); }
  b3Fx(g, dur || 600, function(p) {
    tube.material.opacity = .85 * Math.sin(p * Math.PI);
    var n = tube.geometry.index.count; tube.geometry.setDrawRange(0, Math.floor(n * Math.min(1, p * 2.5) / 6) * 6);
    dd.forEach(function(s, k) { var q = (p * 1.6 + k / dd.length) % 1; s.position.copy(curve.getPoint(q)); });
  });
}
/* tia sét gấp khúc */
function b3Bolt(a, b, color, w, dur) {
  var g = new THREE.Group(), mat = b3Basic('#ffffff', 1, true), mat2 = b3Basic(color, .7, true);
  function build() {
    while (g.children.length) { var c = g.children.pop(); c.geometry.dispose(); }
    var pts = [], n = 10;
    for (var i = 0; i <= n; i++) {
      var v = a.clone().lerp(b, i / n);
      if (i && i < n) { v.x += (Math.random() - .5) * .55; v.z += (Math.random() - .5) * .55; }
      pts.push(v);
    }
    var cv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', .1);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 40, w || .05, 5), mat));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 40, (w || .05) * 3, 6), mat2));
  }
  build();
  var last = 0;
  b3Fx(g, dur || 450, function(p) { if (p - last > .18) { last = p; build(); } mat.opacity = mat2.opacity = p < .7 ? (Math.random() > .25 ? 1 : .3) : (1 - p) * 3; },
    function() { mat.dispose(); mat2.dispose(); });
}
/* vật bay từ a tới b, có vệt sáng */
function b3Fly(obj, a, b, dur, arc, trail, trailSize, onHit, spin) {
  obj.position.copy(a);
  var lastT = 0, prev = a.clone();
  b3Fx(obj, dur, function(p) {
    var q = b3Ease(Math.min(1, p)), v = b3Arc(a, b, q, arc);
    if (spin) obj.rotation.z += spin;
    else if (obj.userData.aim) { var d = v.clone().sub(prev); if (d.lengthSq() > 1e-6) obj.quaternion.setFromUnitVectors(b3V(0, 1, 0), d.normalize()); }
    prev.copy(v); obj.position.copy(v);
    if (trail && p - lastT > .05) {
      lastT = p; var s = b3Spr(trail, trailSize || .35, .8); s.position.copy(v);
      b3Fx(s, 380, function(pp) { s.material.opacity = .8 * (1 - pp); s.scale.setScalar((trailSize || .35) * (1 + pp)); });
    }
  }, onHit);
}

/* ================================================================
   MÔ HÌNH LINH THÚ THẬT (bỏ pháp trận tròn, hào quang, bóng)
   ================================================================ */
function pet3dCreature(p) {
  var el = p.el || p.element || 'KIM', id = Number(p.cid || p.id) || 0;
  if (id > 100 && typeof yeuById === 'function' && yeuById(id)) return Object.assign({}, yeuById(id), {element: el});
  var db = typeof CREATURE_DB !== 'undefined' ? CREATURE_DB : [];
  var c = db.find(function(x) { return x.id === id; });
  if (!c) c = db.find(function(x) { return x.element === el && x.rarity === (p.rarity || 'rare'); }) || db.find(function(x) { return x.element === el; }) || db[0];
  return Object.assign({}, c, {rarity: p.rarity || c.rarity});
}
function pet3dHolder(p, H) {
  var model = buildCreature3DModel(pet3dCreature(p), {eye: p.eye || null});
  var root = model.root;
  model.scene.remove(root);
  root.rotation.set(0, 0, 0); root.updateMatrixWorld(true);
  var box = new THREE.Box3().setFromObject(root), size = box.getSize(b3V()), ctr = box.getCenter(b3V());
  root.position.x -= ctr.x; root.position.y -= box.min.y; root.position.z -= ctr.z;
  var inner = new THREE.Group(); inner.add(root);
  var s = (H || B3_PET_H) / Math.max(size.y, size.x * .85, size.z * .85); inner.scale.setScalar(s);
  var holder = new THREE.Group(); holder.add(inner);
  holder.userData = {inner: inner, h: size.y * s, model: model};
  /* những thứ còn lại trong cảnh riêng (pháp trận, bóng, hạt) bỏ đi */
  b3Dispose(model.scene);
  return holder;
}

/* ================================================================
   BOSS 3 ĐẦU 6 TAY
   ================================================================ */
function b3Boss(el, kind) {
  var K = bossModel(kind || 1, el, 4.1), G = K.G;
  var root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.add(K.fit);
  var core = new THREE.Object3D(); core.position.set(K.core[0], K.core[1], K.core[2]); K.root.add(core);
  var coreGl = b3Spr(G, 1.1, .7); core.add(coreGl);
  var aura = b3Spr(G, 6, .3); aura.position.set(0, 1.7, -.8); root.add(aura);
  var light = new THREE.PointLight(b3C(G), 2.4, 8, 1.6); light.position.set(0, 2, 1.6); root.add(light);
  var mats = []; for (var k in K.M) mats.push(K.M[k]);
  return {root: root, body: body, K: K, heads: K.heads, arms: K.limbs, aura: aura, light: light, core: core, coreGl: coreGl, mats: mats, mBody: K.M.skin, P: {aura: G, eye: G},
          hurtT: 0, anim: null, phase: 0, dead: 0, baseCol: K.M.skin.color.clone()};
}
var B3_WHITE = null;
function b3BossTick(bo, t) {
  if (!B3_WHITE) B3_WHITE = new THREE.Color(1, 1, 1);
  var a = bo.anim, p = a ? (t - a.t0) / a.dur : 1;
  if (a && p >= 1) { bo.anim = null; a = null; }
  var rage = bo.phase, breath = Math.sin(t / 420);
  bo.body.position.set(0, breath * .04, 0);
  bo.body.rotation.set(0, Math.sin(t / 1300) * .08, 0);
  bo.heads.forEach(function(h, i) { h.g.rotation.set(Math.sin(t / 700 + i) * .06, Math.sin(t / 900 + i * 2) * .15, h.tilt + Math.sin(t / 800 + i) * .05); if (h.jaw) h.jaw.rotation.x = 0; });
  bo.arms.forEach(function(r) {
    var sw = r.wing ? Math.sin(t / 160 + r.k) * .35 : Math.sin(t / 500 + r.k * 1.3) * (.1 + rage * .05) * (r.amp || 1);
    r.pv.rotation.set(0, r.base.y, r.base.z + sw);
  });
  bo.K.spins.forEach(function(q) { q.g.rotation.y = t / 1000 * q.sp; });
  bo.K.flames.forEach(function(f, i) { f.scale.y = f.scale.x * (1 + .18 * Math.sin(t / 70 + i * 2)); });
  bo.aura.material.opacity = .25 + .1 * Math.sin(t / 300) + rage * .12;
  bo.coreGl.scale.setScalar(.9 + .3 * Math.sin(t / 160));
  if (a) {
    var s = Math.sin(p * Math.PI);
    if (a.k === 'breath') {
      bo.heads.forEach(function(h) { h.g.rotation.x += .4 * s; if (h.jaw) h.jaw.rotation.x = .5 * s; h.mouth.scale.setScalar(.01 + 1.2 * s); });
      bo.body.rotation.x = -.12 * s;
    } else if (a.k === 'combo') {
      bo.arms.forEach(function(r, i) { if (r.wing) return; var q = Math.sin(Math.max(0, Math.min(1, p * 1.6 - (i % 6) * .1)) * Math.PI * 2); r.pv.rotation.y = r.base.y - .9 * q; r.pv.rotation.z = r.base.z + .4 * q; });
      bo.body.rotation.y += Math.sin(p * Math.PI * 4) * .25;
    } else if (a.k === 'slam') {
      var up = p < .45 ? Math.sin(p / .45 * Math.PI / 2) : p < .55 ? 1 - (p - .45) / .1 : 0;
      bo.body.position.y += up * 1.1;
      if (p > .55 && p < .75) { var sq = Math.sin((p - .55) / .2 * Math.PI); bo.body.scale.set(1 + .12 * sq, 1 - .15 * sq, 1 + .12 * sq); } else bo.body.scale.set(1, 1, 1);
      bo.arms.forEach(function(r) { r.pv.rotation.z = r.base.z + (p < .5 ? .5 : -.4) * s; });
    } else if (a.k === 'crush') {
      var dir = a.dir || b3V(0, 0, 1);
      bo.body.rotation.y = Math.atan2(dir.x, dir.z) * s;
      bo.body.rotation.x = .35 * s; bo.body.position.addScaledVector(dir, .6 * s);
      bo.arms.forEach(function(r) { r.pv.rotation.z = r.base.z - .6 * s; });
    } else if (a.k === 'die') {
      bo.body.position.y -= p * 2.2; bo.body.rotation.z = p * .5; bo.body.scale.setScalar(Math.max(.01, 1 - p * .7));
      bo.mBody.emissiveIntensity = 1.2 + p * 6;
    }
  }
  if (!a || (a.k !== 'slam' && a.k !== 'die')) bo.body.scale.set(1, 1, 1);
  if (!a || a.k !== 'die') {
    var hp = Math.max(0, bo.hurtT - t) / 260;
    bo.mBody.emissiveIntensity = 1.2 + hp * 4 + rage * .5;
    bo.mBody.color.copy(bo.baseCol).lerp(B3_WHITE, hp * .6);
    if (hp > 0) bo.body.position.x += Math.sin(t / 18) * .06 * hp;
  }
}

/* ================================================================
   KHỞI TẠO CẢNH
   ================================================================ */
function b3Init(host, st) {
  b3Close();
  if (!b3Ok()) return false;
  var cv = document.createElement('canvas'); cv.className = 'bf-cv'; host.insertBefore(cv, host.firstChild);
  var scene = new THREE.Scene();
  scene.environment = C3D.env;
  scene.background = b3Tex('bg' + st.boss.el, 4, 256, function(g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#05030a'); gr.addColorStop(.45, '#2a0c18'); gr.addColorStop(.75, '#1a0a22'); gr.addColorStop(1, '#07040c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  scene.fog = new THREE.FogExp2(0x0b0612, .035);
  var cam = new THREE.PerspectiveCamera(46, 1, .1, 80);
  scene.add(new THREE.HemisphereLight(0xffeedd, 0x301020, .75));
  var key = new THREE.DirectionalLight(0xfff2e0, 1.9); key.position.set(-3, 8, 6); scene.add(key);
  var rim = new THREE.DirectionalLight(b3C(B3_COL[st.boss.el] || '#ff6d00'), 1.4); rim.position.set(2, 3, -6); scene.add(rim);
  /* sàn pháp trận */
  var fs = (B3_R + 1.5) * 2;
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(fs, fs), new THREE.MeshBasicMaterial({map: b3FloorTex(st.boss.el), transparent: true, depthWrite: false}));
  floor.rotation.x = -Math.PI / 2; floor.scale.set(B3_SX, B3_SZ, 1); scene.add(floor);
  var floorGl = new THREE.Mesh(new THREE.PlaneGeometry(fs, fs), new THREE.MeshBasicMaterial({map: b3FloorTex(st.boss.el), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .35}));
  floorGl.rotation.x = -Math.PI / 2; floorGl.position.y = .01; floorGl.scale.set(B3_SX, B3_SZ, 1); scene.add(floorGl);
  /* than hồng bay lên */
  var embers = [];
  for (var i = 0; i < 40; i++) { var e = b3Spr(i % 3 ? (B3_COL[st.boss.el] || '#ff6d00') : '#ffffff', .08 + Math.random() * .08, .8); e.position.set((Math.random() - .5) * 9, Math.random() * 5, (Math.random() - .5) * 7); e.userData.v = .2 + Math.random() * .5; scene.add(e); embers.push(e); }
  var boss = b3Boss(st.boss.el, st.boss.kind); scene.add(boss.root);
  B3 = {host: host, cv: cv, ctx: cv.getContext('2d'), scene: scene, cam: cam, boss: boss, pets: {}, fx: [], later: [], embers: embers, floorGl: floorGl,
        shake: 0, shakeT: 0, raf: 0, w: 0, h: 0, alive: true, labels: {}};
  B3_ORDER.forEach(function(s, k) { var p = st.pets[k]; if (p) b3PetAdd(p, false); });
  b3Frame();
  return true;
}
function b3Close() {
  if (!B3) return;
  B3.alive = false; cancelAnimationFrame(B3.raf);
  B3.fx.forEach(function(f) { if (f.o) { B3.scene.remove(f.o); b3Dispose(f.o); } });
  b3Dispose(B3.scene);
  if (B3.cv) B3.cv.remove();
  B3 = null;
}
var B3_SX = .86, B3_SZ = 1.6;   /* ngôi sao kéo dài theo chiều dọc màn hình điện thoại */
function b3SlotPos(slot) { var a = (-90 + B3_ORDER.indexOf(slot) * 72) * Math.PI / 180; return b3V(B3_R * B3_SX * Math.cos(a), 0, B3_R * B3_SZ * Math.sin(a)); }
function b3PetAdd(p, drop) {
  var old = B3.pets[p.slot];
  if (old) { B3.scene.remove(old.g); b3Dispose(old.g); }
  var g;
  try { g = pet3dHolder(p); } catch (e) { g = new THREE.Group(); g.add(b3Spr(B3_COL[p.el], 1)); g.userData = {inner: g.children[0], h: 1}; }
  var pos = b3SlotPos(p.slot); g.position.copy(pos);
  /* quay mặt nửa về phía boss, nửa về phía người xem */
  var d = pos.clone().multiplyScalar(-1).normalize().add(b3V(0, 0, 1.25)); g.rotation.y = Math.atan2(d.x, d.z);
  var pad = b3Spr(B3_COL[p.el], 1.4, .35); pad.position.y = .05; g.add(pad);
  B3.scene.add(g);
  B3.pets[p.slot] = {g: g, p: p, h: g.userData.h, base: pos.clone(), yaw: g.rotation.y, anim: null, dead: false, hurtT: 0, ghost: 0};
  if (drop) {
    B3.pets[p.slot].anim = {k: 'drop', t0: b3Now(), dur: 700 / b3Sp()};
    b3Later(500, function() { b3Shock(pos, B3_COL[p.el], 1.2, 600); b3Burst(pos.clone().setY(.2), B3_COL[p.el], 14, 3, .2); });
  }
}
function b3PetTick(u, t) {
  var g = u.g, a = u.anim, p = a ? (t - a.t0) / a.dur : 1;
  if (a && p >= 1) { u.anim = null; a = null; }
  g.position.copy(u.base);
  g.rotation.set(0, u.yaw, 0);
  var inner = g.userData.inner;
  if (u.dead) { inner.rotation.z = Math.min(1.45, inner.rotation.z + .05); g.position.y = -.12; return; }
  g.position.y = Math.abs(Math.sin(t / 380 + u.base.x)) * .05;
  if (a) {
    var s = Math.sin(p * Math.PI);
    if (a.k === 'cast') { g.position.y += .45 * s; g.rotation.y += Math.PI * 2 * b3Ease(p); }
    else if (a.k === 'lunge') { var d = u.base.clone().multiplyScalar(-.35 * s); g.position.add(d); }
    else if (a.k === 'hurt') { g.position.x += Math.sin(p * 40) * .1 * (1 - p); g.position.y += .1 * s; inner.rotation.x = -.3 * s; }
    else if (a.k === 'hop') { g.position.y += .9 * s; g.rotation.y += Math.PI * 2 * p; }
    else if (a.k === 'drop') { g.position.y += 6 * Math.pow(1 - Math.min(1, p / .7), 2); }
    else if (a.k === 'flicker') { g.visible = Math.sin(p * 60) > -.2; }
  }
  if (!a || a.k !== 'hurt') inner.rotation.x = 0;
  if (!a || a.k !== 'flicker') g.visible = true;
}
function b3Frame() {
  if (!B3 || !B3.alive) return;
  B3.raf = requestAnimationFrame(b3Frame);
  if (!B3.host.isConnected) { b3Close(); return; }
  var t = b3Now();
  var renderer = getSharedRenderer(); if (!renderer) return;
  var dpr = Math.min(window.devicePixelRatio || 1, 1.6);
  var W = B3.host.clientWidth, H = B3.host.clientHeight, w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H * dpr));
  if (w !== B3.w || h !== B3.h) {
    B3.w = w; B3.h = h; B3.cv.width = w; B3.cv.height = h;
    var asp = w / h, cam = B3.cam; cam.aspect = asp;
    var tanH = Math.tan(cam.fov / 2 * Math.PI / 180);
    /* đủ rộng để thấy cả 5 cánh sao + đủ cao để thấy boss */
    var dist = Math.max(3.05 / (tanH * asp), 8.8);
    var el = 62 * Math.PI / 180;
    cam.position.set(0, Math.sin(el) * dist + 1, Math.cos(el) * dist + .3);
    cam.lookAt(0, .7, .55);
    cam.updateProjectionMatrix();
  }
  if (C3D.width < w || C3D.height < h) { C3D.width = Math.max(C3D.width, w); C3D.height = Math.max(C3D.height, h); renderer.setSize(C3D.width, C3D.height, false); }
  /* cập nhật */
  b3BossTick(B3.boss, t);
  for (var k in B3.pets) b3PetTick(B3.pets[k], t);
  B3.embers.forEach(function(e) { e.position.y += e.userData.v * .016; if (e.position.y > 5) e.position.y = 0; e.material.opacity = .8 * Math.sin(e.position.y / 5 * Math.PI); });
  B3.floorGl.material.opacity = .25 + .15 * Math.sin(t / 500) + B3.boss.phase * .1;
  B3.later = B3.later.filter(function(l) { if (t >= l.t) { try { l.fn(); } catch (e) {} return false; } return true; });
  B3.fx = B3.fx.filter(function(f) {
    var p = (t - f.t0) / f.dur;
    if (p >= 1) { try { if (f.end) f.end(f); } catch (e) {} if (f.o) { B3.scene.remove(f.o); b3Dispose(f.o); } return false; }
    try { f.upd && f.upd(Math.max(0, p), f); } catch (e) {}
    return true;
  });
  /* rung máy quay */
  var cam2 = B3.cam, sk = Math.max(0, B3.shakeT - t) / 450 * B3.shake, ox = 0, oy = 0;
  if (sk > 0) { ox = (Math.random() - .5) * .25 * sk; oy = (Math.random() - .5) * .25 * sk; cam2.position.x += ox; cam2.position.y += oy; }
  renderer.setViewport(0, 0, w, h); renderer.setScissor(0, 0, w, h); renderer.setScissorTest(true);
  renderer.clear();
  renderer.render(B3.scene, cam2);
  cam2.position.x -= ox; cam2.position.y -= oy;
  B3.ctx.clearRect(0, 0, w, h);
  B3.ctx.drawImage(C3D.canvas, 0, C3D.height - h, w, h, 0, 0, w, h);
  b3Labels(W, H);
}
/* tọa độ màn hình của 1 điểm 3D (px trong khung) */
function b3Screen(v) {
  var q = v.clone().project(B3.cam);
  return {x: (q.x + 1) / 2 * B3.host.clientWidth, y: (1 - q.y) / 2 * B3.host.clientHeight};
}
function b3Labels(W, H) {
  for (var k in B3.pets) {
    var u = B3.pets[k], lb = document.getElementById('bf-p-' + k); if (!lb) continue;
    var s = b3Screen(u.base.clone().setY(-.15));
    lb.style.transform = 'translate(' + Math.round(s.x) + 'px,' + Math.round(s.y) + 'px)';
  }
}
function b3Shake(power) { if (!B3) return; B3.shake = Math.max(power, B3.shakeT > b3Now() ? B3.shake : 0); B3.shakeT = b3Now() + 450; }

/* ---------- vị trí đơn vị ---------- */
function b3Center(id) {
  if (!B3) return b3V();
  if (id === 'boss') return b3V((Math.random() - .5) * .5, 1.7 + Math.random() * .5, .3);
  var u = B3.pets[id]; if (!u) return b3V();
  return u.base.clone().setY(u.h * .55);
}
function b3Top(id) {
  if (id === 'boss') return b3V(0, 3.4, 0);
  var u = B3 && B3.pets[id]; return u ? u.base.clone().setY(u.h + .25) : b3V();
}
function b3ScreenOf(id) { return B3 ? b3Screen(id === 'boss' ? b3V(0, 2.3, .3) : b3Top(id)) : null; }

/* ================================================================
   HIỆU ỨNG CHIÊU LINH THÚ (đánh vào boss / hỗ trợ đồng đội)
   ================================================================ */
function b3PetAnim(slot, k, dur) { var u = B3 && B3.pets[slot]; if (u && !u.dead) u.anim = {k: k, t0: b3Now(), dur: (dur || 500) / b3Sp()}; }
function b3Attack(slot) {
  if (!B3) return;
  var u = B3.pets[slot]; if (!u) return;
  b3PetAnim(slot, 'lunge', 380);
  var el = u.p.el, a = b3Center(slot), b = b3Center('boss');
  var orb = new THREE.Group(); orb.add(b3Spr(B3_COL[el], .55)); orb.add(b3Spr('#ffffff', .22));
  b3Fly(orb, a, b, 320, .3, B3_COL[el], .3);
}
/* hiệu ứng chính khi linh thú tung chiêu; trả về thời gian chờ (ms ở tốc độ 1) */
function b3Skill(slot, id, ult) {
  if (!B3) return 400;
  var u = B3.pets[slot]; if (!u) return 400;
  var kind = B3_SKFX[id] || 'chuong', el = u.p.el, C = B3_COL[el], a = b3Center(slot), boss = b3Center('boss'), bossG = b3V(0, 0, 0);
  var dur = B3_DUR[kind] || 600;
  var allies = Object.keys(B3.pets).map(function(k) { return B3.pets[k]; }).filter(function(x) { return !x.dead; });
  switch (kind) {
    case 'phong': { /* Trảm Phong: lưỡi gió xoáy */
      b3PetAnim(slot, 'lunge', 400);
      var cr = new THREE.Mesh(new THREE.TorusGeometry(.38, .06, 6, 24, Math.PI * 1.2), b3Basic('#e0f7fa', .95, true));
      var g = new THREE.Group(); g.add(cr); g.add(b3Spr('#b2ebf2', .8, .6));
      b3Fly(g, a, boss, dur * .8, .4, '#b2ebf2', .3, null, .5);
      break; }
    case 'long': { /* Cuồng Long Trảm: rồng vàng uốn lượn lao vào boss */
      b3PetAnim(slot, 'cast', 600);
      var pts = []; for (var i = 0; i <= 8; i++) { var v = a.clone().lerp(boss, i / 8); v.y += Math.sin(i / 8 * Math.PI) * 1.4; v.x += Math.sin(i * 1.3) * .5; pts.push(v); }
      var cv = new THREE.CatmullRomCurve3(pts);
      var body = new THREE.Mesh(new THREE.TubeGeometry(cv, 80, .13, 8), b3Mat('#ffca28', {emissive: b3C('#ff8f00'), emissiveIntensity: 1.4, metalness: .8, roughness: .3}));
      var dg = new THREE.Group(); dg.add(body);
      var hd = new THREE.Group(); dg.add(hd);
      b3Mesh(new THREE.ConeGeometry(.22, .55, 8), b3Mat('#ffd54f', {emissive: b3C('#ff6f00'), emissiveIntensity: 1.5}), [0, 0, 0], null, [0, 0, 0], hd);
      [-1, 1].forEach(function(s) { b3Mesh(new THREE.ConeGeometry(.04, .35, 5), b3Mat('#fff8e1'), [s * .12, -.15, -.1], null, [-.8, 0, s * .4], hd); });
      hd.add(b3Spr('#ffab00', 1.1, .8));
      var n = body.geometry.index.count;
      b3Fx(dg, dur, function(p) {
        var q = Math.min(1, p / .75);
        body.geometry.setDrawRange(Math.floor(n * Math.max(0, q - .45) / 6) * 6, Math.floor(n * Math.min(.45, q) / 6) * 6);
        var hp = cv.getPoint(q), tg = cv.getTangent(q); hd.position.copy(hp); hd.quaternion.setFromUnitVectors(b3V(0, 1, 0), tg);
        if (p > .75) dg.scale.setScalar(1 + (p - .75) * 2);
        body.material.opacity = 1;
      });
      b3Later(dur * .72, function() { b3Slashes(boss, '#ffe082', 3); });
      break; }
    case 'thienkiem': { /* Thiên Kiếm: sét giáng + kiếm khổng lồ từ trời cắm xuống */
      b3PetAnim(slot, 'cast', 700);
      var sky = b3V(bossG.x, 9, bossG.z + .3);
      b3Later(120, function() { b3Bolt(sky, b3V(0, 1.6, .4), '#fff59d', .05, 420); b3Flash('#fffde7', .45); if (typeof SFX !== 'undefined') try { SFX.play('thunder'); } catch (e) {} });
      var sw = b3Sword('#eceff1', 2.6, '#fff59d'); sw.rotation.z = Math.PI;
      b3Fx(sw, dur, function(p) { var q = Math.min(1, p / .55); sw.position.set(0, 7 - 5.2 * b3Ease(q) + 2.6, .5); sw.children.forEach(function(c) { if (c.material) c.material.opacity = p > .85 ? (1 - p) * 6 : 1; }); });
      b3Later(dur * .55, function() { b3Shock(bossG, '#fff59d', 2.2, 700); b3Burst(b3V(0, .6, .5), '#fff59d', 22, 5, .26); b3Bolt(b3V(0, 6, .5), b3V(.3, 0, .4), '#ffffff', .04, 300); });
      break; }
    case 'vankiem': { /* Vạn Kiếm Quy Tông: 12 thanh kiếm hiện sau lưng rồi phóng vào boss */
      b3PetAnim(slot, 'cast', 900);
      for (var k = 0; k < 12; k++) (function(k) {
        var sw = b3Sword('#cfd8dc', .9, C);
        var ring = a.clone().add(b3V(Math.cos(k / 12 * Math.PI * 2) * 1.1, 1.4 + Math.sin(k / 12 * Math.PI * 2) * .6, -.3));
        var tgt = boss.clone().add(b3V((Math.random() - .5) * 1.2, (Math.random() - .5) * 1.2, (Math.random() - .5) * .6));
        sw.position.copy(a);
        b3Fx(sw, dur, function(p) {
          var q1 = Math.min(1, p / .35), q2 = Math.max(0, Math.min(1, (p - .35 - k * .02) / .4));
          var v = q2 > 0 ? ring.clone().lerp(tgt, b3Ease(q2)) : a.clone().lerp(ring, b3Ease(q1));
          var d = q2 > 0 ? tgt.clone().sub(ring).normalize() : b3V(0, 1, 0);
          sw.quaternion.setFromUnitVectors(b3V(0, 1, 0), d); sw.position.copy(v);
          sw.visible = q2 < 1;
        }, function() { b3Burst(tgt, C, 4, 2.5, .18); });
      })(k);
      break; }
    case 'chuong': default: { /* chưởng: bàn tay năng lượng */
      b3PetAnim(slot, 'lunge', 400);
      var palm = new THREE.Group(); palm.add(b3Spr(C, .9)); palm.add(b3Spr('#ffffff', .35));
      b3Fly(palm, a, boss, dur * .8, .2, C, .45);
      break; }
    case 'thuykiem': { /* Thủy Kiếm: kiếm nước phóng thẳng */
      b3PetAnim(slot, 'lunge', 400);
      var ws = b3Sword('#81d4fa', 1.1, '#40c4ff'); ws.userData.aim = true;
      b3Fly(ws, a, boss, dur * .8, .15, '#4fc3f7', .32);
      break; }
    case 'hoacau': { /* Hỏa Cầu: quả cầu lửa lớn, đuôi lửa */
      b3PetAnim(slot, 'lunge', 400);
      var fb = new THREE.Group(); fb.add(b3Spr('#ff6d00', 1.1)); fb.add(b3Spr('#ffd54f', .5)); fb.add(b3Spr('#ffffff', .2));
      b3Fly(fb, a, boss, dur * .85, 1.1, '#ff7043', .55);
      break; }
    case 'trieu': { /* Bão Thủy Triều: bức tường sóng cuộn về phía boss */
      b3PetAnim(slot, 'cast', 600);
      var wave = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.5, 32, 1, true, -.7, 1.4), b3Basic('#29b6f6', .7, false));
      var crest = new THREE.Mesh(new THREE.TorusGeometry(1.6, .12, 6, 30, 1.4), b3Basic('#e1f5fe', .9, true));
      crest.rotation.set(Math.PI / 2, 0, -.7 + Math.PI / 2 - 1.4 / 2 + .7); crest.position.y = .75;
      var wg = new THREE.Group(); wg.add(wave); wg.add(crest);
      var dir = boss.clone().setY(0).sub(a.clone().setY(0)).normalize();
      wg.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI;
      b3Fx(wg, dur, function(p) {
        var v = a.clone().setY(0).lerp(bossG, b3Ease(Math.min(1, p / .8)));
        wg.position.set(v.x - dir.x * 1.4, .75 * Math.sin(Math.min(1, p * 2) * Math.PI / 2), v.z - dir.z * 1.4);
        wave.material.opacity = .7 * (p > .8 ? (1 - p) * 5 : 1); crest.material.opacity = wave.material.opacity;
        if (Math.random() < .5) b3Burst(wg.position.clone().add(dir.clone().multiplyScalar(1.6)).setY(1.2), '#b3e5fc', 1, 1.5, .2, 4, 400);
      });
      b3Later(dur * .78, function() { b3Shock(bossG, '#4fc3f7', 2, 600); b3Burst(b3V(0, 1, .4), '#81d4fa', 18, 4, .25); });
      break; }
    case 'huyenvu': { /* Huyền Vũ Phép: rùa thần hiện lên, khối nước khổng lồ rơi xuống boss */
      b3PetAnim(slot, 'cast', 800);
      var sh = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), b3Mat('#0277bd', {emissive: b3C('#00b0ff'), emissiveIntensity: .8, transparent: true, opacity: .85, wireframe: false}));
      var hex = new THREE.Mesh(new THREE.SphereGeometry(1.02, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2), b3Basic('#b3e5fc', .8, true)); hex.material.wireframe = true;
      var tg2 = new THREE.Group(); tg2.add(sh); tg2.add(hex); tg2.add(b3Spr('#40c4ff', 3, .5));
      var top = a.clone().add(b3V(0, 2.2, 0));
      b3Fx(tg2, dur, function(p) {
        var v;
        if (p < .35) { v = top; tg2.scale.setScalar(b3Ease(p / .35) * .9); }
        else { var q = b3Ease(Math.min(1, (p - .35) / .45)); v = b3Arc(top, b3V(0, 1.4, .2), q, 2.2); tg2.scale.setScalar(.9 + q * .5); }
        tg2.position.copy(v); tg2.rotation.y += .05;
        sh.material.opacity = .85 * (p > .82 ? (1 - p) * 5.5 : 1); hex.material.opacity = sh.material.opacity;
      });
      b3Later(dur * .8, function() { b3Shock(bossG, '#40c4ff', 2.6, 800); b3Burst(b3V(0, 1.2, .3), '#4fc3f7', 30, 5.5, .3); });
      break; }
    case 'phuong': { /* Phượng Hoàng Hỏa: chim lửa vỗ cánh bay vòng rồi lao vào boss */
      b3PetAnim(slot, 'cast', 800);
      var bird = new THREE.Group(), wings = [];
      bird.add(b3Spr('#ff6d00', 1.3)); bird.add(b3Spr('#ffea00', .6));
      [-1, 1].forEach(function(s) {
        var shp = new THREE.Shape(); shp.moveTo(0, 0); shp.quadraticCurveTo(s * .7, .55, s * 1.25, .15); shp.quadraticCurveTo(s * .7, .05, 0, -.18);
        var w = new THREE.Mesh(new THREE.ShapeGeometry(shp), b3Basic('#ff9100', .9, true)); bird.add(w); wings.push(w);
      });
      var tail = new THREE.Mesh(new THREE.ConeGeometry(.25, 1, 6, 1, true), b3Basic('#ffca28', .8, true)); tail.position.y = -.6; tail.rotation.x = Math.PI; bird.add(tail);
      var p0 = a.clone().add(b3V(0, 2.4, 0)), p1 = b3V(0, 4.2, -1);
      var prev = a.clone();
      b3Fx(bird, dur, function(p, f) {
        var v = p < .4 ? b3Arc(a, p0, p / .4, .5) : p < .62 ? p0.clone().lerp(p1, (p - .4) / .22) : p1.clone().lerp(boss, b3Ease((p - .62) / .38));
        bird.position.copy(v);
        var d = v.clone().sub(prev); if (d.lengthSq() > 1e-6) bird.quaternion.setFromUnitVectors(b3V(0, 1, 0), d.normalize()); prev.copy(v);
        var fl = Math.sin(p * 40) * .7; wings[0].rotation.y = fl; wings[1].rotation.y = -fl;
        if (Math.random() < .7) { var s = b3Spr(Math.random() < .5 ? '#ff6d00' : '#ffd54f', .5, .9); s.position.copy(v); b3Fx(s, 500, function(q) { s.material.opacity = .9 * (1 - q); s.position.y -= .01; }); }
      });
      b3Later(dur * .97, function() { b3Shock(bossG, '#ff6d00', 2.6, 800); b3Burst(b3V(0, 1.4, .3), '#ff9100', 34, 6, .32); b3Pillar(bossG, '#ff6d00', 5, .9, 700); });
      break; }
    case 're': { /* Rễ Trói: rễ cây trồi lên quấn lấy boss */
      b3PetAnim(slot, 'cast', 500);
      for (var r = 0; r < 7; r++) (function(r) {
        var an = r / 7 * Math.PI * 2, base = b3V(Math.cos(an) * 1.1, 0, Math.sin(an) * 1.1);
        var c2 = new THREE.CatmullRomCurve3([base, base.clone().multiplyScalar(.9).setY(.9), base.clone().multiplyScalar(.35).setY(1.6), b3V(Math.cos(an + 1.5) * .45, 2.2, Math.sin(an + 1.5) * .45)]);
        var root = new THREE.Mesh(new THREE.TubeGeometry(c2, 30, .07, 6), b3Mat('#6d4c41', {emissive: b3C('#33691e'), emissiveIntensity: .6}));
        var n2 = root.geometry.index.count;
        b3Fx(root, dur + 200, function(p) { root.geometry.setDrawRange(0, Math.floor(n2 * Math.min(1, p / .5) / 6) * 6); root.material.opacity = 1; root.visible = p < .95; });
        b3Burst(base.clone().setY(.1), '#8d6e63', 3, 1.5, .15);
      })(r);
      b3Shock(bossG, '#76ff03', 1.6, 700);
      break; }
    case 'hoagiai': { /* Hóa Giải: vòng nước tinh lọc bao quanh boss */
      b3PetAnim(slot, 'cast', 500);
      b3Beam(a, boss, '#80deea', .05, 400);
      for (var h2 = 0; h2 < 3; h2++) b3Later(150 + h2 * 140, function() { b3Shock(b3V(0, 0, 0), '#80deea', 1.8, 600, 1.2); });
      b3Later(300, function() { b3Burst(b3V(0, 2, .3), '#e0f7fa', 14, 3, .2, 2); });
      break; }
    case 'aoanh': { /* Ảo Ảnh: phân thân chập chờn */
      b3PetAnim(slot, 'flicker', dur);
      for (var c3 = 0; c3 < 4; c3++) { var gs = b3Spr(C, 1.2, .5); var off = b3V(Math.cos(c3 * 1.6) * .7, .6, Math.sin(c3 * 1.6) * .5); gs.position.copy(u.base.clone().add(off)); (function(gs) { b3Fx(gs, dur, function(p) { gs.material.opacity = .5 * Math.sin(p * Math.PI) * (Math.random() > .3 ? 1 : .2); }); })(gs); }
      break; }
    case 'hutmau': { /* Hấp Huyết: dải máu hút từ boss về linh thú */
      b3PetAnim(slot, 'lunge', 400);
      var fang = new THREE.Group(); fang.add(b3Spr('#d50000', .7)); fang.add(b3Spr('#ff8a80', .25));
      b3Fly(fang, a, boss, 300, .2, '#ff1744', .3);
      b3Later(320, function() { b3Beam(b3Center('boss'), b3Center(slot), '#ff1744', .06, 600, 8); });
      break; }
    case 'la': { /* Lá Trời: lá xanh xoáy quanh đồng đội yếu nhất (hiệu ứng hồi máu hiện ở sự kiện heal) */
      b3PetAnim(slot, 'cast', 500);
      b3Leaves(a, '#76ff03', 10, dur);
      break; }
    case 'hoisinh': { /* Hồi Sinh Thảo: vòng sinh lực lan khắp ngôi sao */
      b3PetAnim(slot, 'cast', 600);
      b3Shock(u.base, '#69f0ae', 3.5, 900);
      allies.forEach(function(x) { b3Later(200, function() { b3Shock(x.base, '#69f0ae', .9, 700); }); });
      break; }
    case 'cay': { /* Cây Sự Sống: cây thần mọc giữa trận, tỏa sáng hồi máu cả đội */
      b3PetAnim(slot, 'cast', 800);
      var tree = new THREE.Group(), tpos = u.base.clone().multiplyScalar(.55);
      var trunk = b3Mesh(new THREE.CylinderGeometry(.12, .22, 1.6, 8), b3Mat('#6d4c41', {emissive: b3C('#3e2723'), emissiveIntensity: .3}), [0, .8, 0], null, null, tree);
      var crown = new THREE.Group(); crown.position.y = 1.8; tree.add(crown);
      [[0, 0, 0, .75], [.45, -.2, .1, .5], [-.45, -.15, -.1, .5], [0, .35, -.1, .5]].forEach(function(q) { b3Mesh(new THREE.IcosahedronGeometry(q[3], 1), b3Mat('#66bb6a', {emissive: b3C('#76ff03'), emissiveIntensity: .7, roughness: .6, flatShading: true}), [q[0], q[1], q[2]], null, null, crown); });
      crown.add(b3Spr('#ffd54f', 3.2, .5));
      tree.position.copy(tpos);
      b3Fx(tree, dur + 400, function(p) { var g2 = b3Ease(Math.min(1, p / .4)); tree.scale.set(g2, g2, g2); crown.rotation.y += .02; if (p > .85) tree.scale.setScalar((1 - p) / .15); });
      b3Later(dur * .4, function() { allies.forEach(function(x) { b3Pillar(x.base, '#ffd54f', 3, .45, 900); b3Leaves(x.base.clone().setY(.4), '#b9f6ca', 6, 900); }); });
      break; }
    case 'giap': { /* Địa Giáp: khiên lục giác bằng đá */
      b3PetAnim(slot, 'cast', 400);
      b3Shield(u, '#a1887f', dur + 500);
      break; }
    case 'phandon': { /* Phản Đòn: gai đá mọc quanh mình */
      b3PetAnim(slot, 'cast', 400);
      for (var sp = 0; sp < 8; sp++) (function(sp) {
        var an = sp / 8 * Math.PI * 2, spike = b3Mesh(new THREE.ConeGeometry(.12, .6, 5), b3Mat('#8d6e63', {flatShading: true, roughness: .9}));
        spike.position.set(u.base.x + Math.cos(an) * .6, 0, u.base.z + Math.sin(an) * .6); spike.rotation.set(Math.sin(an) * .5, 0, -Math.cos(an) * .5);
        b3Fx(spike, dur + 400, function(p) { spike.scale.y = b3Ease(Math.min(1, p / .3)) * (p > .8 ? (1 - p) * 5 : 1); spike.position.y = .3 * spike.scale.y; });
      })(sp);
      break; }
    case 'thanh': { /* Thổ Thành: tường thành đất trồi lên che cả đội */
      b3PetAnim(slot, 'cast', 500);
      allies.forEach(function(x) {
        var d2 = x.base.clone().multiplyScalar(-1).normalize();
        var wall = b3Mesh(new THREE.BoxGeometry(1, .9, .18), b3Mat('#795548', {roughness: .95, flatShading: true}));
        wall.position.copy(x.base.clone().add(d2.clone().multiplyScalar(.6))); wall.rotation.y = Math.atan2(d2.x, d2.z);
        b3Fx(wall, dur + 500, function(p) { var hh = b3Ease(Math.min(1, p / .35)) * (p > .85 ? (1 - p) / .15 : 1); wall.scale.y = Math.max(.01, hh); wall.position.y = .45 * hh; });
        b3Burst(wall.position.clone().setY(.1), '#a1887f', 5, 1.8, .16);
      });
      b3Shake(.6);
      break; }
    case 'kylan': { /* Kỳ Lân Bảo Hộ: cột sáng vàng giáng xuống từng đồng đội + khiên vàng */
      b3PetAnim(slot, 'cast', 900);
      var horn = new THREE.Group(); horn.add(b3Spr('#fff59d', 2.4, .8));
      b3Mesh(new THREE.ConeGeometry(.18, 1.1, 10), b3Mat('#fff8e1', {emissive: b3C('#ffd54f'), emissiveIntensity: 1.6}), [0, 0, 0], null, null, horn);
      horn.position.set(0, 4.3, -.5);
      b3Fx(horn, dur, function(p) { horn.rotation.y += .1; horn.scale.setScalar(Math.sin(p * Math.PI) * 1.2); });
      allies.forEach(function(x, i) { b3Later(250 + i * 90, function() { b3Pillar(x.base, '#ffd54f', 6, .5, 900); b3Shield(x, '#ffd54f', 1100); }); });
      break; }
  }
  if (ult) { b3Shake(.8); b3Pillar(u.base, C, 4.5, .55, dur); }
  return dur;
}
function b3Leaves(pos, color, n, dur) {
  var g = new THREE.Group(), lv = [];
  for (var i = 0; i < n; i++) {
    var m = new THREE.Mesh(new THREE.CircleGeometry(.09, 5), b3Basic(color, .95, true)); m.scale.set(1, .5, 1); g.add(m); lv.push({m: m, a: Math.random() * 6.28, r: .35 + Math.random() * .35, s: 4 + Math.random() * 3});
  }
  g.position.copy(pos);
  b3Fx(g, dur, function(p) { lv.forEach(function(l, i) { var an = l.a + p * l.s; l.m.position.set(Math.cos(an) * l.r, p * 1.6 + i * .04, Math.sin(an) * l.r); l.m.rotation.set(an, an * 2, 0); l.m.material.opacity = Math.sin(p * Math.PI); }); });
}
function b3Shield(u, color, dur) {
  var sh = new THREE.Mesh(new THREE.IcosahedronGeometry(.75, 1), b3Basic(color, .5, true)); sh.material.wireframe = true;
  var fill = new THREE.Mesh(new THREE.SphereGeometry(.73, 16, 12), b3Basic(color, .15, true));
  var g = new THREE.Group(); g.add(sh); g.add(fill); g.position.copy(u.base).setY(u.h * .5);
  b3Fx(g, dur, function(p) { g.scale.setScalar(b3Ease(Math.min(1, p / .25))); g.rotation.y += .02; sh.material.opacity = .55 * (p > .8 ? (1 - p) * 5 : 1); fill.material.opacity = sh.material.opacity * .3; });
}
function b3Slashes(pos, color, n) {
  for (var i = 0; i < n; i++) (function(i) {
    b3Later(i * 90, function() {
      var arc = new THREE.Mesh(new THREE.TorusGeometry(.75, .045, 4, 30, Math.PI * .9), b3Basic(color, 1, true));
      arc.position.copy(pos); arc.lookAt(B3.cam.position); arc.rotateZ(i * 1.1 + Math.random());
      b3Fx(arc, 320, function(p) { arc.scale.setScalar(.6 + p * .8); arc.material.opacity = 1 - p; });
    });
  })(i);
}
function b3Flash(color, op) { if (typeof bfFlash === 'function') bfFlash(color, op); }

/* trúng đòn */
function b3Impact(id, color, big) {
  if (!B3) return;
  var c = b3Center(id);
  b3Burst(c, color, big ? 20 : 9, big ? 5 : 3, big ? .3 : .2);
  var f = b3Spr(color, big ? 2.4 : 1.3, 1); f.position.copy(c);
  b3Fx(f, 260, function(p) { f.material.opacity = 1 - p; f.scale.setScalar((big ? 2.4 : 1.3) * (1 + p)); });
  if (id === 'boss') { B3.boss.hurtT = b3Now() + 260; if (big) b3Shock(b3V(0, 0, 0), color, 1.6, 500); }
  else b3PetAnim(id, 'hurt', 380);
}
function b3Heal(id) {
  if (!B3) return; var u = B3.pets[id]; if (!u) return;
  var g = new THREE.Group(), ps = [];
  for (var i = 0; i < 9; i++) { var s = b3Spr(i % 2 ? '#69f0ae' : '#ccff90', .22); s.position.set((Math.random() - .5) * .8, Math.random() * .3, (Math.random() - .5) * .8); g.add(s); ps.push(s); }
  g.position.copy(u.base);
  b3Fx(g, 900, function(p) { ps.forEach(function(s, i) { s.position.y += .025 + i * .002; s.material.opacity = Math.sin(p * Math.PI); }); });
  b3Shock(u.base, '#69f0ae', .7, 600);
}
function b3BuffBeam(fromId, toId, color) {
  if (!B3 || fromId === toId || !B3.pets[fromId] || !B3.pets[toId]) return;
  b3Beam(b3Center(fromId), b3Center(toId), color, .03, 500, 3);
  b3Shock(B3.pets[toId].base, color, .7, 500);
}
function b3Ko(slot) { var u = B3 && B3.pets[slot]; if (!u) return; u.dead = true; b3Burst(u.base.clone().setY(.5), '#9e9e9e', 12, 2.5, .2); u.g.traverse(function(x) { if (x.material) { x.material.transparent = true; x.material.opacity = .4; } }); }
function b3Out(slot) { var u = B3 && B3.pets[slot]; if (u) u.g.visible = false; }
function b3Miss(id) { if (id !== 'boss') b3PetAnim(id, 'hop', 500); }

/* ================================================================
   CHIÊU BOSS
   ================================================================ */
function b3BossMove(key, targets) {
  if (!B3) return;
  var bo = B3.boss, C = bo.P.aura, dur = {breath: 900, combo: 900, slam: 1100, crush: 800}[key] || 800;
  bo.anim = {k: key, t0: b3Now(), dur: dur / b3Sp()};
  if (key === 'breath') {
    /* 3 luồng lửa từ 3 miệng quét về các linh thú */
    var alive = Object.keys(B3.pets).filter(function(k) { return !B3.pets[k].dead; });
    b3Fx(null, dur, function(p) {
      if (p < .2 || p > .85) return;
      bo.heads.forEach(function(h, hi) {
        var from = h.mouth.getWorldPosition(b3V());
        alive.forEach(function(k, j) {
          if ((j + hi) % 3 && alive.length > 2) return;
          var to = b3Center(k), s = b3Spr(Math.random() < .5 ? C : '#ffd54f', .45, .9);
          var q0 = Math.random() * .3; s.position.copy(from);
          b3Fx(s, 420, function(q) { s.position.copy(b3Arc(from, to, Math.min(1, q0 + q), .3)); s.scale.setScalar(.35 + q * .7); s.material.opacity = .9 * (1 - q * .6); });
        });
      });
    });
  } else if (key === 'slam') {
    b3Later(dur * .55, function() {
      b3Shock(b3V(0, 0, 0), C, 4.2, 900); b3Shock(b3V(0, 0, 0), '#ffffff', 2.6, 600);
      b3Burst(b3V(0, .2, 0), '#8d6e63', 30, 5, .25, 9, 900);
      b3Shake(2.2); b3Flash('#ff1744', .35);
      for (var k = 0; k < 10; k++) { var an = k / 10 * Math.PI * 2, rk = b3Mesh(new THREE.ConeGeometry(.15, .7, 4), b3Mat('#5d4037', {flatShading: true})); rk.position.set(Math.cos(an) * 1.6, 0, Math.sin(an) * 1.6); (function(rk) { b3Fx(rk, 700, function(p) { rk.scale.y = Math.sin(p * Math.PI); rk.position.y = .3 * rk.scale.y; }); })(rk); }
    });
  } else if (key === 'crush') {
    var tg = targets && targets[0];
    if (tg && B3.pets[tg]) bo.anim.dir = B3.pets[tg].base.clone().setY(0).normalize();
  } else if (key === 'combo') {
    b3Shake(.4);
  }
  return dur;
}
function b3BossHit(slot, kind, big) {
  if (!B3) return;
  var bo = B3.boss, C = bo.P.aura;
  if (kind === 'combo') { b3Slashes(b3Center(slot), '#ff5252', 1); b3Impact(slot, '#ff5252', false); }
  else if (kind === 'breath') { b3Impact(slot, C, false); b3Burst(b3Center(slot), '#ffd54f', 6, 2, .25, -1); }
  else if (kind === 'crush') { b3Impact(slot, '#ff1744', true); b3Shock(B3.pets[slot] ? B3.pets[slot].base : b3V(), '#ff1744', 1.2, 500); b3Shake(1.4); }
  else b3Impact(slot, C, big);
}
function b3Phase(n) { if (!B3) return; B3.boss.phase = n; B3.boss.light.intensity = 2.2 + n * 1.5; B3.boss.light.color.set(n >= 2 ? '#ff1744' : B3.boss.P.aura); b3Shake(1.6); b3Pillar(b3V(0, 0, 0), n >= 2 ? '#ff1744' : '#ff6d00', 7, 1.3, 1300); b3Shock(b3V(0, 0, 0), '#ff1744', 4.5, 1000); }
function b3BossDie() {
  if (!B3) return;
  var bo = B3.boss; bo.anim = {k: 'die', t0: b3Now(), dur: 1800 / b3Sp()};
  for (var k = 0; k < 5; k++) b3Later(k * 260, function() { b3Burst(b3V((Math.random() - .5) * 1.5, 1 + Math.random() * 2, .3), Math.random() < .5 ? bo.P.aura : '#ffffff', 22, 6, .32); b3Shake(1.5); });
  b3Later(1300, function() { b3Shock(b3V(0, 0, 0), '#ffffff', 5, 1000); b3Pillar(b3V(0, 0, 0), '#ffffff', 9, 1.6, 1200); });
}

/* ★ Ảnh tĩnh của boss 3D (dùng cho băng rôn, bí cảnh, màn xuất hiện) */
var B3PIC = {};
function bossPic(kind, el) {
  if (!kind || typeof bossModel !== 'function' || !b3Ok()) return '';
  var key = kind + '|' + el; if (B3PIC[key]) return B3PIC[key];
  var url = '';
  try {
    var r = getSharedRenderer(), W = 256;
    if (C3D.width < W || C3D.height < W) { C3D.width = Math.max(C3D.width, W); C3D.height = Math.max(C3D.height, W); r.setSize(C3D.width, C3D.height, false); }
    var sc = new THREE.Scene(); sc.environment = C3D.env;
    sc.add(new THREE.HemisphereLight(0xffeedd, 0x301020, .8));
    var l = new THREE.DirectionalLight(0xffffff, 2); l.position.set(-3, 8, 6); sc.add(l);
    var b = b3Boss(el, kind); sc.add(b.root); b.aura.material.opacity = .35;
    var cam = new THREE.PerspectiveCamera(38, 1, .1, 50); cam.position.set(0, 3.2, 9.4); cam.lookAt(0, 2.05, 0);
    r.setViewport(0, 0, W, W); r.setScissor(0, 0, W, W); r.setScissorTest(true); r.clear(); r.render(sc, cam);
    var c = document.createElement('canvas'); c.width = c.height = W;
    c.getContext('2d').drawImage(C3D.canvas, 0, C3D.height - W, W, W, 0, 0, W, W);
    url = c.toDataURL('image/webp', .85); if (url.indexOf('data:image/webp') !== 0) url = c.toDataURL('image/png');
    b3Dispose(sc);
  } catch (e) { url = ''; }
  return (B3PIC[key] = url);
}
/* trả về HTML: ảnh 3D nếu có, không thì hình vẽ SVG cũ */
function bossArt(b, size, awake) {
  var u = b && b.kind ? bossPic(b.kind, b.el) : '';
  return u ? '<img class="boss-pic' + (awake ? ' awake' : '') + '" src="' + u + '" width="' + size + '" height="' + size + '" alt="">' : bossSvg(b.el, size, awake);
}
