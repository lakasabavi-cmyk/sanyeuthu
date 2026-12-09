/* ============================================================
   yeu-3d.js — ★ v1.87: mô hình 3D cho 64 yêu thú
   Thân đen tuyền dựng từ khối nguyên thủy; vết nứt phát sáng + mắt +
   dấu quẻ trên trán theo màu HỆ của con yêu (đổi hệ = đổi màu).
   Dùng chung bộ dựng hình / hoạt cảnh với linh thú (creature-3d.js).
   ============================================================ */

var YEU_COLOR = {KIM:'#FFD54F', MOC:'#6CF06C', THUY:'#2E9BFF', HOA:'#FF5A1F', THO:'#E8B26A'};

function yeuById(id) {
  if (typeof YEU64_DB === 'undefined') return null;
  for (var i = 0; i < YEU64_DB.length; i++) if (YEU64_DB[i].id === id) return YEU64_DB[i];
  return null;
}

/* Vết nứt phát sáng: vẽ lên canvas, dùng làm emissiveMap */
function yeuCrackTexture(element) {
  return sharedTexture('yeuCrack' + element, function(ctx, S) {
    var col = YEU_COLOR[element] || '#fff', seed = 7;
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, S, S);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    function crack(x, y, a, len, w, depth) {
      ctx.beginPath(); ctx.moveTo(x, y);
      var steps = 5 + Math.floor(rnd() * 5);
      for (var i = 0; i < steps; i++) {
        a += (rnd() - 0.5) * 1.1;
        x += Math.cos(a) * len / steps; y += Math.sin(a) * len / steps;
        ctx.lineTo(x, y);
        if (depth < 2 && rnd() < 0.3) { ctx.stroke(); crack(x, y, a + (rnd() < 0.5 ? 1 : -1) * (0.6 + rnd() * 0.6), len * 0.45, w * 0.65, depth + 1); ctx.beginPath(); ctx.moveTo(x, y); }
      }
      ctx.lineWidth = w; ctx.stroke();
    }
    ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 10;
    for (var k = 0; k < 13; k++) crack(rnd() * S, rnd() * S, rnd() * Math.PI * 2, S * (0.22 + rnd() * 0.25), 3.2, 0);
    ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.globalAlpha = 0.35;
    seed = 7;
    for (k = 0; k < 13; k++) crack(rnd() * S, rnd() * S, rnd() * Math.PI * 2, S * (0.22 + rnd() * 0.25), 1, 0);
    ctx.globalAlpha = 1;
  }, 512);
}

function yeuMaterials(element) {
  var c = YEU_COLOR[element] || '#fff';
  var crack = yeuCrackTexture(element);
  crack.wrapS = crack.wrapT = THREE.RepeatWrapping;
  return {
    body: new THREE.MeshPhysicalMaterial({color:new THREE.Color('#0e0e11'), roughness:0.72, metalness:0, clearcoat:0.12, clearcoatRoughness:0.6,
      emissive:new THREE.Color('#ffffff'), emissiveMap:crack, emissiveIntensity:1.7, envMapIntensity:0.12}),
    dark: new THREE.MeshPhysicalMaterial({color:new THREE.Color('#16161b'), roughness:0.45, metalness:0.2, clearcoat:0.3, envMapIntensity:0.3}),
    hair: new THREE.MeshStandardMaterial({color:new THREE.Color('#0b0b0f'), roughness:0.75}),
    glow: new THREE.MeshBasicMaterial({color:new THREE.Color(c), toneMapped:false}),
    glowSoft: new THREE.MeshBasicMaterial({color:new THREE.Color(c), toneMapped:false, transparent:true, opacity:0.55, depthWrite:false}),
    fire: new THREE.MeshBasicMaterial({color:new THREE.Color('#ff7a2a'), toneMapped:false}),
    bone: new THREE.MeshStandardMaterial({color:new THREE.Color('#d8ceb0'), roughness:0.6}),
    grey: new THREE.MeshStandardMaterial({color:new THREE.Color('#8d8d96'), roughness:0.55}),
    mouth: new THREE.MeshBasicMaterial({color:0x050506}),
    wing: new THREE.MeshPhysicalMaterial({color:new THREE.Color('#121216'), roughness:0.55, side:THREE.DoubleSide,
      emissive:new THREE.Color('#ffffff'), emissiveMap:crack, emissiveIntensity:1.1})
  };
}

/* ---------- Khối cơ bản ---------- */
function geoBox() { return sharedGeo('box', function() { return new THREE.BoxGeometry(1, 1, 1); }); }
function ySph(p, pos, s, m, r) { return part(p, geoSphere(), m, pos, s, r); }
function yCone(p, pos, s, m, r) { return part(p, geoCone(16), m, pos, s, r); }
function yBox(p, pos, s, m, r) { return part(p, geoBox(), m, pos, s, r); }
function yCyl(p, pos, s, m, r) { return part(p, geoCyl(14), m, pos, s, r); }
function yTube(p, pts, r0, r1, m, power) { var t = taperTube(pts, r0, r1, 28, 10, power || 1); return part(p, t.geo, m); }
/* Sừng/gai: nón đặt gốc tại pos, hướng theo góc (rx, rz) */
function ySpike(p, pos, len, r, m, rx, rz) {
  var g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); g.rotation.set(rx || 0, 0, rz || 0); p.add(g);
  part(g, geoCone(14), m, [0, len / 2, 0], [r, len, r]);
  return g;
}
/* Sừng cong: ống thuôn */
function yHorn(p, base, dir, len, r, m, curl) {
  var x = base[0], y = base[1], z = base[2], dx = dir[0], dy = dir[1];
  return yTube(p, [[x, y, z], [x + dx * len * 0.45, y + dy * len * 0.55, z], [x + dx * len * (0.8 + (curl || 0)), y + dy * len * 0.85 - (curl || 0) * len * 0.3, z - 0.05], [x + dx * len * (0.75 + (curl || 0) * 1.6), y + dy * len * 1.05 - (curl || 0) * len * 0.8, z - 0.1]], r, r * 0.08, m);
}
function yTrack(B, g, amp, speed, phase) { B.track(g, amp, speed, phase); return g; }
function yFlame(B, p, pos, s, m) {
  var f = part(p, geoTear(), m || B.M.fire, pos, [s * 0.7, s * 1.5, s * 0.7]);
  f.userData.base = f.scale.clone(); B.flames.push(f); return f;
}
function yOrb(B, p, pos, s) {
  var o = ySph(p, pos, [s, s, s], B.M.glow);
  o.userData.base = o.scale.clone(); B.flames.push(o);
  ySph(p, pos, [s * 1.8, s * 1.8, s * 1.8], B.M.glowSoft);
  return o;
}

