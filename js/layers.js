/* FV Guilloche Studio - layer -> render items.
   A layer spec produces flat render items:
   {pts:[[x,y]..], closed:bool, mode:'stroke'|'fill', rgb:[r,g,b], widthMm:number}
   ES5. Used by the panel, the node tests and the SVG/Illustrator exporters. */
var GUIL_LAYERS = (function (G) {
  'use strict';

  /* Build the base polylines for one copy index of a layer. */
  function basePaths(L, i, sampleImage) {
    var P = L.params || {};
    switch (L.kind) {
      case 'rosette': {
        var o = { base: P.base, turns: P.turns, samplesPerTurn: P.samplesPerTurn,
                  phaseDeg: (P.phaseDeg || 0) + i * (L.phaseStepDeg || 0), waves: P.waves };
        return [G.rosette(o)];
      }
      case 'spiro': {
        return [G.spirograph({ R: P.R, r: P.r, d: P.d, kind: P.spiroKind,
                               samplesPerTurn: P.samplesPerTurn })];
      }
      case 'ring': {
        return [G.ringLine({ R: P.R, waves: P.waves, samples: P.samples },
                           i * (L.phaseStepDeg == null ? 15 : L.phaseStepDeg))];
      }
      case 'band': {
        return [G.waveLine({ length: P.length, waves: P.waves, yStep: P.yStep, samples: P.samples }, i)];
      }
      case 'frame': {
        return [G.frameLine({ w: P.w, h: P.h, corner: P.corner, inset: P.inset,
                              lineStep: P.lineStep, waves: P.waves, samples: P.samples }, i)];
      }
      case 'weave': {
        return G.weave({ w: P.w, h: P.h, spacing: P.spacing, amp: P.amp,
                         period: P.period, phaseDeg: P.phaseDeg, families: P.families,
                         samples: P.samples });
      }
      case 'spiral': {
        return [G.spiral({ startR: P.startR, endR: P.endR, turns: P.turns,
                           phaseDeg: P.phaseDeg, samplesPerTurn: P.samplesPerTurn,
                           waves: P.waves })];
      }
      case 'fan': {
        return G.fan({ r0: P.r0, r1: P.r1, count: P.count, amp: P.amp, freq: P.freq,
                       wobblePhaseDeg: P.wobblePhaseDeg, wobbleStepDeg: P.wobbleStepDeg,
                       phaseDeg: P.phaseDeg, samples: P.samples });
      }
      case 'imgrows': {
        if (!sampleImage) return [];
        return G.imageRows({ w: P.w, h: P.h, rows: P.rows, amp: P.amp,
                             period: P.period, samples: P.samples }, sampleImage);
      }
      case 'textrows': {
        var ts = L._sample || sampleImage;
        if (!ts) return [];
        return G.imageRows({ w: P.w, h: P.h, rows: P.rows, amp: P.amp,
                             period: P.period, samples: P.samples,
                             latentOn: P.latentOn, latentThresh: P.latentThresh,
                             latentPhaseDeg: P.latentPhaseDeg }, ts);
      }
      case 'imgrosette': {
        if (!sampleImage) return [];
        return [G.imageRosette({ base: P.base, turns: P.turns, waves: P.waves,
                                 samplesPerTurn: P.samplesPerTurn, phaseDeg: P.phaseDeg,
                                 imgSize: P.imgSize, strength: P.strength }, sampleImage)];
      }
    }
    return [];
  }

  /* Full expansion of one layer into render items (shadows first). */
  function build(L, sampleImage) {
    var items = [], ci, gi, mi, base, pts, t, rgb, shRgb;
    var copies = Math.max(1, Math.round(L.copies || 1));
    var grid = L.grid || { nx: 1, ny: 1, dx: 0, dy: 0 };
    var mirrors = mirrorModes(L.mirror || 'none');
    var st = L.style || {};
    var totalCopies = copies * mirrors.length * Math.max(1, grid.nx) * Math.max(1, grid.ny);
    var colourIx = 0;

    for (ci = 0; ci < copies; ci++) {
      base = basePaths(L, ci, sampleImage);
      var sc = 1 + ci * ((L.scaleStepPct || 0) / 100);
      var rot = (L.rotDeg || 0) + ci * (L.rotStepDeg || 0);
      for (mi = 0; mi < mirrors.length; mi++) {
        for (gi = 0; gi < Math.max(1, grid.nx) * Math.max(1, grid.ny); gi++) {
          var gx = gi % Math.max(1, grid.nx), gy = Math.floor(gi / Math.max(1, grid.nx));
          var m = {
            rotDeg: rot,
            sx: sc * mirrors[mi][0], sy: sc * mirrors[mi][1],
            tx: (L.tx || 0) + (gx - (grid.nx - 1) / 2) * (grid.dx || 0),
            ty: (L.ty || 0) + (gy - (grid.ny - 1) / 2) * (grid.dy || 0)
          };
          rgb = G.copyColor(st, colourIx, totalCopies);
          colourIx++;
          for (var bi = 0; bi < base.length; bi++) {
            pts = G.xform(base[bi], m);
            if (!pts.length) continue;
            var closed = (L.kind === 'rosette' || L.kind === 'ring' || L.kind === 'frame' ||
                          L.kind === 'spiro' || L.kind === 'imgrosette');
            var wArr = null;
            var sfn = (L.kind === 'textrows' && L._sample) ? L._sample : sampleImage;
            if ((L.kind === 'imgrows' || L.kind === 'textrows') && sfn && st.imgWidthOn &&
                !(L.kind === 'textrows' && L.params.latentOn)) {
              var Pw = L.params.w || 90, Ph = L.params.h || 90;
              var wBase = Math.max(0.02, st.widthMm == null ? 0.15 : st.widthMm);
              wArr = [];
              for (var wi = 0; wi < pts.length; wi++) {
                var lum = G.clamp(sfn(pts[wi][0] / Pw + 0.5, 0.5 - pts[wi][1] / Ph), 0, 1);
                wArr.push(wBase * (0.12 + 0.88 * (1 - lum))); /* dark = thick */
              }
            }
            if (st.shadow && st.shadow.on) {
              shRgb = G.hexToRgb(st.shadow.color || '#000000');
              pushItem(items, pts, closed, shRgb, st,
                       { tx: st.shadow.dx || 1, ty: st.shadow.dy || -1,
                         wScale: st.shadow.wScalePct == null ? 100 : st.shadow.wScalePct }, wArr);
            }
            if (st.knockout && st.knockout.on && !(st.widthMod && st.widthMod.on) && !wArr) {
              var koRgb = G.hexToRgb(st.knockout.color || '#ffffff');
              var ko = { pts: pts, closed: closed, mode: 'stroke', rgb: koRgb,
                         widthMm: Math.max(0.02, st.widthMm == null ? 0.15 : st.widthMm) +
                                  Math.max(0, st.knockout.extraMm == null ? 0.3 : st.knockout.extraMm),
                         knockout: true };
              items.push(ko);
            }
            pushItem(items, pts, closed, rgb, st, null, wArr);
          }
        }
      }
    }
    return items;
  }

  function pushItem(items, pts, closed, rgb, st, shadowShift, wArr) {
    var width = Math.max(0.02, st.widthMm == null ? 0.15 : st.widthMm);
    var tx = 0, ty = 0;
    if (shadowShift) { tx = shadowShift.tx; ty = shadowShift.ty; width *= shadowShift.wScale / 100; }
    var it = { pts: null, closed: closed, mode: 'stroke', rgb: rgb, widthMm: width };
    if (st.opacity != null && st.opacity < 100) it.opacity = Math.max(1, Math.round(st.opacity));
    if (!shadowShift && st.dash && st.dash.on && (st.dash.dashMm || 0) > 0) {
      it.dash = [Math.max(0.1, st.dash.dashMm), Math.max(0.1, st.dash.gapMm == null ? st.dash.dashMm : st.dash.gapMm)];
    }
    if (!shadowShift) applyColorSpace(it, st, rgb);
    if (wArr && !shadowShift) {
      it.pts = shift(G.strokeToOutline(pts, function (t, i) { return wArr[i] || width; }, closed), tx, ty);
      it.closed = true; it.mode = 'fill'; it.widthMm = 0;
      items.push(it);
      return;
    }
    var wm = st.widthMod;
    if (wm && wm.on && (wm.ampPct || 0) > 0) {
      var amp = (wm.ampPct || 0) / 100, freq = Math.max(1, wm.freq || 12);
      var ph = G.d2r(wm.phaseDeg || 0);
      var outline = G.strokeToOutline(pts, function (t) {
        return width * (1 + amp * Math.sin(2 * Math.PI * freq * t + ph));
      }, closed);
      it.pts = shift(outline, tx, ty);
      it.closed = true; it.mode = 'fill'; it.widthMm = 0;
    } else {
      it.pts = shift(pts, tx, ty);
    }
    items.push(it);
  }

  /* Single colour only may ride as CMYK or spot; gradient/rainbow stay RGB. */
  function applyColorSpace(it, st, rgb) {
    if ((st.colorMode || 'single') !== 'single') return;
    if (st.colorSpace === 'cmyk') {
      it.cmyk = [num(st.c), num(st.m), num(st.y), num(st.k)];
      it.rgb = cmykToRgb(it.cmyk);
    } else if (st.colorSpace === 'spot') {
      it.spot = {
        name: sanitizeSpotName(st.spotName || 'Guilloche Spot'),
        cmyk: [num(st.c), num(st.m), num(st.y), num(st.k)],
        tint: st.spotTint == null ? 100 : num(st.spotTint)
      };
      it.rgb = cmykToRgb(it.spot.cmyk).map(function (v) { return v + (255 - v) * (1 - it.spot.tint / 100); });
    }
  }
  function num(v) { v = Number(v); return isFinite(v) ? Math.max(0, Math.min(100, v)) : 0; }
  function cmykToRgb(c) {
    var r = 255 * (1 - Math.min(1, c[0] / 100 + c[3] / 100));
    var g = 255 * (1 - Math.min(1, c[1] / 100 + c[3] / 100));
    var b = 255 * (1 - Math.min(1, c[2] / 100 + c[3] / 100));
    return [r, g, b];
  }
  function sanitizeSpotName(n) {
    return String(n).replace(/[|#,"'\\\n\r]/g, ' ').replace(/\s+/g, ' ').slice(0, 40) || 'Guilloche Spot';
  }
  function shift(pts, tx, ty) {
    if (!tx && !ty) return pts;
    var out = [], i;
    for (i = 0; i < pts.length; i++) out.push([pts[i][0] + tx, pts[i][1] + ty]);
    return out;
  }
  function mirrorModes(m) {
    switch (m) {
      case 'x': return [[1, 1], [-1, 1]];
      case 'y': return [[1, 1], [1, -1]];
      case 'xy': return [[1, 1], [-1, 1], [1, -1], [-1, -1]];
      default: return [[1, 1]];
    }
  }

  /* Bounding box of render items. */
  function bbox(items) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i, j, p;
    for (i = 0; i < items.length; i++) for (j = 0; j < items[i].pts.length; j++) {
      p = items[i].pts[j];
      if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
    }
    if (x0 > x1) return null;
    return { x0: x0, y0: y0, x1: x1, y1: y1, w: x1 - x0, h: y1 - y0 };
  }

  /* Serialize items into a compact string protocol for the JSX host:
     lines separated by \n; points "x,y x,y x,y" rounded to 3 decimals. */
  function serialize(items) {
    var out = [], i, it, j, pts;
    for (i = 0; i < items.length; i++) {
      it = items[i];
      var col;
      if (it.spot) col = 'P,' + it.spot.name + ',' + it.spot.cmyk.join(',') + ',' + it.spot.tint;
      else if (it.cmyk) col = 'C,' + it.cmyk.join(',');
      else col = 'R,' + Math.round(it.rgb[0]) + ',' + Math.round(it.rgb[1]) + ',' + Math.round(it.rgb[2]);
      var head = [it.mode === 'fill' ? 'F' : 'S', it.closed ? 1 : 0, col,
                  it.mode === 'fill' ? 0 : Math.max(1, Math.round(it.widthMm * 100)),
                  it.opacity || 100,
                  it.dash ? (Math.round(it.dash[0] * 100) + ',' + Math.round(it.dash[1] * 100)) : '-',
                  it.knockout ? 1 : 0].join('|');
      var pp = [];
      pts = it.pts;
      for (j = 0; j < pts.length; j++) {
        pp.push(Math.round(pts[j][0] * 1000) / 1000 + ',' + Math.round(pts[j][1] * 1000) / 1000);
      }
      out.push(head + '#' + pp.join(' '));
    }
    return out.join('\n');
  }

  var api = { build: build, bbox: bbox, serialize: serialize };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  return api;
})(typeof Guilloche !== 'undefined' ? Guilloche : require('./guilloche.js'));
