/* ================================================================
   bossmodels.js — ★ 27 Yêu thú siêu cấp 3D (theo bộ mẫu của chủ game)
   Phong cách: thân đen khối góc cạnh, vết nứt + vạch ngực phát sáng.
   Màu phát sáng theo HỆ của boss (Kim vàng, Mộc lục, Thủy lam,
   Hỏa cam đỏ, Thổ vàng đất). Mỗi mẫu là 1 hàm dựng từ bộ khối dùng chung.
   ================================================================ */
var BOSS_KINDS = [null, 'Tam Đầu Lục Tý', 'Ngũ Đầu Thập Tý', 'Cửu Đầu Xà Vương', 'Thiên Nhãn Ma', 'Vạn Khẩu Quỷ', 'Cự Nhãn Titan',
  'Xà Thân Nhân Thủ', 'Trùng Thân Ma', 'Lục Dực Ma', 'Song Thân Quỷ', 'Phi Đầu Ma', 'Cự Tí Ma', 'Hung Diện Quỷ', 'Vạn Giác Ma',
  'Cốt Lung Quỷ', 'Nhục Cầu Ma', 'Chu Nhân Ma', 'Sa Đầu Quỷ', 'Hạt Vĩ Ma', 'Trường Tí Quỷ', 'Tam Thân Nhất Đầu', 'Tứ Diện Ma',
  'Diệm Thân Ma', 'Nham Ma Vương', 'Quỷ Thụ Ma', 'Cự Trùng Vương', 'Chương Ngư Ma'];
var BOSS_GLOW = {KIM: '#ffc93c', MOC: '#5cff6a', THUY: '#2eb4ff', HOA: '#ff5a1f', THO: '#f0a040'};
var BOSS_EL_NAME = {KIM: 'Kim', MOC: 'Mộc', THUY: 'Thủy', HOA: 'Hỏa', THO: 'Thổ'};
function bossKindName(kind, el) { return (BOSS_KINDS[kind] || BOSS_KINDS[1]) + ' · ' + (BOSS_EL_NAME[el] || ''); }

var BM_GEO = null, BM_TEX = {};
function bmGeo() {
  if (BM_GEO) return BM_GEO;
  var g = {ico1: new THREE.IcosahedronGeometry(1, 1), ico0: new THREE.IcosahedronGeometry(1, 0), box: new THREE.BoxGeometry(1, 1, 1),
           cone: new THREE.ConeGeometry(1, 1, 6), cyl: new THREE.CylinderGeometry(1, 1, 1, 7), sph: new THREE.SphereGeometry(1, 16, 12)};
  for (var k in g) g[k].userData.shared = true;
  return (BM_GEO = g);
}
/* kết cấu vết nứt phát sáng (dùng làm emissiveMap) */
function bmCrack(col) {
  if (BM_TEX[col]) return BM_TEX[col];
  var c = document.createElement('canvas'); c.width = c.height = 512;
  var g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = col; g.shadowColor = col; g.shadowBlur = 8; g.lineCap = 'round';
  var seed = 7; function r() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i < 22; i++) {
    var x = r() * 512, y = r() * 512, a = r() * 6.28; g.lineWidth = 1.5 + r() * 2.5; g.beginPath(); g.moveTo(x, y);
    for (var k = 0; k < 7; k++) { a += (r() - .5) * 1.4; x += Math.cos(a) * (10 + r() * 22); y += Math.sin(a) * (10 + r() * 22); g.lineTo(x, y);
      if (r() < .25) { g.moveTo(x, y); g.lineTo(x + Math.cos(a + 1.2) * 14, y + Math.sin(a + 1.2) * 14); g.moveTo(x, y); } }
    g.stroke();
  }
  var t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData.keep = true;
  return (BM_TEX[col] = t);
}