/* ---------- Đầu: mắt dữ phát sáng + dấu quẻ trên trán ---------- */
function yHead(B, parent, pos, r, o) {
  o = o || {};
  var M = B.M, head = new THREE.Group();
  head.position.set(pos[0], pos[1], pos[2]);
  parent.add(head);
  var h = {r:r, s:o.s || [1, 1, 1]};
  if (!o.noSkull) ySph(head, [0, 0, 0], [r * h.s[0], r * h.s[1], r * h.s[2]], o.mat || M.body);
  var eyes = [];
  if (o.oneEye) {
    var g1 = new THREE.Group(), p1 = onHead(h, 0, r * (o.eyeY || 0), 0.005);
    g1.position.set(p1[0], p1[1], p1[2]); head.add(g1);
    ySph(g1, [0, 0, 0], [r * 0.32, r * 0.32, r * 0.1], M.glow);
    ySph(g1, [0, 0, r * 0.07], [r * 0.12, r * 0.15, r * 0.05], M.mouth);
    eyes.push(g1);
  } else if (!o.faceless) {
    [-1, 1].forEach(function(side) {
      var x = side * r * (o.eyeX || 0.36), y = r * (o.eyeY === undefined ? -0.02 : o.eyeY);
      var p = onHead(h, x, y, 0.004), g = new THREE.Group();
      g.position.set(p[0], p[1], p[2]);
      g.rotation.y = Math.asin(clamp1(x / (r * h.s[0]))) * 0.85;
      g.rotation.x = -Math.asin(clamp1(y / (r * h.s[1]))) * 0.7;
      head.add(g);
      var es = o.eyeSize || 1;
      ySph(g, [0, 0, 0], [r * 0.27 * es, r * 0.1 * es, r * 0.05], o.eyeMat || M.glow, [0, 0, side * (o.calm ? 0.1 : -0.42)]);
      eyes.push(g);
    });
  }
  /* Dấu quẻ: 6 hào, hào 1 ở dưới; hào liền = 1 thanh, hào đứt = 2 thanh */
  if (B.lines && !o.noMark) {
    var mark = new THREE.Group(), my = r * (o.markY === undefined ? 0.4 : o.markY);
    var mp = onHead(h, 0, my, 0.006);
    mark.position.set(mp[0], mp[1], mp[2]);
    mark.rotation.x = -Math.asin(clamp1(my / (r * h.s[1]))) * 0.9;
    head.add(mark);
    var w = r * 0.44 * (o.markK || 1), lh = w * 0.075, gap = w * 0.17;
    for (var i = 0; i < 6; i++) {
      var yy = (i - 2.5) * gap;
      if (B.lines.charAt(i) === '1') yBox(mark, [0, yy, 0], [w, lh, lh], M.glow);
      else { yBox(mark, [-w * 0.3, yy, 0], [w * 0.4, lh, lh], M.glow); yBox(mark, [w * 0.3, yy, 0], [w * 0.4, lh, lh], M.glow); }
    }
  }
  /* Miệng */
  var mt = o.mouth, my2 = r * (o.mouthY === undefined ? -0.4 : o.mouthY), mw = o.mouthW || 1;
  if (mt) {
    var mp2 = onHead(h, 0, my2, 0.002), mg = new THREE.Group();
    mg.position.set(mp2[0], mp2[1], mp2[2]);
    mg.rotation.x = -Math.asin(clamp1(my2 / (r * h.s[1]))) * 0.8;
    head.add(mg);
    if (mt === 'fangs') {
      yBox(mg, [0, 0, 0], [r * 0.5 * mw, r * 0.05, r * 0.04], M.mouth);
      [-1, 1].forEach(function(sd) { yCone(mg, [sd * r * 0.16 * mw, -r * 0.08, r * 0.02], [r * 0.05, r * 0.16, r * 0.05], M.bone, [Math.PI, 0, 0]); });
    } else if (mt === 'grin' || mt === 'jaw') {
      var big = mt === 'jaw' ? 1.5 : 1;
      ySph(mg, [0, 0, -r * 0.05], [r * 0.5 * mw * big, r * 0.2 * big, r * 0.1], M.mouth);
      for (var t = 0; t < 7; t++) {
        var tx = (t - 3) * r * 0.13 * mw * big;
        yCone(mg, [tx, r * 0.1 * big, r * 0.03], [r * 0.045, r * 0.1 * big, r * 0.045], M.bone, [Math.PI, 0, 0]);
        yCone(mg, [tx + r * 0.06, -r * 0.1 * big, r * 0.03], [r * 0.04, r * 0.09 * big, r * 0.04], M.bone);
      }
    } else if (mt === 'slit') {
      yBox(mg, [0, 0, 0], [r * 0.9 * mw, r * 0.06, r * 0.05], M.glow);
    } else if (mt === 'scream') {
      ySph(mg, [0, -r * 0.05, -r * 0.03], [r * 0.16, r * 0.26, r * 0.08], M.mouth);
    } else if (mt === 'box') {
      var bw = r * 0.4 * mw;
      yBox(mg, [0, r * 0.08, 0], [bw, r * 0.04, r * 0.04], M.glow); yBox(mg, [0, -r * 0.08, 0], [bw, r * 0.04, r * 0.04], M.glow);
      yBox(mg, [-bw / 2, 0, 0], [r * 0.04, r * 0.2, r * 0.04], M.glow); yBox(mg, [bw / 2, 0, 0], [r * 0.04, r * 0.2, r * 0.04], M.glow);
    }
  }
  return {head:head, h:h, eyes:eyes};
}

/* ---------- Bộ phận dùng lại ---------- */
function yEars(B, hd, o) {
  o = o || {}; var r = hd.h.r, L = (o.len || 0.55) * r;
  [-1, 1].forEach(function(sd) {
    var e = ySpike(hd.head, [sd * r * (o.x || 0.55), r * (o.y || 0.62), -r * 0.05], L, r * (o.w || 0.2), B.M.body, -0.1, -sd * (o.tilt || 0.45));
    e.userData.baseX = e.rotation.x; B.ears.push(e);
  });
}
function yHorns(B, hd, o) {
  o = o || {}; var r = hd.h.r;
  [-1, 1].forEach(function(sd) {
    if (o.curve) yHorn(hd.head, [sd * r * (o.x || 0.45), r * (o.y || 0.65), 0], [sd * 0.75, 0.75], (o.len || 0.8) * r, r * (o.w || 0.15), o.mat || B.M.dark, o.curl || 0.25);
    else ySpike(hd.head, [sd * r * (o.x || 0.45), r * (o.y || 0.7), 0], (o.len || 0.6) * r, r * (o.w || 0.14), o.mat || B.M.dark, -0.15, -sd * (o.tilt || 0.4));
  });
}
function yUniHorn(B, hd, len, mat) {
  var r = hd.h.r, g = ySpike(hd.head, [0, r * 0.75, r * 0.15], len * r, r * 0.15, mat || B.M.dark, 0.25, 0);
  for (var i = 1; i < 4; i++) part(g, geoTorus(), B.M.body, [0, len * r * i / 4.5, 0], [r * 0.13 * (1 - i / 5), r * 0.13 * (1 - i / 5), r * 0.06], [Math.PI / 2, 0, 0]);
}
function yTail(B, parent, base, pts, r0, mat, amp) {
  var g = new THREE.Group(); g.position.set(base[0], base[1], base[2]); parent.add(g);
  yTube(g, pts, r0, r0 * 0.1, mat || B.M.body);
  return yTrack(B, g, amp || 0.25, 2 + Math.random(), Math.random() * 3);
}
function yLegs4(B, parent, o) {
  o = o || {};
  var xs = o.xs || 0.42, zs = o.zs || 0.22, len = o.len || 0.42, r = o.r || 0.11, y0 = o.y || len;
  [[xs, zs], [xs, -zs], [-xs, zs], [-xs, -zs]].forEach(function(q) {
    var g = new THREE.Group(); g.position.set(q[0], y0, q[1]); parent.add(g);
    yCyl(g, [0, -len / 2, 0], [r, len, r], B.M.body);
    if (o.claw) for (var c = -1; c <= 1; c++) yCone(g, [c * r * 0.6, -len + 0.03, r * 0.9], [r * 0.3, r * 1.2, r * 0.3], B.M.dark, [Math.PI / 2, 0, 0]);
    else ySph(g, [0, -len, r * 0.3], [r * 1.2, r * 0.6, r * 1.5], B.M.body);
    B.legs.push(g);
  });
}
/* Cánh dơi: tấm màng có mép lượn sóng */
function yBatWings(B, parent, pos, span, o) {
  o = o || {};
  [-1, 1].forEach(function(sd) {
    var w = new THREE.Group(); w.position.set(sd * pos[0], pos[1], pos[2]); w.userData.side = sd; parent.add(w);
    var sh = new THREE.Shape(), S = span;
    sh.moveTo(0, 0);
    sh.lineTo(S * 0.45, S * 0.55); sh.lineTo(S * 1.0, S * 0.35);
    sh.quadraticCurveTo(S * 0.85, S * 0.05, S * 0.95, -S * 0.25);
    sh.quadraticCurveTo(S * 0.7, -S * 0.1, S * 0.62, -S * 0.42);
    sh.quadraticCurveTo(S * 0.45, -S * 0.2, S * 0.3, -S * 0.45);
    sh.quadraticCurveTo(S * 0.2, -S * 0.15, 0, -S * 0.2);
    sh.lineTo(0, 0);
    var m = part(w, new THREE.ShapeGeometry(sh, 10), B.M.wing, [0, 0, 0], [sd, 1, 1]);
    yTube(w, [[0, 0, 0.01], [sd * S * 0.45, S * 0.55, 0.01], [sd * S * 1.0, S * 0.35, 0.01]], S * 0.035, S * 0.012, B.M.dark);
    w.rotation.y = sd * -0.35;
    B.wings.push(w);
  });
}
function yHairCurtain(B, hd, n, len, o) {
  o = o || {}; var r = hd.h.r;
  for (var i = 0; i < n; i++) {
    var a = -Math.PI * 0.85 + i / (n - 1) * Math.PI * 1.7, x = Math.sin(a) * r * 0.95, z = Math.cos(a) * r * 0.95 * (o.front ? 1 : -1);
    if (!o.front && Math.abs(a) < 0.5) z = -r * 0.9;
    var wav = (i % 2 ? 1 : -1) * r * 0.15;
    yTube(hd.head, [[x * 0.8, r * 0.55, z * 0.8], [x * 1.08, 0, z * 1.05], [x * 1.15 + wav, -len * 0.5, z * 1.1], [x * 1.2, -len, z * 1.05 + wav]], r * 0.13, r * 0.04, B.M.hair);
  }
}
function yArm(B, parent, sd, shoulder, len, r, o) {
  o = o || {};
  var g = new THREE.Group(); g.position.set(sd * shoulder[0], shoulder[1], shoulder[2]); g.rotation.z = sd * (o.spread === undefined ? 0.45 : o.spread); g.rotation.x = o.fwd || 0; parent.add(g);
  ySph(g, [0, -len / 2, 0], [r, len / 2, r], B.M.body);
  if (o.claws) for (var c = -1; c <= 1; c++) yCone(g, [c * r * 0.45, -len - r * 0.6, 0], [r * 0.22, r * 1.4 * (o.clawK || 1), r * 0.22], B.M.dark, [Math.PI, 0, 0]);
  else ySph(g, [0, -len, 0], [r * 1.25, r * 1.1, r * 1.25], B.M.body);
  return g;
}

