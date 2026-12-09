/* ============================================================
   THÚ BÔNG VẢI VỤN — 15 linh thú (v1.61)
   - Mỗi linh thú ghép từ mảnh vải: caro, chấm bi, sọc, sao, tim,
     kẻ ô, nỉ trơn, satin vàng + đường chỉ khâu
   - Mắt chibi kiểu hộp mù (bốc ngẫu nhiên — xem eyebox.js), 6 bậc:
     0 Thường      : mắt in tròn 1 chấm sáng, hoặc mắt hí lờ đờ
     1 Khá         : chấm sáng đôi, viền đậm
     2 Tốt         : oval dọc long lanh, tròng ombré + vệt sáng đáy
     3 Hiếm        : chấm sáng hình hoạ tiết theo hệ, kim tuyến nhẹ
     4 Huyền Thoại : tròng hai màu — galaxy, đồng tử sao hoặc tim
     5 Thần        : phát sáng + hoạ tiết hệ + đồng tử nhìn theo ngón tay
   Nạp sau creature-3d.js (dùng các hàm dựng hình chung ở đó)
   ============================================================ */
for (var _fi = 1; _fi <= 15; _fi++) FABRIC_IDS[_fi] = true;

var FAB_THREAD = '#4A3A4A';
var FAB_SPECS = {
  ging:['gingham', '#FFFFFF', '#F26D6D'],
  gingM:['gingham', '#FFFFFF', '#F27BB0'],
  gingR:['gingham', '#FFFFFF', '#E0403A'],
  gingY:['gingham', '#FFFFFF', '#F2B53A'],
  dots:['dots', '#7FD6B4', '#FFFFFF'],
  dotsR:['dots', '#E8504A', '#FF9C8A'],
  dotsP:['dots', '#F7A8C0', '#FFFFFF'],
  stripe:['stripes', '#7CC6EE', '#FFFFFF'],
  stripeR:['stripes', '#E8504A', '#FF9A7A'],
  stars:['stars', '#C9B3F2', '#8E6BD8'],
  starsO:['stars', '#FF9A5C', '#FFE38A'],
  plaid:['plaid', '#FFE38A', '#E8B34A'],
  plaidO:['plaid', '#FF9A4D', '#D9481F'],
  hearts:['hearts', '#FFD2BF', '#F08080'],
  teal:['felt', '#2FA9A0'], cream:['felt', '#FFF4DC'], red:['felt', '#E8504A'], orange:['felt', '#FF8A3D'],
  brown:['felt', '#6B4226'], coral:['felt', '#F36B5B'], dteal:['felt', '#1F7F86'], pink:['felt', '#F7A8C0'],
  peach:['felt', '#FFC4A8'], blue:['felt', '#5AA9E6'], green:['felt', '#6CC27A'], lilac:['felt', '#C9B3F2'],
  mint:['felt', '#8FDCC0'], yellow:['felt', '#FFD866'],
  gold:['satin', '#E3A52A'], ivory:['satin', '#FFF1D6'], gsatin:['satin', '#7CCB86'], bsatin:['satin', '#7FC4F0']
};

var _V = function(a) { return a.isVector3 ? a.clone() : new THREE.Vector3(a[0], a[1], a[2]); };
var _UP = window.THREE ? new THREE.Vector3(0, 1, 0) : null, _FWD = window.THREE ? new THREE.Vector3(0, 0, 1) : null;


/* ---------------- Chất liệu ---------------- */
function fabMat(B, name, d, o) {
  d = d || 1;
  var key = name + '|' + d + (o && o.side ? '|ds' : '');
  if (B.fmc[key]) return B.fmc[key];
  var sp = FAB_SPECS[name] || FAB_SPECS.cream, m;
  if (sp[0] === 'satin') {
    var c = new THREE.Color(sp[1]).multiplyScalar(0.62);
    m = satinMat(sp[1], '#' + c.getHexString());
  } else {
    m = fabricMat(sp[0], sp[1], sp[2] || sp[1], FAB_THREAD, {density:d});
  }
  if (o && o.side) m.side = THREE.DoubleSide;
  B.fmc[key] = m;
  return m;
}

/* ---------------- Đường chỉ (gộp thành InstancedMesh) ---------------- */
function fabDash(B, parent, p, tan, nrm, len) {
  var z = nrm.clone().normalize();
  var x = tan.clone().sub(z.clone().multiplyScalar(tan.dot(z))).normalize();
  if (!isFinite(x.x) || x.lengthSq() < 0.5) return;
  var y = new THREE.Vector3().crossVectors(z, x);
  var m = new THREE.Matrix4().makeBasis(x, y, z);
  m.scale(new THREE.Vector3(len, 0.0065, 0.006));
  m.setPosition(p);
  var set = B.stitchSets.find(function(s) { return s.parent === parent; });
  if (!set) { set = {parent:parent, list:[]}; B.stitchSets.push(set); }
  set.list.push(m);
}
function fabDashes(B, parent, pts, nrmFn, fill) {
  for (var i = 0; i < pts.length; i++) {
    var a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    var tan = b.clone().sub(a);
    var sp = tan.length() / (i === 0 || i === pts.length - 1 ? 1 : 2);
    fabDash(B, parent, pts[i], tan, nrmFn(pts[i]), sp * (fill || 0.3));
  }
}
function fabFinish(B) {
  B.stitchSets.forEach(function(s) {
    var im = new THREE.InstancedMesh(geoSphereLow(), B.stitchMat, s.list.length);
    for (var i = 0; i < s.list.length; i++) im.setMatrixAt(i, s.list[i]);
    im.frustumCulled = false;
    s.parent.add(im);
  });
  B.stitchSets = [];
}

/* ---------------- Khối bông (elip) + mảnh vá ---------------- */
function fBlob(B, parent, mat, pos, r, rot, seamYaw) {
  var g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  if (rot) g.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(g);
  var s = new THREE.Group();
  s.scale.set(r[0], r[1], r[2]);
  g.add(s);
  var mesh = new THREE.Mesh(geoSphere(), mat);
  mesh.rotation.y = seamYaw === undefined ? 0.6 : seamYaw;
  s.add(mesh);
  return {g:g, s:s, r:r, mesh:mesh};
}
function blobNrm(blob) {
  var r = blob.r;
  return function(p) { return new THREE.Vector3(p.x / (r[0] * r[0]), p.y / (r[1] * r[1]), p.z / (r[2] * r[2])); };
}
function blobPt(blob, u, k) {
  return new THREE.Vector3(u.x * blob.r[0] * k, u.y * blob.r[1] * k, u.z * blob.r[2] * k);
}

/* Chỏm cầu: mode 'd' = decal (uv phẳng 0..1), 'f' = vải (cùng mật độ với khối cầu) */
function capGeo(theta, mode) {
  return sharedGeo('fcap' + theta.toFixed(3) + mode, function() {
    var g = new THREE.SphereGeometry(1, 30, 10, 0, Math.PI * 2, 0, theta);
    g.rotateX(Math.PI / 2);
    var p = g.attributes.position, uv = g.attributes.uv, st = Math.sin(theta);
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i);
      if (mode === 'd') uv.setXY(i, 0.5 + x / (2 * st), 0.5 + y / (2 * st));
      else uv.setXY(i, x / (Math.PI * 2) + 0.25, y / Math.PI + 0.5);
    }
    return g;
  });
}
function capBasis(d) {
  var u = Math.abs(d.y) < 0.95 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  u = new THREE.Vector3().crossVectors(u, d).normalize();
  var w = new THREE.Vector3().crossVectors(d, u);
  return [u, w];
}
/* Mảnh vá tròn lên khối bông: dir hướng tâm mảnh (toạ độ cầu đơn vị), t = bán góc */
function fCap(B, blob, dir, t, mat, o) {
  o = o || {};
  var d = _V(dir).normalize();
  var m = new THREE.Mesh(capGeo(t, o.decal ? 'd' : 'f'), mat);
  m.quaternion.setFromUnitVectors(_FWD, d);
  if (o.roll) m.rotateZ(o.roll);
  var k = o.lift || 1.016;
  m.scale.set(k, k, k);
  blob.s.add(m);
  if (!o.decal && o.stitch !== false) {
    var bs = capBasis(d), pts = [], kk = k + 0.006, ta = t * 0.86;
    var circ = 2 * Math.PI * Math.sin(ta) * (blob.r[0] + blob.r[1] + blob.r[2]) / 3;
    var n = Math.max(10, Math.round(circ / 0.042));
    for (var i = 0; i <= n; i++) {
      var a = i / n * Math.PI * 2;
      var u = d.clone().multiplyScalar(Math.cos(ta))
        .add(bs[0].clone().multiplyScalar(Math.cos(a) * Math.sin(ta)))
        .add(bs[1].clone().multiplyScalar(Math.sin(a) * Math.sin(ta)));
      pts.push(blobPt(blob, u, kk));
    }
    fabDashes(B, blob.g, pts, blobNrm(blob));
  }
  return m;
}
/* Đường khâu chạy giữa 2 hướng trên khối bông (cung lớn) */
function fSeam(B, blob, from, to, k) {
  var a = _V(from).normalize(), b = _V(to).normalize(), pts = [];
  var ang = a.angleTo(b), circ = ang * (blob.r[0] + blob.r[1] + blob.r[2]) / 3;
  var n = Math.max(4, Math.round(circ / 0.042)), q = new THREE.Quaternion(), full = new THREE.Quaternion().setFromUnitVectors(a, b);
  for (var i = 0; i <= n; i++) {
    q.identity().slerp(full, i / n);
    pts.push(blobPt(blob, a.clone().applyQuaternion(q), (k || 1) + 0.008));
  }
  fabDashes(B, blob.g, pts, blobNrm(blob));
}
/* Vòng khâu quanh khối theo vĩ tuyến (nối 2 mảnh vải trên/dưới) */
function fRingSeam(B, blob, lat, a0, a1) {
  var pts = [], cy = Math.sin(lat), cr = Math.cos(lat);
  a0 = a0 === undefined ? 0 : a0; a1 = a1 === undefined ? Math.PI * 2 : a1;
  var circ = (a1 - a0) * cr * (blob.r[0] + blob.r[2]) / 2, n = Math.max(6, Math.round(circ / 0.042));
  for (var i = 0; i <= n; i++) {
    var a = a0 + (a1 - a0) * i / n;
    pts.push(blobPt(blob, new THREE.Vector3(Math.sin(a) * cr, cy, Math.cos(a) * cr), 1.008));
  }
  fabDashes(B, blob.g, pts, blobNrm(blob));
}
/* Mảnh vải chỏm (che cả nửa dưới/trên khối): dir + bán góc lớn */
function fShell(B, blob, dir, t, mat, stitch) {
  return fCap(B, blob, dir, t, mat, {lift:1.012, stitch:stitch !== false});
}

