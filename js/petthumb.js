/* ================================================================
   petthumb.js — ★ v1.99: ảnh nhỏ của linh thú thật cho Đấu trường
   Dựng mô hình 3D của từng linh thú ra ảnh 80px (webp), lưu vào
   localStorage 'yt_thumbs:<uid người chơi>' = {uid linh thú: dataURL}.
   Trang Đấu trường đọc ảnh này và gửi cho đối thủ qua phòng đấu.
   ================================================================ */
var THUMB_PX = 80;
function thumbKey(c) { return [c.id, c.element, c.rarity, typeof eyeAttr === 'function' ? eyeAttr(c) || '' : ''].join('|'); }
function thumbStore() {
  var k = 'yt_thumbs:' + ((GS.user && GS.user.id) || '');
  try { return {k: k, map: JSON.parse(localStorage.getItem(k) || '{}') || {}}; } catch (e) { return {k: k, map: {}}; }
}
function thumbOne(c) {
  var box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:0;top:0;width:' + THUMB_PX + 'px;height:' + THUMB_PX + 'px;opacity:0.01;pointer-events:none;z-index:-1';
  box.innerHTML = typeof renderCreatureArt === 'function' ? renderCreatureArt(c, THUMB_PX, '') : '';
  document.body.appendChild(box);
  var url = '';
  try {
    var stage = box.querySelector('.creature-3d-stage');
    if (stage && typeof mountCreature3D === 'function') {
      mountCreature3D(stage);
      var inst = creature3DInstances.get(stage);
      if (inst) {
        url = inst.canvas.toDataURL('image/webp', 0.82);
        if (url.indexOf('data:image/webp') !== 0) url = inst.canvas.toDataURL('image/png');
        disposeCreature3D(stage, inst);
      }
    }
    if (!url) {
      var svg = box.querySelector('svg');
      if (svg) url = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg.outerHTML)));
    }
  } catch (e) { url = ''; }
  box.remove();
  return url.length < 20000 ? url : '';
}
/* Tạo ảnh cho linh thú còn thiếu/đã đổi dáng (đổi mắt…), bỏ ảnh của linh thú đã thu hồi */
function thumbsRefresh() {
  if (!GS.user || !GS.collection) return;
  var s = thumbStore(), map = s.map, keep = {}, changed = false;
  GS.collection.forEach(function(c) {
    if (!c || !c.uid) return;
    var key = thumbKey(c), old = map[c.uid];
    if (old && old.k === key && old.u) { keep[c.uid] = old; return; }
    var u = thumbOne(c);
    if (u) { keep[c.uid] = {k: key, u: u}; changed = true; }
  });
  if (Object.keys(map).length !== Object.keys(keep).length) changed = true;
  if (changed) { try { localStorage.setItem(s.k, JSON.stringify(keep)); } catch (e) {} }
}