/* ================================================================
   KHUNG THÂN
   ================================================================ */
/* Đứng 2 chân, thân tròn (oni, tanuki, trẻ con…) */
function yBiped(B, o) {
  o = o || {}; var R = B.root, br = o.body || 0.5, hy = o.headY || (br * 2 + (o.hr || 0.42) * 0.7);
  var legL = o.leg || 0.22;
  ySph(R, [0, legL + br, 0], [br * (o.bx || 1), br * (o.by || 1), br * 0.92], B.M.body);
  if (o.belly) ySph(R, [0, legL + br * 0.85, br * 0.45], [br * 0.78, br * 0.78, br * 0.6], B.M.body);
  [-1, 1].forEach(function(sd) {
    var lg = new THREE.Group(); lg.position.set(sd * br * 0.45, legL, 0); R.add(lg);
    ySph(lg, [0, 0, br * 0.05], [br * 0.3, legL * 1.1, br * 0.34], B.M.body); B.legs.push(lg);
  });
  var arms = [];
  [-1, 1].forEach(function(sd) { arms.push(yArm(B, R, sd, [br * 0.95, legL + br * 1.35, 0], o.arm || br * 0.9, o.armR || br * 0.2, o.armO)); });
  var hd = yHead(B, R, [0, legL + hy, br * 0.06], o.hr || 0.42, o.head);
  return {hd:hd, arms:arms, top:legL + hy + (o.hr || 0.42)};
}
/* 4 chân, thân dài theo trục x, đầu ở phía trước-phải */
function yQuad(B, o) {
  o = o || {}; var R = B.root, len = o.len || 0.8, bh = o.bh || 0.42, legLen = o.leg || 0.4;
  var by = legLen + bh * 0.7;
  ySph(R, [0, by, 0], [len, bh, o.bw || 0.42], B.M.body);
  yLegs4(B, R, {xs:len * 0.62, zs:(o.bw || 0.42) * 0.55, len:legLen, r:o.legR || 0.1, y:legLen + 0.02, claw:o.claw});
  var hr = o.hr || 0.4;
  var hd = yHead(B, R, [len * 0.95, by + bh * 0.55 + (o.neck || 0.1), 0.1], hr, o.head);
  hd.head.rotation.y = 0.55;
  if (o.snout) ySph(hd.head, [0, -hr * 0.3, hr * 0.85], [hr * 0.45 * o.snout, hr * 0.32, hr * 0.55 * o.snout], B.M.body);
  return {hd:hd, by:by, len:len, bh:bh};
}
/* Áo choàng hình nón + đầu (ma nữ, tử thần…) */
function yRobe(B, o) {
  o = o || {}; var R = B.root, H = o.h || 1.4, W = o.w || 0.62;
  yCone(R, [0, H / 2, 0], [W, H, W * 0.9], B.M.body);
  if (o.hem) for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2; yCone(R, [Math.cos(a) * W * 0.92, 0.06, Math.sin(a) * W * 0.85], [0.07, 0.2, 0.07], B.M.body, [Math.PI, 0, 0]); }
  var arms = [];
  if (o.arms !== false) [-1, 1].forEach(function(sd) { arms.push(yArm(B, R, sd, [W * 0.42, H * 0.82, 0.05], o.arm || 0.55, 0.11, o.armO || {spread:0.35, claws:o.claws})); });
  var hr = o.hr || 0.33;
  var hd = yHead(B, R, [0, H + hr * 0.55, 0.04], hr, o.head);
  if (o.hood) {
    var hg = sharedGeo('hood', function() { return new THREE.SphereGeometry(1, 28, 18, Math.PI * 0.15, Math.PI * 1.7, 0, Math.PI * 0.62); });
    part(hd.head, hg, B.M.body, [0, hr * 0.05, -hr * 0.02], [hr * 1.28, hr * 1.4, hr * 1.25], [0, Math.PI, 0]);
    yCone(hd.head, [0, hr * 1.25, -hr * 0.2], [hr * 0.5, hr * 0.8, hr * 0.5], B.M.body, [-0.4, 0, 0]);
  }
  return {hd:hd, arms:arms, H:H, W:W};
}
/* Rắn: chuỗi cầu theo đường xoắn, đầu ở đỉnh */
function ySerpent(B, o) {
  o = o || {}; var R = B.root, n = o.n || 16, r0 = o.r || 0.17;
  var pts = o.pts || [[-0.9, 0.12, -0.2], [-0.2, 0.12, 0.45], [0.55, 0.14, 0.1], [0.2, 0.2, -0.45], [-0.25, 0.55, -0.15], [0.05, 1.0, 0.2], [0.3, 1.35, 0.25]];
  var curve = new THREE.CatmullRomCurve3(pts.map(function(p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  for (var i = 0; i < n; i++) {
    var u = i / (n - 1), P = curve.getPointAt(u), k = 0.45 + 0.55 * Math.sin(Math.min(1, u * 1.3) * Math.PI * 0.5);
    if (o.tube) continue;
    ySph(R, [P.x, P.y, P.z], [r0 * k, r0 * k, r0 * k], B.M.body);
    if (o.fins && i % 2 === 0 && i > 2) ySpike(R, [P.x, P.y + r0 * k * 0.7, P.z], r0 * 1.1 * k, r0 * 0.35 * k, B.M.dark, 0, 0);
  }
  if (o.tube) yTube(R, pts, r0 * 0.35, r0, B.M.body, 0.7);
  var end = curve.getPointAt(1);
  var hd = yHead(B, R, [end.x, end.y + (o.hr || 0.3) * 0.4, end.z + 0.05], o.hr || 0.3, o.head);
  return {hd:hd, curve:curve};
}
/* Nhện: bụng cầu, đầu nhỏ phía trước, 8 chân ống */
function ySpider(B, o) {
  o = o || {}; var R = B.root, ab = o.ab || 0.55, y = o.y || 0.75;
  ySph(R, [0, y + 0.05, -ab * 0.7], [ab, ab * 0.9, ab], B.M.body);
  var hr = o.hr || 0.32;
  var hd = yHead(B, R, [0, y + (o.headUp || 0.05), ab * 0.45], hr, o.head);
  for (var sd = -1; sd <= 1; sd += 2) for (var i = 0; i < 4; i++) {
    var a = (i - 1.5) * 0.42, bx = sd * 0.25, bz = ab * 0.1 + Math.sin(a) * 0.15;
    var kx = sd * (0.55 + Math.cos(a) * 0.18), kz = Math.sin(a) * 0.6;
    var g = new THREE.Group(); R.add(g);
    yTube(g, [[bx, y, bz], [kx * 0.8, y + 0.4, kz * 0.8], [kx * 1.2, y * 0.55, kz * 1.15], [kx * 1.32, 0.02, kz * 1.3]], o.legR || 0.06, 0.015, B.M.body);
    B.legs.push(g);
  }
  return {hd:hd};
}
/* Cây: thân ống, cành, rễ; mặt nằm trên thân */
function yTree(B, o) {
  o = o || {}; var R = B.root, H = o.h || 1.5, W = o.w || 0.42;
  yTube(R, [[0, 0, 0], [0.02, H * 0.4, 0], [-0.03, H * 0.75, 0], [0, H, 0]], W, W * 0.55, B.M.body);
  for (var i = 0; i < (o.roots || 6); i++) {
    var a = i / (o.roots || 6) * Math.PI * 2 + 0.3;
    yTube(R, [[0, 0.25, 0], [Math.cos(a) * W * 1.1, 0.12, Math.sin(a) * W * 1.1], [Math.cos(a) * W * 2.1, 0.01, Math.sin(a) * W * 2.1]], W * 0.28, 0.02, B.M.body);
  }
  (o.branches || [[-1, 0.7], [1, 0.62], [-0.6, 0.95], [0.7, 0.9]]).forEach(function(b, j) {
    var sd = b[0], hy = H * b[1], g = new THREE.Group(); R.add(g);
    yTube(g, [[0, hy, 0], [sd * 0.45, hy + 0.18, 0.05], [sd * 0.85, hy + 0.45, 0.1 * j], [sd * 1.05, hy + 0.75, 0]], W * 0.24, 0.015, B.M.body);
    yTube(g, [[sd * 0.62, hy + 0.3, 0.05], [sd * 0.75, hy + 0.62, -0.1]], W * 0.1, 0.01, B.M.body);
    yTrack(B, g, 0.04, 1.4, j);
  });
  var hd = yHead(B, R, [0, H * (o.faceY || 0.55), W * 0.2], W * 0.95, Object.assign({noSkull:true}, o.head));
  if (o.canopy) {
    [[0, H + 0.35, 0, 0.75], [-0.6, H + 0.15, 0, 0.55], [0.6, H + 0.15, 0, 0.55], [0, H + 0.25, -0.4, 0.6], [0, H + 0.65, -0.1, 0.5]].forEach(function(c) {
      ySph(R, [c[0], c[1], c[2]], [c[3], c[3] * 0.8, c[3]], B.M.body);
    });
  }
  return {hd:hd};
}
/* Đuôi chín nhánh xòe quạt */
function yNineTails(B, parent, base, len, mat) {
  for (var i = 0; i < 9; i++) {
    var a = -1.2 + i / 8 * 2.4, g = new THREE.Group();
    g.position.set(base[0], base[1], base[2]); parent.add(g);
    var ex = Math.sin(a) * len, ey = Math.cos(a) * len * 0.9 + 0.2;
    yTube(g, [[0, 0, 0], [ex * 0.35 - 0.15, ey * 0.3, -0.25], [ex * 0.8 - 0.1, ey * 0.75, -0.35], [ex, ey, -0.3]], 0.13, 0.02, mat || B.M.body, 0.8);
    yTrack(B, g, 0.1, 1.6, i * 0.7);
  }
}

/* Vũ khí, đạo cụ */
function yClub(B, p, pos) { var g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); g.rotation.z = 0.35; p.add(g);
  yCyl(g, [0, 0.25, 0], [0.05, 0.7, 0.05], B.M.dark); yBox(g, [0, 0.72, 0], [0.32, 0.42, 0.32], B.M.dark);
  for (var i = 0; i < 4; i++) yCone(g, [(i % 2 ? 0.17 : -0.17), 0.62 + (i > 1 ? 0.2 : 0), 0], [0.04, 0.12, 0.04], B.M.dark, [0, 0, (i % 2 ? -1 : 1) * Math.PI / 2]); return g; }
function ySword(B, p, pos, rz) { var g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); g.rotation.z = rz || 0.2; p.add(g);
  yBox(g, [0, 0.55, 0], [0.11, 0.95, 0.03], B.M.body); yCone(g, [0, 1.07, 0], [0.078, 0.12, 0.02], B.M.body); yBox(g, [0, 0.07, 0], [0.3, 0.05, 0.06], B.M.dark); yCyl(g, [0, -0.1, 0], [0.035, 0.28, 0.035], B.M.dark); return g; }
function yScythe(B, p, pos) { var g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); g.rotation.z = -0.15; p.add(g);
  yCyl(g, [0, 0.5, 0], [0.03, 1.5, 0.03], B.M.dark);
  part(g, sharedGeo('scythe', function() { return new THREE.TorusGeometry(0.42, 0.045, 6, 20, Math.PI * 0.55); }), B.M.grey, [0.42, 1.2, 0], [1, 1, 1.4], [0, 0, Math.PI * 0.42]); return g; }