/* ---------------- Hình khối định hướng ---------------- */
function fAlong(obj, a, b) {
  var A = _V(a), Bv = _V(b), d = Bv.clone().sub(A), len = d.length();
  obj.position.copy(A).add(Bv).multiplyScalar(0.5);
  obj.quaternion.setFromUnitVectors(_UP, d.normalize());
  return len;
}
/* Ball: quả bông tròn */
function fBall(parent, mat, pos, r, sq) {
  var m = new THREE.Mesh(geoSphere(), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  var s = Array.isArray(r) ? r : [r, r * (sq || 1), r];
  m.scale.set(s[0], s[1], s[2]);
  m.rotation.y = pos[0] * 7 + pos[1] * 3;
  parent.add(m);
  return m;
}
/* Nón nhọn (gai, sừng, mỏ) từ base tới tip */
function fCone(parent, mat, base, tip, r, flat) {
  var m = new THREE.Mesh(geoCone(20), mat);
  parent.add(m);
  var len = fAlong(m, base, tip);
  m.scale.set(r, len, r * (flat || 1));
  return m;
}
/* Giọt (tai, lông vũ, cánh hoa, móng): gốc tròn ở base, nhọn ở tip */
function fTear(parent, mat, base, tip, w, flat, roll) {
  var m = new THREE.Mesh(geoTear(), mat);
  parent.add(m);
  var A = _V(base), Bv = _V(tip), d = Bv.clone().sub(A), len = d.length();
  m.position.copy(A);
  m.quaternion.setFromUnitVectors(_UP, d.normalize());
  if (roll) m.rotateY(roll);
  m.scale.set(w, len, w * (flat || 1));
  return m;
}
/* Chi: quả bông thuôn dài giữa 2 điểm */
function fLimb(parent, mat, a, b, r) {
  var m = new THREE.Mesh(geoSphere(), mat);
  parent.add(m);
  var len = fAlong(m, a, b);
  m.scale.set(r, len / 2 + r * 0.25, r);
  return m;
}
/* Chuỗi quả bông dọc theo đường cong (đuôi, tay chân, bờm) */
function fChain(parent, pts, n, r0, r1, mats, sq) {
  var curve = new THREE.CatmullRomCurve3(pts.map(_V)), out = [];
  for (var i = 0; i < n; i++) {
    var u = n === 1 ? 0 : i / (n - 1), p = curve.getPointAt(u), r = r0 + (r1 - r0) * u;
    var m = new THREE.Mesh(geoSphere(), mats[i % mats.length]);
    m.position.copy(p);
    m.quaternion.setFromUnitVectors(_UP, curve.getTangentAt(u));
    m.rotateY(i * 1.7);
    m.scale.set(r, r * (sq || 0.88), r);
    parent.add(m);
    out.push(m);
  }
  return out;
}
/* Dải ruy băng phẳng theo đường cong; nrm = pháp tuyến mặt dải; notch = khấc đuôi én */
function fRibbon(parent, mat, pts, w0, w1, nrm, notch) {
  var curve = new THREE.CatmullRomCurve3(pts.map(_V)), N = 28, len = curve.getLength();
  var pos = [], uv = [], idx = [], nv = _V(nrm || [0, 0, 1]).normalize();
  for (var i = 0; i <= N; i++) {
    var u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    var side = new THREE.Vector3().crossVectors(t, nv).normalize();
    var w = (w0 + (w1 - w0) * u) * (1 - Math.pow(u, 6) * 0.15);
    var back = i === N && notch ? t.clone().multiplyScalar(-w * notch) : new THREE.Vector3();
    [-1, 0, 1].forEach(function(k) {
      var q = p.clone().add(side.clone().multiplyScalar(k * w));
      if (k === 0) q.add(back);
      pos.push(q.x, q.y, q.z);
      uv.push((k + 1) * w / 3.14, u * len / 3.14);
    });
    if (i < N) {
      var b = i * 3;
      idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4, b + 1, b + 4, b + 2, b + 2, b + 4, b + 5);
    }
  }
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  var m = new THREE.Mesh(g, mat);
  parent.add(m);
  return m;
}
function fRing(parent, mat, pos, R, tube, rot) {
  var m = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 12, 48), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}
/* Vầng hào quang satin (huyền thoại) — trả về để vòng lặp xoay */
function fHalo(B, hd, mat, y, R) {
  var halo = new THREE.Group();
  halo.position.set(0, headTop(hd) + (y || 0.3), -0.08);
  halo.rotation.x = Math.PI / 2 - 0.35;
  hd.head.add(halo);
  R = R || 0.3;
  fRing(halo, mat, [0, 0, 0], R, 0.04);
  for (var i = 0; i < 8; i++) {
    var a = i / 8 * Math.PI * 2;
    fBall(halo, B.fm(i % 2 ? 'stars' : 'ging', 0.3), [Math.cos(a) * R, Math.sin(a) * R, 0], 0.045);
  }
  return halo;
}
/* Nhóm xoay có lưu tư thế gốc */
function fGroup(parent, pos, rot) {
  var g = new THREE.Group();
  if (pos) g.position.set(pos[0], pos[1], pos[2]);
  if (rot) g.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(g);
  return g;
}
/* Tai: nhóm xoay ở gốc để vẫy/cụp theo tâm trạng */
function fEar(B, hd, ux, uy, mat, len, w, flat, tilt, cone) {
  var R = hd.blob.r, u = new THREE.Vector3(ux, uy, Math.sqrt(Math.max(0, 1 - ux * ux - uy * uy)) * 0.55).normalize();
  var g = fGroup(hd.head, [u.x * R[0] * 0.96, u.y * R[1] * 0.96, u.z * R[2] * 0.96], [-0.15, 0, -ux * (tilt || 0.6)]);
  g.userData.baseX = g.rotation.x;
  if (cone) fCone(g, mat, [0, -0.02, 0], [0, len, 0], w, flat);
  else fTear(g, mat, [0, -0.04, 0], [0, len, 0], w, flat);
  B.ears.push(g);
  return g;
}

/* ---------------- Mắt blind-box ---------------- */
function shadeHex(hex, k) {
  var c = new THREE.Color(hex);
  if (k < 1) c.multiplyScalar(k); else c.lerp(new THREE.Color('#ffffff'), k - 1);
  return 'rgb(' + Math.round(c.r * 255) + ',' + Math.round(c.g * 255) + ',' + Math.round(c.b * 255) + ')';
}
function eyeSpark(g, x, y, r, col) {
  g.fillStyle = col || '#fff';
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x + r * 0.14, y - r * 0.14, x + r, y);
  g.quadraticCurveTo(x + r * 0.14, y + r * 0.14, x, y + r);
  g.quadraticCurveTo(x - r * 0.14, y + r * 0.14, x - r, y);
  g.quadraticCurveTo(x - r * 0.14, y - r * 0.14, x, y - r);
  g.fill();
}
function eyeMotif(g, el, x, y, r, col) {
  g.save();
  g.translate(x, y);
  g.fillStyle = col || 'rgba(255,255,255,0.85)';
  g.strokeStyle = col || 'rgba(255,255,255,0.85)';
  g.lineWidth = r * 0.28;
  g.lineCap = 'round';
  if (el === 'KIM') fabricStar(g, 0, 0, r);
  else if (el === 'HOA') {
    g.beginPath();
    g.moveTo(0, -r);
    g.bezierCurveTo(r * 0.9, -r * 0.1, r * 0.7, r * 0.8, 0, r * 0.85);
    g.bezierCurveTo(-r * 0.7, r * 0.8, -r * 0.9, -r * 0.1, 0, -r);
    g.fill();
  } else if (el === 'THO') fabricHeart(g, 0, 0, r * 0.9);
  else if (el === 'MOC') {
    for (var i = 0; i < 4; i++) {
      var a = i * Math.PI / 2 + Math.PI / 4;
      g.beginPath(); g.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.42, 0, Math.PI * 2); g.fill();
    }
  } else {
    g.beginPath();
    g.moveTo(-r, r * 0.15);
    g.bezierCurveTo(-r * 0.5, -r * 0.6, 0, r * 0.6, r * 0.5, -r * 0.1);
    g.stroke();
    g.beginPath();
    g.moveTo(-r * 0.7, r * 0.65);
    g.bezierCurveTo(-r * 0.25, 0, r * 0.2, r * 1.0, r * 0.75, r * 0.4);
    g.stroke();
  }
  g.restore();
}
function eyeLashes(g, cx, cy, rx, ry, side, s, n) {
  g.strokeStyle = '#2A1B22';
  g.lineCap = 'round';
  for (var i = 0; i < n; i++) {
    var a = -Math.PI / 2 + side * (0.75 + i * 0.32);
    var x0 = cx + Math.cos(a) * rx * 0.98, y0 = cy + Math.sin(a) * ry * 0.98;
    var x1 = cx + Math.cos(a - side * 0.12) * rx * 1.32, y1 = cy + Math.sin(a - side * 0.12) * ry * 1.2;
    g.lineWidth = s * (0.028 - i * 0.005);
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + side * s * 0.02, (y0 + y1) / 2, x1, y1 - s * 0.01); g.stroke();
  }
}
/* Mắt hộp mù — E = {t: bậc 0..5, iris, iris2, v: biến thể, el: hệ}
   layer: 'all' (mắt thường) | 'base' | 'pupil' | 'shine' (3 lớp của mắt Thần) */