/* ---------- bộ khối dựng boss ---------- */
function bmKit(el) {
  var G = BOSS_GLOW[el] || BOSS_GLOW.HOA, GEO = bmGeo();
  var M = {
    skin: new THREE.MeshStandardMaterial({color: 0x1a1a1f, roughness: .5, metalness: .2, flatShading: true, emissive: 0xffffff, emissiveMap: bmCrack(G), emissiveIntensity: 1.2}),
    dark: new THREE.MeshStandardMaterial({color: 0x111114, roughness: .45, metalness: .3, flatShading: true}),
    glow: new THREE.MeshStandardMaterial({color: new THREE.Color(G), emissive: new THREE.Color(G), emissiveIntensity: 3}),
    eye: new THREE.MeshStandardMaterial({color: 0xfff3e0, emissive: new THREE.Color(G), emissiveIntensity: 3.2}),
    pupil: new THREE.MeshStandardMaterial({color: 0x050505, roughness: .3}),
    tooth: new THREE.MeshStandardMaterial({color: 0xf3e6d6, roughness: .4, emissive: new THREE.Color(G), emissiveIntensity: .35}),
    fire: new THREE.MeshBasicMaterial({color: new THREE.Color(G), transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false})
  };
  M.wing = new THREE.MeshStandardMaterial({color: 0x141418, roughness: .7, side: THREE.DoubleSide, flatShading: true});
  var root = new THREE.Group();
  var K = {el: el, G: G, M: M, root: root, heads: [], limbs: [], spins: [], flames: [], core: [0, 1.5, .6]};
  function put(m, p, s, par, rot) {
    if (p) m.position.set(p[0], p[1], p[2]);
    if (s != null) { if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]); }
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    (par || root).add(m); return m;
  }
  K.blob = function(p, s, par, mat, rot, low) { return put(new THREE.Mesh(low ? GEO.ico0 : GEO.ico1, mat || M.skin), p, s, par, rot); };
  K.ball = function(p, s, par, mat) { return put(new THREE.Mesh(GEO.sph, mat || M.skin), p, s, par); };
  K.box = function(p, s, par, mat, rot) { return put(new THREE.Mesh(GEO.box, mat || M.skin), p, s, par, rot); };
  K.cone = function(p, r, h, par, mat, rot) { return put(new THREE.Mesh(GEO.cone, mat || M.dark), p, [r, h, r], par, rot); };
  /* thanh trụ nối điểm a→b */
  K.stick = function(a, b, r, par, mat) {
    var A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]), d = B.clone().sub(A), L = d.length();
    var m = new THREE.Mesh(GEO.cyl, mat || M.skin); m.scale.set(r, L, r); m.position.copy(A).addScaledVector(d, .5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); (par || root).add(m); return m;
  };
  /* gai nhọn từ a chĩa về hướng b */
  K.spike = function(a, b, r, par, mat) {
    var A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]), d = B.clone().sub(A), L = d.length();
    var m = new THREE.Mesh(GEO.cone, mat || M.dark); m.scale.set(r, L, r); m.position.copy(A).addScaledVector(d, .5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); (par || root).add(m); return m;
  };
  /* vạch ngực phát sáng */
  K.ribs = function(p, w, n, gap, par, tilt) {
    var g = put(new THREE.Group(), p, null, par, [tilt || 0, 0, 0]);
    for (var i = 0; i < n; i++) put(new THREE.Mesh(GEO.box, M.glow), [0, -i * gap, 0], [w * (1 - Math.abs(i - (n - 1) / 2) * .06), gap * .22, .04], g);
    return g;
  };
  K.eye = function(p, r, par, big) {
    var e = put(new THREE.Mesh(GEO.sph, M.eye), p, [r, r * (big ? 1 : .7), r * .6], par);
    if (big) put(new THREE.Mesh(GEO.sph, M.pupil), [p[0], p[1], p[2] + r * .45], [r * .35, r * .35, r * .25], par);
    var s = new THREE.Sprite(new THREE.SpriteMaterial({map: typeof b3Glow === 'function' ? b3Glow() : null, color: new THREE.Color(G), transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false}));
    s.scale.setScalar(r * 4); s.position.set(p[0], p[1], p[2] + r * .3); (par || root).add(s);
    return e;
  };
  /* đầu: o.eyes (1/2/3), o.horns ('spikes','horns','side','crown','none'), o.teeth, o.shape ('round','gem','skull') */
  K.head = function(p, s, o, par) {
    o = o || {};
    var h = put(new THREE.Group(), p, s, par, [0, 0, o.tilt || 0]);
    if (o.shape === 'gem') { K.blob([0, .05, 0], [.5, .62, .48], h, null, null, true); K.blob([0, -.25, .25], [.3, .25, .2], h, M.dark, null, true); }
    else if (o.shape === 'ball') K.ball([0, 0, 0], .5, h);
    else K.blob([0, 0, 0], [.5, .47, .47], h);
    var n = o.eyes == null ? 2 : o.eyes;
    if (n === 1) K.eye([0, .05, .42], .2, h, true);
    else { [-1, 1].forEach(function(x) { var e = K.eye([x * .19, .05, .4], .1, h); e.rotation.z = -x * .35; }); if (n >= 3) K.eye([0, .26, .42], .07, h); }
    if (o.horns === 'spikes') { K.cone([0, .7, 0], .13, .55, h); K.cone([-.25, .6, 0], .1, .4, h, null, [0, 0, .35]); K.cone([.25, .6, 0], .1, .4, h, null, [0, 0, -.35]); }
    else if (o.horns === 'horns') [-1, 1].forEach(function(x) { K.cone([x * .38, .45, 0], .09, .55, h, null, [0, 0, -x * .6]); });
    else if (o.horns === 'side') [-1, 1].forEach(function(x) { K.cone([x * .62, .2, 0], .12, .5, h, null, [0, 0, -x * 1.3]); });
    else if (o.horns === 'crown') for (var c = 0; c < 7; c++) { var a = c / 7 * Math.PI * 2; K.cone([Math.cos(a) * .3, .5, Math.sin(a) * .3], .07, .35, h); }
    var jaw = null;
    if (o.teeth) {
      jaw = put(new THREE.Group(), [0, -.22, .2], null, h);
      K.box([0, 0, .12], [.6, .22, .1], jaw, M.glow);
      for (var t = -3; t <= 3; t++) { K.cone([t * .08, .09, .2], .035, .13, jaw, M.tooth, [Math.PI, 0, 0]); K.cone([t * .08 + .04, -.09, .2], .035, .13, jaw, M.tooth); }
    }
    var mouth = new THREE.Sprite(new THREE.SpriteMaterial({map: typeof b3Glow === 'function' ? b3Glow() : null, color: new THREE.Color(G), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false}));
    mouth.position.set(0, -.2, .5); mouth.scale.setScalar(.01); h.add(mouth);
    K.heads.push({g: h, jaw: jaw, mouth: mouth, tilt: o.tilt || 0});
    return h;
  };
  /* đầu nút của tay */
  K.end = function(type, par, sz) {
    sz = sz || 1;
    var e = put(new THREE.Group(), null, sz, par);
    switch (type) {
      case 'spike': K.cone([.35, 0, 0], .08, .7, e, M.dark, [0, 0, -Math.PI / 2]); break;
      case 'glowspike': K.cone([.45, 0, 0], .06, .9, e, M.glow, [0, 0, -Math.PI / 2]); K.box([0, 0, 0], [.06, .2, .2], e, M.dark); break;
      case 'claw': for (var i = -1; i <= 1; i++) { var f = put(new THREE.Group(), null, null, e, [0, i * .5, 0]); K.cone([.16, 0, 0], .045, .35, f, M.dark, [0, 0, -Math.PI / 2 - .4]); } K.blob([0, 0, 0], .1, e); break;
      case 'hand': K.blob([.05, 0, 0], [.16, .13, .1], e); for (var j = -1.5; j <= 1.5; j++) K.cone([.25, j * .07, 0], .03, .25, e, M.dark, [0, 0, -Math.PI / 2 + j * .15]); break;
      case 'fist': K.blob([.18, 0, 0], .28, e, null, null, true); break;
      case 'cube': K.box([.2, 0, 0], .4, e); break;
      case 'boulder': K.blob([.6, 0, 0], [.75, .65, .65], e, null, null, true); break;
      case 'pincer': K.blob([.1, 0, 0], [.18, .13, .12], e); K.cone([.32, .1, 0], .06, .4, e, M.dark, [0, 0, -Math.PI / 2 + .5]); K.cone([.32, -.1, 0], .06, .4, e, M.dark, [0, 0, -Math.PI / 2 - .5]); break;
      case 'mouth': K.ball([.18, .06, 0], [.22, .14, .2], e); K.ball([.18, -.08, 0], [.2, .1, .18], e, M.glow);
        for (var t = 0; t < 5; t++) K.cone([.3 + (t % 2) * .02, -.01, (t - 2) * .06], .025, .1, e, M.tooth, [Math.PI, 0, 0]); break;
      case 'snake': K.head([.2, 0, 0], .32, {eyes: 2}, e); break;
      case 'spear': K.stick([0, -.6, 0], [0, 1.1, 0], .025, e, M.dark); K.cone([0, 1.3, 0], .07, .4, e, M.dark); break;
      case 'blade': K.stick([0, -.15, 0], [0, .1, 0], .03, e, M.dark); K.box([0, .65, 0], [.12, 1.1, .03], e, M.dark); K.box([.065, .65, 0], [.02, 1.05, .035], e, M.glow); K.cone([0, 1.3, 0], .085, .25, e, M.dark); break;
      case 'mace': K.stick([0, -.3, 0], [0, .7, 0], .03, e, M.dark); K.blob([0, .85, 0], .16, e, M.dark, null, true); for (var s = 0; s < 8; s++) { var a = s / 8 * 6.28; K.spike([0, .85, 0], [Math.cos(a) * .32, .85 + Math.sin(a) * .32, (s % 2 - .5) * .2], .04, e); } break;
      case 'axe': K.stick([0, -.3, 0], [0, .9, 0], .03, e, M.dark); K.box([.17, .75, 0], [.3, .35, .04], e, M.dark); K.box([.33, .75, 0], [.03, .35, .05], e, M.glow); break;
      case 'trident': K.stick([0, -.4, 0], [0, 1, 0], .025, e, M.dark); [-1, 0, 1].forEach(function(k) { K.cone([k * .09, 1.15 - Math.abs(k) * .04, 0], .035, .25, e, M.dark); }); K.box([0, 1, 0], [.24, .03, .03], e, M.dark); break;
      case 'flame': K.cone([.35, 0, 0], .2, .7, e, M.skin, [0, 0, Math.PI / 2]); K.flame([0, 0, 0], .9, e); break;
    }
    return e;
  };
  K.flame = function(p, s, par) {
    var g = put(new THREE.Group(), p, s, par);
    for (var i = 0; i < 5; i++) { var a = i / 5 * 6.28; K.cone([Math.cos(a) * .12, .3, Math.sin(a) * .12], .1, .6 + (i % 2) * .3, g, M.fire); }
    K.cone([0, .4, 0], .14, .9, g, M.fire);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({map: typeof b3Glow === 'function' ? b3Glow() : null, color: new THREE.Color(G), transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false}));
    sp.position.y = .4; sp.scale.setScalar(1.4); g.add(sp);
    K.flames.push(g); return g;
  };
  /* tay: gốc p (x dương, s = 1 phải / -1 trái), góc ang (độ, 0 = ngang ra ngoài, 90 = thẳng lên), các đốt segs, độ gập bend[] */
  K.limb = function(p, s, ang, segs, r, end, o, par) {
    o = o || {};
    var mir = put(new THREE.Group(), [s * p[0], p[1], p[2]], null, par); mir.scale.x = s;
    var pv = put(new THREE.Group(), null, null, mir, [0, o.yaw || 0, ang * Math.PI / 180]);
    var cur = pv;
    segs.forEach(function(L, i) {
      K.blob([0, 0, 0], r * 1.25, cur, o.jointMat || M.dark);
      if (o.cubes) K.box([L / 2, 0, 0], [L * .9, r * 2, r * 2], cur);
      else K.stick([0, 0, 0], [L, 0, 0], r * (1 - i * .15), cur, o.mat);
      var nx = put(new THREE.Group(), [L, 0, 0], null, cur, [0, 0, ((o.bend && o.bend[i]) || 0) * Math.PI / 180]);
      cur = nx;
    });
    if (end) K.end(end, cur, o.endSize);
    K.limbs.push({pv: pv, base: {z: pv.rotation.z, y: pv.rotation.y}, s: s, k: K.limbs.length, amp: o.amp || 1});
    return pv;
  };
  /* xúc tu cuộn: chuỗi khối nhỏ dần */
  K.tentacle = function(p, s, ang, len, curl, r, par, end) {
    var mir = put(new THREE.Group(), [s * p[0], p[1], p[2]], null, par); mir.scale.x = s;
    var pv = put(new THREE.Group(), null, null, mir, [0, 0, ang * Math.PI / 180]);
    var x = 0, y = 0, th = 0, n = 14, st = len / n;
    for (var i = 0; i < n; i++) {
      var t = i / n; th += curl * t * .35; x += Math.cos(th) * st; y += Math.sin(th) * st;
      K.blob([x, y, 0], r * (1 - t * .75), pv, i % 3 ? M.skin : M.dark);
    }
    if (end) { var eg = put(new THREE.Group(), [x, y, 0], null, pv, [0, 0, th]); K.end(end, eg, .8); }
    K.limbs.push({pv: pv, base: {z: pv.rotation.z, y: 0}, s: s, k: K.limbs.length, amp: 1.4});
    return pv;
  };
  K.chain = function(pts, r0, r1, par, spikes) {
    pts.forEach(function(q, i) { var t = i / Math.max(1, pts.length - 1), r = r0 + (r1 - r0) * t; K.blob(q, r, par);
      if (spikes) K.spike(q, [q[0] * 1.5, q[1] + r * 2.2, q[2]], r * .35, par); });
  };
  K.wing = function(p, s, sz, ang, par) {
    var mir = put(new THREE.Group(), [s * p[0], p[1], p[2]], null, par); mir.scale.x = s;
    var pv = put(new THREE.Group(), null, null, mir, [0, -.3, ang * Math.PI / 180]);
    var pts = [[0, 0], [.35, .55], [.7, .95], [1, .7], [.85, .35], [1, .2], [.7, -.05], [.75, -.3], [.4, -.15]];
    var shp = new THREE.Shape(); pts.forEach(function(q, i) { i ? shp.lineTo(q[0] * sz, q[1] * sz) : shp.moveTo(0, 0); });
    put(new THREE.Mesh(new THREE.ShapeGeometry(shp), M.wing), null, null, pv);
    [[.7, .95], [1, .7], [1, .2], [.75, -.3]].forEach(function(q) { K.stick([0, 0, 0], [q[0] * sz, q[1] * sz, 0], .03 * sz, pv, M.dark); });
    K.limbs.push({pv: pv, base: {z: pv.rotation.z, y: pv.rotation.y}, s: s, k: K.limbs.length, amp: 2.2, wing: true});
    return pv;
  };
  K.sym = function(fn) { fn(1); fn(-1); };
  K.spin = function(g, sp) { K.spins.push({g: g, sp: sp}); };
  return K;
}

