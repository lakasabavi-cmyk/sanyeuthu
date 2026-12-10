/* ================================================================
   rename.js — ★ v1.99: đổi tên linh thú
   - Mỗi linh thú được đổi tên 1 lần miễn phí.
   - Từ lần thứ 2 cần 1 🏷️ Thẻ đổi tên. Thẻ rơi hiếm (3%) khi phong ấn yêu thú
     (nhân hệ số vận động: khung giờ vàng, cuối tuần, công viên).
   ================================================================ */
var RENAME_DROP = 0.03;
function renameCardCount() { return GS.renameCard || 0; }
function renameDropOnCapture() {
  var n = (typeof boostRoll === 'function' ? boostRoll(RENAME_DROP) : (Math.random() < RENAME_DROP ? 1 : 0));
  if (n <= 0) return '';
  GS.renameCard = renameCardCount() + n;
  if (typeof lootFxPush === 'function') lootFxPush('🏷️', '#80deea');
  return '<br><span style="color:#80deea;font-size:12px">Hiếm! Rơi ra: 🏷️ Thẻ đổi tên linh thú</span>';
}
function renameFree(c) { return !c.renamed; }
function petRenameOpen(idx) {
  var c = GS.collection && GS.collection[idx];
  if (!c) return;
  var free = renameFree(c), n = renameCardCount();
  var old = document.getElementById('rn-ov'); if (old) old.remove();
  var ov = document.createElement('div');
  ov.id = 'rn-ov'; ov.className = 'tp-overlay'; ov.style.zIndex = 100005;
  ov.onclick = function(e) { if (e.target === ov) ov.remove(); };
  ov.innerHTML = '<div class="tp-box" style="max-width:340px;text-align:center">'
    + '<button class="tp-x" onclick="document.getElementById(\'rn-ov\').remove()">✕</button>'
    + '<div class="tp-title">✏️ Đổi tên linh thú</div>'
    + '<div class="tp-sub">' + (free ? 'Lần đổi tên này <b>miễn phí</b> (mỗi linh thú được 1 lần).' : 'Đã dùng lần miễn phí. Cần <b>1 🏷️ Thẻ đổi tên</b> (bạn có ' + n + '). Thẻ rơi hiếm (3%) khi phong ấn yêu thú.') + '</div>'
    + '<input id="rn-in" maxlength="16" value="' + String(c.name || '').replace(/"/g, '&quot;') + '" style="width:100%;margin:10px 0;padding:10px;border-radius:10px;border:1px solid #ffffff33;background:#0005;color:#fff;font-size:16px;text-align:center">'
    + '<button class="tp-go" id="rn-ok"' + (!free && n <= 0 ? ' disabled' : '') + '>✏️ Đổi tên' + (free ? '' : ' (dùng 1 thẻ)') + '</button></div>';
  document.body.appendChild(ov);
  var inp = document.getElementById('rn-in');
  setTimeout(function() { inp.focus(); inp.select(); }, 50);
  document.getElementById('rn-ok').onclick = function() {
    var nm = (inp.value || '').replace(/[<>&"]/g, '').trim().slice(0, 16);
    if (!nm) { showToast('Tên không được để trống.', 2000); return; }
    if (nm === c.name) { ov.remove(); return; }
    if (!renameFree(c)) {
      if (renameCardCount() <= 0) { showToast('Cần 1 🏷️ Thẻ đổi tên.', 2500); return; }
      GS.renameCard = renameCardCount() - 1;
    }
    c.renamed = (c.renamed || 0) + 1;
    c.name = nm;
    saveState();
    ov.remove();
    showToast('✏️ Linh thú đã đổi tên thành ' + nm, 2500);
    if (document.getElementById('coll-detail') && typeof showCreatureDetail === 'function') showCreatureDetail(idx);
    if (typeof updateCollection === 'function') updateCollection();
    if (typeof petRingRender === 'function') petRingRender(true);
  };
}
function holoUseRenameCard() {
  showToast(renameCardCount() ? '🏷️ Mở chi tiết linh thú trong 🐾 Linh Thú, bấm ✏️ cạnh tên để đổi tên.' : 'Chưa có 🏷️ Thẻ đổi tên. Thẻ rơi hiếm (3%) khi phong ấn yêu thú.', 3500);
}