function eyeEllipse(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
function eyeIrisGrad(g, E, ix, iy, irx, iry, k) {
  var gr = g.createLinearGradient(0, iy - iry, 0, iy + iry), two = E.t >= 4;
  gr.addColorStop(0, shadeHex(two ? E.iris2 : E.iris, 0.3 * (k || 1)));
  gr.addColorStop(0.5, shadeHex(two ? E.iris2 : E.iris, 0.85));
  gr.addColorStop(two ? 0.62 : 0.55, shadeHex(E.iris, 0.9));
  gr.addColorStop(1, shadeHex(E.iris, 1.5));
  return gr;
}
function eyeBottomGlow(g, ix, iy, irx, iry, a) {
  var gr = g.createRadialGradient(ix, iy + iry * 0.6, 0, ix, iy + iry * 0.6, irx * 0.95);
  gr.addColorStop(0, 'rgba(255,255,235,' + a + ')');
  gr.addColorStop(1, 'rgba(255,255,235,0)');
  g.fillStyle = gr;
  eyeEllipse(g, ix, iy, irx, iry); g.fill();
}
function eyeGalaxy(g, E, ix, iy, irx, iry) {
  g.save();
  eyeEllipse(g, ix, iy, irx, iry); g.clip();
  var gr = g.createLinearGradient(0, iy - iry, 0, iy + iry);
  gr.addColorStop(0, '#120A2E'); gr.addColorStop(0.55, shadeHex(E.iris2, 0.55)); gr.addColorStop(1, shadeHex(E.iris, 1.1));
  g.fillStyle = gr; g.fillRect(ix - irx, iy - iry, irx * 2, iry * 2);
  [[-0.35, 0.15, E.iris, 0.55], [0.3, -0.2, E.iris2, 0.5], [0.05, 0.5, '#ffffff', 0.25]].forEach(function(n) {
    var r = g.createRadialGradient(ix + n[0] * irx, iy + n[1] * iry, 0, ix + n[0] * irx, iy + n[1] * iry, irx * 0.7);
    var c = new THREE.Color(n[2]);
    r.addColorStop(0, 'rgba(' + Math.round(c.r * 255) + ',' + Math.round(c.g * 255) + ',' + Math.round(c.b * 255) + ',' + n[3] + ')');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r; g.fillRect(ix - irx, iy - iry, irx * 2, iry * 2);
  });
  for (var i = 0; i < 26; i++) {
    var a = i * 2.39996, rr = Math.sqrt((i + 0.5) / 26);
    g.fillStyle = i % 4 ? 'rgba(255,255,255,0.85)' : 'rgba(255,236,170,0.95)';
    g.beginPath(); g.arc(ix + Math.cos(a) * irx * rr * 0.92, iy + Math.sin(a) * iry * rr * 0.92, 1 + (i % 3), 0, Math.PI * 2); g.fill();
  }
  g.restore();
}
function eyeStarPupil(g, x, y, r) {
  g.beginPath();
  for (var i = 0; i < 10; i++) {
    var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.5 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}
function eyeGlitter(g, ix, iy, irx, iry, n, s) {
  for (var i = 0; i < n; i++) {
    var a = i * 2.39996 + 0.7, rr = 0.3 + (i * 0.37 % 0.6);
    g.fillStyle = i % 3 ? 'rgba(255,240,170,0.95)' : '#ffffff';
    g.beginPath(); g.arc(ix + Math.cos(a) * irx * rr, iy + Math.sin(a) * iry * rr, s * (0.006 + (i % 3) * 0.003), 0, Math.PI * 2); g.fill();
  }
}
function drawEye(g, s, E, side, state, layer) {
  var t = E.t, cx = s * 0.5, cy = s * 0.52, ink = '#2A1B22';
  layer = layer || 'all';
  var all = layer === 'all', base = all || layer === 'base', pupilL = all || layer === 'pupil', shine = all || layer === 'shine';
  var rx, ry;
  if (t === 0) { rx = s * 0.22; ry = s * 0.24; }
  else if (t === 1) { rx = s * 0.27; ry = s * 0.3; }
  else { rx = s * 0.29; ry = s * 0.38; }
  g.lineCap = 'round'; g.lineJoin = 'round';

  /* Nhắm / cười */
  if (state !== 'open') {
    if (!base) return;
    g.strokeStyle = ink; g.lineWidth = s * 0.06;
    g.beginPath();
    if (state === 'closed') g.arc(cx, cy - ry * 0.5, rx * 0.95, Math.PI * 0.18, Math.PI * 0.82);
    else g.arc(cx, cy + ry * 0.65, rx * 0.9, Math.PI * 1.18, Math.PI * 1.82);
    g.stroke();
    if (t >= 2) {
      var ex = cx + side * rx * 0.9 * Math.cos(Math.PI * 0.18);
      var ey = state === 'closed' ? cy - ry * 0.5 + rx * 0.95 * Math.sin(Math.PI * 0.18) : cy + ry * 0.65 - rx * 0.9 * Math.sin(Math.PI * 0.18);
      g.lineWidth = s * 0.03;
      g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + side * s * 0.09, ey + (state === 'closed' ? s * 0.02 : -s * 0.05)); g.stroke();
    }
    return;
  }

  /* 0 — Thường: mắt in tròn 1 chấm sáng, hoặc mắt hí lờ đờ */
  if (t === 0) {
    if (E.v === 1) {
      g.save();
      g.beginPath(); g.rect(0, cy - ry * 0.05, s, s); g.clip();
      g.fillStyle = shadeHex(E.iris, 0.22); eyeEllipse(g, cx, cy, rx, ry); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - rx * 0.35, cy + ry * 0.2, rx * 0.13, 0, Math.PI * 2); g.fill();
      g.restore();
      g.strokeStyle = ink; g.lineWidth = s * 0.05;
      g.beginPath(); g.moveTo(cx - rx * 1.1, cy - ry * 0.05); g.lineTo(cx + rx * 1.1, cy - ry * 0.05); g.stroke();
    } else {
      g.fillStyle = shadeHex(E.iris, 0.22); eyeEllipse(g, cx, cy, rx, ry); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(cx - rx * 0.35, cy - ry * 0.35, rx * 0.2, 0, Math.PI * 2); g.fill();
    }
    return;
  }

  /* 1 — Khá: chấm sáng đôi, viền đậm */
  if (t === 1) {
    g.fillStyle = '#fff'; eyeEllipse(g, cx, cy, rx, ry); g.fill();
    g.fillStyle = shadeHex(E.iris, 0.6); eyeEllipse(g, cx, cy + ry * 0.04, rx * 0.84, ry * 0.86); g.fill();
    g.fillStyle = shadeHex(E.iris, 0.15); eyeEllipse(g, cx, cy + ry * 0.04, rx * 0.44, ry * 0.48); g.fill();
    g.strokeStyle = ink; g.lineWidth = s * 0.045; eyeEllipse(g, cx, cy, rx, ry); g.stroke();
    g.fillStyle = '#fff';
    eyeEllipse(g, cx - rx * 0.3, cy - ry * 0.32, rx * 0.24, ry * 0.2); g.fill();
    g.beginPath(); g.arc(cx + rx * 0.34, cy + ry * 0.36, rx * 0.11, 0, Math.PI * 2); g.fill();
    return;
  }

  var ix = cx, iy = cy + ry * 0.05, irx = rx * 0.86, iry = ry * 0.88, gr;

  /* Lớp nền: hào quang, viền chỉ, lòng trắng, tròng */
  if (base) {
    if (t === 5) {
      gr = g.createRadialGradient(cx, cy, rx * 0.8, cx, cy, rx * 1.6);
      gr.addColorStop(0, 'rgba(' + new THREE.Color(E.iris2).toArray().map(function(v) { return Math.round(v * 255); }).join(',') + ',0.85)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; eyeEllipse(g, cx, cy, rx * 1.6, ry * 1.42); g.fill();
    }
    g.strokeStyle = ink; g.lineWidth = s * 0.016;
    g.setLineDash([s * 0.035, s * 0.028]);
    eyeEllipse(g, cx, cy, rx * 1.18, ry * 1.13); g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#fff'; eyeEllipse(g, cx, cy, rx, ry); g.fill();
    if (t === 4 && E.v === 0) eyeGalaxy(g, E, ix, iy, irx, iry);
    else {
      g.fillStyle = eyeIrisGrad(g, E, ix, iy, irx, iry);
      eyeEllipse(g, ix, iy, irx, iry); g.fill();
      eyeBottomGlow(g, ix, iy, irx, iry, t >= 5 ? 0.85 : 0.6);
    }
    if (t >= 5) {
      g.strokeStyle = '#F6C64A'; g.lineWidth = s * 0.022;
      eyeEllipse(g, ix, iy, irx * 0.97, iry * 0.97); g.stroke();
    }
    g.strokeStyle = ink; g.lineWidth = s * 0.04;
    g.beginPath(); g.ellipse(cx, cy, rx * 0.99, ry * 0.99, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.lineWidth = s * 0.014; eyeEllipse(g, cx, cy, rx, ry); g.stroke();
    eyeLashes(g, cx, cy, rx, ry, side, s, t >= 4 ? 4 : 3);
  }

  /* Lớp đồng tử (mắt Thần: lớp này nhìn theo ngón tay) */
  if (pupilL) {
    g.fillStyle = shadeHex(t === 4 && E.v === 0 ? '#120A2E' : E.iris, 0.14);
    if (t === 4 && E.v === 1) eyeStarPupil(g, ix, iy, irx * 0.5);
    else if (t === 4 && E.v === 2) fabricHeart(g, ix, iy + iry * 0.04, irx * 0.48);
    else if (!(t === 4 && E.v === 0)) { eyeEllipse(g, ix, iy - iry * 0.02, irx * 0.44, iry * 0.5); g.fill(); }
    if (t >= 5) eyeMotif(g, E.el, ix, iy + iry * 0.02, irx * 0.26, '#FFE9A8');
  }

  /* Lớp ánh sáng */
  if (shine) {
    g.fillStyle = '#fff';
    if (t === 3) eyeMotif(g, E.el, cx - rx * 0.3, cy - ry * 0.3, rx * 0.26, '#ffffff');
    else { g.beginPath(); g.ellipse(cx - rx * 0.3, cy - ry * 0.34, rx * 0.24, ry * 0.18, -0.4, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(cx + rx * 0.36, cy + ry * 0.4, rx * 0.09, 0, Math.PI * 2); g.fill();
    if (t >= 3) {
      eyeSpark(g, cx + rx * 0.24, cy - ry * 0.14, rx * 0.26);
      eyeGlitter(g, ix, iy, irx, iry, t >= 4 ? 14 : 7, s);
    }
    if (t >= 4) eyeMotif(g, E.el, cx + rx * 0.3, cy + ry * 0.1, rx * 0.12, '#ffffff');
    if (t >= 5) {
      eyeSpark(g, cx + side * rx * 1.25, cy - ry * 1.0, rx * 0.24, '#FFE38A');
      eyeSpark(g, cx - side * rx * 1.2, cy + ry * 0.95, rx * 0.14, '#FFE38A');
    }
  }
}
function eyeTexture(E, side, state, layer) {
  var key = ['beye2', E.t, E.v, side, E.iris, E.iris2, E.el, state, layer || 'all'].join('_');
  return sharedTexture(key, function(g, s) { drawEye(g, s, E, side, state, layer); }, 256);
}
function eyeDecal(B, hd, d, th, map, lift, order) {
  var mat = new THREE.MeshBasicMaterial({map:map, transparent:true, alphaTest:0.02, depthWrite:false,
    polygonOffset:true, polygonOffsetFactor:-2 - order, polygonOffsetUnits:-2 - order, toneMapped:B.eyeStage < 5});
  var m = fCap(B, hd.blob, d, th, mat, {decal:true, lift:lift});
  m.renderOrder = 2 + order;
  return m;
}
function fEyes(B, hd, c) {
  var ey = B.eye || {}, eyes = [], R = hd.blob.r;
  var E = {t:B.eyeStage, iris:ey.iris || c.iris || '#C9852B', iris2:ey.iris2 || '#8E5BD8', v:ey.v || 0, el:B.element};
  var th = 0.33 * (c.eyeSize || 1), god = E.t >= 5;
  [-1, 1].forEach(function(side) {
    var x = side * 0.42 * (c.eyeSpread || 1), y = c.eyeY === undefined ? -0.06 : c.eyeY;
    var z = Math.sqrt(Math.max(0.05, 1 - x * x - y * y)), d = [x, y, z];
    var lay = god ? 'base' : 'all';
    var m = eyeDecal(B, hd, d, th, eyeTexture(E, side, 'open', lay), 1.013, 0);
    m.userData.open = m.material.map;
    m.userData.closed = eyeTexture(E, side, 'closed', lay);
    m.userData.happy = eyeTexture(E, side, 'happy', lay);
    m.userData.head = hd.head;
    m.userData.surf = new THREE.Vector3(x * R[0], y * R[1], z * R[2]);
    if (god) {
      var p = eyeDecal(B, hd, d, th, eyeTexture(E, side, 'open', 'pupil'), 1.0135, 1);
      var sh = eyeDecal(B, hd, d, th, eyeTexture(E, side, 'open', 'shine'), 1.014, 2);
      p.userData.dir = _V(d).normalize();
      m.userData.layers = [p, sh];
      m.userData.pupil = p;
    }
    eyes.push(m);
  });
  return eyes;
}

/* ---------------- Miệng thêu chỉ ---------------- */
function mouthTexture(type) {
  return sharedTexture('bmouth_' + type, function(g, s) {
    var cx = s / 2, cy = s / 2, ink = '#2A1B22';
    g.strokeStyle = ink;
    g.fillStyle = ink;
    g.lineCap = 'round';
    g.lineWidth = s * 0.045;
    g.beginPath();
    if (type === 'w') {
      g.arc(cx - s * 0.09, cy - s * 0.04, s * 0.09, Math.PI * 0.1, Math.PI * 0.95);
      g.moveTo(cx + s * 0.18, cy - s * 0.03);
      g.arc(cx + s * 0.09, cy - s * 0.04, s * 0.09, Math.PI * 0.05, Math.PI * 0.9);
      g.stroke();
    } else if (type === 'o') {
      g.ellipse(cx, cy, s * 0.07, s * 0.08, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      g.arc(cx, cy - s * 0.2, s * 0.24, Math.PI * 0.22, Math.PI * 0.78);
      g.stroke();
      if (type === 'fang') {
        g.fillStyle = '#fff';
        g.strokeStyle = ink;
        g.lineWidth = s * 0.012;
        g.beginPath();
        g.moveTo(cx + s * 0.06, cy + s * 0.03);
        g.lineTo(cx + s * 0.14, cy + s * 0.0);
        g.lineTo(cx + s * 0.11, cy + s * 0.11);
        g.closePath();
        g.fill(); g.stroke();
      }
    }
  }, 128);
}
function fMouth(B, hd, type, y, size) {
  if (!type || type === 'none') return;
  var yy = y === undefined ? -0.36 : y, z = Math.sqrt(Math.max(0.05, 1 - yy * yy));
  var mat = new THREE.MeshBasicMaterial({map:mouthTexture(type), transparent:true, alphaTest:0.02, depthWrite:false,
    polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2});
  var m = fCap(B, hd.blob, [0, yy, z], 0.2 * (size || 1), mat, {decal:true, lift:1.013});
  m.renderOrder = 2;
}
function blushTexture() {
  return radialTexture('bblush', [[0, 'rgba(255,120,150,0.55)'], [0.6, 'rgba(255,120,150,0.25)'], [1, 'rgba(255,120,150,0)']]);
}

/* ---------------- Đầu ---------------- */
/* c = {pos, r, s, mat, seamYaw, seams:[[from,to]], patches:[{dir,t,mat}], iris, eyeY, eyeSpread, eyeSize, mouth, mouthY, mouthSize, blush} */
function fHead(B, c) {
  var head = fGroup(c.parent || B.root, c.pos);
  var h = {r:c.r || 0.6, s:c.s || [1, 0.95, 0.95]};
  var R = [h.r * h.s[0], h.r * h.s[1], h.r * h.s[2]];
  var blob = fBlob(B, head, c.mat, [0, 0, 0], R, null, c.seamYaw);
  var hd = {head:head, h:h, blob:blob, eyes:[]};
  (c.patches || []).forEach(function(p) { fCap(B, blob, p.dir, p.t, p.mat, p); });
  (c.seams || []).forEach(function(sm) { fSeam(B, blob, sm[0], sm[1]); });
  hd.eyes = fEyes(B, hd, c);
  fMouth(B, hd, c.mouth === undefined ? 'smile' : c.mouth, c.mouthY, c.mouthSize);
  if (c.blush) {
    [-1, 1].forEach(function(side) {
      var x = side * 0.62, y = (c.eyeY === undefined ? -0.06 : c.eyeY) - 0.24;
      var mat = new THREE.MeshBasicMaterial({map:blushTexture(), transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1});
      var bm = fCap(B, blob, [x, y, Math.sqrt(Math.max(0.05, 1 - x * x - y * y))], 0.2, mat, {decal:true, lift:1.011});
      bm.renderOrder = 1;
    });
  }
  return hd;
}

/* ---------------- Khởi tạo ngữ cảnh vải cho builder ---------------- */
function fabSetup(B) {
  B.fmc = {};
  B.stitchSets = [];
  B.stitchMat = new THREE.MeshBasicMaterial({color:new THREE.Color(FAB_THREAD)});
  B.fm = function(name, d, o) { return fabMat(B, name, d, o); };
}
function fabBuilder(fn) {
  return function(B) {
    fabSetup(B);
    var r = fn(B);
    fabFinish(B);
    if (r.lightK === undefined) r.lightK = 0.72;
    return r;
  };
}

/* ---------------- Bộ phận ghép sẵn ---------------- */
/* Cánh lông vải: mats = danh sách vải từng lông, toả từ a0 đến a1 (rad, 0 = thẳng lên) */
function fWing(B, parent, side, pos, o) {
  var pivot = fGroup(parent, pos);
  pivot.userData.side = side;
  B.wings.push(pivot);
  var r = o.rot || [0, 0.35, -0.35];
  var inner = fGroup(pivot, null, [r[0], side * r[1], side * r[2]]);
  var n = o.mats.length;
  for (var i = 0; i < n; i++) {
    var a = o.a0 + (o.a1 - o.a0) * (n === 1 ? 0 : i / (n - 1));
    var len = o.len * (1 - i * (o.shrink || 0.06));
    var base = [side * 0.015 * i, -0.025 * i, -0.012 * i];
    fTear(inner, o.mats[i], base, [base[0] + side * Math.sin(a) * len, base[1] + Math.cos(a) * len, base[2] - 0.08 * len], o.w || 0.2, o.flat || 0.34);
  }
  (o.puffs || []).forEach(function(p, k) {
    fBall(inner, p, [side * (0.03 + k * 0.015), 0.1 - k * 0.1, 0.05], o.puffR || 0.075);
  });
  return inner;
}
/* Dải nỉ ôm quanh lưng (vằn hổ): cung elip trên mặt phẳng xy tại z */
function fBand(parent, mat, c, rx, ry, arc, width, depth) {
  var g = new THREE.TorusGeometry(1, 0.5, 8, 28, arc);
  var m = new THREE.Mesh(g, mat);
  m.position.set(c[0], c[1], c[2]);
  m.rotation.z = Math.PI / 2 - arc / 2;
  m.scale.set(rx, ry, 1);
  m.geometry.scale(1, 1, 1);
  /* ống dẹt: dày theo bán kính = depth, rộng theo z = width */
  var p = g.attributes.position;
  for (var i = 0; i < p.count; i++) {
    var x = p.getX(i), y = p.getY(i), z = p.getZ(i), rr = Math.sqrt(x * x + y * y), k = (1 + (rr - 1) * (depth || 0.06)) / rr;
    p.setXYZ(i, x * k, y * k, z * width);
  }
  g.computeVertexNormals();
  parent.add(m);
  return m;
}
/* Chân chuỗi bông + đệm satin */
function fLegChain(B, parent, hip, foot, mats, r, padMat) {
  var g = fGroup(parent, hip);
  var f = [foot[0] - hip[0], foot[1] - hip[1], foot[2] - hip[2]];
  var n = mats.length;
  for (var i = 0; i < n; i++) {
    var u = (i + 0.3) / (n + 0.2);
    fBall(g, mats[i], [f[0] * u, f[1] * u, f[2] * u], r * (1 - i * 0.05), 0.85);
  }
  if (padMat) fBall(g, padMat, [f[0], f[1] + r * 0.2, f[2] + r * 0.2], [r * 1.05, r * 0.6, r * 1.2]);
  B.legs.push(g);
  return g;
}

/* ================================================================
   15 LINH THÚ
   ================================================================ */

/* 1 — Kim Ưng: đầu caro hồng, thân nỉ xanh ngọc, cánh lông chắp vá, mỏ nỉ cam */
var fabKimUng = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('teal'), [0, -0.58, -0.12], [0.5, 0.46, 0.48]);
  fShell(B, body, [0, -0.55, 0.85], 0.78, fm('cream'));
  var hd = fHead(B, {pos:[0, 0.12, 0.14], r:0.62, s:[1, 0.97, 0.96], mat:fm('ging'), seamYaw:1.15, iris:'#C98A2E', eyeY:-0.06, eyeSpread:1.04, mouth:'none'});
  fCone(hd.head, fm('orange'), [0, -0.2, 0.5], [0, -0.36, 0.8], 0.11, 0.75);
  [-1, 1].forEach(function(s) {
    fCone(hd.head, fm('gold'), [s * 0.1, 0.52, -0.02], [s * 0.17, 0.86, -0.04], 0.075);
    fRing(hd.head, fm('gold'), [s * 0.105, 0.54, -0.02], 0.07, 0.018, [Math.PI / 2, 0, 0]);
  });
  var feathers = [fm('dots', 0.6), fm('stripe', 0.6), fm('stars', 0.6), fm('dots', 0.6), fm('stripe', 0.6), fm('stars', 0.6)];
  [-1, 1].forEach(function(s) {
    fWing(B, B.root, s, [s * 0.42, -0.28, -0.26], {mats:feathers, a0:0.35, a1:1.95, len:0.9, w:0.28, rot:[0, 0.5, -0.25], puffs:[fm('plaid', 0.35), fm('plaid', 0.35), fm('plaid', 0.35)]});
    var leg = fGroup(B.root, [s * 0.2, -0.98, 0.1]);
    fBall(leg, fm('hearts', 0.35), [0, 0, 0.04], [0.11, 0.08, 0.13]);
    B.legs.push(leg);
  });
  return {hd:hd, yaw:-0.3, bird:true};
});

/* 2 — Bạch Hổ: đầu caro hồng + mặt nỉ kem, tai satin vàng, thân kem vằn nâu, chân chuỗi bông */
var fabBachHo = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('cream'), [0, -0.48, -0.45], [0.46, 0.4, 0.68]);
  [-0.25, 0.02, 0.28].forEach(function(z, i) {
    var k = Math.sqrt(1 - Math.pow(z / 0.68, 2));
    fBand(body.g, fm('brown'), [0, 0, z], 0.46 * k * 1.02, 0.4 * k * 1.02, 1.6 - i * 0.1, 0.1, 0.09);
  });
  fCap(B, body, [1, -0.35, 0.15], 0.5, fm('cream'));
  fCap(B, body, [-1, -0.35, 0.15], 0.5, fm('cream'));
  var hd = fHead(B, {pos:[0, 0.1, 0.18], r:0.58, s:[1.05, 0.95, 0.95], mat:fm('ging'),
    patches:[{dir:[0, -0.78, 0.62], t:0.92, mat:fm('cream')}], iris:'#D9962E', eyeY:-0.04, eyeSpread:1.05, mouth:'smile', mouthY:-0.44});
  [-1, 1].forEach(function(s) { fEar(B, hd, s * 0.55, 0.72, fm('gold'), 0.36, 0.17, 0.55, 0.5, true); });
  var legMats = [[fm('teal', 0.35)], [fm('plaid', 0.35)], [fm('dots', 0.35)], [fm('hearts', 0.35)]];
  [[-0.27, -0.12], [0.27, -0.12], [-0.29, -0.82], [0.29, -0.82]].forEach(function(p, i) {
    var m = legMats[i][0];
    fLegChain(B, B.root, [p[0], -0.66, p[1]], [p[0] * 1.1, -1.08, p[1] + 0.06], [m, m, m], 0.13, fm('gold', 0.4));
  });
  var tail = fGroup(B.root, [0, -0.32, -1.08]);
  fChain(tail, [[0, 0, 0], [0, 0.3, -0.18], [0, 0.65, -0.12], [0, 0.82, 0.12], [0, 0.72, 0.32]], 7, 0.1, 0.08,
    [fm('hearts', 0.3), fm('plaid', 0.3), fm('stars', 0.3), fm('stripe', 0.3), fm('dots', 0.3), fm('dots', 0.3), fm('gold', 0.3)]);
  B.track(tail, 0.25, 2.2, 0);
  return {hd:hd, yaw:-0.95};
});