function ySpear(B, p, pos) { var g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); g.rotation.z = -0.12; p.add(g);
  yCyl(g, [0, 0.5, 0], [0.025, 1.6, 0.025], B.M.dark); yCone(g, [0, 1.38, 0], [0.06, 0.25, 0.06], B.M.grey); yFlame(B, g, [0, 1.45, 0], 0.16); return g; }
function yGourd(B, p, pos) { ySph(p, pos, [0.17, 0.17, 0.17], B.M.body); ySph(p, [pos[0], pos[1] + 0.2, pos[2]], [0.11, 0.11, 0.11], B.M.body); yCyl(p, [pos[0], pos[1] + 0.33, pos[2]], [0.03, 0.08, 0.03], B.M.dark); }
function yFan(B, p, pos, s) { var g = new THREE.Group(); g.position.set(pos[0], pos[1], pos[2]); g.rotation.set(0, 0.3, 0.4); p.add(g);
  part(g, sharedGeo('fan', function() { return new THREE.CircleGeometry(1, 24, 0, Math.PI); }), B.M.wing, [0, 0, 0], [s, s, 1]);
  for (var i = 0; i <= 6; i++) { var a = i / 6 * Math.PI; yTube(g, [[0, 0, 0.01], [Math.cos(a) * s, Math.sin(a) * s, 0.01]], 0.015, 0.008, B.M.dark); } return g; }

/* Lửa ma trơi lơ lửng quanh thân */
function yWisps(B, n, R0, y0, glow) {
  for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2 + 0.4; if (glow) yOrb(B, B.root, [Math.cos(a) * R0, y0 + (i % 2) * 0.35, Math.sin(a) * R0 * 0.6], 0.06);
    else yFlame(B, B.root, [Math.cos(a) * R0, y0 + (i % 2) * 0.3, Math.sin(a) * R0 * 0.6], 0.12); }
}

/* ================================================================
   64 CÔNG THỨC (con n mang quẻ n)
   ================================================================ */
