/* ============================================================
   creature-3d.js — 15 yêu thú 3D (Three.js r149)
   ★ v1.57: Dựng lại toàn bộ mô hình
     - Tỉ lệ chibi đầu to, mắt long lanh, viền nét kiểu hoạt hình
     - Chất liệu đồ chơi sưu tầm theo hệ (Kim ánh kim, Mộc nhung,
       Thủy ngọc trai, Hỏa phát sáng, Thổ gốm) + phản chiếu môi trường
     - Pháp trận ngũ hành dưới chân, hào quang, hạt hiệu ứng theo hệ
     - Huyền thoại có vầng sáng trên đầu, nhiều hạt hơn
     - Chuyển động: thở, nhìn theo ngón tay/chuột, vẫy đuôi, vỗ cánh,
       chớp mắt, nhảy ngẫu nhiên; chạm vào thì nhảy xoay vòng
     - Một bộ dựng hình WebGL dùng chung cho mọi khung hình
       (trước đây mỗi khung một WebGL, dễ vượt giới hạn của trình duyệt)
   ============================================================ */
var creature3DInstances = new Map();
var creature3DFrame = 0;
var creature3DObserver;
var creature3DVisibilityObserver;
var creature3DReducedMotion = window.matchMedia
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : {matches:false};

var C3D = {
  renderer:null, canvas:null, env:null, failed:false,
  width:0, height:0, geo:{}, tex:{},
  pointer:{x:0, y:0, t:-1e9}
};

var ELEMENT_PALETTE = {
  KIM:  {skin:'#F6C944', light:'#FFE79A', dark:'#A8741A', belly:'#FFF6D8', accent:'#FFD34D', iris:'#C47F12', glow:'#FFE27A'},
  MOC:  {skin:'#5DBB63', light:'#A6E3A1', dark:'#2E7D32', belly:'#EAF8E4', accent:'#FF9EC4', iris:'#2E7D32', glow:'#9BF29B'},
  THUY: {skin:'#4AA8F0', light:'#9AD7FF', dark:'#1C5FB0', belly:'#E6F6FF', accent:'#7FF0E6', iris:'#1565C0', glow:'#7CD8FF'},
  HOA:  {skin:'#FF6A3D', light:'#FFA36B', dark:'#B8321A', belly:'#FFF0E0', accent:'#FFD54A', iris:'#D84315', glow:'#FF9A3C'},
  THO:  {skin:'#B07A4A', light:'#D9AE7E', dark:'#6B4423', belly:'#FBEBD5', accent:'#7FE0C8', iris:'#5D3A1A', glow:'#F0B060'}
};

/* Bề mặt theo hệ: kiểu chất liệu đồ chơi sưu tầm */
var ELEMENT_SURFACE = {
  KIM:  {roughness:0.3,  metalness:0.55, clearcoat:1,    clearcoatRoughness:0.12},
  MOC:  {roughness:0.55, metalness:0,    clearcoat:0.3,  sheen:0.45, sheenRoughness:0.6},
  THUY: {roughness:0.16, metalness:0.05, clearcoat:1,    clearcoatRoughness:0.05, iridescence:0.55},
  HOA:  {roughness:0.42, metalness:0,    clearcoat:0.6,  emissive:0.2, sheen:0.6},
  THO:  {roughness:0.78, metalness:0,    clearcoat:0.15}
};

var ELEMENT_GLYPH = {KIM:'金', MOC:'木', THUY:'水', HOA:'火', THO:'土'};
var RAINBOW = ['#FFB3C7', '#FFD59E', '#FFF3A6', '#B9F3C1', '#A9D8FF', '#D3B5FF'];

/* ================================================================
   HTML KHUNG HÌNH (giữ nguyên giao diện cũ)
   ================================================================ */
function renderCreature3D(creature, size, mood) {
  var label = String(creature.name || 'Yêu thú').replace(/[&<>"']/g, '');
  var isYeu = Number(creature.id) > 100;
  return '<div class="creature-3d-stage' + (isYeu ? ' is-yeu' : '') + '" data-creature-3d="' + (Number(creature.id) || 0) + '"'
    + (isYeu ? ' data-el="' + (creature.element || '') + '"' : '')
    + (mood ? ' data-mood="' + mood + '"' : '')
    + (typeof eyeAttr === 'function' && eyeAttr(creature) ? ' data-eye="' + eyeAttr(creature) + '"' : '')
    + ' style="width:' + size + 'px;height:' + size + 'px"'
    + ' role="img" aria-label="' + label + ' mô hình 3D">'
    + '<canvas class="creature-3d-canvas" aria-hidden="true"></canvas>'
    + '<div class="creature-3d-fallback" aria-hidden="true">'
    + (isYeu && typeof yeuSvg === 'function' ? yeuSvg(creature, size) : chibiSvg(creature, size))
    + '</div></div>';
}

/* ================================================================
   BỘ DỰNG HÌNH DÙNG CHUNG
   ================================================================ */
function getSharedRenderer() {
  if (C3D.failed) return null;
  if (C3D.renderer) return C3D.renderer;
  try {
    /* Màu hex hiểu là sRGB (đúng màu thiết kế, không bị nhạt) */
    if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;
    var canvas = document.createElement('canvas');
    var renderer = new THREE.WebGLRenderer({
      canvas:canvas, alpha:true, antialias:true,
      preserveDrawingBuffer:true
    });
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    canvas.addEventListener('webglcontextlost', function(e) {
      e.preventDefault();
      C3D.failed = true;
      document.documentElement.classList.add('c3d-off');
      creature3DInstances.forEach(function(inst, stage) { stage.classList.remove('is-ready'); });
    });
    C3D.renderer = renderer;
    C3D.canvas = canvas;
    C3D.env = buildEnvironment(renderer);
    return renderer;
  } catch (e) {
    C3D.failed = true;
    document.documentElement.classList.add('c3d-off');
    console.warn('WebGL không khả dụng; dùng hình SVG.', e);
    return null;
  }
}

/* Môi trường phản chiếu: phòng chụp ảnh sản phẩm có 2 hộp đèn */
function buildEnvironment(renderer) {
  var pm = new THREE.PMREMGenerator(renderer);
  var scene = new THREE.Scene();
  var c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  var g = c.getContext('2d');
  var grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.45, '#e6defa');
  grad.addColorStop(0.55, '#8d7fb3');
  grad.addColorStop(1, '#2a2140');
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  var tex = new THREE.CanvasTexture(c);
  tex.encoding = THREE.sRGBEncoding;
  var room = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16),
    new THREE.MeshBasicMaterial({map:tex, side:THREE.BackSide}));
  scene.add(room);
  function softbox(w, h, pos, power) {
    var m = new THREE.MeshBasicMaterial({color:new THREE.Color(1, 1, 1).multiplyScalar(power), side:THREE.DoubleSide});
    var p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    p.position.set(pos[0], pos[1], pos[2]);
    p.lookAt(0, 0, 0);
    scene.add(p);
  }
  softbox(4, 3, [-5, 6, 5], 2.4);
  softbox(1.2, 6, [6, 1, -2], 1.6);
  softbox(6, 1, [0, -3, 6], 1.2);
  var rt = pm.fromScene(scene, 0.04);
  pm.dispose();
  return rt.texture;
}

/* ================================================================
   KẾT CẤU DÙNG CHUNG (canvas)
   ================================================================ */
function sharedTexture(key, draw, size) {
  if (C3D.tex[key]) return C3D.tex[key];
  var c = document.createElement('canvas');
  c.width = c.height = size || 128;
  draw(c.getContext('2d'), c.width);
  var t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  C3D.tex[key] = t;
  return t;
}

function radialTexture(key, stops) {
  return sharedTexture(key, function(g, s) {
    var grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    stops.forEach(function(st) { grad.addColorStop(st[0], st[1]); });
    g.fillStyle = grad;
    g.fillRect(0, 0, s, s);
  });
}

/* Hoa văn nhẹ theo hệ, nền trắng để nhân với màu chất liệu */
function patternTexture(element) {
  var t = sharedTexture('pat_' + element, function(g, s) {
    var i, x, y;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, s, s);
    if (element === 'KIM') {
      g.strokeStyle = 'rgba(150,110,20,0.28)';
      g.lineWidth = 3;
      for (y = 0; y < s + 32; y += 32) {
        for (x = (y / 32) % 2 ? 16 : 0; x < s + 32; x += 32) {
          g.beginPath(); g.arc(x, y, 16, 0, Math.PI); g.stroke();
        }
      }
    } else if (element === 'MOC') {
      g.strokeStyle = 'rgba(20,90,30,0.22)';
      g.lineWidth = 2;
      for (i = 0; i < 18; i++) {
        x = (i * 53) % s; y = (i * 97) % s;
        g.save(); g.translate(x, y); g.rotate(i * 1.3);
        g.fillStyle = 'rgba(30,110,40,0.13)';
        g.beginPath(); g.ellipse(0, 0, 22, 9, 0, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.moveTo(-22, 0); g.lineTo(22, 0); g.stroke();
        g.restore();
      }
    } else if (element === 'THUY') {
      g.strokeStyle = 'rgba(20,80,160,0.22)';
      g.lineWidth = 3;
      for (y = 10; y < s; y += 22) {
        g.beginPath();
        for (x = 0; x <= s; x += 8) {
          var wy = y + Math.sin(x / s * Math.PI * 4 + y) * 5;
          if (x === 0) g.moveTo(x, wy); else g.lineTo(x, wy);
        }
        g.stroke();
      }
    } else if (element === 'HOA') {
      for (i = 0; i < 7; i++) {
        x = (i + 0.5) * s / 7;
        g.fillStyle = 'rgba(255,190,60,0.35)';
        g.beginPath();
        g.moveTo(x - 12, s);
        g.quadraticCurveTo(x - 3, s * 0.5, x + (i % 3 - 1) * 6, s * (0.2 + (i % 4) * 0.08));
        g.quadraticCurveTo(x + 5, s * 0.5, x + 12, s);
        g.fill();
      }
    } else {
      for (i = 0; i < 220; i++) {
        g.fillStyle = i % 2 ? 'rgba(80,50,20,0.22)' : 'rgba(255,240,210,0.5)';
        g.beginPath();
        g.arc((i * 37) % s, (i * 71) % s, 1 + (i % 4), 0, Math.PI * 2);
        g.fill();
      }
    }
  }, 128);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 1.5);
  return t;
}

/* Pháp trận ngũ hành: vòng tròn + ngôi sao 5 cánh + chữ hệ */
function circleTexture(element) {
  return sharedTexture('circle_' + element, function(g, s) {
    var c = s / 2, i, a;
    g.strokeStyle = '#ffffff';
    g.fillStyle = '#ffffff';
    g.lineWidth = 5;
    g.beginPath(); g.arc(c, c, c - 6, 0, Math.PI * 2); g.stroke();
    g.lineWidth = 2;
    g.beginPath(); g.arc(c, c, c - 22, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(c, c, c * 0.42, 0, Math.PI * 2); g.stroke();
    for (i = 0; i < 40; i++) {
      a = i / 40 * Math.PI * 2;
      g.beginPath();
      g.moveTo(c + Math.cos(a) * (c - 22), c + Math.sin(a) * (c - 22));
      g.lineTo(c + Math.cos(a) * (c - (i % 5 ? 14 : 6)), c + Math.sin(a) * (c - (i % 5 ? 14 : 6)));
      g.stroke();
    }
    var r = c - 30;
    g.lineWidth = 3;
    g.beginPath();
    for (i = 0; i <= 5; i++) {
      a = -Math.PI / 2 + (i * 2 % 5) / 5 * Math.PI * 2;
      if (i === 0) g.moveTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
      else g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    }
    g.stroke();
    var glyphs = ['金', '水', '木', '火', '土'];
    g.font = 'bold ' + Math.round(s * 0.07) + 'px serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (i = 0; i < 5; i++) {
      a = -Math.PI / 2 + i / 5 * Math.PI * 2;
      g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, s * 0.055, 0, Math.PI * 2); g.fill();
      g.save();
      g.globalCompositeOperation = 'destination-out';
      g.fillText(glyphs[i], c + Math.cos(a) * r, c + Math.sin(a) * r + 1);
      g.restore();
    }
    g.font = 'bold ' + Math.round(s * 0.2) + 'px serif';
    g.globalAlpha = 0.85;
    g.fillText(ELEMENT_GLYPH[element] || '', c, c + 2);
  }, 256);
}

/* Hình hạt theo hệ: sao (Kim), lá (Mộc), bong bóng (Thủy), tàn lửa (Hỏa), mảnh tinh thể (Thổ) */
function particleTexture(element) {
  return sharedTexture('pt_' + element, function(g, s) {
    var c = s / 2;
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#ffffff';
    if (element === 'KIM') {
      var grad = g.createRadialGradient(c, c, 0, c, c, c);
      grad.addColorStop(0, 'rgba(255,255,255,1)');
      grad.addColorStop(0.25, 'rgba(255,255,255,0.5)');
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, s, s);
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(c, 2); g.quadraticCurveTo(c, c, s - 2, c);
      g.quadraticCurveTo(c, c, c, s - 2); g.quadraticCurveTo(c, c, 2, c);
      g.quadraticCurveTo(c, c, c, 2); g.fill();
    } else if (element === 'MOC') {
      g.translate(c, c); g.rotate(0.6);
      g.beginPath(); g.ellipse(0, 0, c * 0.85, c * 0.38, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-c * 0.8, 0); g.lineTo(c * 0.8, 0); g.stroke();
    } else if (element === 'THUY') {
      g.lineWidth = s * 0.08;
      g.beginPath(); g.arc(c, c, c * 0.8, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(c * 0.7, c * 0.65, c * 0.16, 0, Math.PI * 2); g.fill();
    } else if (element === 'HOA') {
      var gr = g.createRadialGradient(c, c, 0, c, c, c);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.35, 'rgba(255,255,255,0.7)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, s, s);
    } else {
      g.beginPath();
      g.moveTo(c, 4); g.lineTo(s - 10, c); g.lineTo(c, s - 4); g.lineTo(10, c); g.closePath(); g.fill();
    }
  }, 64);
}

/* ================================================================
   HÌNH KHỐI DÙNG CHUNG
   ================================================================ */