/* 3 — Kim Long: đầu caro, thân sọc xanh, cánh sao + chấm bi, vòng satin vàng quanh eo, đuôi chuỗi gai vàng */
var fabKimLong = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('stripe'), [0, -0.55, 0], [0.44, 0.44, 0.42]);
  fCap(B, body, [0.1, -0.2, 1], 0.62, fm('cream'));
  var hd = fHead(B, {pos:[0, 0.28, 0.04], r:0.5, s:[1.05, 0.95, 0.95], mat:fm('ging'),
    iris:'#D18A24', eyeY:0.0, eyeSpread:1.02, mouth:'smile', mouthY:-0.38});
  [-1, 1].forEach(function(s) { fCone(hd.head, fm('gold'), [s * 0.17, 0.4, -0.02], [s * 0.3, 0.68, -0.06], 0.08); });
  [-1, 1].forEach(function(s) {
    var m = s < 0 ? fm('stars', 0.5) : fm('dots', 0.5);
    var w = fWing(B, B.root, s, [s * 0.4, -0.38, -0.06], {mats:[m, m, m, m], a0:0.5, a1:1.75, len:0.52, w:0.22, rot:[0, 0.25, -0.2]});
    for (var k = 0; k < 4; k++) fBall(w, m, [s * (0.06 + k * 0.09), 0.05 + k * 0.035, 0.05], 0.08 - k * 0.006);
  });
  var ring = fGroup(B.root, [0, -0.58, 0], [Math.PI / 2 - 0.22, 0, 0]);
  fRing(ring, fm('gold'), [0, 0, 0], 0.68, 0.028);
  var tail = fGroup(B.root, [0.05, -0.85, -0.05]);
  var balls = fChain(tail, [[0.05, -0.05, 0], [-0.25, -0.28, 0.05], [-0.55, -0.45, 0.1], [-0.72, -0.72, 0.15], [-0.72, -1.0, 0.2]], 8, 0.2, 0.07,
    [fm('plaid', 0.4), fm('hearts', 0.4), fm('teal', 0.4), fm('stars', 0.4), fm('stars', 0.4), fm('ging', 0.4), fm('dots', 0.4), fm('dots', 0.4)]);
  balls.forEach(function(b, i) {
    if (i < 1 || i > 5) return;
    var r = b.scale.x;
    fCone(tail, fm('gold', 0.4), [b.position.x + 0.02, b.position.y + r * 0.8, b.position.z], [b.position.x + 0.06, b.position.y + r * 0.8 + 0.16 - i * 0.012, b.position.z], 0.055);
  });
  B.track(tail, 0.18, 1.6, 0.5);
  return {hd:hd, yaw:-0.2, halo:ring};
});