var YEU_BUILD = {
1: function(B) { var b = yBiped(B, {body:0.62, hr:0.48, headY:1.25, arm:0.6, armR:0.17, head:{mouth:'fangs', mouthW:1.2}}); yHorns(B, b.hd, {len:0.75, w:0.17}); yClub(B, B.root, [-0.95, 0.75, 0.15]); return {hd:b.hd}; },
2: function(B) { var q = yQuad(B, {len:0.62, bh:0.36, hr:0.36, snout:1.1, head:{mouth:'fangs', eyeY:0.05}}); yEars(B, q.hd, {len:0.8, w:0.22}); yNineTails(B, B.root, [-0.5, q.by + 0.1, -0.1], 1.25); return {hd:q.hd}; },
3: function(B) { var b = yBiped(B, {body:0.55, belly:true, hr:0.42, head:{mouth:'fangs'}}); yEars(B, b.hd, {len:0.5, w:0.24}); ySph(b.hd.head, [0, -0.13, 0.36], [0.14, 0.1, 0.12], B.M.body); yTail(B, B.root, [0, 0.55, -0.45], [[0, 0, 0], [-0.25, 0.15, -0.35], [-0.35, 0.5, -0.4]], 0.16); return {hd:b.hd}; },
4: function(B) { var b = yBiped(B, {body:0.5, bx:1.2, hr:0.4, head:{mouth:'slit', mouthW:0.6}}); ySph(B.root, [0, 0.75, -0.25], [0.62, 0.55, 0.4], B.M.body); yCyl(b.hd.head, [0, 0.42, 0], [0.42, 0.06, 0.42], B.M.dark); yCone(b.hd.head, [0, -0.1, 0.45], [0.1, 0.25, 0.1], B.M.dark, [Math.PI / 2, 0, 0]); return {hd:b.hd}; },
5: function(B) { var r = yRobe(B, {h:1.4, w:0.6, hr:0.32, head:{calm:true}}); yHairCurtain(B, r.hd, 13, 1.0); return {hd:r.hd}; },
6: function(B) { var R = B.root; ySph(R, [0, 0.55, 0], [0.32, 0.5, 0.26], B.M.body); yArm(B, R, -1, [0.3, 0.85, 0], 0.45, 0.08); yArm(B, R, 1, [0.3, 0.85, 0], 0.45, 0.08);
  var pts = [[0, 1.0, 0], [0.15, 1.3, 0.05], [-0.1, 1.6, 0.1], [0.1, 1.9, 0.05], [0, 2.15, 0.08]]; var c = new THREE.CatmullRomCurve3(pts.map(function(p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  for (var i = 0; i < 9; i++) { var P = c.getPointAt(i / 8); ySph(R, [P.x, P.y, P.z], [0.07, 0.07, 0.07], B.M.body); }
  var hd = yHead(B, R, [0, 2.35, 0.08], 0.3, {mouth:'fangs'}); yHairCurtain(B, hd, 7, 0.35); return {hd:hd}; },
7: function(B) { var r = yRobe(B, {h:1.35, w:0.58, hr:0.34, head:{mouth:'box', mouthW:1.6, mouthY:-0.42}}); yHairCurtain(B, r.hd, 9, 0.7); return {hd:r.hd}; },
8: function(B) { var b = yBiped(B, {body:0.42, hr:0.42, head:{mouth:'fangs'}}); yEars(B, b.hd, {len:0.62, w:0.24}); [-1, 1].forEach(function(s) { yTail(B, B.root, [s * 0.1, 0.45, -0.35], [[0, 0, 0], [s * 0.35, 0.2, -0.25], [s * 0.6, 0.55, -0.1], [s * 0.55, 0.85, 0]], 0.07); }); yWisps(B, 3, 0.85, 0.9, true); return {hd:b.hd}; },
9: function(B) { var b = yBiped(B, {body:0.38, by:1.25, leg:0.35, hr:0.4, head:{mouth:'fangs'}}); yEars(B, b.hd, {len:0.62, w:0.24}); yTail(B, B.root, [0, 0.5, -0.3], [[0, 0, 0], [0.3, -0.25, -0.3], [0.75, -0.35, -0.2], [1.0, -0.4, 0.1]], 0.07); return {hd:b.hd}; },
10: function(B) { var s = ySpider(B, {ab:0.5, hr:0.22, headUp:0.7, head:{mouth:'fangs'}}); ySph(B.root, [0, 1.0, 0.25], [0.2, 0.35, 0.18], B.M.body); yHairCurtain(B, s.hd, 7, 0.45); return {hd:s.hd}; },
11: function(B) { var s = ySpider(B, {ab:0.62, hr:0.36, legR:0.075, head:{mouth:'fangs', eyeSize:1.1}}); return {hd:s.hd}; },
12: function(B) { var s = ySerpent(B, {r:0.16, n:18, hr:0.3, head:{calm:true}}); yHairCurtain(B, s.hd, 11, 0.85); return {hd:s.hd}; },
13: function(B) { var s = ySpider(B, {ab:0.55, hr:0.42, legR:0.07, head:{mouth:'jaw'}}); yHorns(B, s.hd, {curve:true, len:1.1, w:0.16, curl:0.4}); return {hd:s.hd}; },
14: function(B) { var r = yRobe(B, {h:1.25, w:0.66, hr:0.34, hood:true, claws:true, head:{mouth:'fangs'}, armO:{spread:0.6, claws:true, clawK:1.6}}); yHairCurtain(B, r.hd, 9, 0.6, {front:false}); return {hd:r.hd}; },
15: function(B) { var b = yBiped(B, {body:0.38, hr:0.36, leg:0.18, head:{eyeY:-0.1}}); yCone(b.hd.head, [0, 0.42, 0], [0.62, 0.32, 0.62], B.M.dark); return {hd:b.hd}; },
16: function(B) { var t = yTree(B, {h:1.4, w:0.36, roots:5, head:{eyeY:0.05, markY:0.42}}); ySph(B.root, [0, 1.55, 0.02], [0.42, 0.42, 0.4], B.M.body); t.hd.head.position.y = 1.55; return {hd:t.hd}; },
17: function(B) { var b = yBiped(B, {body:0.32, hr:0.38, leg:0.16, head:{calm:true}}); ySph(b.hd.head, [0, 0.42, -0.05], [0.12, 0.12, 0.12], B.M.body); yOrb(B, B.root, [0, b.top + 0.45, 0], 0.08); return {hd:b.hd}; },
18: function(B) { var R = B.root; ySph(R, [0, 0.95, 0], [1.0, 0.95, 0.9], B.M.body); for (var i = 0; i < 4; i++) part(R, geoTorus(), B.M.body, [0, 0.25 + i * 0.16, 0], [0.95 - i * 0.05, 0.95 - i * 0.05, 0.6], [Math.PI / 2, 0, 0]);
  var hd = yHead(B, R, [0, 1.15, 0.25], 0.72, {noSkull:true, eyeSize:1.2, mouth:'slit', mouthY:-0.25, mouthW:0.6}); return {hd:hd}; },
19: function(B) { var b = yBiped(B, {body:0.42, bx:1.1, hr:0.4, head:{mouth:'scream', mouthY:-0.38}}); var tg = new THREE.Group(); tg.position.set(0, -0.2, 0.34); b.hd.head.add(tg); ySph(tg, [0.06, -0.12, 0.2], [0.11, 0.3, 0.035], B.M.grey, [1.1, 0, -0.25]); yTrack(B, tg, 0.15, 3); return {hd:b.hd}; },
20: function(B) { var b = yBiped(B, {body:0.45, hr:0.4, armO:{spread:-0.1, fwd:-0.9}, head:{mouth:'fangs'}}); var bk = new THREE.Group(); bk.position.set(0, 0.62, 0.5); B.root.add(bk); yBox(bk, [0, 0, 0], [0.5, 0.26, 0.3], B.M.grey);
  for (var i = 0; i < 6; i++) ySph(bk, [-0.15 + (i % 3) * 0.15, 0.15, -0.05 + (i > 2 ? 0.1 : 0)], [0.07, 0.07, 0.07], B.M.dark); return {hd:b.hd}; },
21: function(B) { var b = yBiped(B, {body:0.6, hr:0.0001, leg:0.18, head:{noSkull:true, faceless:true, noMark:true}}); var hd = yHead(B, B.root, [0, 0.82, 0.1], 0.6, {mouth:'grin', mouthW:1.15, mouthY:-0.25, eyeY:0.18}); yHorns(B, hd, {len:0.45, w:0.16, y:0.75, mat:B.M.grey}); return {hd:hd}; },
22: function(B) { var R = B.root; yCyl(R, [0, 0.3, 0], [0.05, 0.6, 0.05], B.M.dark); yCone(R, [0, 0.1, 0.02], [0.1, 0.25, 0.1], B.M.body, [Math.PI, 0, 0]);
  var hd = yHead(B, R, [0, 0.85, 0], 0.36, {oneEye:true, mouth:'fangs', markY:0.55}); yCone(R, [0, 1.42, 0], [0.85, 0.55, 0.85], B.M.body); yCyl(R, [0, 1.75, 0], [0.025, 0.2, 0.025], B.M.dark);
  var tg = new THREE.Group(); tg.position.set(0, 0.68, 0.3); R.add(tg); ySph(tg, [0, -0.18, 0.08], [0.09, 0.22, 0.03], B.M.grey, [0.4, 0, 0]); yTrack(B, tg, 0.2, 3); return {hd:hd}; },
23: function(B) { var q = yQuad(B, {len:0.7, bh:0.34, hr:0.36, leg:0.28, head:{mouth:'fangs'}}); yEars(B, q.hd, {len:0.55, w:0.22}); var t = yTail(B, B.root, [-0.65, q.by, 0], [[0, 0, 0], [-0.3, 0.4, 0], [-0.25, 0.9, 0.05]], 0.08); yFlame(B, t, [-0.25, 0.92, 0.05], 0.3); yWisps(B, 2, 0.9, 1.1, true); return {hd:q.hd}; },
24: function(B) { var R = B.root; yBox(R, [0, 1.0, 0], [1.6, 1.6, 0.35], B.M.body); [-1, 1].forEach(function(s) { yBox(R, [s * 0.45, 0.1, 0.05], [0.25, 0.2, 0.3], B.M.body); ySph(R, [s * 0.62, 1.92, 0], [0.13, 0.13, 0.13], B.M.dark); });
  var hd = yHead(B, R, [0, 1.15, 0.18], 0.6, {noSkull:true, s:[1.2, 1, 0.05], eyeSize:1.3, eyeX:0.5, markY:0.75}); return {hd:hd}; },
25: function(B) { var b = yBiped(B, {body:0.55, hr:0.0001, leg:0.18, armO:{spread:-0.25, fwd:-1.0}, head:{noSkull:true, faceless:true, noMark:true}}); var hd = yHead(B, B.root, [0, 0.82, 0.08], 0.55, {eyeY:0.1}); yHorns(B, hd, {curve:true, len:0.55, w:0.13, y:0.7, mat:B.M.grey});
  ySph(B.root, [0, 1.25, -0.45], [0.75, 0.35, 0.22], B.M.grey, [0.3, 0, 0]); return {hd:hd}; },
26: function(B) { var s = ySerpent(B, {r:0.26, n:14, hr:0.32, pts:[[-0.7, 0.2, -0.3], [0.1, 0.22, 0.45], [0.6, 0.25, 0], [0.1, 0.45, -0.35], [-0.1, 0.8, 0], [0.1, 1.1, 0.2]], head:{mouth:'fangs'}}); ySpike(B.root, [-0.75, 0.2, -0.3], 0.35, 0.1, B.M.grey, 0, 1.4); return {hd:s.hd}; },
27: function(B) { var r = yRobe(B, {h:1.5, w:0.6, hr:0.3, hood:true, head:{mat:B.M.bone, mouth:'jaw', mouthW:0.7, eyeMat:B.M.glow}}); yScythe(B, B.root, [-0.62, 0.2, 0.15]); return {hd:r.hd}; },
28: function(B) { var r = yRobe(B, {h:1.4, w:0.6, hr:0.32, arms:false, head:{}}); yHairCurtain(B, r.hd, 15, 1.25); yHairCurtain(B, r.hd, 5, 0.65, {front:true}); return {hd:r.hd}; },
29: function(B) { var q = yQuad(B, {len:0.72, bh:0.4, hr:0.38, snout:1.25, head:{mouth:'fangs', eyeSize:1.15}}); yEars(B, q.hd, {len:0.9, w:0.22}); yNineTails(B, B.root, [-0.55, q.by + 0.15, -0.1], 1.6); return {hd:q.hd}; },
30: function(B) { var b = yBiped(B, {body:0.72, hr:0.55, headY:1.55, arm:0.7, armR:0.2, head:{mouth:'fangs', eyeSize:1.15}}); yHorns(B, b.hd, {curve:true, len:1.15, w:0.17, curl:0.35, mat:B.M.grey});
  part(b.hd.head, geoTorus(), B.M.grey, [0, -0.3, 0.55], [0.13, 0.13, 0.1], [0, 0, 0]); ySph(b.hd.head, [0, -0.22, 0.42], [0.28, 0.2, 0.2], B.M.body); [-1, 1].forEach(function(s) { ySph(B.root, [s * 0.68, 1.62, 0], [0.32, 0.16, 0.3], B.M.dark); }); return {hd:b.hd}; },
31: function(B) { var R = B.root, M = B.M; [-1, 1].forEach(function(s) { yCyl(R, [s * 0.16, 0.35, 0], [0.04, 0.7, 0.04], M.bone); yArm(B, R, s, [0.32, 1.35, 0], 0.65, 0.04, {spread:0.35}); });
  yCyl(R, [0, 1.05, -0.08], [0.04, 0.7, 0.04], M.bone); for (var i = 0; i < 5; i++) yBox(R, [0, 1.3 - i * 0.1, 0], [0.5 - i * 0.04, 0.035, 0.28], M.bone);
  var hd = yHead(B, R, [0, 1.68, 0], 0.27, {mat:M.bone, mouth:'jaw', mouthW:0.6}); return {hd:hd}; },
32: function(B) { var b = yBiped(B, {body:0.3, hr:0.42, leg:0.18, head:{mouth:'fangs'}}); yHorns(B, b.hd, {len:0.35, w:0.12}); ySpear(B, B.root, [0.55, 0.05, 0.15]); return {hd:b.hd}; },
33: function(B) { var r = yRobe(B, {h:1.45, w:0.6, hr:0.3, hem:true, head:{calm:true}}); yHairCurtain(B, r.hd, 11, 0.9); yFan(B, B.root, [-0.65, 1.0, 0.2], 0.5); return {hd:r.hd}; },
34: function(B) { var b = yBiped(B, {body:0.52, hr:0.42, head:{mouth:'fangs'}}); yUniHorn(B, b.hd, 1.0); [-1, 1].forEach(function(s) { ySph(B.root, [s * 0.55, 1.12, 0], [0.22, 0.22, 0.22], B.M.body); }); yGourd(B, B.root, [0.35, 0.45, 0.45]); return {hd:b.hd}; },
35: function(B) { var b = yBiped(B, {body:0.52, hr:0.42, head:{mouth:'fangs'}}); yUniHorn(B, b.hd, 1.0); [-1, 1].forEach(function(s) { ySph(B.root, [s * 0.55, 1.12, 0], [0.22, 0.22, 0.22], B.M.body); }); ySword(B, B.root, [-0.68, 0.6, 0.12], 0.15); return {hd:b.hd}; },
36: function(B) { var s = ySerpent(B, {r:0.15, n:20, hr:0.28, head:{calm:true}}); yHairCurtain(B, s.hd, 9, 0.7); return {hd:s.hd}; },
37: function(B) { var s = ySerpent(B, {r:0.17, n:18, hr:0.3, head:{mouth:'fangs'}}); yCone(s.hd.head, [0, 0.42, -0.05], [0.18, 0.5, 0.18], B.M.dark); return {hd:s.hd}; },
38: function(B) { var R = B.root; yBox(R, [0, 0.85, 0], [0.62, 0.95, 0.38], B.M.body); [-1, 1].forEach(function(s) { yBox(R, [s * 0.16, 0.18, 0], [0.18, 0.4, 0.22], B.M.body); var a = new THREE.Group(); a.position.set(s * 0.4, 1.2, 0.1); R.add(a); yBox(a, [0, 0, 0.35], [0.14, 0.14, 0.7], B.M.body); yBox(a, [0, 0, 0.78], [0.12, 0.08, 0.16], B.M.body); });
  var hd = yHead(B, R, [0, 1.55, 0.04], 0.28, {mouth:'fangs'}); yBox(hd.head, [0, 0.3, 0], [0.42, 0.16, 0.42], B.M.dark); return {hd:hd}; },
39: function(B) { var q = yQuad(B, {len:0.68, bh:0.45, hr:0.5, leg:0.32, head:{mouth:'jaw', eyeSize:1.15}}); yHorns(B, q.hd, {len:0.65, w:0.17}); for (var i = 0; i < 5; i++) ySpike(B.root, [-0.45 + i * 0.22, q.by + 0.4, 0], 0.32, 0.08, B.M.dark, 0, 0.25); return {hd:q.hd}; },
40: function(B) { var b = yBiped(B, {body:0.7, belly:true, hr:0.45, headY:1.5, head:{mouth:'jaw', mouthW:1.3, eyeY:0.15}}); [-1, 1].forEach(function(s) { ySpike(B.root, [s * 0.7, 1.15, -0.1], 0.35, 0.1, B.M.dark, 0, -s * 1.1); }); return {hd:b.hd}; },
41: function(B) { var q = yQuad(B, {len:0.72, bh:0.42, hr:0.42, snout:1.1, claw:true, head:{mouth:'fangs'}}); yEars(B, q.hd, {len:0.45, w:0.22}); yHorns(B, q.hd, {len:0.5, w:0.12, x:0.25}); yBatWings(B, B.root, [0.12, q.by + 0.3, -0.1], 1.0); return {hd:q.hd}; },
42: function(B) { var q = yQuad(B, {len:0.78, bh:0.48, hr:0.42, snout:1.3, head:{mouth:'fangs'}}); [-1, 1].forEach(function(s) { yHorn(q.hd.head, [s * 0.18, -0.25, 0.55], [s * 0.6, 1], 0.4, 0.05, B.M.bone, 0.1); }); for (var i = 0; i < 6; i++) ySpike(B.root, [-0.55 + i * 0.22, q.by + 0.42, 0], 0.4, 0.09, B.M.dark, 0, 0.3); return {hd:q.hd}; },
43: function(B) { var R = B.root; ySph(R, [0, 0.95, 0], [0.75, 0.72, 0.72], B.M.body); for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; ySpike(R, [Math.cos(a) * 0.3, 0.45, Math.sin(a) * 0.3], 0.5, 0.09, B.M.dark, Math.PI - Math.sin(a) * 0.5, Math.cos(a) * 0.5); }
  for (var j = 0; j < 6; j++) { var b = j / 6 * Math.PI * 2 + 0.5; ySpike(R, [Math.cos(b) * 0.62, 1.2, Math.sin(b) * 0.55], 0.35, 0.08, B.M.dark, Math.sin(b) * 0.9, -Math.cos(b) * 0.9); }
  var hd = yHead(B, R, [0, 0.95, 0], 0.74, {noSkull:true, eyeSize:1.1, eyeY:0.05}); return {hd:hd}; },
44: function(B) { var q = yQuad(B, {len:0.72, bh:0.38, hr:0.36, leg:0.45, snout:1.2, head:{mouth:'fangs'}}); yUniHorn(B, q.hd, 1.4); yEars(B, q.hd, {len:0.4, w:0.18, x:0.6});
  for (var i = 0; i < 10; i++) ySph(B.root, [-0.5 + (i % 5) * 0.22, q.by + 0.25 + (i > 4 ? 0.1 : 0), (i > 4 ? -0.15 : 0.15)], [0.16, 0.05, 0.14], B.M.dark, [0.3, 0, 0]); return {hd:q.hd}; },
45: function(B) { var t = yTree(B, {h:1.3, w:0.3, roots:5, faceY:1.0, branches:[[-1, 0.6], [1, 0.6]], head:{markY:0.45}}); var hd = yHead(B, B.root, [0, 1.6, 0], 0.32, {}); yHorns(B, hd, {curve:true, len:0.7, w:0.07, mat:B.M.body, curl:0.1}); return {hd:hd}; },
46: function(B) { var t = yTree(B, {h:1.75, w:0.55, roots:8, canopy:true, faceY:0.48, head:{eyeSize:1.1, mouth:'jaw', mouthW:0.7, markY:0.45}}); var c = t.hd.head; ySph(c, [0, 0, 0.1], [0.42, 0.42, 0.25], B.M.glowSoft); return {hd:t.hd}; },
47: function(B) { var q = yQuad(B, {len:0.68, bh:0.38, hr:0.36, snout:1.2, head:{mouth:'fangs'}}); yEars(B, q.hd, {len:0.8, w:0.2}); yNineTails(B, B.root, [-0.5, q.by + 0.12, -0.1], 1.3); yOrb(B, B.root, [0.95, 0.22, 0.45], 0.16); return {hd:q.hd}; },
48: function(B) { var s = ySerpent(B, {r:0.26, n:16, hr:0.38, pts:[[-0.9, 0.2, -0.3], [-0.1, 0.22, 0.5], [0.7, 0.25, 0.1], [0.3, 0.35, -0.45], [-0.2, 0.75, -0.2], [0, 1.25, 0.1], [0.2, 1.55, 0.25]], head:{mouth:'jaw', mouthW:0.9, s:[1, 0.9, 1.25]}}); return {hd:s.hd}; },
49: function(B) { var s = ySerpent(B, {r:0.17, n:20, hr:0.32, fins:true, head:{mouth:'fangs', s:[1, 0.85, 1.3]}}); yHorns(B, s.hd, {len:0.6, w:0.1}); return {hd:s.hd}; },
50: function(B) { var b = yBiped(B, {body:0.75, hr:0.38, headY:1.65, arm:0.75, armR:0.22, head:{mouth:'fangs'}}); yHorns(B, b.hd, {len:0.5, w:0.15}); yClub(B, B.root, [0.95, 0.85, 0.1]); return {hd:b.hd}; },
51: function(B) { var R = B.root; yBox(R, [0, 0.85, 0], [0.62, 1.2, 0.4], B.M.body, [0, 0, 0.08]); [-1, 1].forEach(function(s) { yArm(B, R, s, [0.36, 1.35, 0.05], 0.85, 0.08, {spread:0.12, claws:true, clawK:1.3}); });
  var hd = yHead(B, R, [0.12, 1.75, 0], 0.32, {mouth:'scream'}); hd.head.rotation.z = -0.4; return {hd:hd, headAmp:0.4}; },
52: function(B) { var R = B.root; var hd = yHead(B, R, [0, 1.55, 0], 0.42, {mouth:'fangs'});
  for (var k = -1; k <= 1; k++) { var g = new THREE.Group(); g.position.set(k * 0.12, 1.15, 0); R.add(g); for (var i = 0; i < 7; i++) ySph(g, [Math.sin(i * 0.9 + k) * 0.06, -i * 0.13, 0], [0.06 - i * 0.004, 0.06 - i * 0.004, 0.06 - i * 0.004], B.M.body); yTrack(B, g, 0.12, 2.2, k); }
  return {hd:hd, float:true}; },
53: function(B) { var r = yRobe(B, {h:1.45, w:0.7, hr:0.32, head:{mouth:'fangs'}}); [-1, 1].forEach(function(s) { yCone(B.root, [s * 0.28, 1.6, -0.1], [0.22, 0.45, 0.06], B.M.body, [0, 0, s * 0.5]); }); yEars(B, r.hd, {len:0.45, w:0.13, tilt:0.9}); return {hd:r.hd}; },
54: function(B) { var b = yBiped(B, {body:0.5, by:1.2, leg:0.32, hr:0.4, arm:0.75, armR:0.13, armO:{claws:true, spread:0.3}, head:{mouth:'fangs'}}); ySph(b.hd.head, [0, -0.15, 0.38], [0.2, 0.16, 0.25], B.M.body); yEars(B, b.hd, {len:0.6, w:0.18}); return {hd:b.hd}; },
55: function(B) { var b = yBiped(B, {body:0.36, by:1.25, leg:0.3, hr:0.34, head:{calm:true}}); yHorns(B, b.hd, {curve:true, len:0.45, w:0.09, curl:0.3}); yBatWings(B, B.root, [0.18, 1.0, -0.15], 1.05); yTail(B, B.root, [0, 0.45, -0.25], [[0, 0, 0], [0.2, -0.2, -0.35], [0.45, -0.1, -0.5], [0.5, 0.2, -0.45]], 0.05); return {hd:b.hd}; },
56: function(B) { var b = yBiped(B, {body:0.52, hr:0.38, head:{mouth:'fangs'}}); yHorns(B, b.hd, {curve:true, len:0.8, w:0.13, curl:0.45}); yBatWings(B, B.root, [0.25, 1.05, -0.2], 1.2); return {hd:b.hd}; },
57: function(B) { var r = yRobe(B, {h:1.5, w:0.6, hr:0.32, hem:true, armO:{spread:1.1, claws:true}, head:{mouth:'scream'}}); yHairCurtain(B, r.hd, 15, 1.2); return {hd:r.hd}; },
58: function(B) { var q = yQuad(B, {len:0.7, bh:0.4, hr:0.38, leg:0.38, snout:1.3, claw:true, head:{mouth:'jaw', mouthW:0.8}}); yEars(B, q.hd, {len:0.55, w:0.2}); for (var i = 0; i < 7; i++) ySpike(B.root, [-0.6 + i * 0.2, q.by + 0.35, 0], 0.32 + (i % 2) * 0.1, 0.08, B.M.dark, 0, 0.3); return {hd:q.hd}; },
59: function(B) { var b = yBiped(B, {body:0.36, by:1.6, leg:0.5, hr:0.34, arm:1.05, armR:0.09, armO:{claws:true, clawK:1.5, spread:0.25}, head:{}}); [-1, 1].forEach(function(s) { var g = new THREE.Group(); g.position.set(s * 0.2, 0.25, 0); b.hd.head.add(g);
    yTube(g, [[0, 0, 0], [s * 0.25, 0.45, 0], [s * 0.45, 0.8, -0.05]], 0.05, 0.015, B.M.dark); yTube(g, [[s * 0.15, 0.3, 0], [s * 0.42, 0.42, 0.05]], 0.03, 0.01, B.M.dark); yTube(g, [[s * 0.3, 0.58, 0], [s * 0.15, 0.85, 0]], 0.03, 0.01, B.M.dark); }); return {hd:b.hd}; },
60: function(B) { var b = yBiped(B, {body:0.62, hr:0.44, arm:0.65, armR:0.17, armO:{claws:true, clawK:1.4, spread:0.6}, head:{mouth:'jaw', mouthW:0.8}}); yHorns(B, b.hd, {curve:true, len:0.85, w:0.14, curl:0.2}); return {hd:b.hd}; },
61: function(B) { var R = B.root; yTube(R, [[0, 0.05, 0], [0.25, 0.3, 0.1], [-0.2, 0.6, 0], [0.05, 0.95, 0]], 0.05, 0.3, B.M.body, 0.7); ySph(R, [0, 1.2, 0], [0.48, 0.42, 0.38], B.M.body);
  [-1, 1].forEach(function(s) { yArm(B, R, s, [0.42, 1.38, 0.05], 0.5, 0.13, {spread:-0.4, fwd:-1.2}); });
  var hd = yHead(B, R, [0, 1.85, 0.03], 0.32, {mouth:'fangs'}); yCone(hd.head, [0, 0.38, -0.05], [0.08, 0.3, 0.08], B.M.dark); yFlame(B, R, [0, 0.05, 0], 0.25); return {hd:hd, float:true}; },
62: function(B) { var q = yQuad(B, {len:0.68, bh:0.42, hr:0.38, leg:0.35, snout:1.3, head:{mouth:'fangs'}}); yHorns(B, q.hd, {curve:true, len:1.1, w:0.14, curl:0.55, mat:B.M.dark});
  var tg = new THREE.Group(); tg.position.set(0, -0.3, 0.55); q.hd.head.add(tg); ySph(tg, [0, -0.3, 0.06], [0.06, 0.32, 0.03], B.M.grey, [0.25, 0, 0]); yTrack(B, tg, 0.12, 3); return {hd:q.hd}; },
63: function(B) { var b = yBiped(B, {body:0.45, by:1.1, leg:0.3, hr:0.34, arm:0.85, armR:0.1, armO:{claws:true, clawK:1.6, spread:0.15, fwd:-0.5}, head:{mouth:'jaw', mouthW:0.6}}); b.hd.head.position.z += 0.25; b.hd.head.position.y -= 0.18;
  for (var i = 0; i < 4; i++) yBox(B.root, [0, 1.0 - i * 0.11, 0.38], [0.42 - i * 0.04, 0.03, 0.06], B.M.bone); return {hd:b.hd}; },
64: function(B) { var R = B.root; var gg = sharedGeo('ghost', function() { var pts = []; for (var i = 0; i <= 20; i++) { var u = i / 20; pts.push(new THREE.Vector2(0.55 * Math.pow(Math.sin(u * Math.PI * 0.5), 0.6) * (1 + 0.08 * Math.sin(u * 20)), u * 1.1)); } return new THREE.LatheGeometry(pts.reverse(), 24); });
  part(R, gg, B.M.body, [0, 0.35, 0], [1, 1, 1]); var hd = yHead(B, R, [0, 1.55, 0], 0.45, {mouth:'slit', mouthW:0.5}); yWisps(B, 5, 0.85, 0.3, true); return {hd:hd, float:true}; }
};

/* ================================================================
   ★ v1.89: dấu hiệu độ hiếm — nhìn là biết ngay
   Hiếm: vòng linh khí xoay quanh thân + 4 quả cầu bay quỹ đạo.
   Huyền thoại: thêm 2 đầu phụ (3 đầu), xòe 9 đuôi, vòng bát quái
   khổng lồ xoay sau lưng và vương miện lửa trên đầu.
   ================================================================ */
var YEU_NINE_TAILED = {2:1, 29:1};          /* vốn đã có 9 đuôi */
var YEU_NO_EXTRA_HEAD = {18:1, 21:1, 24:1}; /* đầu là cả thân / bức tường */
var YEU_TRIGRAM_LINES = ['111', '110', '101', '100', '011', '010', '001', '000'];
function yRingGeo(t) { return sharedGeo('yRing' + t, function() { return new THREE.TorusGeometry(1, t, 8, 72); }); }
function ySpin(B, g, speed, axis) { g.userData.spin = speed; g.userData.axis = axis || 'y'; g.userData.r0 = g.rotation[axis || 'y']; B.spins.push(g); return g; }
function yeuRarityFx(B, built) {
  var r = B.rarity;
  if (r !== 'rare' && r !== 'legendary') return;
  var R = B.root, M = B.M;
  R.updateMatrixWorld(true);
  var box = new THREE.Box3().setFromObject(R), size = box.getSize(new THREE.Vector3());
  var H = size.y, W = Math.max(size.x, size.z), cy = box.min.y + H * 0.45;
  var hd = built.hd, hp = new THREE.Vector3(0, H * 0.8, 0), hr = 0.35;
  /* vòng, cầu, bát quái nằm trong nhóm fx: không tính vào khung camera */
  var FX = new THREE.Group(); R.add(FX); built.fx = FX;
  if (hd && hd.head) { hd.head.getWorldPosition(hp); hr = hd.h.r || hr; }

  /* Vòng linh khí nghiêng + quả cầu quỹ đạo (cả Hiếm và Huyền thoại) */
  var ringR = Math.max(0.65, W * 0.55);
  var ring = new THREE.Group(); ring.position.set(0, cy, 0); ring.rotation.x = Math.PI / 2 - 0.28; FX.add(ring);
  part(ring, yRingGeo(0.018), M.glow, [0, 0, 0], [ringR, ringR, ringR]);
  part(ring, yRingGeo(0.05), M.glowSoft, [0, 0, 0], [ringR, ringR, ringR]);
  ySpin(B, ring, 0.6, 'z');
  var orbit = new THREE.Group(); orbit.position.set(0, cy + H * 0.12, 0); FX.add(orbit);
  var nOrb = r === 'legendary' ? 6 : 4;
  for (var i = 0; i < nOrb; i++) { var a = i / nOrb * Math.PI * 2; yOrb(B, orbit, [Math.cos(a) * ringR * 1.1, Math.sin(a * 2) * 0.12, Math.sin(a) * ringR * 1.1], 0.07); }
  ySpin(B, orbit, -1.1, 'y');
  if (r !== 'legendary') return;

  /* 3 đầu: thêm 2 đầu phụ hai bên, cổ nối về vai */
  if (hd && hd.head && !YEU_NO_EXTRA_HEAD[B.yeuN]) {
    var r2 = hr * 0.78;
    [-1, 1].forEach(function(sd) {
      var p = [hp.x + sd * hr * 1.55, hp.y - hr * 0.3, hp.z - hr * 0.3];
      yTube(R, [[hp.x + sd * hr * 0.4, hp.y - hr * 1.3, hp.z - hr * 0.2], [hp.x + sd * hr * 1.0, hp.y - hr * 0.9, hp.z - hr * 0.3], [p[0], p[1] - r2 * 0.5, p[2]]], r2 * 0.42, r2 * 0.32, M.body);
      var h2 = yHead(B, R, p, r2, {mouth:'fangs', noMark:true});
      h2.head.rotation.set(0.05, sd * 0.55, -sd * 0.22);
      [-1, 1].forEach(function(s2) { yHorn(h2.head, [s2 * r2 * 0.4, r2 * 0.75, 0], [s2 * 0.35, 1], r2 * 0.7, r2 * 0.12, M.bone, 0.2); });
      B.extraEyes = B.extraEyes.concat(h2.eyes);
    });
  }
  /* 9 đuôi xòe sau lưng */
  if (!YEU_NINE_TAILED[B.yeuN]) yNineTails(B, R, [0, Math.max(0.35, H * 0.3), -Math.max(0.3, size.z * 0.4)], Math.max(0.9, H * 0.55));
  /* Vòng bát quái khổng lồ sau lưng: 8 quái phát sáng */
  var bg = new THREE.Group(), BR = Math.max(0.85, H * 0.48);
  bg.position.set(0, box.min.y + H * 0.6, -Math.max(0.55, size.z * 0.6)); FX.add(bg);
  part(bg, yRingGeo(0.022), M.glow, [0, 0, 0], [BR, BR, BR]); part(bg, yRingGeo(0.06), M.glowSoft, [0, 0, 0], [BR, BR, BR]);
  part(bg, yRingGeo(0.025), M.glow, [0, 0, 0], [BR * 0.62, BR * 0.62, BR * 0.62]);
  YEU_TRIGRAM_LINES.forEach(function(L, k) {
    var a = k / 8 * Math.PI * 2, gg = new THREE.Group();
    gg.position.set(Math.cos(a) * BR * 0.81, Math.sin(a) * BR * 0.81, 0); gg.rotation.z = a - Math.PI / 2; bg.add(gg);
    var w = BR * 0.26, lh = w * 0.13;
    for (var j = 0; j < 3; j++) {
      var yy = (j - 1) * lh * 2.4;
      if (L.charAt(j) === '1') yBox(gg, [0, yy, 0], [w, lh, lh], M.glow);
      else { yBox(gg, [-w * 0.3, yy, 0], [w * 0.4, lh, lh], M.glow); yBox(gg, [w * 0.3, yy, 0], [w * 0.4, lh, lh], M.glow); }
    }
  });
  ySpin(B, bg, 0.35, 'z');
  /* Vương miện lửa trên đầu chính */
  if (hd && hd.head) for (var c = 0; c < 5; c++) {
    var ca = (c - 2) * 0.38;
    yFlame(B, hd.head, [Math.sin(ca) * hr * 0.75, hr * (1.05 + Math.cos(ca) * 0.1), -hr * 0.1], 0.1 + (c === 2 ? 0.05 : 0));
  }
}

function yeuBuilder(B) {
  var f = YEU_BUILD[B.yeuN] || YEU_BUILD[1];
  var built = f(B) || {};
  if (B.spins) yeuRarityFx(B, built);
  built.noHalo = true;
  if (!built.lightK) built.lightK = 0.6;
  if (built.yaw === undefined) built.yaw = -0.28;
  return built;
}

/* SVG dự phòng khi máy không chạy được WebGL */
function yeuSvg(creature, size) {
  var c = YEU_COLOR[creature.element] || '#fff', L = String(creature.lines || '111111'), bars = '';
  for (var i = 0; i < 6; i++) {
    var y = 92 - i * 7;
    bars += L.charAt(i) === '1' ? '<rect x="86" y="' + y + '" width="28" height="3.5" fill="' + c + '"/>'
      : '<rect x="86" y="' + y + '" width="11" height="3.5" fill="' + c + '"/><rect x="103" y="' + y + '" width="11" height="3.5" fill="' + c + '"/>';
  }
  return '<svg viewBox="0 0 200 200" width="' + size + '" height="' + size + '" xmlns="http://www.w3.org/2000/svg">'
    + '<ellipse cx="100" cy="182" rx="60" ry="8" fill="#000" opacity=".5"/>'
    + '<path d="M50,180 C40,120 60,60 100,58 C140,60 160,120 150,180Z" fill="#141418" stroke="' + c + '" stroke-width="2"/>'
    + '<path d="M70,150 l14,-18 l-6,-12 M128,160 l-10,-20 l8,-14" stroke="' + c + '" stroke-width="2" fill="none"/>'
    + bars
    + '<path d="M72,112 L94,118 L72,122Z M128,112 L106,118 L128,122Z" fill="' + c + '"/>'
    + '</svg>';
}