function sharedGeo(key, make) {
  if (!C3D.geo[key]) {
    var g = make();
    g.userData.shared = true;
    C3D.geo[key] = g;
  }
  return C3D.geo[key];
}
function geoSphere() { return sharedGeo('sphere', function() { return new THREE.SphereGeometry(1, 32, 24); }); }
function geoSphereLow() { return sharedGeo('sphereLow', function() { return new THREE.SphereGeometry(1, 16, 12); }); }
function geoCone(seg) { return sharedGeo('cone' + (seg || 16), function() { return new THREE.ConeGeometry(1, 1, seg || 16); }); }
function geoCyl(seg) { return sharedGeo('cyl' + (seg || 16), function() { return new THREE.CylinderGeometry(1, 1, 1, seg || 16); }); }
function geoTorus(arc) {
  return sharedGeo('torus' + (arc || 'full'), function() {
    return new THREE.TorusGeometry(1, 0.22, 10, 32, arc || Math.PI * 2);
  });
}
/* Giọt nước: đáy tròn ở gốc (y=0), đầu nhọn ở y=1. Dùng cho lông, lửa, lá, đuôi */
function geoTear() {
  return sharedGeo('tear', function() {
    var pts = [], i, a, max = 0, vals = [];
    for (i = 0; i <= 24; i++) {
      a = i / 24;
      vals.push(Math.sin(a * Math.PI) * Math.pow(1 - a, 0.45) + (i === 0 || i === 24 ? 0 : 0));
      if (vals[i] > max) max = vals[i];
    }
    for (i = 0; i <= 24; i++) pts.push(new THREE.Vector2(vals[i] / max * 0.5, i / 24));
    return new THREE.LatheGeometry(pts, 20);
  });
}
/* Ống thuôn nhỏ dần theo đường cong */
function taperTube(points, r0, r1, segs, radial, power) {
  var curve = new THREE.CatmullRomCurve3(points.map(function(p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
  segs = segs || 32; radial = radial || 12; power = power || 1;
  var g = new THREE.TubeGeometry(curve, segs, 1, radial, false);
  var pos = g.attributes.position, P = new THREE.Vector3(), V = new THREE.Vector3();
  for (var i = 0; i <= segs; i++) {
    var u = i / segs;
    curve.getPointAt(u, P);
    var r = r0 + (r1 - r0) * Math.pow(u, power);
    for (var j = 0; j <= radial; j++) {
      var k = i * (radial + 1) + j;
      V.fromBufferAttribute(pos, k).sub(P).multiplyScalar(r).add(P);
      pos.setXYZ(k, V.x, V.y, V.z);
    }
  }
  return {geo:g, curve:curve};
}

/* ================================================================
   CHẤT LIỆU
   ================================================================ */
function physMat(color, opts) {
  var p = {color:new THREE.Color(color), roughness:0.45, metalness:0, clearcoat:0.5, clearcoatRoughness:0.2, envMapIntensity:0.6};
  for (var k in opts) p[k] = opts[k];
  if (typeof p.sheenColor === 'string') p.sheenColor = new THREE.Color(p.sheenColor);
  if (typeof p.emissive === 'string') p.emissive = new THREE.Color(p.emissive);
  return new THREE.MeshPhysicalMaterial(p);
}

function buildMaterials(element, pal, override) {
  var surf = Object.assign({}, ELEMENT_SURFACE[element] || ELEMENT_SURFACE.THO, override || {});
  function skinLike(color, withPattern) {
    var o = {roughness:surf.roughness, metalness:surf.metalness,
      clearcoat:surf.clearcoat, clearcoatRoughness:surf.clearcoatRoughness || 0.2};
    if (surf.metalness > 0.3) o.envMapIntensity = 1.1;
    if (surf.sheen) { o.sheen = surf.sheen; o.sheenColor = pal.light; o.sheenRoughness = surf.sheenRoughness || 0.5; }
    if (surf.iridescence) { o.iridescence = surf.iridescence; o.iridescenceIOR = 1.4; }
    if (surf.emissive) { o.emissive = color; o.emissiveIntensity = surf.emissive; }
    if (withPattern) o.map = patternTexture(element);
    return physMat(color, o);
  }
  var outlineColor = new THREE.Color(pal.outline || pal.dark).multiplyScalar(pal.outline ? 1 : 0.55);
  return {
    skin: skinLike(pal.skin, true),
    face: skinLike(pal.skin, false),
    light: skinLike(pal.light, false),
    dark: skinLike(pal.dark, false),
    belly: physMat(pal.belly, {roughness:0.5, clearcoat:0.3, sheen:0.4, sheenColor:'#ffffff'}),
    accent: physMat(pal.accent, {roughness:0.22, metalness:0.35, clearcoat:1, emissive:pal.accent, emissiveIntensity:0.12}),
    glow: new THREE.MeshStandardMaterial({color:new THREE.Color(pal.accent), emissive:new THREE.Color(pal.accent), emissiveIntensity:1.4, roughness:0.4}),
    flame: new THREE.MeshStandardMaterial({color:new THREE.Color('#7A1A00'), emissive:new THREE.Color('#FF5A14'), emissiveIntensity:1, roughness:0.6, toneMapped:false}),
    sclera: physMat('#ffffff', {roughness:0.08, clearcoat:1, clearcoatRoughness:0.02}),
    iris: physMat(pal.iris, {roughness:0.08, clearcoat:1, clearcoatRoughness:0.02, emissive:pal.iris, emissiveIntensity:0.25}),
    irisLight: physMat(new THREE.Color(pal.iris).lerp(new THREE.Color('#ffffff'), 0.45), {roughness:0.1, clearcoat:1, emissive:pal.iris, emissiveIntensity:0.35}),
    pupil: new THREE.MeshBasicMaterial({color:0x1b1426}),
    hi: new THREE.MeshBasicMaterial({color:0xffffff}),
    blush: new THREE.MeshBasicMaterial({color:0xff8fab, transparent:true, opacity:0.6, depthWrite:false}),
    mouth: new THREE.MeshBasicMaterial({color:0x3a1f2b}),
    pink: physMat('#FFB3C6', {roughness:0.45, clearcoat:0.4}),
    ivory: physMat('#FFF6E6', {roughness:0.25, clearcoat:0.8}),
    talon: physMat('#F4A13B', {roughness:0.35, clearcoat:0.6}),
    tongue: physMat('#FF5C7A', {roughness:0.3, clearcoat:0.6}),
    outline: new THREE.MeshBasicMaterial({color:outlineColor, side:THREE.BackSide})
  };
}

/* ================================================================
   LẮP GHÉP BỘ PHẬN
   ================================================================ */
function part(parent, geometry, material, pos, scale, rot, outline) {
  var mesh = new THREE.Mesh(geometry, material);
  if (pos) mesh.position.set(pos[0], pos[1], pos[2]);
  if (scale) mesh.scale.set(scale[0], scale[1], scale[2]);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(mesh);
  if (outline) {
    var ol = new THREE.Mesh(geometry, outline.mat);
    var k = 1 + (outline.k || 0.06);
    ol.scale.set(k, k, k);
    mesh.add(ol);
  }
  return mesh;
}

/* Điểm trên bề mặt đầu (elip) — dùng để đặt mắt, má, miệng */
function onHead(h, x, y, lift) {
  var nx = x / (h.r * h.s[0]), ny = y / (h.r * h.s[1]);
  var t = 1 - nx * nx - ny * ny;
  var z = t > 0 ? h.r * h.s[2] * Math.sqrt(t) : 0;
  return [x, y, z + (lift || 0)];
}

/* ================================================================
   MẮT, MÁ, MIỆNG — khuôn mặt chibi
   Mắt to, đặt thấp và cách xa nhau; 2 đốm sáng cùng phía ánh đèn
   ================================================================ */
function clamp1(v) { return Math.max(-1, Math.min(1, v)); }

function makeEyes(head, h, M, c) {
  var eyes = [], sph = geoSphere();
  var k = h.r * (c.eyeSize || 1);
  [-1, 1].forEach(function(side) {
    var x = side * h.r * 0.4 * (c.eyeSpread || 1);
    var y = h.r * (c.eyeY === undefined ? -0.06 : c.eyeY);
    var p = onHead(h, x, y, -0.02 * k);
    var eye = new THREE.Group();
    eye.position.set(p[0], p[1], p[2]);
    eye.rotation.y = Math.asin(clamp1(x / (h.r * h.s[0]))) * 0.85;
    eye.rotation.x = -Math.asin(clamp1(y / (h.r * h.s[1]))) * 0.7;
    head.add(eye);
    if (c.lid) {
      part(eye, sph, c.lid, [0, 0, -0.04 * k], [0.29 * k, 0.33 * k, 0.13 * k], null, c.lidOutline);
    }
    part(eye, sph, M.sclera, [0, 0, 0], [0.22 * k, 0.27 * k, 0.09 * k]);
    part(eye, sph, M.iris, [0, -0.01 * k, 0.035 * k], [0.2 * k, 0.25 * k, 0.07 * k]);
    part(eye, sph, M.irisLight, [0, -0.115 * k, 0.078 * k], [0.12 * k, 0.075 * k, 0.03 * k]);
    part(eye, sph, M.pupil, [0, 0.005 * k, 0.087 * k], [0.1 * k, 0.13 * k, 0.04 * k]);
    part(eye, sph, M.hi, [-0.07 * k, 0.09 * k, 0.12 * k], [0.08 * k, 0.09 * k, 0.03 * k]);
    part(eye, sph, M.hi, [0.075 * k, -0.085 * k, 0.115 * k], [0.035 * k, 0.035 * k, 0.02 * k]);
    if (c.lashes) {
      part(eye, sph, M.pupil, [side * 0.19 * k, 0.17 * k, 0.03 * k], [0.08 * k, 0.022 * k, 0.02 * k], [0, 0, side * 0.55]);
      part(eye, sph, M.pupil, [side * 0.22 * k, 0.09 * k, 0.03 * k], [0.06 * k, 0.018 * k, 0.02 * k], [0, 0, side * 0.2]);
    }
    eyes.push(eye);
  });
  return eyes;
}

function makeMouth(head, h, M, type, yf, size) {
  if (!type || type === 'none') return;
  var s = size || 1;
  var p = onHead(h, 0, h.r * (yf === undefined ? -0.36 : yf), 0.004);
  if (type === 'w') {
    [-1, 1].forEach(function(side) {
      part(head, geoTorus(Math.PI), M.mouth, [p[0] + side * 0.033 * s, p[1], p[2]], [0.034 * s, 0.034 * s, 0.03], [0, 0, Math.PI]);
    });
  } else if (type === 'open') {
    part(head, geoSphere(), M.mouth, [p[0], p[1] - 0.01, p[2] - 0.012], [0.075 * s, 0.055 * s, 0.03]);
    part(head, geoSphere(), M.tongue, [p[0], p[1] - 0.035 * s, p[2] + 0.002], [0.048 * s, 0.026 * s, 0.02]);
  } else {
    part(head, geoTorus(Math.PI), M.mouth, p, [0.05 * s, 0.05 * s, 0.04], [0, 0, Math.PI]);
  }
}

/* Đầu: c = {pos, r, s, faceMat, cap, capT, eyeY, eyeSpread, eyeSize, mouth, mouthY, blushY, lashes, lid} */
function makeHead(parent, B, c) {
  var M = B.M;
  var head = new THREE.Group();
  var h = {r:c.r || 0.6, s:c.s || [1.1, 0.95, 0.95]};
  head.position.set(c.pos[0], c.pos[1], c.pos[2]);
  parent.add(head);
  part(head, geoSphere(), c.faceMat || M.face, [0, 0, 0], [h.r * h.s[0], h.r * h.s[1], h.r * h.s[2]], null, B.OL);
  if (c.cap) {
    var capGeo = sharedGeo('cap' + c.capT, function() {
      return new THREE.SphereGeometry(1, 32, 18, 0, Math.PI * 2, 0, Math.PI * c.capT);
    });
    part(head, capGeo, c.cap, [0, 0, 0], [h.r * h.s[0] * 1.012, h.r * h.s[1] * 1.012, h.r * h.s[2] * 1.012]);
  }
  var eyes = makeEyes(head, h, M, c);
  if (c.blush !== false) {
    [-1, 1].forEach(function(side) {
      var p = onHead(h, side * h.r * 0.64, h.r * (c.blushY === undefined ? -0.27 : c.blushY), 0.004);
      var b = part(head, geoSphere(), M.blush, p, [h.r * 0.16, h.r * 0.09, 0.02]);
      b.rotation.y = side * 0.8;
    });
  }
  makeMouth(head, h, M, c.mouth === undefined ? 'smile' : c.mouth, c.mouthY, c.mouthSize);
  return {head:head, h:h, eyes:eyes};
}

function headTop(hd) { return hd.h.r * hd.h.s[1]; }
function onSurface(obj, h, x, y, lift) {
  var p = onHead(h, x, y, lift || 0);
  obj.position.set(p[0], p[1], p[2]);
  obj.rotation.y = Math.asin(clamp1(x / (h.r * h.s[0]))) * 0.9;
  obj.rotation.x = -Math.asin(clamp1(y / (h.r * h.s[1]))) * 0.9;
  return obj;
}

/* ================================================================
   BỘ PHẬN DÙNG LẠI
   ================================================================ */
function catMuzzle(B, hd, o) {
  o = o || {};
  var M = B.M, h = hd.h, p = onHead(h, 0, -h.r * 0.3, 0);
  [-1, 1].forEach(function(side) {
    part(hd.head, geoSphere(), o.puff || M.belly, [side * 0.075, p[1], p[2] - 0.035], [0.1, 0.08, 0.07]);
  });
  part(hd.head, geoSphere(), M.pink, [0, p[1] + 0.058, p[2] + 0.025], [0.045, 0.03, 0.03]);
  [-1, 1].forEach(function(side) {
    part(hd.head, geoTorus(Math.PI), M.mouth, [side * 0.033, p[1] - 0.04, p[2] + 0.03], [0.033, 0.033, 0.03], [0, 0, Math.PI]);
  });
}

function foxMuzzle(B, hd) {
  var M = B.M, h = hd.h, p = onHead(h, 0, -h.r * 0.3, 0);
  [-1, 1].forEach(function(side) {
    var q = onHead(h, side * h.r * 0.45, -h.r * 0.36, -0.07);
    part(hd.head, geoSphere(), M.belly, q, [0.22, 0.15, 0.13]);
  });
  part(hd.head, geoTear(), M.belly, [0, p[1] + 0.01, p[2] - 0.08], [0.21, 0.27, 0.17], [Math.PI / 2, 0, 0], B.OL);
  part(hd.head, geoSphere(), M.pupil, [0, p[1] + 0.035, p[2] + 0.165], [0.042, 0.03, 0.03]);
  [-1, 1].forEach(function(side) {
    part(hd.head, geoTorus(Math.PI), M.mouth, [side * 0.03, p[1] - 0.06, p[2] + 0.07], [0.03, 0.03, 0.03], [0.3, 0, Math.PI]);
  });
}

function longSnout(B, hd, o) {
  o = o || {};
  var M = B.M, h = hd.h, p = onHead(h, 0, -h.r * 0.3, 0);
  var L = o.len || 1, mat = o.mat || M.light;
  part(hd.head, geoSphere(), mat, [0, p[1] + 0.02, p[2] - 0.07], [0.25 * (o.w || 1), 0.17, 0.2 * L], null, B.OL);
  [-1, 1].forEach(function(side) {
    part(hd.head, geoSphere(), M.pupil, [side * 0.075, p[1] + 0.085, p[2] - 0.07 + 0.185 * L], [0.024, 0.016, 0.015]);
  });
  part(hd.head, geoTorus(Math.PI), M.mouth, [0, p[1] - 0.03, p[2] - 0.07 + 0.195 * L], [0.07, 0.055, 0.04], [0, 0, Math.PI]);
}

function beak(B, hd, o) {
  o = o || {};
  var h = hd.h, p = onHead(h, 0, h.r * (o.y === undefined ? -0.12 : o.y), 0);
  var mat = o.mat || B.M.accent, s = o.s || 1;
  if (o.hook) {
    part(hd.head, geoTear(), mat, [0, p[1] + 0.03, p[2] - 0.05], [0.17 * s, 0.27 * s, 0.15 * s], [Math.PI / 2 + 0.6, 0, 0], B.OL);
  } else {
    part(hd.head, geoCone(20), mat, [0, p[1], p[2] + 0.05 * s], [0.08 * s, 0.17 * s, 0.08 * s], [Math.PI / 2, 0, 0], B.OL);
  }
}

function brows(B, hd, o) {
  var h = hd.h;
  [-1, 1].forEach(function(side) {
    var p = onHead(h, side * h.r * 0.38 * (o.spread || 1), h.r * (o.y || 0.28), 0.01);
    part(hd.head, geoSphere(), o.mat || B.M.dark, p, [0.1 * (o.s || 1), 0.025 * (o.s || 1), 0.03], [0, side * 0.4, side * (o.angle || 0.3)]);
  });
}

function roundEars(B, hd, o) {
  o = o || {};
  var h = hd.h, top = headTop(hd), s = o.size || 1;
  [-1, 1].forEach(function(side) {
    var g = new THREE.Group();
    g.position.set(side * h.r * (o.x || 0.62), top * (o.y || 0.74), -0.05);
    g.rotation.z = side * -0.45;
    hd.head.add(g);
    if (o.back) part(g, geoSphere(), o.back, [0, 0, -0.02 * s], [0.17 * s, 0.16 * s, 0.065 * s]);
    part(g, geoSphere(), o.outer || B.M.face, [0, 0, 0], [0.16 * s, 0.15 * s, 0.07 * s], null, B.OL);
    part(g, geoSphere(), o.inner || B.M.pink, [0, -0.012 * s, 0.045 * s], [0.1 * s, 0.09 * s, 0.03 * s]);
    g.userData.baseX = 0;
    B.ears.push(g);
  });
}

function pointyEars(B, hd, o) {
  o = o || {};
  var h = hd.h, top = headTop(hd), s = o.size || 1;
  [-1, 1].forEach(function(side) {
    var g = new THREE.Group();
    g.position.set(side * h.r * (o.x || 0.52), top * (o.y || 0.72), o.z || -0.04);
    g.rotation.set(-0.12, 0, side * -(o.tilt || 0.32));
    hd.head.add(g);
    part(g, geoCone(20), o.outer || B.M.face, [0, 0.2 * s, 0], [0.17 * s, 0.42 * s, 0.11 * s], null, B.OL);
    part(g, geoCone(20), o.inner || B.M.pink, [0, 0.17 * s, 0.065 * s], [0.1 * s, 0.3 * s, 0.035 * s]);
    if (o.tip) part(g, geoCone(20), o.tip, [0, 0.36 * s, 0.004], [0.08 * s, 0.13 * s, 0.06 * s]);
    g.userData.baseX = -0.12;
    B.ears.push(g);
  });
}

function fanTears(B, parent, o) {
  var g = new THREE.Group();
  g.position.set(o.pos[0], o.pos[1], o.pos[2]);
  if (o.rot) g.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
  parent.add(g);
  for (var i = 0; i < o.n; i++) {
    var off = i - (o.n - 1) / 2;
    var mat = Array.isArray(o.mat) ? o.mat[i % o.mat.length] : o.mat;
    var isFlame = mat === B.M.flame;
    var m = part(g, geoTear(), mat, [off * (o.gap || 0.06), 0, -Math.abs(off) * 0.02],
      [o.w, o.len * (1 - Math.abs(off) * (o.falloff === undefined ? 0.12 : o.falloff)), o.d || o.w * 0.45],
      [0, 0, -off * (o.spread || 0.3)], (o.noOutline || isFlame) ? null : B.OL);
    if (isFlame || o.flicker) { m.userData.base = m.scale.clone(); B.flames.push(m); }
  }
  return g;
}

function featherWings(B, o) {
  [-1, 1].forEach(function(side) {
    var pivot = new THREE.Group();
    pivot.position.set(side * o.pos[0], o.pos[1], o.pos[2]);
    pivot.userData.side = side;
    if (o.rotY) pivot.rotation.y = side * o.rotY;
    B.root.add(pivot);
    var w = new THREE.Group();
    w.scale.set(side * o.scale, o.scale, o.scale);
    pivot.add(w);
    part(w, geoSphere(), o.mats[0], [0.06, 0, 0], [0.15, 0.19, 0.09], null, B.OL);
    var n = o.n || 5;
    for (var i = 0; i < n; i++) {
      var flame = o.flameTips && i >= n - (o.flameTips === true ? 2 : o.flameTips);
      var mat = flame ? B.M.flame : o.mats[1 + i % (o.mats.length - 1)];
      var f = part(w, geoTear(), mat, [0.07 + i * 0.045, 0.04 - i * 0.035, -0.02 - i * 0.012],
        [0.15, 0.5 - i * 0.035, 0.05], [0, 0, -(0.25 + i * (1.3 / n))], flame ? null : B.OL);
      if (flame) { f.userData.base = f.scale.clone(); B.flames.push(f); }
    }
    B.wings.push(pivot);
  });
}

function talons(B, o) {
  [-1, 1].forEach(function(side) {
    var g = new THREE.Group();
    g.position.set(side * o.x, o.y, o.z);
    B.root.add(g);
    part(g, geoCyl(10), B.M.talon, [0, 0.06, 0], [0.035, 0.1, 0.035]);
    for (var c = -1; c <= 1; c++) {
      part(g, geoSphere(), B.M.talon, [c * 0.045, 0, 0.06], [0.03, 0.025, 0.08], [0, c * 0.4, 0]);
    }
    B.legs.push(g);
  });
}

/* Thân bốn chân: viên nang nằm ngang phía sau đầu */
function quadBody(B, o) {
  var M = B.M;
  o.r = o.r || 0.3; o.len = o.len || 0.35;
  o.y = o.y === undefined ? -0.6 : o.y; o.z = o.z === undefined ? -0.25 : o.z;
  var body = new THREE.Group();
  B.root.add(body);
  part(body, new THREE.CapsuleGeometry(o.r, o.len, 10, 20), o.mat || M.skin, [0, o.y, o.z], [o.sx || 1, 1, 1], [Math.PI / 2, 0, 0], B.OL);
  if (o.belly !== false) part(body, geoSphere(), o.bellyMat || M.belly, [0, o.y - o.r * 0.3, o.z + o.len * 0.4], [o.r * 0.72, o.r * 0.62, o.r * 0.75]);
  var legR = o.legR || 0.095;
  var fz = o.z + o.len / 2 + o.r * 0.1, bz = o.z - o.len / 2 - o.r * 0.05, xs = o.legX || o.r * 0.62;
  [[-1, fz], [1, fz], [-1, bz], [1, bz]].forEach(function(l) {
    var g = new THREE.Group();
    var topY = o.y - o.r * 0.5;
    g.position.set(l[0] * xs, topY, l[1]);
    B.root.add(g);
    var span = topY + 1.0;
    part(g, geoSphere(), o.legMat || o.mat || M.skin, [0, -span * 0.45, 0], [legR, span * 0.6, legR], null, B.OL);
    if (o.hoof) part(g, geoCyl(16), o.hoof, [0, -span + 0.04, 0], [legR * 0.95, 0.07, legR * 0.95]);
    else part(g, geoSphere(), o.pawMat || M.light, [0, -span + 0.05, 0.03], [legR * 1.12, 0.06, legR * 1.25]);
    B.legs.push(g);
  });
  return {body:body, rear:[0, o.y + o.r * 0.15, o.z - o.len / 2 - o.r * 0.8], o:o};
}

/* Thân rắn/rồng: ống thuôn theo đường cong */
function serpent(B, pts, r0, r1, power, mat) {
  power = power || 1.2;
  var t = taperTube(pts, r0, r1, 120, 14, power);
  part(B.root, t.geo, mat || B.M.skin, null, null, null, B.OL);
  var a = t.curve.getPointAt(0), e = t.curve.getPointAt(1);
  part(B.root, geoSphere(), mat || B.M.skin, [a.x, a.y, a.z], [r0, r0, r0]);
  part(B.root, geoSphere(), mat || B.M.skin, [e.x, e.y, e.z], [r1, r1, r1]);
  t.r = function(u) { return r0 + (r1 - r0) * Math.pow(u, power); };
  return t;
}
function along(t, u0, u1, n, fn) {
  for (var i = 0; i < n; i++) {
    var u = u0 + (u1 - u0) * (n === 1 ? 0 : i / (n - 1));
    fn(t.curve.getPointAt(u), t.curve.getTangentAt(u), u, i);
  }
}
function ringAlong(B, t, u0, u1, n, mat, k) {
  along(t, u0, u1, n, function(P, T, u) {
    var r = t.r(u) * (k || 1.0);
    var ring = part(B.root, sharedGeo('torusThin', function() { return new THREE.TorusGeometry(1, 0.07, 8, 40); }), mat, [P.x, P.y, P.z], [r, r, r]);
    ring.lookAt(P.x + T.x, P.y + T.y, P.z + T.z);
  });
}

/* Mai rùa: vòm + tấm lục giác + viền */
function shell(B, o) {
  var g = new THREE.Group();
  g.position.set(o.pos[0], o.pos[1], o.pos[2]);
  B.root.add(g);
  var dome = sharedGeo('dome', function() { return new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2); });
  part(g, dome, o.mat, [0, 0, 0], [o.A, o.B, o.C], null, B.OL);
  part(g, geoSphere(), o.plastron, [0, -0.01, 0], [o.A * 0.95, 0.1, o.C * 0.95]);
  part(g, sharedGeo('torusThin', function() { return new THREE.TorusGeometry(1, 0.07, 8, 40); }), o.rim, [0, 0.0, 0], [o.A * 1.0, o.C * 1.0, 1.4], [Math.PI / 2, 0, 0]);
  var N = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  var spots = [[0, 0, 0.17]];
  for (var i = 0; i < 6; i++) spots.push([i / 6 * Math.PI * 2 + 0.26, 0.72, 0.15]);
  for (var j = 0; j < 8; j++) spots.push([j / 8 * Math.PI * 2, 1.25, 0.1]);
  spots.forEach(function(sp) {
    var x = Math.sin(sp[1]) * Math.cos(sp[0]), y = Math.cos(sp[1]), z = Math.sin(sp[1]) * Math.sin(sp[0]);
    N.set(x / (o.A * o.A), y / (o.B * o.B), z / (o.C * o.C)).normalize();
    if (o.gold) {
      var gh = part(g, geoCyl(6), o.gold, [x * o.A, y * o.B, z * o.C], [sp[2] * 1.12, 0.03, sp[2] * 1.12]);
      gh.quaternion.setFromUnitVectors(up, N);
    }
    var hex = part(g, geoCyl(6), o.scute, [x * o.A + N.x * 0.012, y * o.B + N.y * 0.012, z * o.C + N.z * 0.012], [sp[2], 0.03, sp[2]]);
    hex.quaternion.setFromUnitVectors(up, N);
  });
  return g;
}

/* Vảy xếp lớp trên lưng (tê tê) */
function scaleRows(B, q, mats, rows, cols) {
  var o = q.o, X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), m4 = new THREE.Matrix4();
  for (var r = 0; r < rows; r++) {
    var z = o.z + o.len / 2 + o.r * 0.2 - r * ((o.len + o.r * 1.2) / (rows - 1));
    var capR = o.r * (r === 0 || r === rows - 1 ? 0.86 : 1.0);
    for (var c = 0; c < cols; c++) {
      var a = -1.25 + c * (2.5 / (cols - 1)) + (r % 2 ? 0.12 : -0.12);
      var nx = Math.sin(a), ny = Math.cos(a);
      var P = [nx * capR * 1.02, o.y + ny * capR * 1.02, z];
      Z.set(nx, ny, 0.25).normalize();
      Y.set(0, 0.25, -1).normalize();
      X.crossVectors(Y, Z).normalize();
      Y.crossVectors(Z, X).normalize();
      var sc = part(B.root, geoTear(), mats[(r + c) % mats.length], P, [0.15, 0.2, 0.05], null, B.OL);
      m4.makeBasis(X, Y, Z);
      sc.quaternion.setFromRotationMatrix(m4);
    }
  }
}

function curl(B, parent, pos, s, mat, flip) {
  var g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  parent.add(g);
  var f = flip ? -1 : 1;
  part(g, geoSphere(), mat, [0, 0, 0], [s, s, s], null, B.OL);
  part(g, geoSphere(), mat, [f * s * 0.75, s * 0.55, -s * 0.2], [s * 0.72, s * 0.72, s * 0.72], null, B.OL);
  part(g, geoSphere(), mat, [f * s * 1.05, s * 1.2, -s * 0.35], [s * 0.45, s * 0.45, s * 0.45], null, B.OL);
  return g;
}

function sprout(B, hd, flower) {
  var M = B.M, top = headTop(hd), h = hd.h, sph = geoSphere(), i;
  var sp = new THREE.Group();
  sp.position.set(0.05, top * 0.95, 0);
  hd.head.add(sp);
  part(sp, geoCyl(8), M.dark, [0, 0.07, 0], [0.015, 0.14, 0.015]);
  part(sp, geoTear(), M.light, [0, 0.13, 0], [0.13, 0.28, 0.03], [0, 0, -1.1], B.OL);
  part(sp, geoTear(), M.light, [0, 0.11, 0], [0.1, 0.21, 0.03], [0, 0, 1.2], B.OL);
  if (flower) {
    var fl = onSurface(new THREE.Group(), h, -h.r * 0.6, h.r * 0.48, 0.01);
    hd.head.add(fl);
    for (i = 0; i < 5; i++) {
      var a = i / 5 * Math.PI * 2;
      part(fl, sph, M.pink, [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0], [0.045, 0.045, 0.02]);
    }
    part(fl, sph, physMat('#FFE066', {roughness:0.3}), [0, 0, 0.015], [0.03, 0.03, 0.02]);
  }
}

function whiskers(B, hd, o) {
  var h = hd.h, y0 = -h.r * 0.3, z0 = h.r * h.s[2] * 0.85;
  [-1, 1].forEach(function(side) {
    for (var w = 0; w < (o.n || 1); w++) {
      var L = o.len || 1;
      var t = taperTube([[side * 0.2, y0 + w * 0.04, z0 - 0.02], [side * (0.2 + 0.25 * L), y0 + 0.06, z0 - 0.06], [side * (0.2 + 0.45 * L), y0 - 0.02 + w * 0.1, z0 - 0.14], [side * (0.2 + 0.55 * L), y0 - 0.18 * L + w * 0.12, z0 - 0.18]], 0.03, 0.012, 18, 8);
      part(hd.head, t.geo, o.mat || B.M.accent);
    }
  });
}

function antlers(B, hd, mat) {
  var top = headTop(hd);
  [-1, 1].forEach(function(side) {
    var m = taperTube([[side * 0.17, top * 0.72, -0.06], [side * 0.27, top * 1.12, -0.12], [side * 0.31, top * 1.48, -0.3]], 0.055, 0.022, 18, 8);
    part(hd.head, m.geo, mat, null, null, null, B.OL);
    var P = m.curve.getPointAt(0.45);
    var b = taperTube([[P.x, P.y, P.z], [P.x + side * 0.14, P.y + 0.08, P.z + 0.03], [P.x + side * 0.2, P.y + 0.2, P.z - 0.02]], 0.035, 0.016, 10, 8);
    part(hd.head, b.geo, mat, null, null, null, B.OL);
    var e = m.curve.getPointAt(1);
    part(hd.head, geoSphere(), mat, [e.x, e.y, e.z], [0.024, 0.024, 0.024]);
  });
}

function spiralHorn(B, hd, mat, ringMat, o) {
  o = o || {};
  var horn = new THREE.Group();
  horn.position.set(0, headTop(hd) * 0.86, o.z === undefined ? 0.12 : o.z);
  horn.rotation.x = o.tilt === undefined ? 0.35 : o.tilt;
  hd.head.add(horn);
  var L = o.len || 0.5;
  part(horn, geoCone(20), mat, [0, L * 0.48, 0], [0.075, L, 0.075], null, B.OL);
  for (var i = 0; i < 4; i++) {
    var rr = 0.072 * (1 - i * 0.22);
    part(horn, geoTorus(), ringMat, [0, 0.06 + i * L * 0.2, 0], [rr, rr, rr], [Math.PI / 2 + 0.25, 0, 0]);
  }
}

function gem(B, parent, pos, s, mat, rot) {
  var g = new THREE.Mesh(sharedGeo('octa', function() { return new THREE.OctahedronGeometry(1, 0); }), mat);
  g.position.set(pos[0], pos[1], pos[2]);
  g.scale.set(s[0], s[1], s[2]);
  if (rot) g.rotation.set(rot[0], rot[1], rot[2]);
  parent.add(g);
  return g;
}

function glowMat(color, intensity) {
  return new THREE.MeshStandardMaterial({color:new THREE.Color(color), emissive:new THREE.Color(color), emissiveIntensity:intensity || 1, roughness:0.3, toneMapped:false});
}

/* Giọt tear đặt theo hướng tiếp tuyến tại cuối đường cong */
function tipAlong(B, t, u, mat, scale, isFlame) {
  var e = t.curve.getPointAt(u), d = t.curve.getTangentAt(u);
  var g = new THREE.Group();
  g.position.copy(e);
  g.lookAt(e.x + d.x, e.y + d.y, e.z + d.z);
  B.root.add(g);
  var m = part(g, geoTear(), mat, [0, 0, 0], scale, [Math.PI / 2, 0, 0], isFlame ? null : B.OL);
  if (isFlame) { m.userData.base = m.scale.clone(); B.flames.push(m); }
  return g;
}

/* ================================================================
   15 LOÀI — mỗi loài một bản dựng riêng, đúng với tên gọi
   ================================================================ */
var CREATURE_PALETTES = {
  1:  {skin:'#E9B43A', light:'#FFE08A', dark:'#8A5A12', belly:'#FFF3D0', accent:'#FFB020', iris:'#6B3E0A'},
  2:  {skin:'#F7F4EE', light:'#FFFFFF', dark:'#34303D', belly:'#FFFFFF', accent:'#FFD34D', iris:'#3F9BE6', outline:'#7D8299'},
  3:  {skin:'#F2C230', light:'#FFE58A', dark:'#9A6A10', belly:'#FFF2C2', accent:'#FF6B4A', iris:'#A0522D'},
  4:  {skin:'#7CCB6F', light:'#C6EFAE', dark:'#3C8A3C', belly:'#FFF4CF', accent:'#FF9EC4', iris:'#2E7D32'},
  5:  {skin:'#3FBF8F', light:'#A6F0CF', dark:'#1E7A5A', belly:'#E9FFF4', accent:'#FFD54A', iris:'#C27C00'},
  6:  {skin:'#2BB3A3', light:'#86E3D2', dark:'#127A70', belly:'#E6FFF8', accent:'#FFD34D', iris:'#0E5E56'},
  7:  {skin:'#86D8F7', light:'#C4F0FF', dark:'#2B7BBF', belly:'#FFF6D8', accent:'#7FF0E6', iris:'#1565C0'},
  8:  {skin:'#4AA8F0', light:'#BDE8FF', dark:'#1C5FB0', belly:'#E6F6FF', accent:'#7FF0E6', iris:'#0D47A1'},
  9:  {skin:'#5B7DB0', light:'#9DBDE6', dark:'#1B2A45', belly:'#E0EAF8', accent:'#E9C46A', iris:'#D9822B'},
  10: {skin:'#FF7A3D', light:'#FFB27A', dark:'#B8380C', belly:'#FFF4E6', accent:'#FFD54A', iris:'#8B2E0F'},
  11: {skin:'#FF5A3C', light:'#FF9A6B', dark:'#B3261E', belly:'#FFE7C2', accent:'#FFC93C', iris:'#7A1A0A'},
  12: {skin:'#E8323C', light:'#FF7A59', dark:'#8E1420', belly:'#FFE1C7', accent:'#FFD54A', iris:'#5A0A10'},
  13: {skin:'#D49A62', light:'#F3CFA0', dark:'#7A4B24', belly:'#FFEBD2', accent:'#7FE0C8', iris:'#4A2A10'},
  14: {skin:'#7A6A9C', light:'#B3A6D6', dark:'#3A2F55', belly:'#EFE9FF', accent:'#FFB84D', iris:'#5B3FA0'},
  15: {skin:'#F4CC5E', light:'#FFF1C4', dark:'#B8862B', belly:'#FFF8E6', accent:'#FFD34D', iris:'#8B4513'}
};

/* Bề mặt riêng (lông mềm thay vì kim loại cho hổ, lông vũ cho đại bàng) */
var CREATURE_SURFACE = {
  1: {roughness:0.38, metalness:0.3, clearcoat:0.8, clearcoatRoughness:0.2},
  2: {roughness:0.5, metalness:0, clearcoat:0.35, sheen:0.8, sheenRoughness:0.5},
  9: {roughness:0.3, metalness:0.05, clearcoat:1, clearcoatRoughness:0.1},
  13: {roughness:0.55, metalness:0, clearcoat:0.4},
  15: {roughness:0.35, metalness:0.2, clearcoat:0.9, clearcoatRoughness:0.15}
};

/* 1 — Kim Ưng: đại bàng vàng đầu trắng, mỏ quặp */
function bKimUng(B) {
  var M = B.M;
  var white = physMat('#FFFFFF', {roughness:0.45, clearcoat:0.5, sheen:0.5, sheenColor:'#ffffff'});
  var hd = makeHead(B.root, B, {pos:[0, -0.3, 0], r:0.72, s:[1, 1.03, 0.96], cap:white, capT:0.56,
    eyeY:0.1, eyeSize:0.88, eyeSpread:0.95, mouth:'none', blushY:-0.06});
  part(hd.head, geoSphere(), M.belly, onHead(hd.h, 0, -0.3, -0.14), [0.42, 0.36, 0.18]);
  beak(B, hd, {hook:true, y:-0.04, mat:physMat('#FFB020', {roughness:0.25, clearcoat:1})});
  brows(B, hd, {y:0.32, angle:0.32, mat:physMat('#B07A1A', {roughness:0.4})});
  fanTears(B, hd.head, {n:3, pos:[0, headTop(hd) * 0.8, -0.3], rot:[-0.95, 0, 0], mat:white, w:0.14, len:0.36, spread:0.4});
  featherWings(B, {pos:[0.6, -0.32, -0.05], scale:1.15, mats:[M.skin, M.skin, M.light, M.dark]});
  talons(B, {x:0.2, y:-1.0, z:0.18});
  fanTears(B, B.root, {n:3, pos:[0, -0.72, -0.55], rot:[-2.1, 0, 0], mat:white, w:0.15, len:0.4, spread:0.35});
  return {hd:hd, yaw:-0.22, bird:true, headAmp:0.4};
}

/* 2 — Bạch Hổ: hổ trắng vằn đen, chữ 王 trên trán */
function bBachHo(B) {
  var M = B.M;
  var q = quadBody(B, {r:0.3, len:0.3, y:-0.58, z:-0.3});
  var arc = sharedGeo('stripeArc', function() { return new THREE.TorusGeometry(1, 0.06, 8, 24, Math.PI); });
  for (var i = 0; i < 3; i++) {
    part(q.body, arc, M.dark, [0, q.o.y, q.o.z + 0.12 - i * 0.14], [0.31, 0.31, 0.5], [0, 0, 0]);
  }
  var hd = makeHead(B.root, B, {pos:[0, 0.04, 0.28], r:0.6, s:[1.12, 0.95, 0.95], eyeY:-0.05, eyeSize:1.02, mouth:'none'});
  catMuzzle(B, hd);
  roundEars(B, hd, {back:M.dark});
  var h = hd.h;
  [0.62, 0.5, 0.38].forEach(function(yy, k) {
    var bar = onSurface(new THREE.Group(), h, 0, h.r * yy, 0.004);
    hd.head.add(bar);
    part(bar, geoSphere(), M.dark, [0, 0, 0], [0.1 - (k === 1 ? 0.02 : 0), 0.017, 0.012]);
  });
  var vb = onSurface(new THREE.Group(), h, 0, h.r * 0.5, 0.006);
  hd.head.add(vb);
  part(vb, geoSphere(), M.dark, [0, 0, 0], [0.018, 0.1, 0.012]);
  [-1, 1].forEach(function(side) {
    for (var s = 0; s < 3; s++) {
      var st = onSurface(new THREE.Group(), h, side * h.r * 0.95, h.r * (0.15 - s * 0.14), 0.003);
      hd.head.add(st);
      part(st, geoSphere(), M.dark, [0, 0, 0], [0.09 - s * 0.015, 0.018, 0.012], [0, 0, side * (0.15 - s * 0.1)]);
    }
  });
  var tg = new THREE.Group();
  tg.position.set(q.rear[0], q.rear[1], q.rear[2]);
  B.root.add(tg);
  var t = taperTube([[0, 0, 0.1], [0.12, -0.05, -0.18], [0.3, 0.12, -0.3], [0.36, 0.42, -0.26], [0.26, 0.58, -0.16]], 0.075, 0.065, 40, 12, 1);
  part(tg, t.geo, M.skin, null, null, null, B.OL);
  var e = t.curve.getPointAt(1);
  part(tg, geoSphere(), M.dark, [e.x, e.y, e.z], [0.075, 0.09, 0.075]);
  for (var r = 0; r < 4; r++) {
    var P = t.curve.getPointAt(0.25 + r * 0.17), T = t.curve.getTangentAt(0.25 + r * 0.17);
    var ring = part(tg, sharedGeo('torusThin', function() { return new THREE.TorusGeometry(1, 0.07, 8, 40); }), M.dark, [P.x, P.y, P.z], [0.08, 0.08, 0.08]);
    ring.lookAt(tg.position.x + P.x + T.x, tg.position.y + P.y + T.y, tg.position.z + P.z + T.z);
  }
  B.track(tg, 0.3, 1.8);
  return {hd:hd, yaw:-0.38};
}

/* 3 — Kim Long: rồng vàng thân uốn lượn, sừng nai, râu dài, bờm đỏ, ngọc lửa */
function bKimLong(B) {
  var M = B.M;
  var pts = [[0, -0.08, 0.02], [0.14, -0.4, 0.1], [0.4, -0.7, 0.0], [0.28, -0.88, -0.32], [-0.12, -0.9, -0.42],
    [-0.46, -0.84, -0.14], [-0.48, -0.7, 0.22], [-0.66, -0.5, 0.36], [-0.8, -0.22, 0.24]];
  var s = serpent(B, pts, 0.2, 0.05, 1.1);
  ringAlong(B, s, 0.06, 0.9, 13, M.light, 1.0);
  along(s, 0.05, 0.9, 12, function(P, T, u) {
    part(B.root, geoTear(), M.accent, [P.x, P.y + s.r(u) * 0.75, P.z], [0.08, 0.22 * (1 - u * 0.5), 0.035], [-0.7, Math.atan2(T.x, T.z), 0], null);
  });
  var tipT = tipAlong(B, s, 1, M.accent, [0.18, 0.3, 0.06], false);
  tipT.rotation.z += 0.3;
  [-1, 1].forEach(function(side) {
    var P = s.curve.getPointAt(0.13);
    var arm = new THREE.Group();
    arm.position.set(P.x + side * 0.17, P.y - 0.06, P.z + 0.08);
    arm.rotation.z = side * 0.7;
    B.root.add(arm);
    part(arm, geoSphere(), M.skin, [0, -0.07, 0], [0.065, 0.12, 0.065], null, B.OL);
    for (var c = -1; c <= 1; c++) part(arm, geoCone(8), M.ivory, [c * 0.03, -0.19, 0.03], [0.018, 0.05, 0.018], [Math.PI, 0, 0]);
    B.legs.push(arm);
  });
  var hd = makeHead(B.root, B, {pos:[0, 0.2, 0.08], r:0.55, s:[1.05, 0.92, 0.98], eyeY:0.04, eyeSize:0.98, mouth:'none'});
  longSnout(B, hd, {mat:M.light});
  antlers(B, hd, M.ivory);
  whiskers(B, hd, {mat:M.accent, len:0.55});
  brows(B, hd, {y:0.36, angle:-0.2, mat:M.accent, s:1.0});
  fanTears(B, hd.head, {n:5, pos:[0, headTop(hd) * 0.35, -0.42], rot:[-1.75, 0, 0], mat:M.accent, w:0.13, len:0.38, spread:0.38});
  var pearl = new THREE.Group();
  pearl.position.set(0.62, -0.12, 0.38);
  B.root.add(pearl);
  part(pearl, geoSphere(), glowMat('#FFF1B8', 1.1), [0, 0, 0], [0.12, 0.12, 0.12]);
  for (var f = 0; f < 4; f++) {
    var a = f / 4 * Math.PI * 2;
    var fl = part(pearl, geoTear(), M.flame, [Math.cos(a) * 0.1, -0.02 + Math.sin(a) * 0.06, Math.sin(a) * 0.1], [0.06, 0.16, 0.06], [0, 0, -Math.cos(a) * 0.5]);
    fl.userData.base = fl.scale.clone();
    B.flames.push(fl);
  }
  B.track(pearl, 0.25, 1.0);
  return {hd:hd, yaw:-0.18};
}

/* 4 — Mộc Xà: rắn xanh lá cuộn tròn, mầm lá và hoa trên đầu */
function bMocXa(B) {
  var M = B.M;
  var pts = [[0, -0.14, 0.14], [0.02, -0.38, 0.3]];
  var turns = 1.55, N = 26, aEnd = 0;
  for (var i = 0; i <= N; i++) {
    var u = i / N, a = Math.PI / 2 + u * Math.PI * 2 * turns;
    var rc = 0.42 + u * 0.06;
    pts.push([Math.cos(a) * rc, -0.62 - u * 0.27, Math.sin(a) * rc]);
    aEnd = a;
  }
  pts.push([Math.cos(aEnd + 0.4) * 0.66, -0.86, Math.sin(aEnd + 0.4) * 0.66]);
  pts.push([Math.cos(aEnd + 0.7) * 0.74, -0.72, Math.sin(aEnd + 0.7) * 0.74]);
  var s = serpent(B, pts, 0.21, 0.045, 2.4);
  along(s, 0.1, 0.9, 14, function(P, T, u, k) {
    var lf = part(B.root, geoTear(), k % 2 ? M.dark : M.light, [P.x, P.y + s.r(u) * 0.93, P.z], [0.08, 0.14, 0.02]);
    lf.rotation.set(-Math.PI / 2, Math.atan2(T.x, T.z), 0, 'YXZ');
  });
  var hd = makeHead(B.root, B, {pos:[0, 0.1, 0.16], r:0.5, s:[1.24, 0.88, 1.05], eyeY:0.06, eyeSpread:1.1, eyeSize:1.08, mouth:'smile', mouthY:-0.4, mouthSize:1.2});
  var mp = onHead(hd.h, 0, -hd.h.r * 0.46, 0);
  [-1, 1].forEach(function(side) {
    part(hd.head, geoSphere(), M.tongue, [side * 0.018, mp[1] - 0.02, mp[2] + 0.04], [0.012, 0.012, 0.05], [0.6, side * 0.4, 0]);
  });
  sprout(B, hd, true);
  return {hd:hd, yaw:-0.2};
}

/* 5 — Thanh Lân: tắc kè xanh, mắt tháp, mào mũ, đuôi cuộn tròn */
function bThanhLan(B) {
  var M = B.M;
  var q = quadBody(B, {r:0.26, len:0.42, y:-0.64, z:-0.3, legR:0.08});
  for (var i = 0; i < 6; i++) {
    var side = i % 2 ? 1 : -1;
    part(q.body, geoSphere(), M.accent, [side * 0.25, q.o.y + 0.06 - (i % 3) * 0.05, q.o.z + 0.2 - Math.floor(i / 2) * 0.17], [0.035, 0.045, 0.045]);
  }
  for (var c = 0; c < 5; c++) {
    part(q.body, geoCone(10), M.light, [0, q.o.y + 0.27, q.o.z + 0.24 - c * 0.13], [0.04, 0.1, 0.04], [-0.3, 0, 0]);
  }
  var pts = [[0, -0.6, -0.62], [0, -0.6, -0.82]];
  var cy = -0.8, cz = -0.96;
  for (var k = 0; k <= 22; k++) {
    var a = k / 22 * Math.PI * 2.6, r = 0.19 * (1 - k / 22 * 0.75);
    pts.push([0, cy + r * Math.cos(a), cz - r * Math.sin(a)]);
  }
  pts = pts.map(function(p) { return [p[0] + (p[2] < -0.8 ? 0.25 : 0), p[1] + 0.1, p[2]]; });
  var tail = taperTube(pts, 0.11, 0.03, 80, 12, 1);
  var tg = new THREE.Group();
  B.root.add(tg);
  part(tg, tail.geo, M.skin, null, null, null, B.OL);
  B.track(tg, 0.15, 1.3);
  var hd = makeHead(B.root, B, {pos:[0, -0.1, 0.34], r:0.47, s:[1.05, 0.95, 1.05], eyeY:0.04, eyeSpread:1.18, eyeSize:0.95,
    lid:M.face, lidOutline:B.OL, mouth:'smile', mouthY:-0.42, mouthSize:1.6});
  part(hd.head, geoTear(), M.face, [0, headTop(hd) * 0.55, -0.2], [0.34, 0.5, 0.14], [-0.45, 0, 0], B.OL);
  part(hd.head, geoTear(), M.light, [0, headTop(hd) * 1.15, -0.32], [0.1, 0.2, 0.03], [-0.9, 0, 0], B.OL);
  return {hd:hd, yaw:-0.4};
}

/* 6 — Mộc Hoàng: chim công lục bảo, vương miện 3 ngọc, đuôi xòe mắt công */
function bMocHoang(B) {
  var M = B.M;
  part(B.root, geoSphere(), M.skin, [0, -0.62, 0], [0.4, 0.4, 0.37], null, B.OL);
  part(B.root, geoSphere(), M.belly, [0, -0.66, 0.24], [0.27, 0.27, 0.14]);
  var hd = makeHead(B.root, B, {pos:[0, 0.02, 0.06], r:0.52, s:[1, 1, 0.95], eyeY:0.05, mouth:'none', lashes:true});
  beak(B, hd, {y:-0.1, s:0.85});
  for (var i = 0; i < 3; i++) {
    var g = new THREE.Group();
    g.position.set((i - 1) * 0.09, headTop(hd) * 0.88, -0.05);
    g.rotation.set(-0.2, 0, -(i - 1) * 0.3);
    hd.head.add(g);
    part(g, geoCyl(8), M.dark, [0, 0.13, 0], [0.012, 0.26, 0.012]);
    part(g, geoSphere(), M.accent, [0, 0.28, 0], [0.05, 0.05, 0.05], null, B.OL);
  }
  var fan = new THREE.Group();
  fan.position.set(0, -0.5, -0.32);
  fan.rotation.x = -0.25;
  B.root.add(fan);
  var eyeDark = physMat('#1B3A8A', {roughness:0.2, clearcoat:1});
  var eyeTeal = physMat('#40E0D0', {roughness:0.2, clearcoat:1, emissive:'#40E0D0', emissiveIntensity:0.3});
  var n = 11;
  for (var q = 0; q < n; q++) {
    var ang = -1.5 + q * (3.0 / (n - 1));
    var fe = new THREE.Group();
    fe.rotation.z = -ang;
    fe.position.z = -Math.abs(ang) * 0.03;
    fan.add(fe);
    part(fe, geoTear(), q % 2 ? M.light : M.skin, [0, 0, 0], [0.26, 1.4, 0.04], null, B.OL);
    part(fe, geoSphere(), M.accent, [0, 1.08, 0.02], [0.12, 0.14, 0.015]);
    part(fe, geoSphere(), eyeDark, [0, 1.08, 0.03], [0.085, 0.1, 0.015]);
    part(fe, geoSphere(), eyeTeal, [0, 1.09, 0.04], [0.042, 0.048, 0.01]);
  }
  B.track(fan, 0.06, 1.1);
  featherWings(B, {pos:[0.36, -0.5, -0.05], scale:0.8, mats:[M.skin, M.skin, M.light, M.dark]});
  talons(B, {x:0.15, y:-1.0, z:0.06});
  return {hd:hd, yaw:-0.2, bird:true};
}

/* 7 — Thủy Quy: rùa nước, mai xanh lục giác, giọt nước trên đầu */
function bThuyQuy(B) {
  var M = B.M;
  var sf = ELEMENT_SURFACE.THUY;
  shell(B, {pos:[0, -0.68, -0.2], A:0.62, B:0.6, C:0.62,
    mat:physMat('#2F9BD7', {roughness:sf.roughness, clearcoat:1, iridescence:0.4, iridescenceIOR:1.4}),
    scute:physMat('#8EDCFF', {roughness:0.2, clearcoat:1}), rim:M.belly, plastron:M.belly});
  [[-1, 0.28], [1, 0.28], [-1, -0.5], [1, -0.5]].forEach(function(l) {
    var g = new THREE.Group();
    g.position.set(l[0] * 0.5, -0.82, l[1]);
    B.root.add(g);
    part(g, geoTear(), M.skin, [0, 0, 0], [0.17, 0.36, 0.08], [l[1] > 0 ? -0.5 : 0.5, 0, l[0] * -1.45], B.OL);
    B.legs.push(g);
  });
  part(B.root, geoSphere(), M.skin, [0, -0.55, 0.36], [0.18, 0.18, 0.22], null, B.OL);
  part(B.root, geoCone(10), M.skin, [0, -0.72, -0.8], [0.06, 0.16, 0.06], [-1.9, 0, 0]);
  var hd = makeHead(B.root, B, {pos:[0, -0.2, 0.5], r:0.44, s:[1.08, 0.95, 1], eyeY:0.0, mouth:'open', mouthY:-0.42});
  part(hd.head, geoTear(), physMat('#8FDBFF', {roughness:0.05, clearcoat:1, emissive:'#4FC3F7', emissiveIntensity:0.35}),
    [0, headTop(hd) * 0.95, 0.05], [0.12, 0.2, 0.12], null, B.OL);
  return {hd:hd, yaw:-0.38};
}

/* 8 — Giao Long: rồng nước xanh, tai vây quạt, vây lưng, ôm quả cầu nước */
function bGiaoLong(B) {
  var M = B.M;
  var finMat = physMat(B.pal.accent, {roughness:0.15, clearcoat:1, transparent:true, opacity:0.88, emissive:B.pal.accent, emissiveIntensity:0.15});
  var pts = [[0, -0.1, 0.02], [-0.16, -0.4, 0.06], [-0.32, -0.7, -0.1], [-0.06, -0.89, -0.36], [0.34, -0.87, -0.32],
    [0.56, -0.72, -0.02], [0.52, -0.52, 0.28], [0.66, -0.3, 0.42]];
  var s = serpent(B, pts, 0.19, 0.05, 1.1);
  ringAlong(B, s, 0.06, 0.88, 12, M.light, 1.0);
  along(s, 0.08, 0.85, 9, function(P, T, u) {
    part(B.root, geoTear(), finMat, [P.x, P.y + s.r(u) * 0.7, P.z], [0.14 * (1 - u * 0.4), 0.22 * (1 - u * 0.4), 0.03], [-0.4, Math.atan2(T.x, T.z) + Math.PI / 2, 0]);
  });
  var tf = tipAlong(B, s, 1, finMat, [0.32, 0.36, 0.04], false);
  tf.rotation.z += Math.PI / 2;
  var hd = makeHead(B.root, B, {pos:[0, 0.18, 0.06], r:0.55, s:[1.08, 0.93, 0.98], eyeY:0.04, mouth:'none'});
  longSnout(B, hd, {mat:M.light, len:0.9});
  [-1, 1].forEach(function(side) {
    var fin = fanTears(B, hd.head, {n:3, pos:[side * hd.h.r * 0.92, 0.05, -0.08], rot:[0, side * -0.5, side * -1.35], mat:finMat, w:0.16, len:0.38, spread:0.45, falloff:0.15});
    fin.userData.baseX = 0;
    B.ears.push(fin);
  });
  [-1, 1].forEach(function(side) {
    part(hd.head, geoCone(12), M.ivory, [side * 0.16, headTop(hd) * 0.9, -0.05], [0.045, 0.16, 0.045], [-0.35, 0, side * -0.25], B.OL);
  });
  whiskers(B, hd, {mat:M.light, len:0.7});
  var orb = new THREE.Group();
  orb.position.set(-0.6, -0.22, 0.4);
  B.root.add(orb);
  part(orb, geoSphere(), physMat('#BFEFFF', {roughness:0.03, clearcoat:1, transparent:true, opacity:0.55, iridescence:0.8, iridescenceIOR:1.3}), [0, 0, 0], [0.15, 0.15, 0.15]);
  part(orb, geoSphere(), glowMat('#7FDBFF', 0.8), [0, 0, 0], [0.06, 0.06, 0.06]);
  part(orb, geoSphere(), M.hi, [-0.05, 0.06, 0.12], [0.03, 0.035, 0.01]);
  B.track(orb, 0.3, 1.2);
  return {hd:hd, yaw:-0.18};
}

/* 9 — Huyền Vũ: rùa đen mai viền vàng, có rắn quấn quanh mai */
function bHuyenVu(B) {
  var M = B.M;
  var gold = physMat('#E9C46A', {metalness:0.6, roughness:0.25, clearcoat:1});
  var shellY = -0.64, A = 0.66, BB = 0.52, C = 0.68;
  shell(B, {pos:[0, shellY, -0.15], A:A, B:BB, C:C,
    mat:physMat('#22324F', {roughness:0.3, clearcoat:1}), scute:physMat('#34507D', {roughness:0.25, clearcoat:1}),
    gold:gold, rim:gold, plastron:M.belly});
  [[-1, 0.3], [1, 0.3], [-1, -0.55], [1, -0.55]].forEach(function(l) {
    var g = new THREE.Group();
    g.position.set(l[0] * 0.45, -0.78, l[1]);
    B.root.add(g);
    part(g, geoSphere(), M.skin, [0, -0.06, 0], [0.13, 0.16, 0.13], null, B.OL);
    part(g, geoSphere(), M.light, [0, -0.18, 0.04], [0.12, 0.05, 0.12]);
    B.legs.push(g);
  });
  part(B.root, geoSphere(), M.skin, [0, -0.5, 0.36], [0.19, 0.19, 0.24], null, B.OL);
  var hd = makeHead(B.root, B, {pos:[0, -0.2, 0.56], r:0.42, s:[1.08, 0.95, 1], eyeY:0.0, mouth:'smile', mouthY:-0.4});
  /* Rắn quấn quanh mai */
  var snakeMat = physMat('#3DBE9E', {roughness:0.3, clearcoat:0.8});
  var pts = [], N = 30;
  for (var i = 0; i <= N; i++) {
    var u = i / N, a = 0.6 + u * Math.PI * 2 * 1.25;
    var rho = A * (1.04 - u * 0.62);
    var yS = shellY + BB * Math.sqrt(Math.max(0, 1 - Math.pow(rho / A, 2))) + 0.06;
    pts.push([Math.cos(a) * rho, yS, -0.15 + Math.sin(a) * rho * (C / A)]);
  }
  var last = pts[pts.length - 1];
  pts.push([last[0] * 0.6, last[1] + 0.22, last[2] * 0.6]);
  pts.push([0.22, last[1] + 0.42, -0.12]);
  var t = taperTube(pts, 0.03, 0.09, 140, 12, 1);
  part(B.root, t.geo, snakeMat, null, null, null, B.OL);
  var e = t.curve.getPointAt(1);
  var pivot = new THREE.Group();
  pivot.position.copy(e);
  B.root.add(pivot);
  var sMat = {face:snakeMat};
  var sB = {M:Object.assign({}, M, sMat), OL:B.OL};
  var sh = makeHead(pivot, sB, {pos:[0, 0.08, 0.06], r:0.22, s:[1.2, 0.9, 1.12], eyeY:0.08, eyeSize:1.15, eyeSpread:1.05, mouth:'smile', mouthY:-0.4, mouthSize:0.6});
  part(sh.head, geoSphere(), M.tongue, [0, -0.08, 0.23], [0.012, 0.01, 0.05], [0.5, 0, 0]);
  B.extraEyes = sh.eyes;
  B.track(pivot, 0.35, 1.1);
  return {hd:hd, yaw:-0.35};
}

/* 10 — Hỏa Ly: cáo lửa, mõm nhọn má trắng, ba đuôi bông chóp lửa */
function bHoaLy(B) {
  var M = B.M;
  var q = quadBody(B, {r:0.28, len:0.3, y:-0.6, z:-0.28, legR:0.085, pawMat:M.dark});
  part(B.root, geoTear(), M.belly, [0, -0.45, 0.05], [0.3, 0.3, 0.2], [Math.PI, 0, 0]);
  var anchor = new THREE.Group();
  anchor.position.set(q.rear[0], q.rear[1] + 0.05, q.rear[2] + 0.18);
  B.root.add(anchor);
  for (var i = 0; i < 3; i++) {
    var off = i - 1;
    var ft = new THREE.Group();
    ft.rotation.set(-0.3, 0, -off * 0.7 - 0.45);
    anchor.add(ft);
    part(ft, geoTear(), M.skin, [0, 0, 0], [0.4, 1.12, 0.4], null, B.OL);
    part(ft, geoTear(), M.belly, [0, 0.62, 0], [0.34, 0.46, 0.34]);
    var tip = part(ft, geoTear(), M.flame, [0, 0.92, 0], [0.2, 0.4, 0.2]);
    tip.userData.base = tip.scale.clone();
    B.flames.push(tip);
    B.track(ft, 0.28, 2.0, i * 0.9);
  }
  var hd = makeHead(B.root, B, {pos:[0, 0.04, 0.26], r:0.58, s:[1.12, 0.95, 0.95], eyeY:-0.02, eyeSize:1.02, mouth:'none'});
  foxMuzzle(B, hd);
  pointyEars(B, hd, {size:1.25, x:0.55, tilt:0.38, inner:M.belly, tip:M.dark});
  var mark = onSurface(new THREE.Group(), hd.h, 0, hd.h.r * 0.5, 0.005);
  hd.head.add(mark);
  part(mark, geoTear(), M.flame, [0, -0.05, 0], [0.07, 0.13, 0.015]);
  return {hd:hd, yaw:-0.38};
}

/* 11 — Xích Phượng: phượng đỏ, mào lông dài, cánh chóp lửa, đuôi phượng cong */
function bXichPhuong(B) {
  var M = B.M;
  part(B.root, geoSphere(), M.skin, [0, -0.62, 0], [0.4, 0.4, 0.37], null, B.OL);
  part(B.root, geoSphere(), M.belly, [0, -0.66, 0.24], [0.27, 0.27, 0.14]);
  var hd = makeHead(B.root, B, {pos:[0, 0.02, 0.06], r:0.54, s:[1, 1, 0.95], eyeY:0.05, mouth:'none', lashes:true});
  beak(B, hd, {y:-0.1, s:0.85});
  for (var c = 0; c < 3; c++) {
    var sx = (c - 1) * 0.12, top = headTop(hd);
    var t = taperTube([[sx * 0.4, top * 0.85, -0.05], [sx, top * 1.3, -0.15], [sx * 1.6, top * 1.6, -0.45]], 0.03, 0.012, 16, 8);
    part(hd.head, t.geo, M.accent, null, null, null, B.OL);
    var e = t.curve.getPointAt(1);
    var fl = part(hd.head, geoTear(), M.flame, [e.x, e.y, e.z], [0.07, 0.17, 0.07], [-0.6, 0, -sx]);
    fl.userData.base = fl.scale.clone();
    B.flames.push(fl);
  }
  featherWings(B, {pos:[0.36, -0.5, -0.05], scale:0.95, mats:[M.skin, M.skin, M.light, M.dark], flameTips:true});
  talons(B, {x:0.15, y:-1.0, z:0.06});
  var anchor = new THREE.Group();
  anchor.position.set(0, -0.62, -0.3);
  B.root.add(anchor);
  for (var p = 0; p < 3; p++) {
    var sp = p - 1;
    var pg = new THREE.Group();
    anchor.add(pg);
    var pts = [[0, 0, 0], [sp * 0.15, 0.05, -0.32], [sp * 0.35, 0.45, -0.5], [sp * 0.48, 0.95, -0.42]];
    var tt = taperTube(pts, 0.06, 0.025, 30, 8);
    part(pg, tt.geo, p % 2 ? M.light : M.skin, null, null, null, B.OL);
    var e2 = tt.curve.getPointAt(1);
    part(pg, geoSphere(), M.accent, [e2.x, e2.y, e2.z], [0.08, 0.1, 0.03], null, B.OL);
    var fl2 = part(pg, geoTear(), M.flame, [e2.x, e2.y + 0.05, e2.z], [0.08, 0.2, 0.08]);
    fl2.userData.base = fl2.scale.clone();
    B.flames.push(fl2);
    B.track(pg, 0.16, 1.5, p * 0.7);
  }
  return {hd:hd, yaw:-0.2, bird:true};
}

/* 12 — Chu Tước: chim sẻ son tròn trịa, cánh lửa lớn, mào và đuôi lửa */
function bChuTuoc(B) {
  var M = B.M;
  var hd = makeHead(B.root, B, {pos:[0, -0.3, 0], r:0.7, s:[1, 1.02, 0.96], eyeY:0.08, eyeSize:0.9, mouth:'none', blushY:-0.08});
  part(hd.head, geoSphere(), M.belly, onHead(hd.h, 0, -0.28, -0.14), [0.42, 0.36, 0.18]);
  beak(B, hd, {y:-0.06, s:0.9});
  brows(B, hd, {y:0.3, angle:0.3, mat:M.dark});
  fanTears(B, hd.head, {n:5, pos:[0, headTop(hd) * 0.82, -0.1], rot:[-0.35, 0, 0], mat:M.flame, w:0.15, len:0.46, spread:0.32, falloff:0.14});
  featherWings(B, {pos:[0.62, -0.32, -0.05], scale:1.35, n:6, mats:[M.skin, M.skin, M.light], flameTips:3});
  talons(B, {x:0.2, y:-1.0, z:0.18});
  fanTears(B, B.root, {n:5, pos:[0, -0.6, -0.55], rot:[-1.2, 0, 0], mat:M.flame, w:0.15, len:0.5, spread:0.35});
  return {hd:hd, yaw:-0.18, bird:true, headAmp:0.4};
}

/* 13 — Thổ Giáp: tê tê đất, vảy giáp xếp lớp, mõm nhọn, tinh thể trên trán */
function bThoGiap(B) {
  var M = B.M;
  var q = quadBody(B, {r:0.3, len:0.36, y:-0.6, z:-0.32, legR:0.085});
  var s1 = physMat('#A8693A', {roughness:0.4, clearcoat:0.8});
  var s2 = physMat('#C27F45', {roughness:0.4, clearcoat:0.8});
  scaleRows(B, q, [s1, s2], 5, 5);
  var tg = new THREE.Group();
  B.root.add(tg);
  var t = taperTube([[0, -0.55, -0.72], [0.1, -0.7, -0.98], [0.38, -0.88, -1.0], [0.55, -0.9, -0.72], [0.5, -0.86, -0.5]], 0.17, 0.05, 40, 12, 1.2);
  part(tg, t.geo, s1, null, null, null, B.OL);
  along(t, 0.1, 0.85, 6, function(P, T, u) {
    var sc = part(tg, geoTear(), s2, [P.x, P.y + 0.13 * (1 - u * 0.6), P.z], [0.13 * (1 - u * 0.5), 0.17 * (1 - u * 0.5), 0.04], null, B.OL);
    sc.rotation.set(-1.2, Math.atan2(T.x, T.z), 0, 'YXZ');
  });
  B.track(tg, 0.12, 1.4);
  var hd = makeHead(B.root, B, {pos:[0, -0.06, 0.28], r:0.5, s:[1.05, 0.95, 1], eyeY:0.04, mouth:'none'});
  var p = onHead(hd.h, 0, -hd.h.r * 0.3, 0);
  part(hd.head, geoTear(), M.light, [0, p[1] + 0.02, p[2] - 0.06], [0.2, 0.26, 0.17], [Math.PI / 2, 0, 0], B.OL);
  part(hd.head, geoSphere(), M.pink, [0, p[1] + 0.03, p[2] + 0.19], [0.035, 0.03, 0.025]);
  part(hd.head, geoTorus(Math.PI), M.mouth, [0, p[1] - 0.06, p[2] + 0.06], [0.04, 0.04, 0.03], [0.3, 0, Math.PI]);
  for (var i = 0; i < 3; i++) {
    var hs = onSurface(new THREE.Group(), hd.h, (i - 1) * 0.13, hd.h.r * (0.72 - Math.abs(i - 1) * 0.08), 0.01);
    hd.head.add(hs);
    part(hs, geoTear(), i % 2 ? s1 : s2, [0, 0, 0], [0.12, 0.16, 0.04], [-Math.PI / 2 + 0.3, 0, Math.PI], B.OL);
  }
  roundEars(B, hd, {size:0.7, x:0.7, y:0.55});
  gem(B, hd.head, [0, headTop(hd) * 1.02, -0.02], [0.08, 0.16, 0.08], glowMat(B.pal.accent, 0.9));
  return {hd:hd, yaw:-0.4};
}

/* 14 — Huyền Giáp: giáp long sẫm màu, mai gai, đuôi chùy */
function bHuyenGiap(B) {
  var M = B.M;
  var q = quadBody(B, {r:0.3, len:0.38, y:-0.62, z:-0.32, legR:0.1});
  var armor = physMat('#4A3D6B', {roughness:0.3, clearcoat:1});
  var spike = physMat('#F3E9FF', {roughness:0.25, clearcoat:1});
  var amber = glowMat(B.pal.accent, 0.9);
  var dome = sharedGeo('dome', function() { return new THREE.SphereGeometry(1, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2); });
  part(B.root, dome, armor, [0, q.o.y - 0.02, q.o.z], [0.48, 0.44, 0.6], null, B.OL);
  var N = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  [[0, 0], [0.7, 0.5], [0.7, Math.PI - 0.5], [0.7, Math.PI + 0.5], [0.7, -0.5], [1.15, 0], [1.15, Math.PI], [1.15, Math.PI / 2], [1.15, -Math.PI / 2], [1.15, 0.8], [1.15, -0.8], [1.15, Math.PI - 0.8], [1.15, Math.PI + 0.8]].forEach(function(sp, k) {
    var x = Math.sin(sp[0]) * Math.sin(sp[1]), y = Math.cos(sp[0]), z = Math.sin(sp[0]) * Math.cos(sp[1]);
    N.set(x / 0.48 / 0.48, y / 0.44 / 0.44, z / 0.6 / 0.6).normalize();
    var c = part(B.root, geoCone(10), k === 0 ? amber : spike, [x * 0.48, q.o.y - 0.02 + y * 0.44, q.o.z + z * 0.6], k === 0 ? [0.07, 0.15, 0.07] : [0.06, 0.16, 0.06], null, B.OL);
    c.quaternion.setFromUnitVectors(up, N);
  });
  var tg = new THREE.Group();
  B.root.add(tg);
  var t = taperTube([[0, -0.62, -0.75], [0.05, -0.66, -1.0], [0.2, -0.7, -1.18]], 0.12, 0.06, 24, 12, 1);
  part(tg, t.geo, M.skin, null, null, null, B.OL);
  var e = t.curve.getPointAt(1);
  part(tg, geoSphere(), armor, [e.x, e.y, e.z], [0.15, 0.12, 0.15], null, B.OL);
  [-1, 1].forEach(function(side) {
    part(tg, geoCone(10), spike, [e.x + side * 0.15, e.y, e.z], [0.04, 0.1, 0.04], [0, 0, side * -Math.PI / 2], B.OL);
  });
  B.track(tg, 0.2, 1.3);
  var hd = makeHead(B.root, B, {pos:[0, -0.18, 0.46], r:0.44, s:[1.12, 0.92, 1], eyeY:0.0, mouth:'smile', mouthY:-0.36, cap:armor, capT:0.22});
  [-1, 1].forEach(function(side) {
    part(hd.head, geoCone(10), spike, [side * 0.38, headTop(hd) * 0.55, -0.22], [0.05, 0.14, 0.05], [-0.6, 0, side * -0.8], B.OL);
  });
  var gm = onSurface(new THREE.Group(), hd.h, 0, hd.h.r * 0.55, 0.01);
  hd.head.add(gm);
  gem(B, gm, [0, 0, 0], [0.045, 0.06, 0.03], amber);
  return {hd:hd, yaw:-0.4};
}

/* 15 — Kỳ Lân: kỳ lân vàng, sừng xoắn vàng, bờm xoăn đỏ, móng vàng */
function bKyLan(B) {
  var M = B.M;
  var gold = physMat('#FFD34D', {metalness:0.6, roughness:0.22, clearcoat:1});
  var mane = physMat('#FF7A45', {roughness:0.4, clearcoat:0.6, sheen:0.6, sheenColor:'#FFD0B0'});
  var jade = physMat('#7FD1A8', {roughness:0.25, clearcoat:1});
  var q = quadBody(B, {r:0.27, len:0.34, y:-0.48, z:-0.26, legR:0.075, hoof:gold});
  for (var i = 0; i < 8; i++) {
    var side = i % 2 ? 1 : -1;
    var sc = part(q.body, geoSphere(), jade, [side * 0.26, q.o.y + 0.05 - (Math.floor(i / 2) % 2) * 0.08, q.o.z + 0.18 - Math.floor(i / 2) * 0.12], [0.012, 0.045, 0.04]);
    sc.rotation.y = side * 0.2;
  }
  B.legs.forEach(function(leg) { curl(B, leg, [0, -0.4, -0.04], 0.045, mane, false); });
  part(B.root, geoSphere(), M.skin, [0, -0.28, 0.12], [0.2, 0.3, 0.2], null, B.OL);
  var anchor = new THREE.Group();
  anchor.position.set(q.rear[0], q.rear[1] + 0.05, q.rear[2] + 0.1);
  B.root.add(anchor);
  fanTears(B, anchor, {n:3, pos:[0, 0, 0], rot:[-0.7, 0, 0], mat:mane, w:0.16, len:0.42, spread:0.4});
  curl(B, anchor, [0, 0.35, -0.2], 0.07, mane, true);
  B.track(anchor, 0.25, 1.5);
  var hd = makeHead(B.root, B, {pos:[0, 0.1, 0.24], r:0.5, s:[1.05, 0.95, 1], eyeY:0.05, eyeSize:1.02, mouth:'none', lashes:true});
  longSnout(B, hd, {mat:M.light, len:0.85});
  spiralHorn(B, hd, gold, M.ivory, {len:0.42, z:0.15, tilt:0.3});
  pointyEars(B, hd, {size:0.85, x:0.66, y:0.5, tilt:1.0});
  brows(B, hd, {y:0.32, angle:0.15, mat:mane, s:1.0});
  var top = headTop(hd);
  for (var mc = 0; mc < 11; mc++) {
    var ma = -0.25 * Math.PI + mc / 10 * 1.5 * Math.PI;
    var mr = hd.h.r * 1.0;
    curl(B, hd.head, [Math.cos(ma) * mr * hd.h.s[0] * 1.02, Math.sin(ma) * mr * hd.h.s[1] * 0.98 + 0.02, -0.16], 0.085, mane, Math.cos(ma) < 0);
  }
  whiskers(B, hd, {mat:mane, len:0.6});
  return {hd:hd, yaw:-0.32};
}

var CREATURE_BUILDERS = {
  1:bKimUng, 2:bBachHo, 3:bKimLong, 4:bMocXa, 5:bThanhLan, 6:bMocHoang, 7:bThuyQuy, 8:bGiaoLong,
  9:bHuyenVu, 10:bHoaLy, 11:bXichPhuong, 12:bChuTuoc, 13:bThoGiap, 14:bHuyenGiap, 15:bKyLan
};

function creaturePalette(creature) {
  var base = ELEMENT_PALETTE[creature.element] || ELEMENT_PALETTE.KIM;
  var own = CREATURE_PALETTES[Number(creature.id)] || {};
  var p = {};
  for (var k in base) p[k] = base[k];
  for (var c in own) p[c] = own[c];
  if (creature.rarity === 'legendary') p.glow = '#FFE27A';
  return p;
}



/* ================================================================
   DỰNG MÔ HÌNH ĐẦY ĐỦ
   ================================================================ */
function buildCreature3DModel(creature, opts) {
  var id = Number(creature.id);
  /* ★ v1.87: yêu thú (id 101–164) dựng bằng bộ khối đen nứt sáng ở yeu-3d.js */
  var isYeu = id > 100 && typeof yeuBuilder === 'function';
  var builder = isYeu ? yeuBuilder : (CREATURE_BUILDERS[id] || CREATURE_BUILDERS[1]);

  var element = creature.element || 'KIM';
  var rarity = creature.rarity || 'common';
  var pal = isYeu ? {dark:'#050507', glow:YEU_COLOR[element] || '#fff', accent:YEU_COLOR[element] || '#fff'} : creaturePalette(creature);
  var M = isYeu ? yeuMaterials(element) : buildMaterials(element, pal, CREATURE_SURFACE[id]);
  var OL = isYeu ? null : (typeof FABRIC_IDS !== 'undefined' && FABRIC_IDS[id]) ? null : {mat:M.outline, k:0.04};

  var scene = new THREE.Scene();
  scene.environment = C3D.env;
  var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40);

  var hemi = new THREE.HemisphereLight(0xffffff, new THREE.Color(pal.dark), 0.55);
  scene.add(hemi);
  var key = new THREE.DirectionalLight(0xfff4e6, 2.2);
  key.position.set(-3, 5, 5);
  scene.add(key);
  var rim = new THREE.DirectionalLight(new THREE.Color(pal.glow), 2.4);
  rim.position.set(3.5, 2, -4);
  scene.add(rim);
  var rim2 = new THREE.DirectionalLight(new THREE.Color(pal.glow), 1.2);
  rim2.position.set(-4, 0.5, -3);
  scene.add(rim2);

  var root = new THREE.Group();
  scene.add(root);

  var B = {root:root, M:M, OL:OL, pal:pal, flames:[], tails:[], legs:[], wings:[], ears:[], extraEyes:[], spins:[], rarity:rarity,
    element:element, eye:opts && opts.eye || null, yeuN:isYeu ? id - 100 : 0, lines:isYeu ? creature.lines : null};
  B.eyeStage = B.eye ? B.eye.t : 2;
  B.track = function(g, amp, speed, phase) {
    g.userData.baseRot = g.rotation.clone();
    g.userData.amp = amp; g.userData.speed = speed; g.userData.phase = phase || 0;
    B.tails.push(g);
  };
  var built = builder(B);
  if (built.lightK) { hemi.intensity *= built.lightK; key.intensity *= built.lightK; rim.intensity *= built.lightK; }
  var hd = built.hd;
  var body = root;
  var flames = B.flames, legs = B.legs, wings = B.wings, tails = B.tails;

  /* Vầng sáng cho huyền thoại */
  var halo = built.halo || null;
  if (rarity === 'legendary' && !halo && !built.noHalo) {
    halo = new THREE.Group();
    halo.position.set(0, hd.h.r * hd.h.s[1] + (built.haloY || 0.32), -0.08);
    halo.rotation.x = Math.PI / 2 - 0.35;
    hd.head.add(halo);
    var hm = new THREE.MeshStandardMaterial({color:0xFFE27A, emissive:0xFFC83D, emissiveIntensity:2.2, roughness:0.3});
    part(halo, new THREE.TorusGeometry(0.26, 0.022, 10, 48), hm);
    for (var hs = 0; hs < 6; hs++) {
      var a = hs / 6 * Math.PI * 2;
      part(halo, new THREE.OctahedronGeometry(1, 0), hm, [Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0], [0.03, 0.03, 0.05]);
    }
  }

  /* Tư thế 3/4 rồi căn khung camera theo kích thước thật */
  root.rotation.y = built.yaw === undefined ? -0.32 : built.yaw;
  if (built.fx) root.remove(built.fx);
  root.updateMatrixWorld(true);
  var box = new THREE.Box3().setFromObject(root);
  if (built.fx) root.add(built.fx);
  var size = box.getSize(new THREE.Vector3());
  var center = box.getCenter(new THREE.Vector3());
  var fitH = Math.max(size.y, size.x * 1.05) * 1.12 + 0.35;
  var dist = (fitH / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  camera.position.set(center.x, center.y + fitH * 0.2, center.z + dist);
  camera.lookAt(center.x, center.y + 0.03, center.z);
  var groundY = box.min.y;

  /* Pháp trận + bóng + hào quang */
  var circleOpacity = rarity === 'legendary' ? 0.95 : rarity === 'rare' ? 0.75 : 0.5;
  var circleMat = new THREE.MeshBasicMaterial({
    map:circleTexture(element), color:new THREE.Color(pal.glow), transparent:true,
    opacity:circleOpacity, depthWrite:false, blending:THREE.NormalBlending
  });
  var circleR = Math.max(size.x, size.z) * 0.62 + 0.15;
  var circle = new THREE.Mesh(sharedGeo('plane', function() { return new THREE.PlaneGeometry(1, 1); }), circleMat);
  circle.rotation.x = -Math.PI / 2;
  circle.position.set(center.x, groundY + 0.01, center.z);
  circle.scale.set(circleR * 2, circleR * 2, 1);
  circle.renderOrder = -2;
  scene.add(circle);

  var shadowMat = new THREE.MeshBasicMaterial({
    map:radialTexture('shadow', [[0, 'rgba(0,0,0,0.55)'], [0.6, 'rgba(0,0,0,0.18)'], [1, 'rgba(0,0,0,0)']]),
    transparent:true, depthWrite:false
  });
  var shadow = new THREE.Mesh(circle.geometry, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(center.x, groundY + 0.015, center.z + 0.05);
  shadow.scale.set(size.x * 0.9, size.z * 0.9 + 0.2, 1);
  shadow.renderOrder = -1;
  scene.add(shadow);

  var auraMat = new THREE.SpriteMaterial({
    map:radialTexture('aura', [[0, 'rgba(255,255,255,0.9)'], [0.35, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]),
    color:new THREE.Color(pal.glow), transparent:true, depthWrite:false, depthTest:false,
    blending:THREE.NormalBlending, opacity:rarity === 'common' ? 0.22 : 0.32
  });
  var aura = new THREE.Sprite(auraMat);
  aura.position.set(center.x, center.y, center.z - 1.2);
  aura.scale.set(fitH * 1.05, fitH * 1.05, 1);
  aura.renderOrder = -3;
  scene.add(aura);

  if (rarity !== 'common') {
    var ring2 = new THREE.Mesh(circle.geometry, new THREE.MeshBasicMaterial({
      map:radialTexture('ring', [[0, 'rgba(255,255,255,0)'], [0.82, 'rgba(255,255,255,0)'], [0.9, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]),
      color:new THREE.Color(pal.glow), transparent:true, depthWrite:false, blending:THREE.NormalBlending, opacity:0.8
    }));
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.copy(circle.position);
    ring2.position.y += 0.005;
    ring2.scale.copy(circle.scale);
    ring2.userData.pulse = true;
    scene.add(ring2);
    circle.userData.ring = ring2;
  }

  /* Hạt hiệu ứng theo hệ */
  var count = rarity === 'legendary' ? 34 : rarity === 'rare' ? 22 : 14;
  var parts = buildParticles(element, pal, count, center, size, groundY);
  scene.add(parts.points);

  return {
    scene:scene, camera:camera, root:root, body:body, head:hd.head, eyes:hd.eyes.concat(B.extraEyes),
    ears:B.ears, wings:wings, tails:tails, legs:legs, flames:flames,
    halo:halo, circle:circle, aura:aura, particles:parts, baseY:root.position.y, spins:B.spins,
    baseYaw:root.rotation.y, topY:box.max.y, yeu:isYeu, float:!!built.float, centerX:center.x, centerZ:center.z, fitH:fitH, bird:!!built.bird, headAmp:built.headAmp || 1, element:element
  };
}

function buildParticles(element, pal, count, center, size, groundY) {
  var pos = new Float32Array(count * 3);
  var col = new Float32Array(count * 4);
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
  var mat = new THREE.PointsMaterial({
    map:particleTexture(element), size:0.5, sizeAttenuation:true, vertexColors:true,
    transparent:true, depthWrite:false, blending:THREE.NormalBlending
  });
  var points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  var data = [];
  var R = Math.max(size.x, size.z) * 0.62 + 0.1;
  for (var i = 0; i < count; i++) {
    data.push({
      a:Math.random() * Math.PI * 2,
      r:R * (0.55 + Math.random() * 0.5),
      y:groundY + Math.random() * size.y * 1.1,
      s:0.6 + Math.random() * 0.8,
      p:Math.random() * Math.PI * 2
    });
  }
  return {
    points:points, data:data, base:new THREE.Color(pal.glow), element:element,
    cx:center.x, cz:center.z, minY:groundY, maxY:groundY + size.y * 1.15, baseSize:0.5
  };
}

/* ================================================================
   GẮN VÀO KHUNG HÌNH
   ================================================================ */
function mountCreature3D(stage) {
  if (!window.THREE || creature3DInstances.has(stage) || !stage.clientWidth || !stage.clientHeight) return;
  var canvas = stage.querySelector('.creature-3d-canvas');
  if (!canvas) return;
  if (!getSharedRenderer()) return;

  try {
    var id = Number(stage.getAttribute('data-creature-3d'));
    var creature = id > 100 && typeof yeuById === 'function' && yeuById(id)
      ? Object.assign({}, yeuById(id), {element:stage.getAttribute('data-el') || yeuById(id).base})
      : (CREATURE_DB.find(function(entry) { return entry.id === id; }) || CREATURE_DB[0]);
    var ea = (stage.getAttribute('data-eye') || '').split('|');
    var eye = ea.length === 4 ? {t:Number(ea[0]), iris:ea[1], iris2:ea[2], v:Number(ea[3])} : null;
    var model = buildCreature3DModel(creature, {eye:eye});
    var ctx = canvas.getContext('2d');
    var instance = {
      stage:stage, canvas:canvas, ctx:ctx, model:model,
      w:0, h:0, lastRender:0, lastTime:0,
      lookX:0, lookY:0, hop:null, nextHop:performance.now() / 1000 + 2 + Math.random() * 5,
      nextBlink:performance.now() / 1000 + 1 + Math.random() * 3, blinkStart:-10,
      happyUntil:0, burstUntil:0, seed:Math.random() * 10,
      userYaw:0, spinVel:0, dragging:false, danceUntil:0, petting:false
    };
    instance.poke = function() {
      var t = performance.now() / 1000;
      startHop(instance, t, true);
      instance.happyUntil = t + 0.9;
      instance.burstUntil = t + 1.4;
    };
    /* ★ v1.97: khung "chơi cùng linh thú" (data-play) tự xử lý chạm/kéo */
    instance.onTap = function() { if (!stage.hasAttribute('data-play')) instance.poke(); };
    stage.addEventListener('pointerdown', instance.onTap, {passive:true});
    creature3DInstances.set(stage, instance);
    renderInstance(instance, performance.now());
    stage.classList.add('is-ready');
    if (!creature3DFrame) creature3DFrame = requestAnimationFrame(animateCreatures3D);
  } catch (error) {
    console.warn('Không thể khởi tạo mô hình 3D; đang dùng hình SVG dự phòng.', error);
  }
}

/* Dựng lại mô hình (vd. sau khi đổi mắt) */
function remountCreature3D(stage) {
  var inst = creature3DInstances.get(stage);
  if (inst) disposeCreature3D(stage, inst);
  mountCreature3D(stage);
}

function startHop(inst, t, big) {
  inst.hop = {start:t, dur:big ? 0.85 : 0.5, h:big ? 0.42 : 0.12, spin:big, yaw0:inst.model.root.rotation.y};
}

/* ================================================================
   CHUYỂN ĐỘNG
   ================================================================ */
function updateInstance(inst, now) {
  var m = inst.model;
  var t = now / 1000;
  var dt = inst.lastTime ? Math.min(0.1, t - inst.lastTime) : 0.016;
  inst.lastTime = t;
  var reduced = creature3DReducedMotion.matches;
  var i, o;

  /* Tâm trạng linh thú (data-mood do care.js đặt) */
  var mood = inst.stage.getAttribute('data-mood') || '';
  if (mood !== inst.mood) { inst.mood = mood; applyMoodProps(inst, mood); }
  var low = mood === 'sad' || mood === 'hungry' || mood === 'thirsty';
  var sleepy = mood === 'sleepy' || mood === 'hibernate';
  var happy = mood === 'happy';
  var moodAmp = happy ? 1.6 : low ? 0.4 : sleepy ? 0.25 : 1;

  /* Hướng nhìn: theo con trỏ/ngón tay nếu vừa di chuyển, không thì nhìn quanh */
  var tx, ty;
  if (!reduced && now - C3D.pointer.t < 2500) {
    var rect = inst.stage.getBoundingClientRect();
    var cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    var span = Math.max(220, rect.width * 2);
    tx = Math.max(-1, Math.min(1, (C3D.pointer.x - cx) / span));
    ty = Math.max(-1, Math.min(1, (C3D.pointer.y - cy) / span));
  } else if (!reduced && !sleepy) {
    tx = Math.sin(t * 0.45 + inst.seed) * 0.55;
    ty = Math.sin(t * 0.31 + inst.seed * 2) * 0.25;
  } else { tx = 0; ty = 0; }
  var k = Math.min(1, dt * 4);
  inst.lookX += (tx - inst.lookX) * k;
  inst.lookY += (ty - inst.lookY) * k;

  /* ★ v1.97: xoay theo tay kéo, buông ra thì trôi chậm dần */
  if (!inst.dragging && inst.spinVel) {
    inst.userYaw += inst.spinVel * dt;
    inst.spinVel *= Math.pow(0.05, dt);
    if (Math.abs(inst.spinVel) < 0.02) inst.spinVel = 0;
  }
  if (inst.petting) { inst.happyUntil = t + 0.25; inst.burstUntil = t + 0.3; }
  var dancing = t < inst.danceUntil;

  if (reduced) {
    m.root.position.y = m.baseY;
    m.root.rotation.y = m.baseYaw + inst.userYaw;
    m.root.scale.set(1, 1, 1);
  } else {
    var breathe = sleepy ? Math.sin(t * 1.1 + inst.seed) * 2.2 : Math.sin(t * 2.2 + inst.seed);
    var hopY = 0, squash = 1, yaw = m.baseYaw + inst.userYaw + inst.lookX * 0.3 + Math.sin(t * 0.5 + inst.seed) * 0.08;
    if (dancing && !inst.hop) startHop(inst, t, false);
    if (inst.petting && !inst.hop) squash = 1 - 0.06 * (0.5 + 0.5 * Math.sin(t * 7));
    if (inst.hop) {
      var p = (t - inst.hop.start) / inst.hop.dur;
      if (p >= 1) inst.hop = null;
      else {
        var air = Math.max(0, (p - 0.15) / 0.75);
        if (p < 0.15) squash = 1 - 0.18 * Math.sin(p / 0.15 * Math.PI);
        else if (air < 1) { hopY = Math.sin(air * Math.PI) * inst.hop.h; squash = 1 + 0.1 * Math.sin(air * Math.PI); }
        else squash = 1 - 0.12 * Math.sin((p - 0.9) / 0.1 * Math.PI);
        if (inst.hop.spin && air > 0 && air < 1) yaw = inst.hop.yaw0 + easeInOut(air) * Math.PI * 2;
      }
    } else if (t > inst.nextHop && !low && !sleepy && !m.yeu) {
      startHop(inst, t, false);
      inst.nextHop = t + (happy ? 1.6 + Math.random() * 2.5 : 5 + Math.random() * 7);
    }
    m.root.position.y = m.baseY + hopY + breathe * 0.012 + (m.float ? Math.sin(t * 1.6 + inst.seed) * 0.06 : 0);
    m.root.rotation.y = yaw + (dancing ? Math.sin(t * 6) * 0.5 : 0);
    m.root.rotation.z = dancing ? Math.sin(t * 9) * 0.16 : inst.petting ? Math.sin(t * 4) * 0.05 : 0;
    var sy = squash * (1 + breathe * 0.012);
    var sxz = 1 / Math.sqrt(squash);
    m.root.scale.set(sxz, sy, sxz);

    m.head.rotation.y = inst.lookX * 0.45 * m.headAmp;
    m.head.rotation.x = (inst.lookY * 0.25 + Math.sin(t * 1.3) * 0.02) * m.headAmp;
    m.head.rotation.z = Math.sin(t * 1.1 + inst.seed) * 0.05 - inst.lookX * 0.06;
    if (low) { m.head.rotation.x += 0.22; m.head.rotation.y *= 0.4; }
    else if (sleepy) { m.head.rotation.x += 0.2; m.head.rotation.z += Math.sin(t * 0.9 + inst.seed) * 0.12; }

    var flapSpeed = m.bird ? 4 : 3.2;
    for (i = 0; i < m.wings.length; i++) {
      var w = m.wings[i], side = w.userData.side;
      var flap = Math.sin(t * flapSpeed + inst.seed) * (inst.hop ? 0.55 : 0.25) * (sleepy ? 0.2 : low ? 0.5 : 1);
      w.rotation.z = side * (-0.15 + flap);
    }
    for (i = 0; i < m.tails.length; i++) {
      o = m.tails[i];
      var b = o.userData.baseRot;
      o.rotation.y = b.y + Math.sin(t * o.userData.speed + o.userData.phase) * o.userData.amp * moodAmp;
      o.rotation.x = b.x + Math.sin(t * o.userData.speed * 0.7 + o.userData.phase) * o.userData.amp * 0.3 * moodAmp + (low || sleepy ? 0.25 : 0);
    }
    for (i = 0; i < m.ears.length; i++) {
      o = m.ears[i];
      var tw = Math.max(0, Math.sin(t * 0.9 + i * 1.7 + inst.seed));
      if (o.userData.baseZ === undefined) o.userData.baseZ = o.rotation.z;
      o.rotation.x = o.userData.baseX - Math.pow(tw, 12) * 0.35 * (low || sleepy ? 0 : 1);
      var droop = low ? 0.55 : sleepy ? 0.35 : 0;
      o.userData.droop = (o.userData.droop || 0) + (droop - (o.userData.droop || 0)) * Math.min(1, dt * 3);
      o.rotation.z = o.userData.baseZ + (o.position.x < 0 ? 1 : -1) * o.userData.droop;
    }
    for (i = 0; i < m.legs.length; i++) {
      m.legs[i].rotation.x = inst.hop ? Math.sin((t - inst.hop.start) * 18 + i) * 0.25 : 0;
    }
    for (i = 0; i < m.flames.length; i++) {
      o = m.flames[i];
      var f = 1 + Math.sin(t * 11 + i * 1.9) * 0.1 + Math.sin(t * 23 + i) * 0.06;
      o.scale.set(o.userData.base.x * (1 - (f - 1) * 0.5), o.userData.base.y * f, o.userData.base.z);
    }
    /* ★ v1.89: vòng xoay (vòng bát quái, quả cầu quỹ đạo của yêu hiếm/huyền thoại) */
    if (m.spins) for (i = 0; i < m.spins.length; i++) { o = m.spins[i]; o.rotation[o.userData.axis || 'y'] = (o.userData.r0 || 0) + t * o.userData.spin; }
    if (m.halo) {
      if (m.halo.userData.y0 === undefined) m.halo.userData.y0 = m.halo.position.y;
      m.halo.rotation.z = t * 0.8;
      m.halo.position.y = m.halo.userData.y0 + Math.sin(t * 2) * 0.03;
    }
    m.circle.rotation.z = t * 0.35;
    if (m.circle.userData.ring) {
      var rp = (t * 0.6) % 1;
      m.circle.userData.ring.scale.set(m.circle.scale.x * (0.6 + rp * 0.6), m.circle.scale.y * (0.6 + rp * 0.6), 1);
      m.circle.userData.ring.material.opacity = 0.8 * (1 - rp);
    }
    m.aura.material.opacity = (m.aura.userData.base || (m.aura.userData.base = m.aura.material.opacity)) * (0.85 + Math.sin(t * 2) * 0.15);
  }

  /* Chớp mắt / mắt cười khi được chạm */
  var eyeY = 1;
  if (t < inst.happyUntil) eyeY = 0.28;
  else if (!reduced) {
    if (t > inst.nextBlink) { inst.blinkStart = t; inst.nextBlink = t + 2.5 + Math.random() * 3.5; }
    var bp = (t - inst.blinkStart) / 0.16;
    if (bp >= 0 && bp < 1) eyeY = 1 - Math.sin(bp * Math.PI) * 0.92;
  }
  if (t >= inst.happyUntil) {
    if (mood === 'hibernate') eyeY = 0.08;
    else if (mood === 'sleepy') eyeY = Math.min(eyeY, 0.12 + Math.pow(Math.max(0, Math.sin(t * 0.6 + inst.seed)), 8) * 0.6);
    else if (low) eyeY = Math.min(eyeY, 0.78);
  }
  for (i = 0; i < m.eyes.length; i++) {
    o = m.eyes[i];
    if (o.userData.open) {
      var et = t < inst.happyUntil ? o.userData.happy : eyeY < 0.4 ? o.userData.closed : o.userData.open;
      if (o.material.map !== et) o.material.map = et;
      if (o.userData.layers) {
        var openNow = et === o.userData.open;
        o.userData.layers[0].visible = o.userData.layers[1].visible = openNow;
        /* Mắt Thần: đồng tử nhìn theo con trỏ / ngón tay */
        var pp = o.userData.pupil, dv = pp.userData.dir;
        _eyeLook.set(dv.x + inst.lookX * 0.07, dv.y - inst.lookY * 0.06, dv.z).normalize();
        pp.quaternion.setFromUnitVectors(_eyeFwd, _eyeLook);
      }
    } else o.scale.y = eyeY;
  }
  updateMoodProps(m, t);

  updateParticles(m.particles, t, dt, reduced ? 0 : (t < inst.burstUntil ? 3 : 1));
}

var _eyeLook = window.THREE ? new THREE.Vector3() : null, _eyeFwd = window.THREE ? new THREE.Vector3(0, 0, 1) : null;
function easeInOut(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

function updateParticles(P, t, dt, speed) {
  var pos = P.points.geometry.attributes.position.array;
  var col = P.points.geometry.attributes.color.array;
  var h = P.maxY - P.minY;
  for (var i = 0; i < P.data.length; i++) {
    var d = P.data[i], x, y, z, br;
    if (P.element === 'KIM') {
      d.a += dt * 0.35 * d.s * speed;
      x = P.cx + Math.cos(d.a) * d.r; z = P.cz + Math.sin(d.a) * d.r;
      y = d.y + Math.sin(t * 1.5 + d.p) * 0.05;
      br = 0.25 + 0.75 * Math.pow(Math.max(0, Math.sin(t * 3 * d.s + d.p)), 3);
    } else if (P.element === 'MOC') {
      d.y -= dt * 0.22 * d.s * speed;
      if (d.y < P.minY) d.y = P.maxY;
      x = P.cx + Math.cos(d.a) * d.r + Math.sin(t * 1.2 + d.p) * 0.12; z = P.cz + Math.sin(d.a) * d.r;
      y = d.y; br = 0.75;
    } else if (P.element === 'THUY') {
      d.y += dt * 0.32 * d.s * speed;
      if (d.y > P.maxY) d.y = P.minY;
      x = P.cx + Math.cos(d.a) * d.r + Math.sin(t * 2 + d.p) * 0.05; z = P.cz + Math.sin(d.a) * d.r;
      y = d.y; br = 0.55 + 0.35 * Math.sin(t * 2 + d.p);
    } else if (P.element === 'HOA') {
      d.y += dt * 0.55 * d.s * speed;
      if (d.y > P.maxY) { d.y = P.minY; d.a = Math.random() * Math.PI * 2; }
      var prog = (d.y - P.minY) / h;
      x = P.cx + Math.cos(d.a) * d.r * (1 - prog * 0.4) + Math.sin(t * 4 + d.p) * 0.04;
      z = P.cz + Math.sin(d.a) * d.r * (1 - prog * 0.4);
      y = d.y; br = Math.max(0, 1 - prog) * (0.7 + 0.3 * Math.sin(t * 12 + d.p));
    } else {
      d.a += dt * 0.45 * d.s * speed;
      x = P.cx + Math.cos(d.a) * d.r; z = P.cz + Math.sin(d.a) * d.r;
      y = P.minY + 0.12 + (d.p / (Math.PI * 2)) * h * 0.45 + Math.sin(t * 2 + d.p) * 0.06;
      br = 0.8;
    }
    if (speed > 1) br = Math.min(1, br * 1.6);
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    col[i * 4] = P.base.r; col[i * 4 + 1] = P.base.g; col[i * 4 + 2] = P.base.b; col[i * 4 + 3] = br;
  }
  P.points.geometry.attributes.position.needsUpdate = true;
  P.points.geometry.attributes.color.needsUpdate = true;
}

/* Vẽ một yêu thú vào bộ dựng hình chung rồi chép sang canvas của khung */
function renderInstance(inst, now) {
  var renderer = getSharedRenderer();
  if (!renderer) return;
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var cssW = inst.stage.clientWidth, cssH = inst.stage.clientHeight;
  var w = Math.max(1, Math.min(720, Math.round(cssW * dpr)));
  var h = Math.max(1, Math.min(720, Math.round(cssH * dpr)));
  if (w !== inst.w || h !== inst.h) {
    inst.w = w; inst.h = h;
    inst.canvas.width = w; inst.canvas.height = h;
    inst.model.camera.aspect = w / h;
    inst.model.camera.updateProjectionMatrix();
  }
  if (C3D.width < w || C3D.height < h) {
    C3D.width = Math.max(C3D.width, w);
    C3D.height = Math.max(C3D.height, h);
    renderer.setSize(C3D.width, C3D.height, false);
  }
  updateInstance(inst, now);
  /* Kích thước hạt tính theo chiều cao toàn canvas, nên quy đổi về khung nhỏ */
  inst.model.particles.points.material.size = inst.model.particles.baseSize * (h / C3D.height);
  renderer.setViewport(0, 0, w, h);
  renderer.setScissor(0, 0, w, h);
  renderer.setScissorTest(true);
  renderer.clear();
  renderer.render(inst.model.scene, inst.model.camera);
  inst.ctx.clearRect(0, 0, w, h);
  inst.ctx.drawImage(C3D.canvas, 0, C3D.height - h, w, h, 0, 0, w, h);
  inst.lastRender = now;
}

function animateCreatures3D(now) {
  creature3DFrame = 0;
  if (document.visibilityState !== 'visible' || C3D.failed) {
    if (creature3DInstances.size && !C3D.failed) creature3DFrame = requestAnimationFrame(animateCreatures3D);
    return;
  }
  creature3DInstances.forEach(function(inst) {
    var rect = inst.stage.getBoundingClientRect();
    if (!inst.stage.isConnected || !rect.width || !rect.height
        || rect.bottom < 0 || rect.top > window.innerHeight
        || rect.right < 0 || rect.left > window.innerWidth) return;
    var style = inst.stage.closest('.ar-item');
    if (style && style.style.visibility === 'hidden') return;
    /* Khung nhỏ (thẻ bộ sưu tập, avatar) vẽ 30 khung/giây cho nhẹ máy */
    /* ★ v1.83: avatar trong Linh thú trận pháp ở màn gương chỉ cần ~12 khung/giây (tiết kiệm pin) */
    var minGap = rect.width < 100 ? (inst.stage.closest('#screen-ar') ? 80 : 32) : 0;
    if (now - inst.lastRender < minGap) return;
    renderInstance(inst, now);
  });
  if (creature3DInstances.size) creature3DFrame = requestAnimationFrame(animateCreatures3D);
}

/* ================================================================
   THEO DÕI DOM: gắn khi hiện, giải phóng khi ẩn/xóa
   ================================================================ */
function scanCreatures3D(node) {
  if (!node || node.nodeType !== 1) return;
  if (node.matches('.creature-3d-stage')) creature3DVisibilityObserver.observe(node);
  var stages = node.querySelectorAll('.creature-3d-stage');
  for (var i = 0; i < stages.length; i++) creature3DVisibilityObserver.observe(stages[i]);
}

function disposeCreature3D(stage, instance) {
  instance.model.scene.traverse(function(object) {
    if (object.geometry && !object.geometry.userData.shared) object.geometry.dispose();
    if (object.isInstancedMesh) object.dispose();
    if (object.material) {
      var materials = Array.isArray(object.material) ? object.material : [object.material];
      materials.forEach(function(material) { material.dispose(); });
    }
  });
  stage.removeEventListener('pointerdown', instance.onTap);
  stage.classList.remove('is-ready');
  creature3DInstances.delete(stage);
}

function cleanupCreatures3D() {
  creature3DInstances.forEach(function(instance, stage) {
    if (stage.isConnected) return;
    creature3DVisibilityObserver.unobserve(stage);
    disposeCreature3D(stage, instance);
  });
  if (!creature3DInstances.size && creature3DFrame) {
    cancelAnimationFrame(creature3DFrame);
    creature3DFrame = 0;
  }
}

function startCreatures3D() {
  window.addEventListener('pointermove', function(e) {
    C3D.pointer.x = e.clientX; C3D.pointer.y = e.clientY; C3D.pointer.t = performance.now();
  }, {passive:true});
  window.addEventListener('pointerdown', function(e) {
    C3D.pointer.x = e.clientX; C3D.pointer.y = e.clientY; C3D.pointer.t = performance.now();
  }, {passive:true});
  creature3DVisibilityObserver = new IntersectionObserver(function(entries) {
    entries.forEach(function(entry) {
      if (entry.isIntersecting) {
        mountCreature3D(entry.target);
      } else {
        var instance = creature3DInstances.get(entry.target);
        if (instance) disposeCreature3D(entry.target, instance);
      }
    });
  }, {rootMargin:'80px', threshold:0.01});
  scanCreatures3D(document.body);
  creature3DObserver = new MutationObserver(function(records) {
    for (var i = 0; i < records.length; i++) {
      for (var j = 0; j < records[i].addedNodes.length; j++) {
        scanCreatures3D(records[i].addedNodes[j]);
      }
    }
    cleanupCreatures3D();
  });
  creature3DObserver.observe(document.body, {childList:true, subtree:true});
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', startCreatures3D, {once:true});
} else {
  startCreatures3D();
}

/* ================================================================
   BIỂU CẢM THEO TÂM TRẠNG: bong bóng suy nghĩ, nước mắt
   ================================================================ */
var MOOD_BUBBLE = {hungry:'🍚', thirsty:'💧', sleepy:'💤', hibernate:'💤', happy:'💗'};

function moodBubbleTexture(icon) {
  return sharedTexture('bubble_' + icon, function(g, s) {
    g.fillStyle = 'rgba(255,255,255,0.94)';
    g.strokeStyle = 'rgba(80,60,110,0.35)';
    g.lineWidth = s * 0.025;
    g.beginPath(); g.arc(s * 0.54, s * 0.42, s * 0.36, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.arc(s * 0.2, s * 0.8, s * 0.075, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.arc(s * 0.09, s * 0.93, s * 0.04, 0, Math.PI * 2); g.fill(); g.stroke();
    g.font = Math.round(s * 0.4) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#000';
    g.fillText(icon, s * 0.54, s * 0.45);
  }, 128);
}

function applyMoodProps(inst, mood) {
  var m = inst.model;
  if (m.bubble) { m.scene.remove(m.bubble); m.bubble.material.dispose(); m.bubble = null; }
  var icon = MOOD_BUBBLE[mood];
  if (icon) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({map:moodBubbleTexture(icon), transparent:true, depthTest:false, depthWrite:false}));
    var s = m.fitH * 0.24;
    sp.userData = {y0:m.topY - s * 0.2, s:s, pulse:mood === 'happy'};
    sp.position.set(m.centerX + m.fitH * 0.26, sp.userData.y0, m.centerZ + 0.4);
    sp.scale.set(s, s, 1);
    sp.renderOrder = 10;
    m.scene.add(sp);
    m.bubble = sp;
  }
  if (mood === 'sad') {
    if (!m.tear && m.eyes.length) {
      var eye = m.eyes[0];
      var tear = new THREE.Mesh(geoTear(), new THREE.MeshStandardMaterial({
        color:new THREE.Color('#9FE0FF'), emissive:new THREE.Color('#4FC3F7'), emissiveIntensity:0.5,
        roughness:0.1, transparent:true, opacity:0.9
      }));
      tear.rotation.x = Math.PI;
      tear.scale.set(0.05, 0.09, 0.05);
      var ep = eye.userData.surf || eye.position;
      tear.userData.y0 = ep.y - 0.1;
      tear.position.set(ep.x * 1.08, tear.userData.y0, ep.z + 0.02);
      (eye.userData.head || eye.parent).add(tear);
      m.tear = tear;
    }
    if (m.tear) m.tear.visible = true;
  } else if (m.tear) {
    m.tear.visible = false;
  }
}

function updateMoodProps(m, t) {
  if (m.bubble) {
    var b = m.bubble;
    b.position.y = b.userData.y0 + (m.root.position.y - m.baseY) + Math.sin(t * 2) * 0.03;
    var k = b.userData.s * (1 + Math.sin(t * 3) * 0.04);
    b.scale.set(k, k, 1);
    b.material.opacity = b.userData.pulse ? Math.max(0, Math.min(1, Math.sin(t * 0.8) * 3 - 1.5)) : 1;
  }
  if (m.tear && m.tear.visible) {
    var p = (t * 0.55) % 1;
    m.tear.position.y = m.tear.userData.y0 - p * 0.2;
    m.tear.material.opacity = p < 0.75 ? 0.9 : (1 - p) * 3.6;
  }
}

/* ================================================================
   PHONG CÁCH THÚ BÔNG VẢI VỤN (v1.60 — thử nghiệm trên Kim Ưng)
   Vải caro, chấm bi, sọc, sao, tim, kẻ ô, nỉ trơn + đường chỉ khâu
   ================================================================ */
var FABRIC_IDS = {1:true};

function fabricWeave() {
  if (C3D.tex.weave) return C3D.tex.weave;
  var c = document.createElement('canvas');
  c.width = c.height = 128;
  var g = c.getContext('2d');
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 128, 128);
  for (var y = 0; y < 128; y += 4) {
    for (var x = 0; x < 128; x += 4) {
      var v = ((x / 4 + y / 4) % 2) ? 150 : 105;
      v += Math.random() * 30 - 15;
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
      g.fillRect(x, y, 4, 4);
    }
  }
  var t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(10, 5);
  C3D.tex.weave = t;
  return t;
}

function fabricStar(g, x, y, r) {
  g.beginPath();
  for (var i = 0; i < 10; i++) {
    var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}

function fabricHeart(g, x, y, r) {
  g.beginPath();
  g.moveTo(x, y + r * 0.9);
  g.bezierCurveTo(x - r * 1.3, y - r * 0.1, x - r * 0.6, y - r * 1.1, x, y - r * 0.35);
  g.bezierCurveTo(x + r * 0.6, y - r * 1.1, x + r * 1.3, y - r * 0.1, x, y + r * 0.9);
  g.fill();
}

/* kind: gingham | dots | stripes | stars | hearts | plaid | felt */
function fabricTexture(kind, a, b, thread, density) {
  var key = 'fab_' + kind + a + b + thread + (density || 1);
  if (C3D.tex[key]) return C3D.tex[key];
  var W = 512, H = 256, d = density || 1;
  var c = document.createElement('canvas');
  c.width = W; c.height = H;
  var g = c.getContext('2d');
  g.fillStyle = a;
  g.fillRect(0, 0, W, H);
  var x, y, i, cell;
  if (kind === 'gingham') {
    cell = 16 / d;
    g.globalAlpha = 0.72;
    g.fillStyle = b;
    for (x = 0; x < W; x += cell * 2) g.fillRect(x, 0, cell, H);
    for (y = 0; y < H; y += cell * 2) g.fillRect(0, y, W, cell);
    g.globalAlpha = 1;
  } else if (kind === 'dots') {
    cell = 22 / d;
    g.fillStyle = b;
    for (y = cell / 2, i = 0; y < H; y += cell, i++) {
      for (x = (i % 2 ? cell / 2 : 0) + cell / 4; x < W + cell; x += cell) {
        g.beginPath(); g.arc(x, y, cell * 0.2, 0, Math.PI * 2); g.fill();
      }
    }
  } else if (kind === 'stripes') {
    cell = 18 / d;
    g.fillStyle = b;
    for (x = 0; x < W; x += cell) g.fillRect(x, 0, cell * 0.42, H);
  } else if (kind === 'stars' || kind === 'hearts') {
    cell = 30 / d;
    g.fillStyle = b;
    for (y = cell / 2, i = 0; y < H; y += cell, i++) {
      for (x = (i % 2 ? cell / 2 : 0) + cell / 4; x < W + cell; x += cell) {
        if (kind === 'stars') fabricStar(g, x, y, cell * 0.26);
        else fabricHeart(g, x, y, cell * 0.24);
      }
    }
  } else if (kind === 'plaid') {
    cell = 32 / d;
    g.fillStyle = b;
    g.globalAlpha = 0.45;
    for (x = 0; x < W; x += cell) { g.fillRect(x, 0, cell * 0.35, H); g.fillRect(x + cell * 0.55, 0, cell * 0.08, H); }
    for (y = 0; y < H; y += cell) { g.fillRect(0, y, W, cell * 0.35); g.fillRect(0, y + cell * 0.55, W, cell * 0.08); }
    g.globalAlpha = 1;
  }
  /* Sợi vải li ti */
  g.globalAlpha = 0.07;
  for (i = 0; i < 1600; i++) {
    g.fillStyle = Math.random() < 0.5 ? '#000' : '#fff';
    g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 1);
  }
  g.globalAlpha = 1;
  /* Đường chỉ khâu ở mép nối của mảnh vải (u = 0 và u = 0.5) */
  if (thread) {
    g.strokeStyle = thread;
    g.lineWidth = 3;
    g.lineCap = 'round';
    [7, W / 2, W - 7].forEach(function(sx) {
      for (var sy = 6; sy < H - 4; sy += 16) {
        g.beginPath();
        g.moveTo(sx - 4, sy);
        g.lineTo(sx + 4, sy + 8);
        g.stroke();
      }
    });
  }
  var t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  C3D.tex[key] = t;
  return t;
}

function fabricMat(kind, a, b, thread, o) {
  o = o || {};
  return physMat(o.tint || '#d6d6d6', {
    map:fabricTexture(kind, a, b, thread, o.density),
    roughness:o.roughness || 0.88, metalness:o.metalness || 0,
    clearcoat:0, sheen:o.sheen === undefined ? 0.22 : o.sheen,
    sheenColor:new THREE.Color(o.sheenColor || a).lerp(new THREE.Color('#ffffff'), 0.35), sheenRoughness:0.6,
    envMapIntensity:o.env || 0.25
  });
}

function satinMat(color, thread) {
  return physMat('#ffffff', {
    map:fabricTexture('felt', color, color, thread),
    roughness:0.32, metalness:0.7, clearcoat:0.3, clearcoatRoughness:0.3,
    sheen:0.8, sheenColor:new THREE.Color('#FFF2B0'), sheenRoughness:0.35, envMapIntensity:1.1
  });
}

/* Hàng mũi chỉ chạy quanh một mép elip (trên mặt phẳng xy, đặt ở z) */
function stitchRing(parent, cx, cy, z, rx, ry, n, mat, a0, a1) {
  a0 = a0 === undefined ? 0 : a0;
  a1 = a1 === undefined ? Math.PI * 2 : a1;
  for (var i = 0; i < n; i++) {
    var a = a0 + (a1 - a0) * (i + 0.5) / n;
    part(parent, geoSphere(), mat, [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, z], [0.022, 0.008, 0.01], [0, 0, a + Math.PI / 2 + 0.5]);
  }
}

/* Đường khâu chạy dọc mặt đầu (như mép nối 2 mảnh vải) — k: vị trí ngang (-1..1) */
function headSeam(hd, k, mat, n) {
  var h = hd.h, ry = h.r * h.s[1], pts = [], i;
  for (i = 0; i <= n; i++) {
    var y = ry * (0.92 - 1.78 * i / n);
    var x = k * h.r * h.s[0] * Math.sqrt(Math.max(0, 1 - Math.pow(y / ry, 2)));
    var p = onHead(h, x, y, 0.004);
    pts.push(new THREE.Vector3(p[0], p[1], p[2]));
  }
  for (i = 0; i < n; i++) {
    var a = pts[i], b = pts[i + 1];
    var m = part(hd.head, geoSphere(), mat, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], [0.009, 0.009, a.distanceTo(b) * 0.32]);
    m.lookAt(b.x + hd.head.position.x, b.y + hd.head.position.y, b.z + hd.head.position.z);
    m.rotateZ(0.6);
  }
}

/* 1 — Kim Ưng (thú bông): đầu caro vàng, thân nỉ mật ong, cánh chắp vá nhiều loại vải */
function bKimUngFabric(B) {
  var M = B.M;
  var gold = '#F2B52E', thread = '#B5473A';
  var headM  = fabricMat('gingham', '#FFFDF5', '#F0A21C', '#8A4B12');
  var bodyM  = fabricMat('felt', '#E8A23A', null, '#8A4B12');
  var bellyM = fabricMat('felt', '#FFF3D6', null, '#D9A441');
  var dotsM  = fabricMat('dots', '#6FCB9C', '#FFFFFF', thread);
  var stripM = fabricMat('stripes', '#5DBBE8', '#FFFFFF', thread);
  var starsM = fabricMat('stars', '#C7AEF0', '#7E5BC9', thread);
  var plaidM = fabricMat('plaid', '#FFE58A', '#E9A93A', thread, {density:1.6});
  var beakM  = fabricMat('felt', '#FF8A3D', null, null, {bump:1.8});
  var feetM  = fabricMat('hearts', '#FFD9CC', '#FF8FA0', thread, {density:1.6});
  var hornM  = satinMat('#F4C13A', '#B07A12');
  var stitchM = new THREE.MeshBasicMaterial({color:new THREE.Color(thread)});

  /* Thân + yếm nỉ có đường khâu */
  var body = new THREE.Group();
  B.root.add(body);
  part(body, geoSphere(), bodyM, [0, -0.6, -0.08], [0.47, 0.44, 0.44], [0, Math.PI, 0]);
  part(body, geoSphere(), bellyM, [0, -0.66, 0.16], [0.36, 0.3, 0.22]);
  stitchRing(body, 0, -0.66, 0.39, 0.33, 0.27, 22, stitchM, Math.PI * 1.05, Math.PI * 1.95);

  /* Đầu caro lớn */
  var hd = makeHead(B.root, B, {pos:[0, 0.06, 0.12], r:0.6, s:[1, 0.97, 0.95], faceMat:headM,
    eyeY:-0.02, eyeSize:1.08, eyeSpread:1.05, lashes:true, mouth:'smile', mouthY:-0.42, mouthSize:0.9, blushY:-0.3});
  beak(B, hd, {y:-0.24, s:1.25, mat:beakM});
  headSeam(hd, -0.66, new THREE.MeshBasicMaterial({color:new THREE.Color('#7A3A10')}), 26);

  /* Hai sừng satin vàng xoắn nhẹ */
  [-1, 1].forEach(function(side) {
    var hg = new THREE.Group();
    hg.position.set(side * 0.13, headTop(hd) * 0.9, -0.04);
    hg.rotation.set(-0.15, side * 0.3, side * -0.28);
    hd.head.add(hg);
    part(hg, geoCone(20), hornM, [0, 0.17, 0], [0.11, 0.36, 0.11]);
    part(hg, geoCone(20), hornM, [side * -0.035, 0.38, 0.01], [0.05, 0.13, 0.05], [0, 0, side * 0.6]);
  });

  /* Cánh chắp vá: lông vải các loại + 3 cục bông kẻ ô ở gốc cánh */
  var wingMats = [dotsM, stripM, starsM, dotsM, stripM, starsM];
  [-1, 1].forEach(function(side) {
    var pivot = new THREE.Group();
    pivot.position.set(side * 0.42, -0.3, -0.18);
    pivot.rotation.set(0, side * 0.45, side * -0.55);
    pivot.userData.side = side;
    B.root.add(pivot);
    var w = new THREE.Group();
    w.scale.set(side * 1.6, 1.6, 1.6);
    pivot.add(w);
    for (var i = 0; i < 6; i++) {
      part(w, geoTear(), wingMats[i], [0.08 + i * 0.04, 0.05 - i * 0.03, -0.02 - i * 0.015],
        [0.15, 0.52 - i * 0.03, 0.06], [0, 0, -(0.15 + i * 0.24)]);
    }
    for (var p = 0; p < 3; p++) {
      part(w, geoSphere(), plaidM, [0.05 + p * 0.025, 0.12 - p * 0.11, 0.06], [0.075, 0.075, 0.07]);
    }
    B.wings.push(pivot);
  });

  /* Đuôi 3 lông vải */
  fanTears(B, B.root, {n:3, pos:[0, -0.62, -0.5], rot:[-1.9, 0, 0], mat:[stripM, dotsM, starsM], w:0.15, len:0.36, spread:0.4, noOutline:true});

  /* Bàn chân đệm vải tim */
  [-1, 1].forEach(function(side) {
    var g = new THREE.Group();
    g.position.set(side * 0.2, -1.0, 0.12);
    B.root.add(g);
    part(g, geoSphere(), feetM, [0, 0.05, 0.03], [0.12, 0.075, 0.15]);
    B.legs.push(g);
  });
  return {hd:hd, yaw:-0.3, bird:true};
}

CREATURE_BUILDERS[1] = bKimUngFabric;