/* Lông đuôi dài bo tròn + miếng vá oval gần đầu lông (đuôi công) */
function fPlume(parent, mat, patchMat, base, tip, r, flat) {
  var m = fLimb(parent, mat, base, tip, r);
  m.scale.z *= flat || 0.32;
  var A = _V(base), T = _V(tip), d = T.clone().sub(A), len = d.length();
  var p = new THREE.Mesh(geoSphere(), patchMat);
  p.quaternion.copy(m.quaternion);
  p.position.copy(A).add(d.clone().multiplyScalar(0.72));
  p.position.z += r * (flat || 0.32) * 0.75;
  p.scale.set(r * 0.68, len * 0.17, r * 0.22);
  parent.add(p);
  return m;
}

/* 4 — Mộc Xà: đầu chấm bi bạc hà, mang bành caro hồng, thân chuỗi bông uốn chữ S cuộn tròn */
var fabMocXa = fabBuilder(function(B) {
  var fm = B.fm;
  var hood = fBlob(B, B.root, fm('ging', 0.8), [-0.05, 0.5, -0.25], [0.6, 0.62, 0.13], [-0.15, 0, 0]);
  fCap(B, hood, [0, 0, 1], 1.25, fm('ging', 0.8));
  var hd = fHead(B, {pos:[0.1, 0.36, 0.14], r:0.52, s:[1.08, 0.92, 0.95], mat:fm('dots', 0.8),
    iris:'#22A66E', eyeY:0.02, eyeSpread:1.0, eyeSize:1.05, mouth:'smile', mouthY:-0.38});
  fCone(hd.head, fm('gsatin', 0.4), [0.08, 0.42, 0.04], [0.12, 0.68, 0.02], 0.09);
  var mats = [fm('stripe', 0.35), fm('stars', 0.35), fm('plaid', 0.35), fm('hearts', 0.35), fm('teal', 0.35), fm('teal', 0.35),
    fm('dots', 0.35), fm('stars', 0.35), fm('hearts', 0.35), fm('stripe', 0.35), fm('ging', 0.35), fm('dots', 0.35), fm('plaid', 0.35), fm('stars', 0.35)];
  var pts = [[0.0, 0.0, 0.08], [-0.2, -0.3, 0.12], [-0.12, -0.62, 0.12], [0.25, -0.88, 0.12], [0.62, -1.02, -0.1],
    [0.5, -1.1, -0.55], [0.0, -1.12, -0.7], [-0.55, -1.08, -0.5], [-0.7, -0.95, -0.05], [-0.72, -0.7, 0.05], [-0.75, -0.45, 0.0]];
  var balls = fChain(B.root, pts, 26, 0.18, 0.1, mats);
  for (var i = 0; i < 9; i++) {
    var b = balls[i], r = b.scale.x;
    var disc = new THREE.Mesh(geoSphere(), fm('cream', 0.3));
    disc.position.copy(b.position);
    disc.position.z += r * 0.78;
    disc.position.x += r * 0.15;
    disc.scale.set(r * 0.95, r * 0.62, r * 0.3);
    disc.rotation.set(0.25, 0.2, 0);
    B.root.add(disc);
  }
  fBall(B.root, fm('ging', 0.35), [-0.76, -0.3, 0.0], 0.12);
  return {hd:hd, yaw:-0.45};
});

/* 5 — Thanh Lân: đầu nửa nỉ san hô nửa caro, tai satin vàng, thân sọc xanh, gai satin, đuôi cuộn */
var fabThanhLan = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('stripe', 0.8), [0, -0.48, -0.5], [0.4, 0.34, 0.68], [0.1, 0, 0]);
  fShell(B, body, [0, -1, 0.25], 0.95, fm('cream', 0.8));
  [-0.36, 0, 0.34].forEach(function(z) {
    var y = 0.34 * Math.sqrt(1 - Math.pow(z / 0.68, 2));
    fCone(body.g, fm('gold', 0.4), [0, y - 0.03, z], [0, y + 0.2, z - 0.04], 0.12, 0.35);
  });
  var hd = fHead(B, {pos:[0, 0.12, 0.2], r:0.56, s:[1.03, 0.97, 0.95], mat:fm('ging'),
    patches:[{dir:[-0.8, 0.5, 0.35], t:0.95, mat:fm('coral')}], iris:'#1E9E55', eyeY:-0.05, eyeSpread:1.05, mouth:'smile', mouthY:-0.42});
  [-1, 1].forEach(function(s) { fEar(B, hd, s * 0.52, 0.75, fm('gold', 0.5), 0.36, 0.17, 0.5, 0.45, true); });
  [-1, 1].forEach(function(s) {
    var arm = fGroup(B.root, [s * 0.32, -0.42, 0.12]);
    fLimb(arm, fm('dots', 0.3), [0, 0, 0], [s * 0.12, -0.08, 0.2], 0.065);
    fBall(arm, s < 0 ? fm('plaid', 0.3) : fm('ging', 0.3), [s * 0.14, -0.1, 0.25], 0.1);
    var leg = fGroup(B.root, [s * 0.25, -0.74, s < 0 ? -0.1 : -0.85]);
    fBall(leg, s < 0 ? fm('teal', 0.3) : fm('stars', 0.3), [0, 0, 0], 0.13);
    fBall(leg, fm('hearts', 0.35), [0, -0.2, 0.08], [0.15, 0.1, 0.2]);
    B.legs.push(leg);
  });
  var tail = fGroup(B.root, [0, -0.4, -1.15]);
  fChain(tail, [[0, 0, 0], [0, 0.3, -0.12], [0, 0.6, -0.05], [0, 0.72, 0.18], [0, 0.6, 0.3]], 8, 0.15, 0.08,
    [fm('dots', 0.3), fm('hearts', 0.3), fm('plaid', 0.3), fm('stars', 0.3), fm('dots', 0.3), fm('ging', 0.3), fm('dots', 0.3), fm('dots', 0.3)]);
  B.track(tail, 0.2, 2, 0);
  return {hd:hd, yaw:-0.85};
});

