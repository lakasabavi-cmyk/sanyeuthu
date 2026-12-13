/* =====================================================================
   i18n.js — chọn ngôn ngữ hiển thị (vi / en)
   Dữ liệu game giữ tiếng Việt; khi chọn English, lớp hiển thị dịch chữ
   theo từ điển I18N_EN (js/i18n-en.js), khớp đoạn dài trước, có chặn
   ranh giới chữ. Vùng có thuộc tính data-noi18n (Reo quẻ) giữ nguyên.
   ===================================================================== */
(function() {
  var LANG = 'en';
  try { LANG = localStorage.getItem('yt_lang') === 'vi' ? 'vi' : 'en'; } catch (e) {}
  window.I18N_LANG = LANG;
  window.i18nSetLang = function(l) {
    try { localStorage.setItem('yt_lang', l === 'en' ? 'en' : 'vi'); } catch (e) {}
    location.reload();
  };
  window.T = function(s) { return s; };
  window.i18nHtml = function(h) { return h; };
  window.i18nMissing = function() { return []; };
  if (LANG !== 'en' || typeof I18N_EN === 'undefined') return;

  document.documentElement.lang = 'en';
  document.title = 'SPIRIT TAMER';
  var D = {}, keys = [];
  Object.keys(I18N_EN).forEach(function(k) { var n = k.normalize('NFC'); D[n] = I18N_EN[k]; keys.push(n); });
  keys.sort(function(a, b) { return b.length - a.length; });
  var L = /\p{L}/u;
  function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }
  var RE = new RegExp(keys.map(function(k) {
    return (L.test(k.charAt(0)) ? '(?<!\\p{L})' : '') + esc(k) + (L.test(k.slice(-1)) ? '(?!\\p{L})' : '');
  }).join('|'), 'gu');
  /* chữ Việt có dấu, hoặc một khóa từ điển không dấu (sinh, KIM, Xong…) */
  var ASCII = keys.filter(function(k) { return !/[À-ÖØ-öø-ỹ]/.test(k); });
  var VI = new RegExp('[À-ÖØ-öø-ỹ]' + (ASCII.length ? '|(?<!\\p{L})(?:' + ASCII.map(esc).join('|') + ')(?!\\p{L})' : ''), 'u');
  var miss = {};
  var KEEP = /Thiên Sư|THIÊN SƯ|Phục Yêu|PHỤC YÊU|Nữ Oa|Thăng Long|Trấn Vũ|Bạch Mã|Kim Liên|Voi Phục|Núi Nùng|Điện Kính Thiên|Quán Thánh|Kim|Mộc|Thủy|Hỏa|Thổ|Phàm|Huyền|Địa|Thiên|Càn|Khôn|Chấn|Tốn|Khảm|Cấn|Đoài/g;
  window.i18nMissing = function() { return Object.keys(miss); };

  function tr(s) {
    if (!s || !VI.test(s)) return s;
    var lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
    var mid = s.slice(lead.length, s.length - trail.length).normalize('NFC').replace(/\s+/g, ' ');
    var out = mid.replace(RE, function(m) { return D[m] || m; });
    if (VI.test(out.replace(KEEP, ''))) miss[out.slice(0, 160)] = 1;
    return out === mid && mid === s.slice(lead.length, s.length - trail.length) ? s : lead + out + trail;
  }
  window.T = tr;
  window.i18nHtml = function(h) {
    return String(h).replace(/(^|>)([^<]+)/g, function(_, a, t) { return a + tr(t); });
  };

  var SKIP = {SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1};
  var ATTRS = ['title', 'placeholder', 'aria-label', 'alt'];
  function skipEl(el) {
    for (var e = el; e && e.nodeType === 1; e = e.parentNode) {
      if (SKIP[e.tagName] || e.hasAttribute('data-noi18n')) return true;
    }
    return false;
  }
  function doText(n) {
    var v = n.nodeValue;
    if (!v || !VI.test(v) || skipEl(n.parentNode)) return;
    var t = tr(v);
    if (t !== v) n.nodeValue = t;
  }
  function doAttrs(el) {
    if (skipEl(el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var v = el.getAttribute(ATTRS[i]);
      if (v && VI.test(v)) { var t = tr(v); if (t !== v) el.setAttribute(ATTRS[i], t); }
    }
    if (el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && VI.test(el.value)) el.value = tr(el.value);
  }
  function walk(root) {
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 || skipEl(root)) return;
    doAttrs(root);
    var w = document.createTreeWalker(root, 5, {acceptNode: function(n) {
      if (n.nodeType === 1) return (SKIP[n.tagName] || n.hasAttribute('data-noi18n')) ? 2 : 1;
      return 1;
    }});
    var n, texts = [], els = [];
    while ((n = w.nextNode())) { if (n.nodeType === 3) texts.push(n); else els.push(n); }
    texts.forEach(function(x) { var v = x.nodeValue; if (v && VI.test(v)) { var t = tr(v); if (t !== v) x.nodeValue = t; } });
    els.forEach(function(e) {
      for (var i = 0; i < ATTRS.length; i++) {
        var v = e.getAttribute(ATTRS[i]);
        if (v && VI.test(v)) { var t = tr(v); if (t !== v) e.setAttribute(ATTRS[i], t); }
      }
      if (e.tagName === 'INPUT' && (e.type === 'button' || e.type === 'submit') && VI.test(e.value)) e.value = tr(e.value);
    });
  }
  var mo = new MutationObserver(function(list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === 'childList') { for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]); }
      else if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttrs(m.target);
    }
  });
  mo.observe(document.documentElement, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS});
  if (document.body) walk(document.documentElement);
  document.addEventListener('DOMContentLoaded', function() { walk(document.documentElement); });

  var _a = window.alert, _c = window.confirm, _p = window.prompt;
  window.alert = function(s) { return _a.call(window, tr(String(s))); };
  window.confirm = function(s) { return _c.call(window, tr(String(s))); };
  window.prompt = function(s, d) { return _p.call(window, tr(String(s)), d); };
})();
