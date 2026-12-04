/* FV Guilloche Studio - panel UI (ES5). */
(function () {
  'use strict';
  var G = Guilloche, L = GUIL_LAYERS;

  var csInterface = null;
  try { if (typeof CSInterface !== 'undefined') csInterface = new CSInterface(); } catch (e) { csInterface = null; }

  /* ---------------- state ---------------- */
  var state = {
    tab: 'type', sel: 0,
    page: { w: 180, h: 127, newDoc: true },
    layers: [],
    image: { canvas: null, has: false, invert: false },
    seq: 1
  };

  function defWaves(kind) {
    if (kind === 'rosette') return [{ amp: 6, freq: 12, phaseDeg: 0 }, { amp: 2, freq: 5, phaseDeg: 30 }, { amp: 0, freq: 3, phaseDeg: 0 }];
    if (kind === 'ring') return [{ amp: 3, freq: 12, phaseDeg: 0 }, { amp: 1.2, freq: 5, phaseDeg: 60 }, { amp: 0, freq: 3, phaseDeg: 0 }];
    return [{ amp: 2.5, period: 18, phaseDeg: 0, stepDeg: 25 }, { amp: 1, period: 7, phaseDeg: 0, stepDeg: 40 }, { amp: 0, period: 3, phaseDeg: 0, stepDeg: 0 }];
  }

  var KINDS = {
    rosette: { ar: 'روزيت (توافقيات)', en: 'rosette' },
    spiro: { ar: 'سبيروجراف (حلقة وترس)', en: 'spirograph' },
    ring: { ar: 'حلقة مموجة', en: 'ring band' },
    band: { ar: 'شريط حدود مستقيم', en: 'wave band' },
    frame: { ar: 'إطار مموج', en: 'frame' },
    weave: { ar: 'خلفية منسوجة', en: 'weave' },
    spiral: { ar: 'سبيرال مموج', en: 'spiral' },
    fan: { ar: 'مروحة شعاعية', en: 'radial fan' },
    textrows: { ar: 'نص: كلمة كجيلوشي', en: 'text rows' },
    imgrows: { ar: 'صورة: سطور جيلوشي', en: 'image rows' },
    imgrosette: { ar: 'صورة: روزيت بالصورة', en: 'image rosette' }
  };

  function defaultLayer(kind) {
    var L0 = {
      id: state.seq++, kind: kind, name: KINDS[kind].en + ' ' + state.seq,
      copies: 1, phaseStepDeg: 15, scaleStepPct: 0, rotStepDeg: 0,
      mirror: 'none', grid: { nx: 1, ny: 1, dx: 0, dy: 0 },
      tx: 0, ty: 0, rotDeg: 0,
      style: {
        widthMm: 0.15, colorMode: 'single', color: '#1a3f8f', color2: '#d3312c',
        hue0: 200, hueRange: 300, colorSpace: 'rgb',
        c: 80, m: 40, y: 0, k: 0, spotName: 'Guilloche Spot', spotTint: 100,
        widthMod: { on: false, ampPct: 60, freq: 16, phaseDeg: 0 },
        shadow: { on: false, dx: 0.7, dy: -0.7, color: '#222222', wScalePct: 130 },
        opacity: 100, dash: { on: false, dashMm: 0.8, gapMm: 0.6 },
        knockout: { on: false, extraMm: 0.3, color: '#ffffff' }
      },
      params: {}
    };
    var p = L0.params;
    switch (kind) {
      case 'rosette': p = { base: 30, turns: 1, phaseDeg: 0, samplesPerTurn: 720, waves: defWaves('rosette') }; break;
      case 'spiro': p = { R: 96, r: 60, d: 45, spiroKind: 'hypo', samplesPerTurn: 360 }; break;
      case 'ring': p = { R: 38, samples: 1440, waves: defWaves('ring') }; L0.copies = 6; L0.phaseStepDeg = 15; break;
      case 'band': p = { length: 180, yStep: 0.55, samples: 900, waves: defWaves('band') }; L0.copies = 8; break;
      case 'frame': p = { w: 180, h: 127, corner: 6, inset: 4, lineStep: 1.6, samples: 1600, waves: defWaves('frame') }; L0.copies = 5; break;
      case 'weave': p = { w: 180, h: 127, spacing: 2.8, amp: 1.1, period: 24, phaseDeg: 0, families: 'hv', samples: 400 }; break;
      case 'spiral': p = { startR: 2, endR: 35, turns: 8, phaseDeg: 0, samplesPerTurn: 360, waves: defWaves('ring') }; break;
      case 'fan': p = { r0: 8, r1: 40, count: 60, amp: 1.2, freq: 6, wobblePhaseDeg: 0, wobbleStepDeg: 12, phaseDeg: 0, samples: 240 }; break;
      case 'textrows': p = { text: 'SAMPLE TEXT', fontFamily: 'Arial', weight: 'bold', sizePct: 62,
                             w: 140, h: 34, rows: 30, amp: 0.9, period: 2.4, samples: 900,
                             latentOn: false, latentThresh: 0.5, latentPhaseDeg: 180 };
                       L0.style.widthMm = 0.85; L0.style.imgWidthOn = true; break;
      case 'imgrows': p = { w: 90, h: 90, rows: 70, amp: 0.9, period: 3, samples: 700 }; break;
      case 'imgrosette': p = { base: 24, turns: 1, phaseDeg: 0, samplesPerTurn: 720, imgSize: 70, strength: 5, waves: defWaves('rosette') }; break;
    }
    L0.params = p;
    return L0;
  }

  /* ---------------- presets ---------------- */
  var PRESETS = {
    certificate: function () {
      var f = defaultLayer('frame'); f.style.color = '#1a3f8f'; f.style.colorMode = 'gradient'; f.style.color2 = '#3f7fd9'; f.copies = 6;
      var r = defaultLayer('ring'); r.params.R = 30; r.copies = 10; r.phaseStepDeg = 12; r.style.color = '#8f1a2c'; r.style.colorMode = 'gradient'; r.style.color2 = '#d98a3f';
      var ro = defaultLayer('rosette'); ro.params.base = 12; ro.params.waves[0].amp = 3; ro.params.waves[0].freq = 8; ro.style.color = '#555555';
      return [f, r, ro];
    },
    banknote: function () {
      var w = defaultLayer('weave'); w.style.color = '#c9dcc0'; w.style.widthMm = 0.12;
      var s = defaultLayer('spiro'); s.params.R = 55; s.params.r = 20; s.params.d = 26; s.style.color = '#1c6b3a'; s.style.widthMm = 0.12;
      var r = defaultLayer('ring'); r.params.R = 34; r.copies = 12; r.phaseStepDeg = 10; r.style.color = '#0d4d26'; r.style.colorMode = 'gradient'; r.style.color2 = '#4fae72'; r.style.widthMm = 0.13;
      var b = defaultLayer('band'); b.ty = -52; b.copies = 6; b.style.color = '#1c6b3a'; b.style.widthMm = 0.1;
      return [w, r, s, b];
    },
    rainbowframe: function () {
      var f = defaultLayer('frame'); f.copies = 12; f.style.colorMode = 'rainbow'; f.style.hue0 = 0; f.style.hueRange = 360; f.style.widthMm = 0.12;
      f.params.waves[0].amp = 3; f.params.waves[0].stepDeg = 30;
      return [f];
    },
    sunburst: function () {
      var f = defaultLayer('fan'); f.style.color = '#8f1a2c'; f.style.widthMm = 0.1; f.params.count = 90; f.params.r0 = 14; f.params.r1 = 42;
      var sp = defaultLayer('spiral'); sp.style.color = '#1a3f8f'; sp.style.widthMm = 0.1; sp.params.endR = 30; sp.params.turns = 12;
      var r = defaultLayer('ring'); r.params.R = 46; r.copies = 4; r.phaseStepDeg = 20; r.style.color = '#333333'; r.style.widthMm = 0.12;
      return [r, f, sp];
    },
    textdirect: function () {
      var t = defaultLayer('textrows');
      t.style.color = '#0d2a6b'; t.style.widthMm = 0.8;
      return [t];
    },
    textlatent: function () {
      var t = defaultLayer('textrows');
      t.params.latentOn = true; t.params.text = 'FV 2026';
      t.style.color = '#333333'; t.style.widthMm = 0.22; t.style.imgWidthOn = false;
      var r = defaultLayer('ring'); r.params.R = 40; r.copies = 5; r.phaseStepDeg = 16; r.style.color = '#999999'; r.style.widthMm = 0.1;
      return [r, t];
    },
    portrait: function () {
      var i = defaultLayer('imgrows');
      i.params.rows = 60; i.params.period = 3.5;
      i.style.color = '#1a1a1a'; i.style.widthMm = 1.3; i.style.imgWidthOn = true;
      return [i];
    }
  };

  /* ---------------- image ---------------- */
  function imgMsg(t) { var m = document.getElementById('imgMsg'); if (m) m.textContent = t; setStatus(t); }
  function hasImageLayer() {
    for (var i = 0; i < state.layers.length; i++) { var k = state.layers[i].kind; if (k === 'imgrows' || k === 'imgrosette') return true; }
    return false;
  }
  function addPortraitLayer() {
    var ly = PRESETS.portrait()[0];
    state.layers.push(ly); state.sel = state.layers.length - 1; state.tab = 'type';
    renderLayers(); updatePreview();
  }
  function useImage(img) {
    var cv = document.createElement('canvas');
    var max = 400, sc = Math.min(1, max / Math.max(img.width, img.height));
    cv.width = Math.max(1, Math.round(img.width * sc));
    cv.height = Math.max(1, Math.round(img.height * sc));
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    state.image.canvas = cv; state.image.has = true; lumCache = null;
    var box = document.getElementById('imgThumb'); box.innerHTML = '';
    var th = document.createElement('canvas'); th.width = cv.width; th.height = cv.height;
    th.getContext('2d').drawImage(cv, 0, 0);
    th.style.maxWidth = '90px'; th.style.maxHeight = '60px';
    box.appendChild(th);
    if (!hasImageLayer()) { addPortraitLayer(); imgMsg('الصورة اتحمّلت (' + img.width + 'x' + img.height + ') واتضافت طبقة بورتريه. شوف المعاينة.'); showTab('layers'); }
    else { imgMsg('الصورة اتحمّلت (' + img.width + 'x' + img.height + ')'); updatePreview(); }
  }
  function loadImageFile(file) {
    imgMsg('بيقرا الصورة... ' + (file.name || ''));
    var done = false;
    function fail(why) { if (done) return; done = true; imgMsg('تعذّر تحميل الصورة: ' + why); showError('image: ' + why); }
    function viaReader() {
      try {
        var reader = new FileReader();
        reader.onerror = function () { fail('FileReader error'); };
        reader.onload = function () {
          var img = new Image();
          img.onload = function () { if (done) return; done = true; try { useImage(img); } catch (e) { done = false; fail(String(e.message || e)); } };
          img.onerror = function () { fail('الصيغة مش مدعومة (جرّب JPG أو PNG)'); };
          img.src = reader.result;
        };
        reader.readAsDataURL(file);
      } catch (e) { fail(String(e.message || e)); }
    }
    viaReader();
  }
  var lumCache = null;
  function sampleImage(u, v) {
    if (!state.image.has) return 0.5;
    var cv = state.image.canvas;
    if (!lumCache) {
      try {
        lumCache = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height);
      } catch (e) { return 0.5; }
    }
    var x = Math.min(cv.width - 1, Math.max(0, Math.round(u * (cv.width - 1))));
    var y = Math.min(cv.height - 1, Math.max(0, Math.round(v * (cv.height - 1))));
    var ix = (y * cv.width + x) * 4, d = lumCache.data;
    var lum = (0.299 * d[ix] + 0.587 * d[ix + 1] + 0.114 * d[ix + 2]) / 255;
    if (state.image.invert) lum = 1 - lum;
    return lum;
  }

  /* Render the layer's text to an offscreen canvas and return a luminance
     sampler over it (white background = 1, glyph = 0). */
  var textCache = {};
  function makeTextSample(ly) {
    var P = ly.params;
    var key = [P.text, P.fontFamily, P.weight, P.sizePct, ly.id].join('|');
    var cv = textCache[key];
    if (!cv) {
      cv = document.createElement('canvas');
      cv.width = 900; cv.height = 240;
      var cx = cv.getContext('2d');
      cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, cv.width, cv.height);
      var px = Math.round(cv.height * Math.max(10, Math.min(95, P.sizePct || 60)) / 100);
      cx.fillStyle = '#000000';
      cx.font = (P.weight === 'bold' ? 'bold ' : '') + px + 'px "' + (P.fontFamily || 'Arial') + '"';
      cx.textAlign = 'center'; cx.textBaseline = 'middle';
      var txt = P.text || 'TEXT';
      var tw = cx.measureText(txt).width;
      var sc = tw > cv.width * 0.94 ? (cv.width * 0.94 / tw) : 1;
      cx.setTransform(sc, 0, 0, 1, 0, 0);
      cx.fillText(txt, cv.width / 2 / sc, cv.height / 2);
      cx.setTransform(1, 0, 0, 1, 0, 0);
      if (Object.keys(textCache).length > 30) textCache = {};
      textCache[key] = cv;
    }
    var data = null;
    return function (u, v) {
      if (!data) {
        try { data = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; }
        catch (e) { return 1; }
      }
      var x = Math.min(cv.width - 1, Math.max(0, Math.round(u * (cv.width - 1))));
      var y = Math.min(cv.height - 1, Math.max(0, Math.round(v * (cv.height - 1))));
      var ix = (y * cv.width + x) * 4;
      return (0.299 * data[ix] + 0.587 * data[ix + 1] + 0.114 * data[ix + 2]) / 255;
    };
  }

  /* ---------------- build + preview ---------------- */
  function sampleFn() { return state.image.has ? sampleImage : null; }
  function allItems() {
    var items = [], i;
    lumCache = null;
    for (i = 0; i < state.layers.length; i++) {
      if (state.layers[i].hidden) continue;
      if (state.layers[i].kind === 'textrows') {
        state.layers[i]._sample = makeTextSample(state.layers[i]);
      }
      try { items = items.concat(L.build(state.layers[i], sampleFn())); } catch (e) { /* keep going */ }
    }
    return items;
  }

  var cv, ctx;
  function updatePreview() {
    if (!cv) { cv = document.getElementById('preview'); ctx = cv.getContext('2d'); }
    var W = cv.width, H = cv.height;
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    var items = allItems();
    var bb = L.bbox(items) || { x0: -1, y0: -1, x1: 1, y1: 1, w: 2, h: 2 };
    var pw = state.page.w, ph = state.page.h;
    var vw = Math.max(bb.w, pw), vh = Math.max(bb.h, ph);
    var sc = Math.min((W - 16) / vw, (H - 16) / vh);
    function X(x) { return W / 2 + x * sc; }
    function Y(y) { return H / 2 - y * sc; }
    /* page outline */
    ctx.strokeStyle = '#bbbbbb'; ctx.lineWidth = 1;
    ctx.strokeRect(X(-pw / 2), Y(ph / 2), pw * sc, ph * sc);
    var i, it, j;
    for (i = 0; i < items.length; i++) {
      it = items[i];
      ctx.beginPath();
      ctx.moveTo(X(it.pts[0][0]), Y(it.pts[0][1]));
      for (j = 1; j < it.pts.length; j++) ctx.lineTo(X(it.pts[j][0]), Y(it.pts[j][1]));
      var col = 'rgb(' + Math.round(it.rgb[0]) + ',' + Math.round(it.rgb[1]) + ',' + Math.round(it.rgb[2]) + ')';
      ctx.globalAlpha = (it.opacity || 100) / 100;
      if (it.mode === 'fill') {
        ctx.closePath(); ctx.fillStyle = col; ctx.fill();
      } else {
        if (it.closed) ctx.closePath();
        ctx.strokeStyle = col;
        ctx.lineWidth = Math.max(0.4, it.widthMm * sc);
        if (it.dash) ctx.setLineDash([it.dash[0] * sc, it.dash[1] * sc]);
        ctx.stroke();
        if (it.dash) ctx.setLineDash([]);
      }
      ctx.globalAlpha = 1;
    }
    autosave();
    var pts = 0; for (i = 0; i < items.length; i++) pts += items[i].pts.length;
    setStatus(items.length + ' مسار / ' + pts + ' نقطة' + (csInterface ? '' : ' — معاينة متصفح (مش إليستريتور)'));
  }

  function setStatus(t) { document.getElementById('status').textContent = t; }
  function showError(msg) {
    var b = document.getElementById('errbox');
    if (!b) return;
    b.style.display = 'block';
    b.textContent = 'خطأ / error:\n' + msg + '\n\n(ابعت صورة المربع ده)';
  }
  function hideError() { var b = document.getElementById('errbox'); if (b) b.style.display = 'none'; }
  window.onerror = function (msg, src, line, col) {
    showError(String(msg) + ' @ ' + String(src || '').split('/').pop() + ':' + line + ':' + col);
    return false;
  };

  var saveTimer = null;
  function autosave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem('fvg_layers_v1', JSON.stringify(state.layers)); } catch (e) { /* full or blocked */ }
    }, 600);
  }

  /* ---------------- SVG export ---------------- */
  function exportSVG() {
    var items = sanitizeItems(allItems());
    var bb = L.bbox(items);
    if (!bb) { setStatus('مفيش حاجة تتصدّر'); return; }
    var m = 2, w = bb.w + 2 * m, h = bb.h + 2 * m;
    var out = ['<?xml version="1.0" encoding="UTF-8"?>',
      '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + 'mm" height="' + h + 'mm" viewBox="0 0 ' + w + ' ' + h + '">'];
    for (var i = 0; i < items.length; i++) {
      var it = items[i], d = [], j;
      for (j = 0; j < it.pts.length; j++) {
        d.push((j ? 'L' : 'M') + (it.pts[j][0] - bb.x0 + m).toFixed(3) + ' ' + (bb.y1 - it.pts[j][1] + m).toFixed(3));
      }
      var col = 'rgb(' + Math.round(it.rgb[0]) + ',' + Math.round(it.rgb[1]) + ',' + Math.round(it.rgb[2]) + ')';
      if (it.mode === 'fill') out.push('<path d="' + d.join('') + 'Z" fill="' + col + '" stroke="none"/>');
      else out.push('<path d="' + d.join('') + (it.closed ? 'Z' : '') + '" fill="none" stroke="' + col + '" stroke-width="' + it.widthMm.toFixed(3) + '" stroke-linecap="round" stroke-linejoin="round"/>');
    }
    out.push('</svg>');
    sendText(out.join('\n'), 'FVG_saveSVG', 'SVG (' + items.length + ' مسار)', function (res) { return res; });
  }

  /* ---------------- host bridge ---------------- */
  var jsxReady = false;
  function evalTimed(script, cb, ms) {
    var fired = false;
    var t = setTimeout(function () { if (!fired) { fired = true; cb('ERR|مفيش رد من Illustrator بعد ' + Math.round((ms || 20000) / 1000) + ' ثانية (يمكن في نافذة حوار مفتوحة)'); } }, ms || 20000);
    try {
      csInterface.evalScript(script, function (r) { if (fired) return; fired = true; clearTimeout(t); cb(String(r)); });
    } catch (e) { if (!fired) { fired = true; clearTimeout(t); cb('ERR|' + String(e.message || e)); } }
  }
  function ensureJsx(cb) {
    evalTimed('typeof FVG_ping', function (r) {
      if (r === 'function') { jsxReady = true; cb(null); return; }
      var path = '';
      try { path = csInterface.getSystemPath(SystemPath.EXTENSION); } catch (e) { path = ''; }
      if (!path) { cb('مش لاقي مسار الإضافة'); return; }
      var f = path.replace(/\\/g, '/') + '/jsx/main.jsx';
      evalTimed('$.evalFile(' + JSON.stringify(f) + ')', function (r2) {
        evalTimed('typeof FVG_ping', function (r3) {
          if (r3 === 'function') { jsxReady = true; cb(null); }
          else cb('ملف jsx ما اتحمّلش: ' + f + ' -> ' + r2 + ' / ' + r3);
        });
      });
    }, 8000);
  }
  function sendChunks(data, then) {
    var CH = 20000, i = 0;
    evalTimed('FVG_reset()', function (r0) {
      if (r0.indexOf('ok') !== 0) { then('ERR|FVG_reset: ' + r0); return; }
      (function next() {
        if (i >= data.length) { then(null); return; }
        var chunk = data.substr(i, CH);
        evalTimed('FVG_store(' + JSON.stringify(chunk) + ')', function (r) {
          if (/^EvalScript error|^ERR/.test(r)) { then('ERR|store: ' + r); return; }
          i += CH;
          setStatus('بيتم النقل... ' + Math.min(100, Math.round(100 * i / data.length)) + '%');
          next();
        });
      })();
    });
  }
  function sendText(data, fn, label, fmt) {
    if (!csInterface) { setStatus('الحفظ بيشتغل من جوه الإليستريتور بس'); return; }
    ensureJsx(function (err) {
      if (err) { setStatus('فشل'); showError(err); return; }
      sendChunks(data, function (e2) {
        if (e2) { setStatus('فشل'); showError(e2); return; }
        evalTimed(fn + '()', function (res) {
          if (res.indexOf('OK|') === 0) { hideError(); setStatus('تم: ' + res.split('|').slice(1).join(' | ')); }
          else if (res.indexOf('CANCEL') === 0) setStatus('اتلغى الحفظ');
          else { setStatus('فشل'); showError(res); }
        }, 120000);
      });
    });
  }

  function sanitizeItems(items) {
    var out = [], i, j, ok;
    for (i = 0; i < items.length; i++) {
      var it = items[i], pts = [];
      for (j = 0; j < it.pts.length; j++) {
        var q = it.pts[j];
        if (isFinite(q[0]) && isFinite(q[1]) && Math.abs(q[0]) < 5000 && Math.abs(q[1]) < 5000) pts.push(q);
      }
      if (pts.length < 2) continue;
      it.pts = pts;
      if (!isFinite(it.widthMm)) it.widthMm = 0.3;
      if (!isFinite(it.opacity)) it.opacity = 100;
      out.push(it);
    }
    return out;
  }

  /* ---------------- Illustrator draw ---------------- */
  function drawInIllustrator() {
    if (!csInterface) { setStatus('الرسم في الإليستريتور متاح من جوه الإليستريتور بس'); return; }
    var items = allItems();
    if (!items.length) { setStatus('مفيش مسارات'); return; }
    items = sanitizeItems(items);
    if (!items.length) { setStatus('مفيش مسارات سليمة'); showError('كل المسارات فيها قيم غير رقمية (NaN). راجع القيم المدخلة.'); return; }
    var data = L.serialize(items);
    setStatus('بيُرسم في Illustrator... (' + items.length + ' مسار)');
    var name = 'FV Guilloche ' + new Date().toTimeString().slice(0, 8);
    ensureJsx(function (err) {
      if (err) { setStatus('فشل'); showError(err); return; }
      sendChunks(data, function (e2) {
        if (e2) { setStatus('فشل'); showError(e2); return; }
        evalTimed('FVG_draw(' + (state.page.newDoc ? '1' : '0') + ',' + state.page.w + ',' + state.page.h + ',' + JSON.stringify(name) + ')', function (res) {
          if (res.indexOf('OK|') === 0) { hideError(); setStatus('اترسم: ' + res.split('|').slice(1).join(' | ')); }
          else { setStatus('حصل خطأ في الرسم'); showError(res); }
        }, 180000);
      });
    });
  }
  function pingIllustrator() {
    if (!csInterface) { setStatus('ده متصفح عادي، مش جوه Illustrator'); return; }
    setStatus('بيفحص الاتصال...');
    ensureJsx(function (err) {
      if (err) { setStatus('فشل الفحص'); showError(err); return; }
      evalTimed('FVG_ping()', function (r) { hideError(); setStatus('الاتصال شغال: ' + r); });
    });
  }
  function showTab(t) {
    document.getElementById('tp_layers').style.display = t === 'layers' ? 'block' : 'none';
    document.getElementById('tp_project').style.display = t === 'project' ? 'block' : 'none';
    document.getElementById('tt_layers').className = 'tt' + (t === 'layers' ? ' on' : '');
    document.getElementById('tt_project').className = 'tt' + (t === 'project' ? ' on' : '');
  }

  /* ---------------- UI construction ---------------- */
  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    return e;
  }
  function normNum(s) {
    s = String(s == null ? '' : s);
    s = s.replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x0660); })
         .replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x06F0); })
         .replace(/[\u066B\u060C]/g, '.').replace(/\u066C/g, '').replace(/\u2212/g, '-').replace(/\s+/g, '');
    if (s.indexOf('.') < 0 && (s.match(/,/g) || []).length === 1) s = s.replace(',', '.');
    else s = s.replace(/,/g, '');
    return s;
  }
  function numInput(val, step, cb) {
    var st = (step == null || step === 'any') ? 1 : Number(step);
    var i = el('input', { type: 'text', 'class': 'num', autocomplete: 'off' });
    i.value = String(val); i.dir = 'ltr';
    function apply() {
      var v = parseFloat(normNum(i.value));
      if (isFinite(v)) { cb(v); updatePreview(); return true; }
      return false;
    }
    i.addEventListener('input', apply);
    i.addEventListener('blur', function () { var v = parseFloat(normNum(i.value)); if (isFinite(v)) i.value = String(v); });
    i.addEventListener('keydown', function (e) {
      if (e.keyCode === 38 || e.keyCode === 40) {
        var v = parseFloat(normNum(i.value)); if (!isFinite(v)) v = 0;
        v = Math.round((v + (e.keyCode === 38 ? st : -st)) * 10000) / 10000;
        i.value = String(v); apply(); e.preventDefault();
      }
    });
    return i;
  }
  function sel(opts, val, cb) {
    var s = el('select');
    opts.forEach(function (o) {
      var op = el('option', { value: o[0] }, o[1]);
      s.appendChild(op);
    });
    s.value = val;
    s.addEventListener('change', function () { cb(s.value); updatePreview(); });
    return s;
  }
  function row(label, control) {
    var r = el('div', { 'class': 'frow' });
    r.appendChild(el('label', {}, label));
    r.appendChild(control);
    return r;
  }
  var SW = ['#000000', '#333333', '#777777', '#bbbbbb', '#ffffff', '#8f1a2c', '#d3312c', '#e8833a', '#e0b030', '#8bb83a',
            '#1c6b3a', '#0d4d26', '#1aa6a6', '#3f9fdc', '#1a3f8f', '#0d2a6b', '#5b3a9a', '#a03a8f', '#d96a9a', '#7a4a2a'];
  function colorInput(val, cb) {
    var wrap = el('span', { style: 'position:relative;display:inline-block;white-space:nowrap' });
    var i = el('input', { type: 'color' });
    i.value = val;
    i.addEventListener('input', function () { cb(i.value); updatePreview(); });
    var tg = el('button', { 'class': 'mini', style: 'padding:2px 6px' }, '▦');
    var pop = el('div', { style: 'display:none;position:absolute;top:28px;left:0;width:132px;padding:4px;background:#1c1f24;border:1px solid #4a525d;border-radius:4px;z-index:30;line-height:0' });
    SW.forEach(function (c) {
      var sq = el('span', { style: 'display:inline-block;width:14px;height:14px;margin:1px;border:1px solid #555;cursor:pointer;background:' + c, title: c });
      sq.addEventListener('click', function () {
        i.value = c; cb(c); pop.style.display = 'none'; updatePreview();
      });
      pop.appendChild(sq);
    });
    tg.addEventListener('click', function (e) {
      e.stopPropagation();
      pop.style.display = pop.style.display === 'none' ? 'block' : 'none';
    });
    wrap.appendChild(i); wrap.appendChild(tg); wrap.appendChild(pop);
    return wrap;
  }
  function chk(val, cb) {
    var i = el('input', { type: 'checkbox' });
    i.checked = !!val;
    i.addEventListener('change', function () { cb(i.checked); updatePreview(); });
    return i;
  }

  function waveRows(layer, box) {
    var waves = layer.params.waves;
    var isCirc = (layer.kind === 'rosette' || layer.kind === 'ring' || layer.kind === 'imgrosette' || layer.kind === 'spiral');
    var adv = null, advOpen = false;
    for (var w = 0; w < waves.length; w++) {
      (function (wv, idx) {
        var g = el('div', { 'class': 'wave' });
        g.appendChild(el('span', { 'class': 'wtitle' }, 'موجة ' + (idx + 1) + (idx ? ' (متقدم)' : '')));
        g.appendChild(row('سعة amp mm', numInput(wv.amp, 0.1, function (v) { wv.amp = v; })));
        if (isCirc) g.appendChild(row('تردد freq', numInput(wv.freq, 1, function (v) { wv.freq = Math.max(1, Math.round(v)); })));
        else g.appendChild(row('طول موجة period mm', numInput(wv.period, 0.5, function (v) { wv.period = v; })));
        g.appendChild(row('طور phase°', numInput(wv.phaseDeg, 5, function (v) { wv.phaseDeg = v; })));
        if (!isCirc) g.appendChild(row('خطوة طور/نسخة°', numInput(wv.stepDeg || 0, 5, function (v) { wv.stepDeg = v; })));
        if (idx === 0) { box.appendChild(g); }
        else {
          if (!adv) {
            var tgl = el('div', { 'class': 'sect', style: 'border-top:1px dashed #4a525d' });
            tgl.appendChild(document.createTextNode('موجات إضافية / advanced harmonics'));
            var ar = el('span', { 'class': 'arrow' }, '▸'); tgl.appendChild(ar);
            adv = el('div', { style: 'display:none' });
            tgl.addEventListener('click', function () {
              advOpen = !advOpen; adv.style.display = advOpen ? 'block' : 'none'; ar.textContent = advOpen ? '▾' : '▸';
            });
            box.appendChild(tgl); box.appendChild(adv);
          }
          adv.appendChild(g);
        }
      })(waves[w], w);
    }
  }

  function paramsEditor(layer, box) {
    var p = layer.params;
    function N(lbl, key, step, round) {
      return row(lbl, numInput(p[key], step, function (v) { p[key] = round ? Math.round(v) : v; }));
    }
    switch (layer.kind) {
      case 'rosette':
        box.appendChild(N('نصف القطر الأساسي mm', 'base', 0.5));
        box.appendChild(N('لفات turns', 'turns', 1, true));
        box.appendChild(N('دوران phase°', 'phaseDeg', 5));
        box.appendChild(N('عينات/لفة', 'samplesPerTurn', 60, true));
        waveRows(layer, box); break;
      case 'spiro':
        box.appendChild(N('الحلقة R mm', 'R', 1));
        box.appendChild(N('الترس r mm', 'r', 1));
        box.appendChild(N('ذراع القلم d mm', 'd', 1));
        box.appendChild(row('النوع', sel([['hypo', 'هيبو (جوه)'], ['epi', 'إيبي (بره)']], p.spiroKind, function (v) { p.spiroKind = v; })));
        box.appendChild(N('عينات/لفة', 'samplesPerTurn', 60, true)); break;
      case 'ring':
        box.appendChild(N('نصف القطر R mm', 'R', 0.5));
        box.appendChild(N('عينات samples', 'samples', 120, true));
        waveRows(layer, box); break;
      case 'band':
        box.appendChild(N('الطول mm', 'length', 1));
        box.appendChild(N('إزاحة س/نسخة mm', 'yStep', 0.05));
        box.appendChild(N('عينات samples', 'samples', 60, true));
        waveRows(layer, box); break;
      case 'frame':
        box.appendChild(N('عرض mm', 'w', 1)); box.appendChild(N('ارتفاع mm', 'h', 1));
        box.appendChild(N('نصف قطر الركن mm', 'corner', 0.5));
        box.appendChild(N('هامش داخلي mm', 'inset', 0.5));
        box.appendChild(N('خطوة دخول/نسخة mm', 'lineStep', 0.1));
        box.appendChild(N('عينات samples', 'samples', 100, true));
        waveRows(layer, box); break;
      case 'weave':
        box.appendChild(N('عرض mm', 'w', 1)); box.appendChild(N('ارتفاع mm', 'h', 1));
        box.appendChild(N('تباعد الخطوط mm', 'spacing', 0.1));
        box.appendChild(N('سعة الموجة mm', 'amp', 0.1));
        box.appendChild(N('طول الموجة mm', 'period', 1));
        box.appendChild(N('طور phase°', 'phaseDeg', 5));
        box.appendChild(row('الاتجاهات', sel([['hv', 'أفقي + رأسي'], ['h', 'أفقي فقط'], ['v', 'رأسي فقط']], p.families, function (v) { p.families = v; })));
        box.appendChild(N('عينات samples', 'samples', 50, true)); break;
      case 'spiral':
        box.appendChild(N('نصف قطر البداية mm', 'startR', 0.5));
        box.appendChild(N('نصف قطر النهاية mm', 'endR', 0.5));
        box.appendChild(N('لفات turns', 'turns', 1, true));
        box.appendChild(N('دوران phase°', 'phaseDeg', 5));
        box.appendChild(N('عينات/لفة', 'samplesPerTurn', 60, true));
        waveRows(layer, box); break;
      case 'fan':
        box.appendChild(N('نصف قطر داخلي mm', 'r0', 0.5));
        box.appendChild(N('نصف قطر خارجي mm', 'r1', 0.5));
        box.appendChild(N('عدد الأشعة', 'count', 5, true));
        box.appendChild(N('سعة التموج الجانبي mm', 'amp', 0.1));
        box.appendChild(N('تردد التموج', 'freq', 1, true));
        box.appendChild(N('طور التموج°', 'wobblePhaseDeg', 5));
        box.appendChild(N('خطوة طور/شعاع°', 'wobbleStepDeg', 2));
        box.appendChild(N('دوران phase°', 'phaseDeg', 5));
        box.appendChild(N('عينات samples', 'samples', 20, true)); break;
      case 'textrows': {
        var ti = el('input', { type: 'text' }); ti.value = p.text || '';
        ti.addEventListener('input', function () { p.text = ti.value; updatePreview(); });
        box.appendChild(row('الكلمة / النص', ti));
        box.appendChild(row('الخط', sel([['Arial', 'Arial'], ['Tahoma', 'Tahoma'], ['Times New Roman', 'Times New Roman'], ['Georgia', 'Georgia'], ['Courier New', 'Courier New'], ['Impact', 'Impact']], p.fontFamily, function (v) { p.fontFamily = v; })));
        box.appendChild(row('الوزن', sel([['bold', 'عريض Bold'], ['normal', 'عادي Normal']], p.weight, function (v) { p.weight = v; })));
        box.appendChild(N('حجم الحرف %', 'sizePct', 2));
        box.appendChild(N('عرض المنطقة mm', 'w', 1)); box.appendChild(N('ارتفاع المنطقة mm', 'h', 1));
        box.appendChild(N('عدد السطور', 'rows', 2, true));
        box.appendChild(N('سعة الموجة mm', 'amp', 0.1));
        box.appendChild(N('طول الموجة mm', 'period', 0.1));
        box.appendChild(N('عينات samples', 'samples', 50, true));
        box.appendChild(row('وضع التشفير', sel([['direct', 'مباشر: الكلمة تتقرا عادي'], ['latent', 'كامن/مشفر: تظهر بزاوية مائلة فقط']], p.latentOn ? 'latent' : 'direct', function (v) { p.latentOn = (v === 'latent'); })));
        box.appendChild(N('عتبة التشفير', 'latentThresh', 0.05));
        box.appendChild(N('زاوية طور التشفير°', 'latentPhaseDeg', 15));
        break;
      }
      case 'imgrows':
        box.appendChild(N('عرض mm', 'w', 1)); box.appendChild(N('ارتفاع mm', 'h', 1));
        box.appendChild(N('عدد السطور', 'rows', 5, true));
        box.appendChild(N('سعة mm', 'amp', 0.1));
        box.appendChild(N('طول موجة mm', 'period', 0.1));
        box.appendChild(N('عينات samples', 'samples', 50, true)); break;
      case 'imgrosette':
        box.appendChild(N('نصف القطر الأساسي mm', 'base', 0.5));
        box.appendChild(N('لفات turns', 'turns', 1, true));
        box.appendChild(N('مقاس خريطة الصورة mm', 'imgSize', 1));
        box.appendChild(N('قوة تأثير الصورة mm', 'strength', 0.5));
        box.appendChild(N('عينات/لفة', 'samplesPerTurn', 60, true));
        waveRows(layer, box); break;
    }
  }

  function layerCard(layer) {
    var card = el('div', { 'class': 'card' + (layer.hidden ? ' hidden' : '') });
    var head = el('div', { 'class': 'chead' });
    var num = el('span', { 'class': 'cnum' }, String(state.layers.indexOf(layer) + 1));
    var title = el('span', { 'class': 'ctitle' }, KINDS[layer.kind].ar);
    head.appendChild(num); head.appendChild(title);
    var btns = el('span', { 'class': 'cbtns' });
    var bDup = el('button', { 'class': 'mini' }, 'نسخ');
    bDup.addEventListener('click', function () {
      var cp = JSON.parse(JSON.stringify(layer)); cp.id = state.seq++;
      state.layers.splice(state.layers.indexOf(layer) + 1, 0, cp);
      renderLayers(); updatePreview();
    });
    var bDel = el('button', { 'class': 'mini danger' }, 'حذف');
    bDel.addEventListener('click', function () {
      state.layers.splice(state.layers.indexOf(layer), 1);
      renderLayers(); updatePreview();
    });
    var bUp = el('button', { 'class': 'mini' }, '↑');
    bUp.addEventListener('click', function () {
      var i = state.layers.indexOf(layer);
      if (i > 0) { state.layers.splice(i, 1); state.layers.splice(i - 1, 0, layer); renderLayers(); updatePreview(); }
    });
    var bHide = el('button', { 'class': 'mini' }, layer.hidden ? 'إظهار' : 'إخفاء');
    bHide.addEventListener('click', function (e) {
      e.stopPropagation(); layer.hidden = !layer.hidden; renderLayers(); updatePreview();
    });
    btns.appendChild(bUp); btns.appendChild(bDup); btns.appendChild(bHide); btns.appendChild(bDel);
    head.appendChild(btns);
    card.appendChild(head);

    var TABS = [['type', 'النوع'], ['transform', 'تحويل'], ['colour', 'لون'], ['fx', 'تأثيرات']];
    var panes = {}, tabBtns = {};
    var realBody = el('div', { 'class': 'cbody' });
    var tabbar = el('div', { 'class': 'tabbar' });
    TABS.forEach(function (t) {
      var b = el('div', { 'class': 'tab' + (state.tab === t[0] ? ' on' : '') }, t[1]);
      b.addEventListener('click', function () {
        state.tab = t[0];
        TABS.forEach(function (u) { panes[u[0]].style.display = (u[0] === t[0]) ? 'block' : 'none'; tabBtns[u[0]].className = 'tab' + (u[0] === t[0] ? ' on' : ''); });
      });
      tabBtns[t[0]] = b; tabbar.appendChild(b);
      var pn = el('div', { 'class': 'pane' }); pn.style.display = (state.tab === t[0]) ? 'block' : 'none';
      panes[t[0]] = pn;
    });
    card.appendChild(tabbar);
    var cur = panes.type;
    var body = { appendChild: function (n) { cur.appendChild(n); return n; } };
    var h4 = function (t, pane) {
      cur = panes[pane];
      cur.appendChild(el('div', { 'class': 'sub' }, t));
    };
    h4('المعطيات / parameters', 'type');
    paramsEditor(layer, body);

    h4('نسخ متداخلة / copies', 'transform');
    body.appendChild(row('عدد النسخ', numInput(layer.copies, 1, function (v) { layer.copies = Math.max(1, Math.round(v)); })));
    body.appendChild(row('خطوة طور°/نسخة', numInput(layer.phaseStepDeg, 1, function (v) { layer.phaseStepDeg = v; })));
    body.appendChild(row('خطوة مقاس %/نسخة', numInput(layer.scaleStepPct, 1, function (v) { layer.scaleStepPct = v; })));
    body.appendChild(row('خطوة دوران°/نسخة', numInput(layer.rotStepDeg, 1, function (v) { layer.rotStepDeg = v; })));

    h4('مرآة وتكرار / mirror & step-repeat', 'transform');
    body.appendChild(row('مرآة', sel([['none', 'بدون'], ['x', 'أفقي'], ['y', 'رأسي'], ['xy', 'الاتنين']], layer.mirror, function (v) { layer.mirror = v; })));
    body.appendChild(row('تكرار أعمدة nx', numInput(layer.grid.nx, 1, function (v) { layer.grid.nx = Math.max(1, Math.round(v)); })));
    body.appendChild(row('تكرار صفوف ny', numInput(layer.grid.ny, 1, function (v) { layer.grid.ny = Math.max(1, Math.round(v)); })));
    body.appendChild(row('خطوة dx mm', numInput(layer.grid.dx, 1, function (v) { layer.grid.dx = v; })));
    body.appendChild(row('خطوة dy mm', numInput(layer.grid.dy, 1, function (v) { layer.grid.dy = v; })));
    body.appendChild(row('إزاحة X mm', numInput(layer.tx, 0.5, function (v) { layer.tx = v; })));
    body.appendChild(row('إزاحة Y mm', numInput(layer.ty, 0.5, function (v) { layer.ty = v; })));
    body.appendChild(row('دوران°', numInput(layer.rotDeg, 5, function (v) { layer.rotDeg = v; })));

    h4('الخط واللون / stroke & colour', 'colour');
    var st = layer.style;
    body.appendChild(row('سماكة الخط mm', numInput(st.widthMm, 0.01, function (v) { st.widthMm = Math.max(0.02, v); })));
    body.appendChild(row('نمط اللون', sel([['single', 'لون واحد'], ['gradient', 'تدرج لونين'], ['rainbow', 'قوس قزح (RGB)']], st.colorMode, function (v) { st.colorMode = v; renderLayers(); })));
    if (st.colorMode === 'single') {
      body.appendChild(row('نظام اللون', sel([['rgb', 'RGB'], ['cmyk', 'CMYK'], ['spot', 'سبوت Spot']], st.colorSpace, function (v) { st.colorSpace = v; renderLayers(); })));
      if (st.colorSpace === 'rgb') body.appendChild(row('اللون', colorInput(st.color, function (v) { st.color = v; })));
      else {
        var cm = el('div', { 'class': 'cmyk' });
        [['C', 'c'], ['M', 'm'], ['Y', 'y'], ['K', 'k']].forEach(function (q) {
          cm.appendChild(el('label', {}, q[0]));
          cm.appendChild(numInput(st[q[1]], 1, function (v) { st[q[1]] = v; }));
        });
        body.appendChild(cm);
        if (st.colorSpace === 'spot') {
          var nm = el('input', { type: 'text' }); nm.value = st.spotName;
          nm.addEventListener('input', function () { st.spotName = nm.value; });
          body.appendChild(row('اسم السبوت', nm));
          body.appendChild(row('نسبة الحبر %', numInput(st.spotTint, 5, function (v) { st.spotTint = v; })));
        }
      }
    } else if (st.colorMode === 'gradient') {
      body.appendChild(row('من لون', colorInput(st.color, function (v) { st.color = v; })));
      body.appendChild(row('إلى لون', colorInput(st.color2, function (v) { st.color2 = v; })));
    } else {
      body.appendChild(row('بداية الطيف hue°', numInput(st.hue0, 10, function (v) { st.hue0 = v; })));
      body.appendChild(row('مدى الطيف hue°', numInput(st.hueRange, 10, function (v) { st.hueRange = v; })));
    }

    if (layer.kind === 'imgrows') {
      body.appendChild(row('سماكة الخط من إضاءة الصورة', chk(st.imgWidthOn, function (v) { st.imgWidthOn = v; })));
    }
    body.appendChild(row('الشفافية opacity %', numInput(st.opacity, 5, function (v) { st.opacity = Math.max(1, Math.min(100, v)); })));
    body.appendChild(row('خط متقطع dash', chk(st.dash.on, function (v) { st.dash.on = v; })));
    body.appendChild(row('طول القطعة mm', numInput(st.dash.dashMm, 0.1, function (v) { st.dash.dashMm = v; })));
    body.appendChild(row('طول الفراغ mm', numInput(st.dash.gapMm, 0.1, function (v) { st.dash.gapMm = v; })));
    body.appendChild(row('تفريغ تحتي (knockout)', chk(st.knockout.on, function (v) { st.knockout.on = v; })));
    body.appendChild(row('سماكة التفريغ الزيادة mm', numInput(st.knockout.extraMm, 0.1, function (v) { st.knockout.extraMm = v; })));
    body.appendChild(row('لون التفريغ', colorInput(st.knockout.color, function (v) { st.knockout.color = v; })));

    h4('سماكة متغيرة وظل / width mod & shadow', 'fx');
    body.appendChild(row('سماكة متغيرة (تعبئة)', chk(st.widthMod.on, function (v) { st.widthMod.on = v; })));
    body.appendChild(row('نسبة التموج %', numInput(st.widthMod.ampPct, 5, function (v) { st.widthMod.ampPct = v; })));
    body.appendChild(row('تردد التموج', numInput(st.widthMod.freq, 1, function (v) { st.widthMod.freq = Math.max(1, v); })));
    body.appendChild(row('طور التموج°', numInput(st.widthMod.phaseDeg, 15, function (v) { st.widthMod.phaseDeg = v; })));
    body.appendChild(row('ظل', chk(st.shadow.on, function (v) { st.shadow.on = v; })));
    body.appendChild(row('ظل dx mm', numInput(st.shadow.dx, 0.1, function (v) { st.shadow.dx = v; })));
    body.appendChild(row('ظل dy mm', numInput(st.shadow.dy, 0.1, function (v) { st.shadow.dy = v; })));
    body.appendChild(row('لون الظل', colorInput(st.shadow.color, function (v) { st.shadow.color = v; })));
    body.appendChild(row('سماكة الظل %', numInput(st.shadow.wScalePct, 5, function (v) { st.shadow.wScalePct = v; })));

    TABS.forEach(function (t) { realBody.appendChild(panes[t[0]]); });
    card.appendChild(realBody);
    return card;
  }

  function normalizeStyle(ly) {
    var st = ly.style = ly.style || {};
    if (st.opacity == null) st.opacity = 100;
    if (!st.dash) st.dash = { on: false, dashMm: 0.8, gapMm: 0.6 };
    if (!st.knockout) st.knockout = { on: false, extraMm: 0.3, color: '#ffffff' };
    if (!st.widthMod) st.widthMod = { on: false, ampPct: 60, freq: 16, phaseDeg: 0 };
    if (!st.shadow) st.shadow = { on: false, dx: 0.7, dy: -0.7, color: '#222222', wScalePct: 130 };
    if (!ly.grid) ly.grid = { nx: 1, ny: 1, dx: 0, dy: 0 };
  }

  function renderLayers() {
    var list = document.getElementById('layerList');
    var box = document.getElementById('layers');
    list.innerHTML = ''; box.innerHTML = '';
    state.layers.forEach(normalizeStyle);
    if (state.sel >= state.layers.length) state.sel = state.layers.length - 1;
    if (state.sel < 0) state.sel = 0;
    state.layers.forEach(function (ly, idx) {
      var chip = el('div', { 'class': 'chip' + (idx === state.sel ? ' on' : '') + (ly.hidden ? ' hid' : '') });
      chip.appendChild(el('b', {}, String(idx + 1)));
      chip.appendChild(document.createTextNode(' ' + KINDS[ly.kind].ar.replace(/^(صورة|نص): /, '')));
      chip.addEventListener('click', function () { state.sel = idx; renderLayers(); });
      list.appendChild(chip);
    });
    if (!state.layers.length) { box.appendChild(el('div', { 'class': 'empty' }, 'مفيش طبقات. افتح تبويب "مشروع" وضيف طبقة أو قالب.')); return; }
    box.appendChild(layerCard(state.layers[state.sel]));
  }

  /* ---------------- boot ---------------- */
  /* ---------- thumbnails ---------- */
  function drawThumb(cvs, items) {
    var c = cvs.getContext('2d'), W = cvs.width, H = cvs.height;
    c.fillStyle = '#14171b'; c.fillRect(0, 0, W, H);
    var bb = L.bbox(items);
    if (!bb) return;
    var sc = Math.min((W - 6) / Math.max(bb.w, 1), (H - 6) / Math.max(bb.h, 1));
    var cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2, i, j, it;
    for (i = 0; i < items.length; i++) {
      it = items[i];
      if (it.knockout) continue;
      c.beginPath();
      for (j = 0; j < it.pts.length; j++) {
        var x = W / 2 + (it.pts[j][0] - cx) * sc, y = H / 2 - (it.pts[j][1] - cy) * sc;
        if (j) c.lineTo(x, y); else c.moveTo(x, y);
      }
      var col = 'rgb(' + Math.round(it.rgb[0]) + ',' + Math.round(it.rgb[1]) + ',' + Math.round(it.rgb[2]) + ')';
      if (it.mode === 'fill') { c.fillStyle = col; c.fill(); }
      else { c.strokeStyle = col; c.lineWidth = 0.8; c.stroke(); }
    }
  }
  function thumbSample(u, v) { return (Math.abs(u - 0.5) < 0.28 && Math.abs(v - 0.5) < 0.22) ? 0.1 : 0.95; }
  function lightLayers(ls) {
    ls.forEach(function (ly) {
      var st = ly.style;
      st.widthMod.on = false; st.shadow.on = false; st.knockout.on = false;
      st.imgWidthOn = false;
      if (st.colorMode === 'single') { st.colorSpace = 'rgb'; st.color = '#9ec9ef'; }
      if (ly.params.samples) ly.params.samples = Math.min(ly.params.samples, 300);
      if (ly.params.samplesPerTurn) ly.params.samplesPerTurn = Math.min(ly.params.samplesPerTurn, 180);
      if (ly.kind === 'weave') { ly.params.spacing = Math.max(ly.params.spacing, 6); }
      if (ly.kind === 'imgrows' || ly.kind === 'textrows' || ly.kind === 'imgrosette') ly._sample = thumbSample;
      if (ly.kind === 'textrows') ly.params.latentOn = false;
      ly._open = null;
    });
    return ls;
  }
  function thumbCanvas(layers) {
    var cvs = document.createElement('canvas'); cvs.width = 108; cvs.height = 108;
    var items = [], i, seq = state.seq;
    lightLayers(layers);
    for (i = 0; i < layers.length; i++) {
      normalizeStyle(layers[i]);
      try { items = items.concat(L.build(layers[i], thumbSample)); } catch (e) { /* skip */ }
    }
    state.seq = seq;
    drawThumb(cvs, items);
    return cvs;
  }
  function tile(label, cvs, onClick) {
    var t = el('div', { 'class': 'tile' });
    var tin = el('div', { 'class': 'tin' });
    tin.appendChild(cvs);
    tin.appendChild(el('span', {}, label));
    tin.addEventListener('click', onClick);
    t.appendChild(tin);
    return t;
  }

  function boot() {
    var pc = document.getElementById('preview');
    function sizePreview() {
      var r = document.getElementById('right');
      var z = (parseInt(document.getElementById('zoom').value, 10) || 100) / 100;
      var w = Math.max(220, (r.clientWidth || 600) - 14), h = Math.max(120, (r.clientHeight || 500) - 78);
      var cw = Math.round(w * z), ch = Math.round(Math.min(h, w * 0.8) * z);
      pc.style.width = cw + 'px'; pc.style.height = ch + 'px';
      pc.width = Math.round(cw * 1.5); pc.height = Math.round(ch * 1.5);
    }
    sizePreview();
    var rt = null;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { sizePreview(); updatePreview(); }, 150); });
    document.getElementById('tt_layers').addEventListener('click', function () { showTab('layers'); });
    document.getElementById('tt_project').addEventListener('click', function () { showTab('project'); });
    document.getElementById('pingBtn').addEventListener('click', pingIllustrator);
    document.getElementById('imgBtn').addEventListener('click', function () {
      if (!state.image.has) { imgMsg('اختار صورة الأول'); return; }
      addPortraitLayer(); showTab('layers');
    });

    document.getElementById('pageW').appendChild(numInput(state.page.w, 1, function (v) { state.page.w = v; updatePreview(); }));
    document.getElementById('pageH').appendChild(numInput(state.page.h, 1, function (v) { state.page.h = v; updatePreview(); }));
    document.getElementById('newDocChk').appendChild(chk(state.page.newDoc, function (v) { state.page.newDoc = v; }));

    /* collapsible panel sections */
    var heads = document.querySelectorAll('.sechead');
    Array.prototype.forEach.call(heads, function (h) {
      h.addEventListener('click', function () {
        var id = h.getAttribute('data-sec');
        var body = document.getElementById(id === 'layersec' ? 'layers' : 'sec_' + id);
        var ar = h.querySelector('.arrow');
        var o = body.style.display !== 'none';
        body.style.display = o ? 'none' : 'block';
        ar.textContent = o ? '▸' : '▾';
      });
    });

    /* preview zoom */
    document.getElementById('zoom').addEventListener('input', function (e) {
      var z = parseInt(e.target.value, 10) || 100;
      sizePreview(); updatePreview();
    });

    /* preset thumbnails */
    var PN = [['certificate', 'شهادة كلاسيك'], ['banknote', 'بانكنوت'], ['rainbowframe', 'إطار قوس قزح'], ['sunburst', 'شمسية'],
              ['textdirect', 'كلمة جيلوشي'], ['textlatent', 'كلمة مشفرة'], ['portrait', 'بورتريه']];
    var pg = document.getElementById('presetGrid');
    PN.forEach(function (o) {
      var cvs;
      try { cvs = thumbCanvas(PRESETS[o[0]]()); } catch (e) { cvs = document.createElement('canvas'); }
      pg.appendChild(tile(o[1], cvs, function () {
        state.layers = PRESETS[o[0]](); state.sel = 0; renderLayers(); updatePreview();
      }));
    });

    /* layer-kind thumbnails, grouped */
    var GROUPS = [['منحنيات أساسية', ['rosette', 'spiro', 'spiral', 'fan', 'ring']],
                  ['حدود وخلفيات', ['band', 'frame', 'weave']],
                  ['صورة ونص', ['imgrows', 'imgrosette', 'textrows']]];
    var kg = document.getElementById('kindGrid');
    GROUPS.forEach(function (g) {
      kg.appendChild(el('div', { 'class': 'gtitle', style: 'clear:both' }, g[0]));
      var holder = el('div', { 'class': 'grid' });
      g[1].forEach(function (k) {
        var cvs;
        try { cvs = thumbCanvas([defaultLayer(k)]); } catch (e) { cvs = document.createElement('canvas'); }
        holder.appendChild(tile(KINDS[k].ar.replace(/^(صورة|نص): /, ''), cvs, function () {
          state.layers.push(defaultLayer(k)); state.sel = state.layers.length - 1; showTab('layers'); renderLayers(); updatePreview();
        }));
      });
      kg.appendChild(holder);
    });

    document.getElementById('clearBtn').addEventListener('click', function () {
      state.layers = []; renderLayers(); updatePreview();
    });

    document.getElementById('imgFile').addEventListener('change', function (e) {
      if (e.target.files && e.target.files[0]) { lumCache = null; loadImageFile(e.target.files[0]); }
      else imgMsg('مفيش ملف اتاختار');
    });
    document.getElementById('imgInvert').addEventListener('change', function (e) {
      state.image.invert = e.target.checked; lumCache = null; updatePreview();
    });

    document.getElementById('drawBtn').addEventListener('click', drawInIllustrator);
    document.getElementById('svgBtn').addEventListener('click', exportSVG);

    try {
      var saved = localStorage.getItem('fvg_layers_v1');
      if (saved) state.layers = JSON.parse(saved);
    } catch (e) { /* ignore */ }
    if (!state.layers || !state.layers.length) state.layers = PRESETS.certificate();
    var hash = location.hash || '';
    var hp = (hash.match(/preset=(\w+)/) || [])[1];
    if (PRESETS[hp]) state.layers = PRESETS[hp]();
    var hi = (hash.match(/img=([^&]+)/) || [])[1];
    if (hi) {
      var timg = new Image();
      timg.onload = function () {
        var cv2 = document.createElement('canvas');
        var mx = 400, sc2 = Math.min(1, mx / Math.max(timg.width, timg.height));
        cv2.width = Math.max(1, Math.round(timg.width * sc2));
        cv2.height = Math.max(1, Math.round(timg.height * sc2));
        cv2.getContext('2d').drawImage(timg, 0, 0, cv2.width, cv2.height);
        state.image.canvas = cv2; state.image.has = true; lumCache = null;
        renderLayers(); updatePreview();
      };
      timg.src = decodeURIComponent(hi);
    }
    var ht = (hash.match(/tab=(\w+)/) || [])[1]; if (ht) state.tab = ht;
    renderLayers();
    updatePreview();
    if ((hash.match(/top=(\w+)/) || [])[1] === 'project') showTab('project');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