/* 6 — Mộc Hoàng: đầu nỉ xanh ngọc, vương miện satin, thân tim đào, đuôi công lông vải dài */
var fabMocHoang = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('hearts', 0.8), [0, -0.5, -0.05], [0.48, 0.48, 0.46]);
  fCap(B, body, [0.15, -0.35, 1], 0.6, fm('cream', 0.8));
  var hd = fHead(B, {pos:[0.04, 0.2, 0.18], r:0.52, s:[1, 0.97, 0.96], mat:fm('teal'), seamYaw:1.0,
    iris:'#1E9E7E', eyeY:0.0, eyeSpread:1.02, mouth:'smile', mouthY:-0.4});
  fCone(hd.head, fm('plaid', 0.4), [0, -0.1, 0.46], [0, -0.16, 0.72], 0.1, 0.8);
  [-1, 0, 1].forEach(function(k) {
    fCone(hd.head, fm('gold', 0.4), [k * 0.13, 0.44 - Math.abs(k) * 0.03, -0.02], [k * 0.17, 0.72 - Math.abs(k) * 0.05, -0.03], 0.08);
  });
  var plumes = ['teal', 'plaid', 'hearts', 'stars', 'stripe', 'ging', 'dots', 'stripe'];
  var fan = fGroup(B.root, [0, -0.55, -0.5]);
  plumes.forEach(function(p, i) {
    var a = -1.5 + i * (3.0 / (plumes.length - 1));
    var len = 1.6 - Math.abs(a) * 0.18;
    fPlume(fan, fm(p, 0.5), fm(p, 0.5), [0, 0, -i * 0.008], [Math.sin(a) * len, Math.cos(a) * len, -0.08 - i * 0.008], 0.2);
  });
  B.track(fan, 0.08, 1.2, 0);
  [-1, 1].forEach(function(s) {
    var m = s < 0 ? fm('dots', 0.4) : fm('stripe', 0.4);
    fWing(B, B.root, s, [s * 0.44, -0.4, 0.0], {mats:[m, m, m, m, m], a0:0.6, a1:2.2, len:0.3, w:0.14, flat:0.45, rot:[0, 0.4, -0.2],
      puffs:[m, m]});
    var leg = fGroup(B.root, [s * 0.18, -0.9, 0.05]);
    fLimb(leg, s < 0 ? fm('ging', 0.3) : fm('stars', 0.3), [0, 0.05, 0], [0, -0.22, 0.03], 0.045);
    fBall(leg, s < 0 ? fm('plaid', 0.3) : fm('teal', 0.3), [0, -0.26, 0.05], 0.085);
    B.legs.push(leg);
  });
  var halo = fHalo(B, hd, fm('gold', 0.4), 0.42, 0.3);
  return {hd:hd, yaw:-0.3, bird:true, halo:halo};
});

/* Miếng đệm dẹt (vây, chân chèo, lông đuôi) */
function fPad(parent, mat, pos, size, rot) {
  var m = new THREE.Mesh(geoSphere(), mat);
  m.position.set(pos[0], pos[1], pos[2]);
  m.scale.set(size[0], size[1], size[2]);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(m);
  return m;
}

/* 7 — Thủy Quy: đầu sọc xanh, mai nỉ xanh ngọc vá nhiều mảnh, yếm kem, chân chèo vải hoa */
var fabThuyQuy = fabBuilder(function(B) {
  var fm = B.fm;
  var shell = fBlob(B, B.root, fm('teal', 0.8), [0, -0.3, -0.25], [0.62, 0.46, 0.64]);
  [[[-0.4, 0.75, 0.5], 'ging'], [[0.35, 0.8, 0.45], 'dots'], [[-0.75, 0.4, -0.2], 'plaid'], [[0.1, 0.85, -0.3], 'stars'],
   [[0.75, 0.45, -0.15], 'hearts'], [[-0.3, 0.6, -0.75], 'dots'], [[0.45, 0.4, -0.8], 'ging']].forEach(function(p) {
    fCap(B, shell, p[0], 0.42, fm(p[1], 0.8), {lift:1.03});
  });
  fRing(B.root, fm('teal', 0.4), [0, -0.42, -0.25], 0.64, 0.075, [Math.PI / 2, 0, 0]).scale.set(1, 1, 0.75);
  var belly = fBlob(B, B.root, fm('cream', 0.8), [0, -0.58, -0.22], [0.54, 0.26, 0.58]);
  fCap(B, belly, [0, -0.2, 1], 0.7, fm('cream', 0.8));
  fLimb(B.root, fm('blue', 0.4), [0, -0.25, 0.15], [0, 0.0, 0.32], 0.17);
  var hd = fHead(B, {pos:[0, 0.18, 0.36], r:0.5, s:[1.02, 0.97, 0.96], mat:fm('stripe', 0.9), seamYaw:0.9,
    iris:'#2F7FD8', eyeY:-0.02, eyeSpread:1.04, eyeSize:1.08, mouth:'smile', mouthY:-0.36});
  [[-1, 'ging', 0.25], [1, 'stripe', 0.25], [-1, 'stars', -0.6], [1, 'dots', -0.6]].forEach(function(f, i) {
    var s = f[0], front = i < 2;
    var g = fGroup(B.root, [s * 0.5, -0.5, f[2]], [0, s * (front ? -0.5 : 0.6), 0]);
    fPad(g, fm(f[1], 0.45), [s * 0.22, -0.02, 0], front ? [0.3, 0.06, 0.16] : [0.22, 0.05, 0.13], [0, 0, s * -0.35]);
    B.legs.push(g);
  });
  return {hd:hd, yaw:-0.5};
});

/* 8 — Giao Long: đầu caro, sừng satin lớn, tai vây chấm bi, thân sọc vá mảnh, gai vàng, miệng :3 */
var fabGiaoLong = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('stripe', 0.8), [0, -0.42, -0.5], [0.42, 0.38, 0.66], [0.35, 0, 0]);
  fShell(B, body, [0, -0.9, 0.45], 0.85, fm('cream', 0.8));
  [[[-0.9, 0.25, 0.1], 'teal'], [[-0.7, 0.55, -0.45], 'stars'], [[-0.85, -0.1, -0.5], 'hearts'], [[-0.55, 0.7, -0.1], 'plaid'],
   [[0.9, 0.25, 0.1], 'teal'], [[0.7, 0.55, -0.45], 'stars'], [[0.85, -0.1, -0.5], 'hearts']].forEach(function(p) {
    fCap(B, body, p[0], 0.4, fm(p[1], 0.8), {lift:1.03});
  });
  [-0.45, -0.15, 0.15, 0.42].forEach(function(z, i) {
    var y = 0.38 * Math.sqrt(1 - Math.pow(z / 0.66, 2));
    fCone(body.g, fm('gold', 0.4), [0, y - 0.04, z], [0, y + 0.22 - i * 0.02, z - 0.06], 0.11, 0.55);
  });
  var hd = fHead(B, {pos:[0.02, 0.22, 0.22], r:0.52, s:[1, 0.98, 0.96], mat:fm('ging'),
    iris:'#3E8FE0', eyeY:0.0, eyeSpread:1.02, mouth:'w', mouthY:-0.3, mouthSize:1.1});
  [-1, 1].forEach(function(s) {
    fEar(B, hd, s * 0.5, 0.78, fm('gold', 0.5), 0.42, 0.2, 0.85, 0.35, true);
    [0.18, -0.02].forEach(function(y, k) {
      fPad(hd.head, fm('dots', 0.3), [s * 0.5, y, -0.18 - k * 0.04], [0.06, 0.07, 0.14], [0.3, s * 0.6, 0]);
    });
    fPad(B.root, s < 0 ? fm('teal', 0.4) : fm('dots', 0.4), [s * 0.5, -0.45, 0.02], [0.2, 0.04, 0.16], [0.3, 0, s * -0.5]);
  });
  var tail = fGroup(B.root, [0, -0.62, -1.05]);
  fChain(tail, [[0, 0, 0], [-0.1, -0.2, -0.05], [-0.05, -0.42, 0.05]], 3, 0.17, 0.13, [fm('ging', 0.4), fm('stars', 0.4), fm('plaid', 0.4)]);
  B.track(tail, 0.2, 1.8, 0);
  return {hd:hd, yaw:-0.6};
});

/* 9 — Huyền Vũ: cá voi — đầu nỉ xanh ngọc, thân thuôn caro vá cúc vải, vây kẻ ô, đuôi tim/sao, vòng sáng xanh */
var fabHuyenVu = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('ging', 0.9), [0, -0.12, -0.4], [0.55, 0.55, 0.62]);
  fShell(B, body, [0, -0.95, 0.3], 0.9, fm('cream', 0.8));
  var tailG = fGroup(B.root, [0, -0.05, -0.75]);
  var cone = fTear(tailG, fm('ging', 0.6), [0, -0.04, 0.12], [0, 0.32, -0.95], 1.0, 0.95);
  [[[0.2, 0.9, 0.3], 'dots'], [[-0.45, 0.75, 0.35], 'stripe'], [[0.7, 0.55, 0.0], 'dots'], [[-0.6, 0.6, -0.4], 'stars'],
   [[0.25, 0.7, -0.6], 'stars'], [[-0.85, 0.3, 0.1], 'dots']].forEach(function(p) {
    fCap(B, body, p[0], 0.32, fm(p[1], 0.8), {lift:1.035});
  });
  var tf = fGroup(tailG, [0, 0.36, -0.95]);
  fPad(tf, fm('hearts', 0.4), [-0.16, 0.12, 0], [0.12, 0.24, 0.05], [0, 0, 0.55]);
  fPad(tf, fm('stars', 0.4), [0.0, 0.2, 0.02], [0.11, 0.22, 0.05], [0, 0, 0]);
  fPad(tf, fm('hearts', 0.4), [0.16, 0.12, 0], [0.12, 0.24, 0.05], [0, 0, -0.55]);
  B.track(tailG, 0.15, 1.6, 0);
  [-1, 1].forEach(function(s) {
    var g = fGroup(B.root, [s * 0.55, -0.28, -0.3]);
    g.userData.side = s;
    fPad(g, fm('plaid', 0.4), [s * 0.2, -0.04, 0], [0.26, 0.05, 0.16], [0, 0, s * -0.35]);
    B.wings.push(g);
  });
  var hd = fHead(B, {pos:[0, -0.05, 0.3], r:0.5, s:[1.02, 0.98, 0.96], mat:fm('teal'), seamYaw:0.9,
    iris:'#3E8FE0', eyeY:0.02, eyeSpread:1.04, mouth:'smile', mouthY:-0.35});
  [-1, 1].forEach(function(s) { fPad(B.root, s < 0 ? fm('hearts', 0.3) : fm('stripe', 0.3), [s * 0.14, -0.55, 0.42], [0.1, 0.05, 0.16], [0.4, s * 0.3, 0]); });
  var halo = new THREE.Group();
  halo.position.set(0, headTop(hd) + 0.42, -0.25);
  halo.rotation.x = Math.PI / 2 - 0.3;
  hd.head.add(halo);
  fRing(halo, fm('bsatin', 0.4), [0, 0, 0], 0.4, 0.035);
  return {hd:hd, yaw:-0.4, halo:halo};
});