/* ---------- 27 mẫu ---------- */
var BOSS_MODELS = {
  1: function(K) { /* Tam Đầu Lục Tý */
    K.blob([0, 1.4, 0], [.85, 1.15, .65]); K.ribs([0, 1.75, .6], .7, 6, .14); K.core = [0, 1.3, .6];
    [[-.55, 3.05, -.1, -.3], [0, 3.25, 0, 0], [.55, 3.05, -.1, .3]].forEach(function(q) { K.stick([q[0] * .4, 2.3, 0], [q[0], q[1] - .3, q[2]], .1, null, K.M.dark); K.head([q[0], q[1], q[2]], .65, {horns: 'spikes', tilt: q[3]}); });
    var W = [['spear', 'trident'], ['blade', 'mace'], ['axe', 'spear']];
    K.sym(function(s) { [[62, 2.2], [15, 1.8], [-30, 1.4]].forEach(function(q, k) { K.limb([.65, q[1], 0], s, q[0], [.7, .65], .07, W[k][s > 0 ? 0 : 1], {bend: [20]}); }); });
  },
  2: function(K) { /* Ngũ Đầu Thập Tý */
    K.blob([0, 1.4, 0], [.8, 1.1, .6]); K.ribs([0, 1.7, .56], .6, 6, .13);
    for (var i = 0; i < 5; i++) { var a = (i - 2) * .42; var hx = Math.sin(a) * 1.25, hy = 2.6 + Math.cos(a) * .7; K.stick([hx * .2, 2.2, 0], [hx, hy - .2, 0], .07, null, K.M.dark); K.head([hx, hy, 0], .55, {tilt: -a * .6}); }
    K.sym(function(s) { for (var k = 0; k < 5; k++) K.limb([.55, 2 - k * .25, 0], s, 50 - k * 25, [.55, .5], .045, 'glowspike', {bend: [5]}); });
  },
  3: function(K) { /* Cửu Đầu Xà Vương */
    K.blob([0, 1.3, 0], [.85, 1.1, .65]); K.ribs([0, 1.5, .6], .6, 6, .13);
    for (var i = 0; i < 9; i++) { var a = (i - 4) * .3, l = 1.1 + (i % 2) * .35; K.tentacle([0, 2.1, -.05 + (i % 2) * .1], 1, 90 - a * 57 + (a > 0 ? -10 : 10), l, a > 0 ? -1.2 : 1.2, .09, null, 'snake'); }
    K.sym(function(s) { K.limb([.75, 1.5, 0], s, -15, [.55], .16, 'fist', {endSize: 1.5}); });
  },
  4: function(K) { /* Thiên Nhãn Ma */
    K.blob([0, 1.6, 0], [.7, 1.7, .55]); K.blob([0, 3, 0], [.85, .6, .55]); K.eye([0, 2.95, .5], .3, null, true); K.ribs([0, 2.2, .52], .5, 5, .12);
    for (var i = 0; i < 26; i++) { var y = .3 + (i * .47) % 2.9, x = ((i * .61) % 1.1 - .55) * (1 - y / 5); K.eye([x, y, .52 - Math.abs(x) * .3], .06 + (i % 3) * .02, null, true); }
    K.sym(function(s) { K.limb([.7, 2.7, 0], s, -35, [.8, .7], .06, 'blade', {bend: [-25], endSize: 1.4}); });
  },
  5: function(K) { /* Vạn Khẩu Quỷ */
    K.blob([0, 1.6, 0], [1, 1.3, .75]); K.ribs([0, 2.3, .7], .55, 4, .12);
    var m = new THREE.Group(); m.position.set(0, 1.25, .55); K.root.add(m); K.end('mouth', m, 2.6); m.rotation.y = -Math.PI / 2;
    K.head([0, 3, .1], .7, {eyes: 0, teeth: true});
    K.sym(function(s) { [[55, 2.5], [20, 2.1], [-15, 1.6], [-45, 1.1]].forEach(function(q) { K.limb([.8, q[1], 0], s, q[0], [.6, .45], .07, 'mouth', {bend: [15], endSize: 1.4}); }); });
  },
  6: function(K) { /* Cự Nhãn Titan */
    K.blob([0, 1.5, 0], [1.1, .9, .8]); K.ribs([0, 1.65, .78], .8, 6, .12); K.blob([0, 2.75, 0], .75); K.eye([0, 2.8, .62], .42, null, true);
    K.sym(function(s) { K.blob([1.1, 2.1, 0], .55); K.limb([1.25, 1.7, 0], s, -55, [.5], .2, 'boulder', {endSize: 1.1}); K.stick([s * .4, .7, 0], [s * .45, 0, 0], .08, null, K.M.dark); });
  },
  7: function(K) { /* Xà Thân Nhân Thủ */
    var pts = []; for (var i = 0; i < 16; i++) { var t = i / 15; pts.push([Math.sin(t * 7) * (1 - t) * .9, .25 + t * 1.4, Math.cos(t * 7) * (1 - t) * .7 - .2]); } K.chain(pts, .3, .2);
    K.blob([0, 2.15, 0], [.45, .55, .35]); K.ribs([0, 2.3, .33], .4, 5, .1); K.head([0, 3.05, 0], .55, {});
    K.sym(function(s) { [[60, 2.5], [10, 2.25]].forEach(function(q) { K.limb([.35, q[1], 0], s, q[0], [.45, .4], .045, 'spear', {bend: [30]}); }); });
  },
  8: function(K) { /* Trùng Thân Ma */
    var pts = []; for (var i = 0; i < 15; i++) { var a = Math.PI * (i / 14); pts.push([Math.cos(a) * 1.8, 1.4 + Math.sin(a) * 1.5, -.5]); } K.chain(pts, .28, .28, null, true);
    K.blob([0, 1.3, 0], [.7, .95, .6]); K.ribs([0, 1.4, .56], .55, 6, .12); K.head([0, 2.45, .05], .7, {});
    K.sym(function(s) { [[25, 1.8], [-10, 1.4], [-40, 1]].forEach(function(q) { K.limb([.55, q[1], 0], s, q[0], [.5, .45], .05, 'claw', {bend: [-50]}); }); });
  },
  9: function(K) { /* Lục Dực Ma */
    K.blob([0, 1.4, 0], [.75, 1, .55]); K.ribs([0, 1.6, .52], .5, 6, .12);
    K.head([-.33, 2.55, .05], .55, {}); K.head([.33, 2.55, .05], .55, {});
    K.sym(function(s) { K.wing([.4, 2.3, -.3], s, 1.6, 30); K.wing([.4, 1.9, -.35], s, 1.4, 5); K.wing([.4, 1.5, -.4], s, 1.1, -20);
      K.limb([.6, 1.2, .1], s, -35, [.45, .4], .06, 'claw', {bend: [-40], endSize: 1.6}); });
  },
  10: function(K) { /* Song Thân Quỷ */
    K.blob([-.5, 1.7, 0], .62); K.blob([.5, 1.7, 0], .62); K.ribs([-.5, 1.8, .58], .35, 4, .1, null, 0); K.ribs([.5, 1.8, .58], .35, 4, .1);
    K.ball([-.33, .55, 0], .33); K.ball([.33, .55, 0], .33);
    var h1 = K.head([-1.05, 2.9, 0], .6, {horns: 'side', tilt: .3}), h2 = K.head([1.05, 2.9, 0], .6, {horns: 'side', tilt: -.3});
    K.sym(function(s) { K.limb([1, 1.9, 0], s, 35, [.8, .7], .07, 'spike', {bend: [-55]}); });
  },
  11: function(K) { /* Phi Đầu Ma */
    K.blob([0, 1.6, 0], [.9, 1.1, .5], null, null, null, true); K.ribs([0, 1.9, .48], .55, 5, .12); K.cone([0, 2.75, .1], .35, .4, null, null, [Math.PI, 0, 0]);
    K.sym(function(s) { K.limb([.8, 2.2, 0], s, -45, [.9], .09, 'spike', {endSize: 1.3}); K.stick([s * .3, .6, 0], [s * .35, 0, 0], .1, null, K.M.dark); });
    var orb = new THREE.Group(); orb.position.y = 1.8; K.root.add(orb); K.spin(orb, .9);
    for (var i = 0; i < 4; i++) { var a = i / 4 * 6.28; K.head([Math.cos(a) * 1.6, (i % 2 - .5) * .9, Math.sin(a) * 1.2], .45, {horns: 'horns', shape: 'ball'}, orb); }
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1.5, .02, 6, 60), K.M.fire); ring.rotation.x = 1.3; orb.add(ring);
  },
  12: function(K) { /* Cự Tí Ma */
    K.blob([0, 1.1, 0], [.4, .55, .3]); K.ribs([0, 1.2, .29], .3, 4, .09); K.head([0, 1.9, 0], .42, {horns: 'horns'});
    K.sym(function(s) { K.stick([s * .15, .6, 0], [s * .3, 0, 0], .06, null, K.M.dark); });
    K.limb([.35, 1.4, 0], 1, 55, [.5], .1, 'boulder', {endSize: 1.6}); K.limb([.35, 1.3, 0], -1, 20, [.5], .1, 'boulder', {endSize: 1.9});
  },
  13: function(K) { /* Hung Diện Quỷ */
    K.blob([0, 1.8, 0], [1.25, 1.15, .95], null, null, null, true); K.ribs([0, 2.65, .85], .6, 4, .11);
    [-1, 1].forEach(function(x) { var e = K.eye([x * .42, 2.05, .95], .2); e.rotation.z = -x * .5; });
    K.box([0, 1.4, .92], [.9, .22, .1], null, K.M.glow); for (var t = -4; t <= 4; t++) { K.cone([t * .1, 1.5, .98], .045, .18, null, K.M.tooth, [Math.PI, 0, 0]); K.cone([t * .1 + .05, 1.29, .98], .045, .16, null, K.M.tooth); }
    K.head([0, 3.05, 0], .01, {eyes: 0}).visible = false;
    K.sym(function(s) { [40, 0, -40].forEach(function(a) { K.limb([1, 1.8, -.1], s, a, [1.1], .18, 'spike', {cubes: true, endSize: 1.2}); }); });
  },
  14: function(K) { /* Vạn Giác Ma */
    K.blob([0, 1.5, 0], .95); K.ribs([0, 1.7, .9], .55, 5, .12);
    for (var i = 0; i < 30; i++) { var a = i * 2.4, y = 1.5 + Math.cos(i * 1.7) * .85, r = Math.sqrt(Math.max(0, .9 - (y - 1.5) * (y - 1.5))); K.spike([Math.cos(a) * r * .9, y, Math.sin(a) * r * .9], [Math.cos(a) * r * 1.9, 1.5 + (y - 1.5) * 1.9, Math.sin(a) * r * 1.9], .09); }
    [[-.9, 2.85, .3], [0, 3.1, 0], [.9, 2.85, -.3]].forEach(function(q) { K.stick([q[0] * .4, 2.3, 0], [q[0], q[1] - .3, 0], .07, null, K.M.dark); K.head([q[0], q[1], 0], .55, {horns: 'crown', tilt: q[2]}); });
    K.sym(function(s) { [25, -5, -35].forEach(function(a) { K.limb([.9, 1.5, 0], s, a, [1.2], .05, 'spike', {endSize: 1.3}); }); });
  },
  15: function(K) { /* Cốt Lung Quỷ */
    K.box([0, 1.6, -.05], [.18, 2.2, .18], null, K.M.dark); K.box([0, 2.65, 0], [.45, .3, .3], null, K.M.dark);
    var orb = K.ball([0, 1.7, 0], .55, null, K.M.fire); var gl = new THREE.Sprite(new THREE.SpriteMaterial({map: b3Glow(), color: new THREE.Color(K.G), transparent: true, opacity: .7, blending: THREE.AdditiveBlending, depthWrite: false})); gl.scale.setScalar(2.4); gl.position.set(0, 1.7, 0); K.root.add(gl);
    for (var i = 0; i < 6; i++) { var y = 2.35 - i * .25, r = .75 - Math.abs(i - 2.5) * .06; var rib = new THREE.Mesh(new THREE.TorusGeometry(r, .06, 5, 18, Math.PI * 1.7), K.M.dark); rib.position.set(0, y, 0); rib.rotation.set(Math.PI / 2, 0, Math.PI / 2 + .45); K.root.add(rib); }
    K.head([0, 3.05, 0], .5, {horns: 'none', shape: 'gem'});
    K.sym(function(s) { [[45, 2.3], [10, 1.9], [-20, 1.5], [-45, 1.1]].forEach(function(q) { K.limb([.7, q[1], 0], s, q[0], [.7, .8], .045, 'claw', {bend: [-85], cubes: false}); }); });
  },
  16: function(K) { /* Nhục Cầu Ma */
    K.blob([0, 1.6, 0], 1.25); K.ribs([0, 1.75, 1.2], .55, 5, .12);
    K.head([0, 3, .2], .01, {eyes: 0}).visible = false;
    for (var i = 0; i < 26; i++) { var a = i * 2.4, y = 1.6 + Math.cos(i * 1.3) * 1.05, r = Math.sqrt(Math.max(.05, 1.25 * 1.25 - (y - 1.6) * (y - 1.6))); var px = Math.cos(a) * r, pz = Math.sin(a) * r;
      if (pz < -.4) continue;
      var g = new THREE.Group(); g.position.set(px * 1.05, y, pz * 1.05); g.lookAt(px * 3, y + (y - 1.6), pz * 3); K.root.add(g);
      K.blob([0, 0, .1], .26, g); K.eye([-.08, .04, .32], .045, g); K.eye([.08, .04, .32], .045, g);
      K.stick([0, 0, .1], [.25, .1, .25], .025, g, K.M.dark); K.stick([0, 0, .1], [-.25, .12, .25], .025, g, K.M.dark); }
  },
  17: function(K) { /* Chu Nhân Ma */
    K.blob([0, 1.4, -.3], [.75, .6, .9]); K.ribs([0, 1.55, .5], .45, 5, .1, null, -.3);
    K.head([0, 1.9, .55], .6, {eyes: 3, shape: 'gem'}); K.head([0, 1.05, .75], .4, {eyes: 3, shape: 'gem'});
    K.sym(function(s) { [[60, .3], [40, .1], [20, -.15], [0, -.4]].forEach(function(q, k) { K.limb([.5, 1.5, q[1] - .2], s, q[0], [1.3, 1.6], .05, 'spike', {bend: [-120], yaw: (k - 1.5) * .45}); }); });
  },
  18: function(K) { /* Sa Đầu Quỷ */
    K.blob([0, 1.3, -.2], [.8, .9, .7], null, null, null, true); K.ribs([0, 1.2, .48], .5, 4, .1);
    var hd = new THREE.Group(); hd.position.set(0, 2.25, .2); K.root.add(hd);
    K.blob([0, .2, -.2], [.75, .65, 1.1], hd, null, null, true); K.cone([0, .55, -.4], .3, .9, hd, null, [-.4, 0, 0]);
    var jaw = new THREE.Group(); jaw.position.set(0, -.2, .3); hd.add(jaw); K.blob([0, -.15, 0], [.6, .2, .6], jaw, K.M.dark, null, true);
    K.box([0, .05, .35], [.8, .45, .08], hd, K.M.glow);
    for (var t = 0; t < 9; t++) { var a = (t / 8 - .5) * 2.4; K.cone([Math.sin(a) * .42, .28, .3 + Math.cos(a) * .12], .05, .25, hd, K.M.tooth, [Math.PI, 0, 0]); K.cone([Math.sin(a) * .38, -.15, .3 + Math.cos(a) * .1], .05, .22, jaw, K.M.tooth); }
    [-1, 1].forEach(function(x) { K.eye([x * .55, .45, .25], .07, hd); });
    var mouth = new THREE.Sprite(new THREE.SpriteMaterial({map: b3Glow(), color: new THREE.Color(K.G), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); mouth.position.set(0, .05, .6); mouth.scale.setScalar(.01); hd.add(mouth);
    K.heads.push({g: hd, jaw: jaw, mouth: mouth, tilt: 0});
    K.sym(function(s) { K.cone([s * .8, 1.6, -.2], .15, .8, null, null, [0, 0, -s * 1.1]); K.limb([.7, 1.1, .1], s, -25, [.55, .4], .1, 'claw', {bend: [-30], endSize: 1.4}); K.stick([s * .35, .6, -.1], [s * .5, 0, 0], .12, null, K.M.dark); });
  },
  19: function(K) { /* Hạt Vĩ Ma */
    K.blob([0, 1.4, 0], [.55, .75, .45], null, null, null, true); K.ribs([0, 1.5, .42], .4, 5, .1); K.head([0, 2.3, .05], .55, {horns: 'horns'});
    var pts = []; for (var i = 0; i < 9; i++) { var a = -1.4 + i / 8 * 3.4; pts.push([0, 1.6 + 1.6 * Math.sin(Math.min(a + 1.4, Math.PI / 1.5)) + i * .12, -.5 - Math.cos(i / 8 * 3) * .9 + .9]); }
    pts = [[0, .9, -.5], [0, 1.4, -.9], [0, 2.0, -1.05], [0, 2.6, -.95], [0, 3.1, -.6], [0, 3.35, -.1], [0, 3.3, .35]]; K.chain(pts, .3, .2);
    var st = new THREE.Group(); st.position.set(0, 3.05, .55); K.root.add(st); K.end('pincer', st, 1.6); st.rotation.z = -1.2; st.rotation.y = -Math.PI / 2;
    K.sym(function(s) { K.limb([.45, 1.9, 0], s, 35, [.6, .5], .06, 'pincer', {bend: [40], endSize: 1.4}); K.limb([.45, 1.3, 0], s, -20, [.6, .5], .06, 'pincer', {bend: [30], endSize: 1.2});
      [-.15, -.4].forEach(function(z) { K.limb([.35, .8, z], s, -40, [.55, .55], .05, null, {bend: [-60]}); }); });
  },
  20: function(K) { /* Trường Tí Quỷ */
    K.blob([0, 1.5, 0], [.7, .7, .55], null, null, null, true); K.ribs([0, 1.35, .5], .45, 5, .1);
    K.head([0, 2.1, .25], .7, {horns: 'crown', teeth: true, eyes: 2});
    K.sym(function(s) { K.limb([.6, 1.9, 0], s, 70, [1.4, 1.5], .15, 'hand', {bend: [-150], endSize: 2}); K.stick([s * .3, 1.1, 0], [s * .55, 0, .1], .14, null, K.M.dark); });
  },
  21: function(K) { /* Tam Thân Nhất Đầu */
    [[-1.05, .85], [0, 1], [1.05, .85]].forEach(function(q, i) { K.blob([q[0], 1.45, 0], [.55 * q[1], .8 * q[1], .45]); K.ribs([q[0], 1.6, .42], .38 * q[1], 5, .1);
      K.head([q[0], 2.5 + (i === 1 ? .15 : 0), 0], .6 * q[1] + (i === 1 ? .2 : 0), {shape: 'gem', eyes: 2}); });
    K.sym(function(s) { [[40, 2], [10, 1.6], [-20, 1.2]].forEach(function(q) { K.limb([1.5, q[1], 0], s, q[0], [.7, .6], .045, 'spike', {bend: [-30]}); });
      K.limb([.4, .8, 0], s, -70, [.5, .4], .05, null, {bend: [20]}); K.limb([1.3, .8, 0], s, -70, [.5, .4], .05, null, {bend: [20]}); });
  },
  22: function(K) { /* Tứ Diện Ma */
    K.blob([0, 1.4, 0], [.85, .9, .6], null, null, null, true); K.ribs([0, 1.45, .55], .55, 5, .11);
    for (var c = 0; c < 14; c++) { var a = c / 14 * 6.28; K.box([Math.cos(a) * .6, 2.25, Math.sin(a) * .45], .2, null, K.M.dark, [0, -a, 0]); }
    K.head([0, 2.85, .05], .75, {horns: 'horns'}); K.head([-.6, 2.8, -.2], .5, {tilt: .4}); K.head([.6, 2.8, -.2], .5, {tilt: -.4});
    K.sym(function(s) { [50, 20, -10, -40].forEach(function(a, k) { K.limb([.75, 1.8 - k * .2, 0], s, a, [.55, .55], .08, 'cube', {cubes: true, endSize: .9}); }); K.stick([s * .3, .7, 0], [s * .45, 0, 0], .1, null, K.M.dark); });
  },
  23: function(K) { /* Diệm Thân Ma */
    for (var i = 0; i < 7; i++) { var y = .3 + i * .45, r = .95 - i * .09; K.cone([0, y, 0], r, .55, null, K.M.skin, [Math.PI, 0, 0]); }
    K.ribs([0, 2, .62], .55, 6, .12); K.cone([0, 3.5, 0], .8, .15, null, K.M.dark);
    K.flame([0, 3.55, 0], 1.6); K.head([0, 3.2, .3], .01, {eyes: 0}).visible = false; K.core = [0, 1.9, .6];
    K.sym(function(s) { var g = new THREE.Group(); g.position.set(s * 1.7, 1.8, .1); g.rotation.z = s * .5; K.root.add(g); K.cone([0, 0, 0], .28, 1.3, g, K.M.skin, [Math.PI, 0, 0]); K.flame([0, .6, 0], 1, g);
      K.limbs.push({pv: g, base: {z: g.rotation.z, y: 0}, s: 1, k: K.limbs.length, amp: 1}); });
  },
  24: function(K) { /* Nham Ma Vương */
    K.blob([0, 1.85, 0], [.95, .8, .7], null, null, null, true); K.blob([0, 1.1, 0], [.6, .5, .5], null, null, null, true);
    var cr = K.blob([0, 1.75, .65], [.2, .35, .12], null, K.M.fire, null, true); K.core = [0, 1.75, .7];
    K.ribs([0, 1.95, .7], .6, 5, .1); K.head([0, 2.85, .1], .6, {shape: 'gem'});
    K.sym(function(s) { K.blob([.95, 2.3, 0], .48, null, null, null, true); K.blob([.5, .55, 0], .35, null, null, null, true); K.blob([.5, .15, .05], [.35, .2, .4], null, null, null, true);
      K.limb([1.1, 2.1, 0], s, -60, [.65, .65], .32, 'cube', {cubes: true, endSize: 1.3}); });
  },
  25: function(K) { /* Quỷ Thụ Ma */
    K.blob([0, 1.6, 0], [.75, 1.6, .6], null, null, null, true); K.ribs([0, 2.4, .56], .5, 5, .1);
    K.head([0, 1.35, .35], .9, {teeth: true}); K.root.children[K.root.children.length - 1].children[0].visible = false;
    for (var b = 0; b < 4; b++) K.spike([(b - 1.5) * .3, 3, 0], [(b - 1.5) * .7, 3.8 + (b % 2) * .3, 0], .07);
    K.sym(function(s) { K.limb([.6, 2.3, 0], s, 25, [.7, .7], .1, 'spear', {bend: [20], cubes: true}); K.limb([.6, 1.8, 0], s, -10, [.6, .6], .1, 'hand', {bend: [-25], cubes: true, endSize: 1.8});
      for (var r = 0; r < 3; r++) K.tentacle([.2 + r * .2, .4, .1], s, -60 - r * 15, .9, -1, .09); });
  },
  26: function(K) { /* Cự Trùng Vương */
    var pts = []; for (var i = 0; i < 14; i++) { var t = i / 13; pts.push([Math.sin(t * 3) * .35, .2 + t * 2.9, Math.cos(t * 2) * .3 - .2]); } K.chain(pts, .45, .42);
    K.ribs([.05, 2, .52], .45, 7, .12);
    var hd = new THREE.Group(); hd.position.set(.1, 3.45, .1); K.root.add(hd);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(.6, .17, 8, 20), K.M.skin); hd.add(ring); K.ball([0, 0, -.1], .55, hd, K.M.dark);
    for (var t = 0; t < 16; t++) { var a = t / 16 * 6.28; K.spike([Math.cos(a) * .55, Math.sin(a) * .55, .05], [Math.cos(a) * .2, Math.sin(a) * .2, .15], .04, hd, K.M.tooth); }
    var mouth = new THREE.Sprite(new THREE.SpriteMaterial({map: b3Glow(), color: new THREE.Color(K.G), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); mouth.position.set(0, 0, .3); mouth.scale.setScalar(.01); hd.add(mouth);
    K.heads.push({g: hd, jaw: null, mouth: mouth, tilt: 0});
    K.sym(function(s) { [2.6, 2.1, 1.6, 1.1].forEach(function(y, k) { K.tentacle([.35, y, 0], s, 10 - k * 10, .7, 1.4, .07); }); });
  },
  27: function(K) { /* Chương Ngư Ma */
    K.blob([0, 1.9, 0], [.75, .8, .6], null, null, null, true); K.ribs([0, 2, .56], .45, 5, .1);
    K.head([0, 2.95, 0], .75, {eyes: 3, shape: 'gem'});
    K.sym(function(s) { [[45, 2.3, 1.6], [10, 2.05, 1.4], [-30, 1.7, 1.2], [-65, 1.4, 1.4]].forEach(function(q) { K.tentacle([.5, q[1], 0], s, q[0], q[2], q[0] > 0 ? 2.2 : -2.2, .13); }); });
  }
};
/* dựng boss theo mẫu + hệ, đưa về chiều cao chuẩn */
function bossModel(kind, el, H) {
  var K = bmKit(el);
  (BOSS_MODELS[kind] || BOSS_MODELS[1])(K);
  if (!K.heads.length) K.head([0, 3, 0], .01, {eyes: 0}).visible = false;
  K.root.updateMatrixWorld(true);
  var box = new THREE.Box3().setFromObject(K.root), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  var s = Math.min((H || 3.2) / size.y, 4.4 / size.x, 3 / Math.max(.5, size.z));
  var fit = new THREE.Group(); fit.scale.setScalar(s); fit.add(K.root);
  K.root.position.set(-ctr.x, -box.min.y, -ctr.z);
  K.fit = fit; K.scale = s; K.height = size.y * s;
  return K;
}