/* Ngà/sừng cong bằng ống thuôn */
function fTusk(parent, mat, pts, r0, r1) {
  var t = taperTube(pts, r0, r1, 20, 12, 1.2);
  var m = new THREE.Mesh(t.geo, mat);
  parent.add(m);
  fBall(parent, mat, pts[0], r0 * 1.02);
  return m;
}

/* 10 — Hỏa Ly: đầu caro vá sao, tai nỉ hồng, tóc lá chấm bi/sọc, thân kẻ ô, 3 đuôi lửa chắp vá */
var fabHoaLy = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('plaid', 0.8), [0, -0.56, -0.02], [0.36, 0.42, 0.34]);
  fCap(B, body, [0.15, -0.3, 1], 0.62, fm('cream', 0.8));
  fCap(B, body, [-0.85, 0.2, 0.45], 0.3, fm('stars', 0.8), {lift:1.025});
  fCap(B, body, [0.3, -0.85, 0.5], 0.3, fm('teal', 0.8), {lift:1.025});
  var hd = fHead(B, {pos:[0, 0.2, 0.08], r:0.56, s:[1.02, 0.98, 0.96], mat:fm('ging'), seamYaw:1.3,
    patches:[{dir:[-0.75, -0.45, 0.45], t:0.5, mat:fm('stars')}, {dir:[0.55, 0.7, 0.3], t:0.35, mat:fm('stars')}],
    iris:'#E06A24', eyeY:-0.02, eyeSpread:1.0, mouth:'fang', mouthY:-0.38});
  [-1, 1].forEach(function(s) { fEar(B, hd, s * 0.55, 0.72, fm('pink', 0.5), 0.3, 0.17, 0.45, 0.55, true); });
  fTear(hd.head, fm('dots', 0.6), [-0.2, 0.2, -0.35], [-0.95, 0.75, -0.7], 0.42, 0.22);
  fTear(hd.head, fm('stripe', 0.6), [0.05, 0.3, -0.38], [0.05, 1.05, -0.65], 0.36, 0.22);
  [-1, 1].forEach(function(s) {
    var arm = fGroup(B.root, [s * 0.3, -0.36, 0.12]);
    fLimb(arm, fm('plaid', 0.3), [0, 0, 0], [s * 0.14, 0.02, 0.14], 0.07);
    fBall(arm, fm('plaid', 0.3), [s * 0.16, 0.03, 0.17], 0.09);
    var leg = fGroup(B.root, [s * 0.18, -0.92, 0.08]);
    fBall(leg, fm('hearts', 0.35), [0, 0, 0.02], 0.12);
    B.legs.push(leg);
  });
  var tails = fGroup(B.root, [0, -0.6, -0.28]);
  [[-0.75, 0.35, 'plaidO', 'stripeR', 'dotsR'], [-0.85, -0.1, 'stripeR', 'starsO', 'red'], [-0.7, -0.5, 'starsO', 'plaidO', 'orange']].forEach(function(t, i) {
    var end = [t[0], t[1], -0.55 - i * 0.05];
    fTear(tails, fm(t[2], 0.5), end, [0, 0, 0], 0.3, 0.85);
    var dir = _V(end).normalize();
    var bp = _V(end).add(dir.clone().multiplyScalar(0.1));
    fBall(tails, fm(t[4], 0.35), [bp.x, bp.y, bp.z], 0.13);
    var tp = bp.clone().add(dir.clone().multiplyScalar(0.28));
    fCone(tails, fm(t[3], 0.35), [bp.x + dir.x * 0.1, bp.y + dir.y * 0.1, bp.z + dir.z * 0.1], [tp.x, tp.y, tp.z], 0.07);
  });
  B.track(tails, 0.18, 2.4, 0);
  return {hd:hd, yaw:0.35};
});

/* 11 — Xích Phượng: đầu caro hồng/hồng sen, vương miện satin, cánh chắp vá, 3 dải ruy băng đuôi én */
var fabXichPhuong = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('hearts', 0.8), [0, -0.5, -0.02], [0.38, 0.38, 0.36]);
  fCap(B, body, [0.15, -0.45, 1], 0.6, fm('cream', 0.8));
  var hd = fHead(B, {pos:[0.02, 0.2, 0.08], r:0.5, s:[1, 0.98, 0.97], mat:fm('ging'), seamYaw:1.6,
    patches:[{dir:[0.85, 0.1, 0.5], t:0.95, mat:fm('gingM')}], iris:'#E0702A', eyeY:-0.02, eyeSpread:1.02, mouth:'smile', mouthY:-0.38});
  [[-1, 0.42], [0, 0.6], [1, 0.42]].forEach(function(c) {
    fCone(hd.head, fm('gold', 0.5), [c[0] * 0.15, 0.42, -0.04], [c[0] * 0.3, 0.42 + c[1], -0.08], 0.11, 0.75);
  });
  fWing(B, B.root, -1, [-0.34, -0.3, -0.1], {mats:[fm('stripe', 0.5), fm('dots', 0.5), fm('dots', 0.5), fm('stars', 0.5), fm('hearts', 0.5), fm('stars', 0.5)],
    a0:0.15, a1:1.6, len:0.72, w:0.24, rot:[0, 0.35, -0.15]});
  fWing(B, B.root, 1, [0.34, -0.34, -0.1], {mats:[fm('teal', 0.5), fm('dots', 0.5), fm('ging', 0.5), fm('plaid', 0.5), fm('teal', 0.5), fm('dots', 0.5)],
    a0:1.0, a1:2.4, len:0.62, w:0.22, rot:[0, 0.35, -0.15]});
  [-1, 1].forEach(function(s) {
    var leg = fGroup(B.root, [s * 0.12, -0.88, 0.12]);
    fBall(leg, fm('plaid', 0.3), [0, 0, 0], 0.08);
    B.legs.push(leg);
  });
  var tails = fGroup(B.root, [0, -0.62, -0.25]);
  fRibbon(tails, fm('dots', 0.6, {side:true}), [[0, 0, 0], [-0.45, 0.0, -0.1], [-0.95, 0.15, -0.1], [-1.15, 0.55, -0.05]], 0.08, 0.11, [0, 0, 1], 1.2);
  fRibbon(tails, fm('stripe', 0.6, {side:true}), [[0, 0, 0], [-0.35, -0.35, -0.05], [-0.9, -0.45, 0.05], [-1.2, -0.3, 0.1]], 0.08, 0.11, [0.2, 0.4, 1], 1.2);
  fRibbon(tails, fm('stars', 0.6, {side:true}), [[0, 0, 0], [0.0, -0.45, 0.05], [0.25, -0.85, 0.1], [0.75, -0.75, 0.1]], 0.08, 0.11, [0, 0, 1], 1.2);
  B.track(tails, 0.12, 1.8, 0);
  return {hd:hd, yaw:0.3, bird:true};
});

/* 12 — Chu Tước: đầu caro đỏ, mào satin 5 cánh, thân sao tím, cánh lớn chắp vá, vòng vàng quanh eo, quạt lông đuôi có quả bông */
var fabChuTuoc = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('stars', 0.8), [0, -0.45, 0], [0.38, 0.4, 0.36]);
  fCap(B, body, [0.05, -0.4, 1], 0.58, fm('cream', 0.8));
  var hd = fHead(B, {pos:[0, 0.28, 0.04], r:0.5, s:[1, 0.98, 0.97], mat:fm('gingR'),
    iris:'#E0702A', eyeY:-0.02, eyeSpread:1.0, mouth:'smile', mouthY:-0.4});
  [-2, -1, 0, 1, 2].forEach(function(k) {
    var a = k * 0.42;
    fTear(hd.head, fm('gold', 0.5), [k * 0.07, 0.4, -0.05], [Math.sin(a) * 0.5 + k * 0.05, 0.4 + Math.cos(a) * 0.42, -0.12], 0.17, 0.5);
  });
  fWing(B, B.root, -1, [-0.34, -0.3, -0.06], {mats:[fm('dots', 0.5), fm('dots', 0.5), fm('stripe', 0.5), fm('stripe', 0.5), fm('stars', 0.5), fm('plaid', 0.5), fm('plaid', 0.5)],
    a0:0.9, a1:2.3, len:0.9, w:0.24, shrink:0.05, rot:[0, 0.3, -0.1], puffs:[fm('stars', 0.4)], puffR:0.1});
  fWing(B, B.root, 1, [0.34, -0.3, -0.06], {mats:[fm('hearts', 0.5), fm('hearts', 0.5), fm('teal', 0.5), fm('ging', 0.5), fm('ging', 0.5), fm('plaid', 0.5), fm('stars', 0.5)],
    a0:0.9, a1:2.3, len:0.9, w:0.24, shrink:0.05, rot:[0, 0.3, -0.1], puffs:[fm('hearts', 0.4)], puffR:0.1});
  var fan = fGroup(B.root, [0, -0.7, -0.12]);
  [['dots', 'red'], ['stripe', 'ging'], ['plaid', 'gold'], ['stars', 'stars'], ['hearts', 'teal']].forEach(function(p, i) {
    var a = -0.75 + i * 0.375, len = 0.62 - Math.abs(a) * 0.08;
    var tip = [Math.sin(a) * len, -Math.cos(a) * len, 0.02];
    fLimb(fan, fm(p[0], 0.4), [0, 0, 0], tip, 0.09).scale.z *= 0.45;
    fBall(fan, fm(p[1], 0.35), [tip[0] * 1.1, tip[1] * 1.1, tip[2]], 0.1);
  });
  B.track(fan, 0.1, 1.5, 0);
  [-1, 1].forEach(function(s) {
    fBall(B.root, fm('teal', 0.3), [s * 0.17, -0.82, 0.22], 0.075);
  });
  var ring = fGroup(B.root, [0, -0.47, 0], [Math.PI / 2 - 0.25, 0, 0]);
  fRing(ring, fm('gold', 0.4), [0, 0, 0], 0.55, 0.025);
  return {hd:hd, yaw:0, bird:true, halo:ring};
});

/* 13 — Thổ Giáp: lợn rừng — đầu caro to vá chấm bi, tai nón, ngà satin ngà, thân sao tím, đuôi xoắn */
var fabThoGiap = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('stars', 0.8), [0, -0.42, -0.5], [0.5, 0.44, 0.62]);
  fCap(B, body, [0.1, 0.85, -0.5], 0.62, fm('stripe', 0.8), {lift:1.02});
  fShell(B, body, [0, -1, 0.1], 0.75, fm('cream', 0.8));
  var hd = fHead(B, {pos:[0, 0.06, 0.24], r:0.62, s:[1.02, 0.96, 0.95], mat:fm('ging'), seamYaw:1.5,
    patches:[{dir:[-0.85, 0.15, 0.45], t:0.6, mat:fm('dots')}], iris:'#7A4426', eyeY:-0.04, eyeSpread:1.04, mouth:'smile', mouthY:-0.42});
  fEar(B, hd, -0.55, 0.7, fm('dots', 0.5), 0.34, 0.2, 0.6, 0.45, true);
  fEar(B, hd, 0.55, 0.7, fm('stripe', 0.5), 0.34, 0.2, 0.6, 0.45, true);
  [-1, 1].forEach(function(s) {
    fTusk(hd.head, fm('ivory', 0.3), [[s * 0.42, -0.25, 0.36], [s * 0.6, -0.3, 0.42], [s * 0.72, -0.18, 0.46], [s * 0.74, 0.0, 0.44]], 0.075, 0.015);
  });
  [[-0.3, -0.12, 'plaid'], [0.3, -0.12, 'hearts'], [-0.32, -0.85, 'teal'], [0.32, -0.85, 'hearts']].forEach(function(p) {
    fLegChain(B, B.root, [p[0], -0.7, p[1]], [p[0] * 1.05, -1.0, p[1] + 0.08], [fm(p[2], 0.35), fm(p[2], 0.35)], 0.13);
  });
  fBall(B.root, fm('ging', 0.35), [0.2, -0.42, -1.08], 0.14);
  fBall(B.root, fm('coral', 0.35), [0.32, -0.5, -1.18], 0.12);
  var tail = fGroup(B.root, [0, -0.15, -1.05]);
  var pts = [];
  for (var i = 0; i <= 10; i++) { var a = i / 10 * Math.PI * 1.6; pts.push([0, 0.1 + Math.sin(a) * 0.14 + i * 0.025, -0.05 - (1 - Math.cos(a)) * 0.14]); }
  fChain(tail, pts, 9, 0.055, 0.05, [fm('teal', 0.3)]);
  B.track(tail, 0.3, 3, 0);
  return {hd:hd, yaw:-0.4};
});

/* 14 — Huyền Giáp: đầu nỉ xanh ngọc vá lông xù, sừng satin, mai tim đào vá cúc vải, viền kẻ ô, gai vàng */
var fabHuyenGiap = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('hearts', 0.8), [0, -0.55, -0.4], [0.5, 0.38, 0.58]);
  fShell(B, body, [0, -1, 0.15], 0.8, fm('cream', 0.8));
  var shell = fBlob(B, B.root, fm('hearts', 0.8), [0, -0.3, -0.45], [0.56, 0.42, 0.6]);
  [[[-0.45, 0.7, 0.45], 'ging'], [[0.2, 0.85, 0.4], 'dots'], [[0.7, 0.55, 0.2], 'stripe'], [[-0.75, 0.5, -0.2], 'stars'],
   [[0.3, 0.6, -0.7], 'plaid'], [[-0.3, 0.75, -0.55], 'teal'], [[0.85, 0.35, -0.3], 'stars']].forEach(function(p) {
    fCap(B, shell, p[0], 0.36, fm(p[1], 0.8), {lift:1.03});
  });
  fRing(B.root, fm('plaid', 0.4), [0, -0.42, -0.45], 0.58, 0.06, [Math.PI / 2, 0, 0]).scale.set(1, 1.05, 0.8);
  [-0.42, -0.2, 0.02, 0.24, 0.44].forEach(function(z, i) {
    var y = 0.42 * Math.sqrt(1 - Math.pow(z / 0.62, 2));
    fCone(shell.g, fm('gold', 0.4), [0, y - 0.05, z], [0, y + 0.2, z + 0.02], 0.1);
  });
  var hd = fHead(B, {pos:[0, 0.02, 0.28], r:0.5, s:[1.02, 0.97, 0.96], mat:fm('teal'), seamYaw:1.4,
    patches:[{dir:[-0.75, 0.2, 0.55], t:0.62, mat:fm('dteal')}], iris:'#6E3F24', eyeY:-0.04, eyeSpread:1.04, mouth:'smile', mouthY:-0.38});
  [-1, 1].forEach(function(s) { fCone(hd.head, fm('gold', 0.4), [s * 0.22, 0.38, -0.02], [s * 0.3, 0.7, -0.06], 0.1); });
  [[-0.32, 0.0, 'stars', 'stripe'], [0.32, 0.0, 'dots', 'stars'], [-0.34, -0.75, 'dots', 'ging'], [0.34, -0.75, 'stars', 'teal']].forEach(function(p) {
    var leg = fGroup(B.root, [p[0], -0.72, p[1] - 0.4]);
    fLimb(leg, fm(p[2], 0.35), [0, 0.05, 0], [p[0] * 0.2, -0.2, 0.06], 0.1);
    fBall(leg, fm(p[3], 0.35), [p[0] * 0.25, -0.28, 0.08], 0.11);
    B.legs.push(leg);
  });
  var tail = fGroup(B.root, [0, -0.45, -1.0]);
  fChain(tail, [[0, 0, 0], [-0.05, 0.12, -0.2], [-0.1, 0.25, -0.42]], 4, 0.11, 0.09, [fm('stars', 0.3), fm('stripe', 0.3), fm('dots', 0.3), fm('ging', 0.3)]);
  B.track(tail, 0.25, 2.4, 0);
  return {hd:hd, yaw:-0.5};
});

/* 15 — Kỳ Lân: đầu vá nhiều mảnh, sừng satin vàng, bờm chuỗi bông, thân kem vá kẻ ô/sao, vầng sáng satin vàng */
var fabKyLan = fabBuilder(function(B) {
  var fm = B.fm;
  var body = fBlob(B, B.root, fm('cream', 0.8), [0, -0.5, -0.35], [0.4, 0.36, 0.56], [0.15, 0, 0]);
  fCap(B, body, [-0.3, 0.75, -0.3], 0.7, fm('plaid', 0.8));
  fCap(B, body, [-0.6, 0.1, -0.75], 0.45, fm('stars', 0.8));
  fCap(B, body, [0.7, 0.3, 0.3], 0.45, fm('stripe', 0.8));
  var hd = fHead(B, {pos:[0, 0.14, 0.18], r:0.54, s:[1, 0.98, 0.96], mat:fm('stars'), seamYaw:1.6,
    patches:[{dir:[0, -0.75, 0.66], t:0.85, mat:fm('cream')}, {dir:[-0.85, 0.05, 0.5], t:0.55, mat:fm('ging')},
      {dir:[0.85, -0.1, 0.5], t:0.55, mat:fm('dots')}, {dir:[0.55, 0.75, 0.35], t:0.45, mat:fm('hearts')}],
    iris:'#6E3F24', eyeY:-0.04, eyeSpread:1.04, mouth:'smile', mouthY:-0.36, blush:true});
  fCone(hd.head, fm('gold', 0.4), [0.06, 0.46, 0.1], [0.14, 0.9, 0.12], 0.1);
  fChain(hd.head, [[-0.05, 0.5, -0.25], [-0.25, 0.3, -0.5], [-0.3, 0.0, -0.6], [-0.35, -0.3, -0.62]], 6, 0.15, 0.12,
    [fm('ging', 0.35), fm('dots', 0.35), fm('stripe', 0.35), fm('gingM', 0.35), fm('hearts', 0.35), fm('stars', 0.35)]);
  [-1, 1].forEach(function(s) {
    var arm = fGroup(B.root, [s * 0.3, -0.4, 0.15]);
    fLimb(arm, s < 0 ? fm('dots', 0.3) : fm('stripe', 0.3), [0, 0, 0], [s * 0.12, -0.04, 0.2], 0.07);
    fBall(arm, s < 0 ? fm('dots', 0.3) : fm('ging', 0.3), [s * 0.14, -0.05, 0.26], 0.1);
    var leg = fGroup(B.root, [s * 0.2, -0.8, -0.55]);
    fBall(leg, s < 0 ? fm('teal', 0.3) : fm('cream', 0.3), [0, 0, 0], 0.1);
    B.legs.push(leg);
  });
  var tail = fGroup(B.root, [0, -0.35, -0.85]);
  fChain(tail, [[0, 0, 0], [-0.05, 0.2, -0.2], [-0.15, 0.32, -0.45], [-0.3, 0.38, -0.7]], 6, 0.14, 0.1,
    [fm('hearts', 0.3), fm('plaid', 0.3), fm('dots', 0.3), fm('ging', 0.3), fm('teal', 0.3), fm('teal', 0.3)]);
  B.track(tail, 0.2, 2, 0);
  var halo = new THREE.Group();
  halo.position.set(-0.08, headTop(hd) + 0.3, -0.2);
  halo.rotation.x = Math.PI / 2 - 0.35;
  hd.head.add(halo);
  fRing(halo, fm('gold', 0.4), [0, 0, 0], 0.34, 0.035);
  return {hd:hd, yaw:-0.35, halo:halo};
});

/* GÁN BUILDER */
(function() {
  var map = {1:'fabKimUng', 2:'fabBachHo', 3:'fabKimLong', 4:'fabMocXa', 5:'fabThanhLan', 6:'fabMocHoang', 7:'fabThuyQuy', 8:'fabGiaoLong',
    9:'fabHuyenVu', 10:'fabHoaLy', 11:'fabXichPhuong', 12:'fabChuTuoc', 13:'fabThoGiap', 14:'fabHuyenGiap', 15:'fabKyLan'};
  for (var k in map) if (typeof window[map[k]] === 'function') CREATURE_BUILDERS[k] = window[map[k]];
})();
