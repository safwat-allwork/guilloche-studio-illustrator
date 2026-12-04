/* FV Guilloche Studio - math engine (original implementation).
   Pure ES5. Works in the CEP panel, modern browsers and node (tests).
   All geometry in millimetres, y-up. */
var Guilloche = (function () {
  'use strict';

  function gcd(a, b) {
    a = Math.abs(Math.round(a)); b = Math.abs(Math.round(b));
    while (b) { var t = a % b; a = b; b = t; }
    return a || 1;
  }
  function d2r(d) { return d * Math.PI / 180; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function hexToRgb(hex) {
    hex = String(hex || '').replace('#', '');
    if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
    var n = parseInt(hex, 16);
    if (isNaN(n)) return [0, 0, 0];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(c) {
    function h(v) { v = clamp(Math.round(v), 0, 255).toString(16); return v.length < 2 ? '0' + v : v; }
    return '#' + h(c[0]) + h(c[1]) + h(c[2]);
  }
  /* h in degrees 0..360, s,l 0..1 -> [r,g,b] 0..255 */
  function hslToRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    var p = 2 * l - q;
    function f(t) {
      t = ((t % 1) + 1) % 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    }
    return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255];
  }

  /* ---------- base curves: each returns one polyline [[x,y],...] ---------- */

  /* Classic spirograph. R ring radius, r wheel radius, d pen distance (mm).
     kind: 'hypo' (wheel inside) or 'epi' (wheel outside). */
  function spirograph(o) {
    var R = Math.abs(o.R), r = Math.max(0.05, Math.abs(o.r)), d = o.d;
    var epi = o.kind === 'epi';
    var turns = Math.max(1, Math.round(r / gcd(R, r)));
    var n = Math.max(64, Math.round((o.samplesPerTurn || 360) * turns));
    var pts = [], i, t, k, x, y;
    for (i = 0; i <= n; i++) {
      t = 2 * Math.PI * turns * i / n;
      if (epi) {
        k = (R + r) / r;
        x = (R + r) * Math.cos(t) - d * Math.cos(k * t);
        y = (R + r) * Math.sin(t) - d * Math.sin(k * t);
      } else {
        k = (R - r) / r;
        x = (R - r) * Math.cos(t) + d * Math.cos(k * t);
        y = (R - r) * Math.sin(t) - d * Math.sin(k * t);
      }
      pts.push([x, y]);
    }
    return pts;
  }

  /* Multi-harmonic rosette: r(t) = base + sum amp_i * sin(freq_i * t + phase_i). */
  function rosette(o) {
    var base = o.base || 30, waves = o.waves || [];
    var turns = Math.max(1, Math.round(o.turns || 1));
    var phase0 = d2r(o.phaseDeg || 0);
    var n = Math.max(128, Math.round((o.samplesPerTurn || 720) * turns));
    var pts = [], i, t, r, w, j;
    for (i = 0; i <= n; i++) {
      t = 2 * Math.PI * turns * i / n + phase0;
      r = base;
      for (j = 0; j < waves.length; j++) {
        w = waves[j];
        r += w.amp * Math.sin(w.freq * t + d2r(w.phaseDeg || 0));
      }
      pts.push([r * Math.cos(t), r * Math.sin(t)]);
    }
    return pts;
  }

  /* Circular wavy ring band line. */
  function ringLine(o, phaseShift) {
    var R = o.R || 40, waves = o.waves || [{ amp: 3, freq: 12, phaseDeg: 0 }];
    var n = Math.max(256, Math.round(o.samples || 1440));
    var pts = [], i, t, r, j, w;
    for (i = 0; i <= n; i++) {
      t = 2 * Math.PI * i / n;
      r = R;
      for (j = 0; j < waves.length; j++) {
        w = waves[j];
        r += w.amp * Math.sin(w.freq * t + d2r((w.phaseDeg || 0) + phaseShift));
      }
      pts.push([r * Math.cos(t), r * Math.sin(t)]);
    }
    return pts;
  }

  /* Straight wave band line along x in [-length/2, length/2]. */
  function waveLine(o, lineIndex) {
    var len = o.length || 100, waves = o.waves || [{ amp: 4, period: 20, phaseDeg: 0, stepDeg: 30 }];
    var yStep = o.yStep || 0, n = Math.max(128, Math.round(o.samples || 720));
    var pts = [], i, x, y, j, w;
    for (i = 0; i <= n; i++) {
      x = len * i / n;
      y = lineIndex * yStep;
      for (j = 0; j < waves.length; j++) {
        w = waves[j];
        y += w.amp * Math.sin(2 * Math.PI * x / Math.max(0.5, w.period) +
          d2r((w.phaseDeg || 0) + lineIndex * (w.stepDeg || 0)));
      }
      pts.push([x - len / 2, y]);
    }
    return pts;
  }

  /* Rectangular frame, wave offset along the perimeter normal.
     Wave periods are quantised to whole cycles around the perimeter so the
     frame closes exactly. */
  function frameLine(o, lineIndex) {
    var w = o.w || 180, h = o.h || 127, cr = clamp(o.corner || 0, 0, Math.min(w, h) / 2 - 0.1);
    var inset = (o.inset || 0) + lineIndex * (o.lineStep || 0);
    var waves = o.waves || [{ amp: 2.5, period: 18, phaseDeg: 0, stepDeg: 25 }];
    var hw = w / 2 - inset, hh = h / 2 - inset;
    if (hw <= 0.2 || hh <= 0.2) return [];
    cr = Math.min(cr, Math.min(hw, hh) - 0.05);
    var segs = frameSegs(hw, hh, cr);
    var per = segPerimeter(segs);
    var n = Math.max(256, Math.round(o.samples || 1600));
    var pts = [], i, s, p, off, j, wv;
    var effP = [], cycles;
    for (j = 0; j < waves.length; j++) {
      cycles = Math.max(1, Math.round(per / Math.max(0.5, waves[j].period)));
      effP.push(per / cycles);
    }
    for (i = 0; i <= n; i++) {
      s = per * i / n;
      p = perPoint(segs, per, s);
      off = 0;
      for (j = 0; j < waves.length; j++) {
        wv = waves[j];
        off += wv.amp * Math.sin(2 * Math.PI * s / effP[j] +
          d2r((wv.phaseDeg || 0) + lineIndex * (wv.stepDeg || 0)));
      }
      pts.push([p[0] + p[2] * off, p[1] + p[3] * off]);
    }
    return pts;
  }
  function frameSegs(hw, hh, cr) {
    return [
      { len: 2 * hw - 2 * cr, f: function (u) { return [-hw + cr + u, hh, 0, 1]; } },
      { len: Math.PI / 2 * cr, f: function (u) { var a = Math.PI / 2 - u / cr; var cx = hw - cr, cy = hh - cr; return [cx + cr * Math.cos(a), cy + cr * Math.sin(a), Math.cos(a), Math.sin(a)]; } },
      { len: 2 * hh - 2 * cr, f: function (u) { return [hw, hh - cr - u, 1, 0]; } },
      { len: Math.PI / 2 * cr, f: function (u) { var a = -u / cr; var cx = hw - cr, cy = -hh + cr; return [cx + cr * Math.cos(a), cy + cr * Math.sin(a), Math.cos(a), Math.sin(a)]; } },
      { len: 2 * hw - 2 * cr, f: function (u) { return [hw - cr - u, -hh, 0, -1]; } },
      { len: Math.PI / 2 * cr, f: function (u) { var a = -Math.PI / 2 - u / cr; var cx = -hw + cr, cy = -hh + cr; return [cx + cr * Math.cos(a), cy + cr * Math.sin(a), Math.cos(a), Math.sin(a)]; } },
      { len: 2 * hh - 2 * cr, f: function (u) { return [-hw, -hh + cr + u, -1, 0]; } },
      { len: Math.PI / 2 * cr, f: function (u) { var a = Math.PI - u / cr; var cx = -hw + cr, cy = hh - cr; return [cx + cr * Math.cos(a), cy + cr * Math.sin(a), Math.cos(a), Math.sin(a)]; } }
    ];
  }
  function segPerimeter(segs) { var t = 0, i; for (i = 0; i < segs.length; i++) t += segs[i].len; return t; }
  function perPoint(segs, per, s) {
    var i;
    s = ((s % per) + per) % per;
    for (i = 0; i < segs.length; i++) {
      if (s <= segs[i].len) return segs[i].f(s);
      s -= segs[i].len;
    }
    return segs[0].f(0);
  }

  /* Woven background: crossing families of wave lines inside w x h. */
  function weave(o) {
    var w = o.w || 180, h = o.h || 127, sp = Math.max(0.5, o.spacing || 3);
    var amp = o.amp || 1.2, period = Math.max(1, o.period || 25);
    var families = o.families || 'hv';
    var paths = [], x, y, i, n, pts;
    n = Math.max(64, Math.round(o.samples || 400));
    var ph = d2r(o.phaseDeg || 0);
    if (families.indexOf('h') >= 0) {
      for (y = -h / 2; y <= h / 2 + 0.001; y += sp) {
        pts = [];
        for (i = 0; i <= n; i++) {
          x = -w / 2 + w * i / n;
          pts.push([x, y + amp * Math.sin(2 * Math.PI * x / period + ph)]);
        }
        paths.push(pts);
      }
    }
    if (families.indexOf('v') >= 0) {
      for (x = -w / 2; x <= w / 2 + 0.001; x += sp) {
        pts = [];
        for (i = 0; i <= n; i++) {
          y = -h / 2 + h * i / n;
          pts.push([x + amp * Math.sin(2 * Math.PI * y / period + ph), y]);
        }
        paths.push(pts);
      }
    }
    return paths;
  }

  /* Wavy spiral: radius grows from startR to endR over turns, plus harmonics. */
  function spiral(o) {
    var startR = o.startR == null ? 2 : o.startR, endR = o.endR == null ? 35 : o.endR;
    var turns = Math.max(1, Math.round(o.turns || 8));
    var waves = o.waves || [{ amp: 0.8, freq: 20, phaseDeg: 0 }];
    var phase0 = d2r(o.phaseDeg || 0);
    var n = Math.max(256, Math.round((o.samplesPerTurn || 360) * turns));
    var pts = [], i, t, u, r, j, w;
    for (i = 0; i <= n; i++) {
      u = i / n;
      t = 2 * Math.PI * turns * u + phase0;
      r = startR + (endR - startR) * u;
      for (j = 0; j < waves.length; j++) {
        w = waves[j];
        r += w.amp * Math.sin(w.freq * t + d2r(w.phaseDeg || 0));
      }
      pts.push([r * Math.cos(t), r * Math.sin(t)]);
    }
    return pts;
  }

  /* Radial fan / sunburst: many radial lines with a lateral sine wobble. */
  function fan(o) {
    var r0 = Math.max(0, o.r0 == null ? 8 : o.r0), r1 = Math.max(r0 + 0.5, o.r1 == null ? 40 : o.r1);
    var count = Math.max(3, Math.round(o.count || 60));
    var amp = o.amp == null ? 1.2 : o.amp, freq = Math.max(1, o.freq || 6);
    var n = Math.max(32, Math.round(o.samples || 240));
    var paths = [], c, i, a, u, r, wob, x, y;
    for (c = 0; c < count; c++) {
      a = 2 * Math.PI * c / count + d2r(o.phaseDeg || 0);
      var row = [];
      for (i = 0; i <= n; i++) {
        u = i / n;
        r = r0 + (r1 - r0) * u;
        wob = amp * Math.sin(2 * Math.PI * freq * u + d2r(o.wobblePhaseDeg || 0) + c * d2r(o.wobbleStepDeg || 12));
        var aa = a + wob / Math.max(1, r); /* lateral wobble in mm along the arc */
        x = r * Math.cos(aa); y = r * Math.sin(aa);
        row.push([x, y]);
      }
      paths.push(row);
    }
    return paths;
  }

  /* Image/text-relief rows: horizontal guilloche rows following a luminance
     sampler. sample(u,v) with u,v in 0..1 returns luminance 0..1.
     Default mode: dark areas get the largest amplitude (engraving look).
     Latent mode (o.latentOn): amplitude stays constant, but rows inside the
     glyph get a phase jump (default 180 deg). The text reads only at a
     shallow viewing angle or under a lenticular check - the classic banknote
     latent image. */
  function imageRows(o, sample) {
    var w = o.w || 80, h = o.h || 80;
    var rows = Math.max(2, Math.round(o.rows || 60));
    var amp = o.amp == null ? 0.9 : o.amp;
    var period = Math.max(0.5, o.period || 3);
    var n = Math.max(128, Math.round(o.samples || 700));
    var latent = !!o.latentOn;
    var lth = o.latentThresh == null ? 0.5 : o.latentThresh;
    var lph = d2r(o.latentPhaseDeg == null ? 180 : o.latentPhaseDeg);
    var paths = [], ri, y, i, x, lum, k, ph, yy, row;
    for (ri = 0; ri < rows; ri++) {
      y = -h / 2 + h * (ri + 0.5) / rows;
      row = [];
      for (i = 0; i <= n; i++) {
        x = -w / 2 + w * i / n;
        lum = clamp(sample(x / w + 0.5, 0.5 - y / h), 0, 1);
        if (latent) {
          ph = (lum < lth) ? lph : 0;
          k = 1;
        } else {
          ph = 0;
          k = 0.15 + 0.85 * (1 - lum); /* dark source areas carry the most line */
        }
        yy = y + amp * (h / rows) * 0.45 * Math.sin(2 * Math.PI * x / period + ph) * k;
        row.push([x, yy]);
      }
      paths.push(row);
    }
    return paths;
  }

  /* Image-rosette: rosette whose radius is modulated by image luminance. */
  function imageRosette(o, sample) {
    var basePts = rosette(o);
    var size = o.imgSize || ((o.base || 30) * 2 + 20);
    var strength = o.strength == null ? 3 : o.strength;
    var pts = [], i, p, u, v, lum, s;
    for (i = 0; i < basePts.length; i++) {
      p = basePts[i];
      u = clamp(p[0] / size + 0.5, 0, 1);
      v = clamp(0.5 - p[1] / size, 0, 1);
      lum = clamp(sample(u, v), 0, 1);
      s = 1 + strength * (lum - 0.5) / Math.max(1, o.base || 30);
      pts.push([p[0] * s, p[1] * s]);
    }
    return pts;
  }

  /* ---------- stroke -> variable-width filled outline ---------- */
  function strokeToOutline(poly, widthFn, closed) {
    var n = poly.length, i, p, q, r2, nx, ny, len, w;
    var left = [], right = [];
    for (i = 0; i < n; i++) {
      p = poly[i];
      q = poly[i === 0 ? (closed ? n - 2 : 0) : i - 1];
      r2 = poly[i === n - 1 ? (closed ? 1 : n - 1) : i + 1];
      nx = -(r2[1] - q[1]); ny = r2[0] - q[0];
      len = Math.sqrt(nx * nx + ny * ny) || 1;
      nx /= len; ny /= len;
      w = Math.max(0.01, widthFn(i / (n - 1), i)) / 2;
      left.push([p[0] + nx * w, p[1] + ny * w]);
      right.push([p[0] - nx * w, p[1] - ny * w]);
    }
    var out = left.concat(right.reverse());
    out.push(out[0].slice());
    return out;
  }

  /* ---------- transforms (mirror included via negative scale) ---------- */
  function xform(pts, m) { // m: {rotDeg, sx, sy, tx, ty}
    var a = d2r(m.rotDeg || 0), c = Math.cos(a), s = Math.sin(a);
    var sx = m.sx == null ? 1 : m.sx, sy = m.sy == null ? 1 : m.sy;
    var out = [], i, x, y;
    for (i = 0; i < pts.length; i++) {
      x = pts[i][0] * sx; y = pts[i][1] * sy;
      out.push([x * c - y * s + (m.tx || 0), x * s + y * c + (m.ty || 0)]);
    }
    return out;
  }

  /* colour across copies: 'single' | 'gradient' | 'rainbow' */
  function copyColor(style, i, count) {
    var t = count <= 1 ? 0 : i / (count - 1);
    if (style.colorMode === 'rainbow') {
      return hslToRgb((style.hue0 == null ? 0 : style.hue0) + t * (style.hueRange == null ? 360 : style.hueRange), 0.85, 0.5);
    }
    if (style.colorMode === 'gradient') {
      var a = hexToRgb(style.color), b = hexToRgb(style.color2 || '#ffffff');
      return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
    }
    return hexToRgb(style.color);
  }

  var api = {
    gcd: gcd, d2r: d2r, clamp: clamp, lerp: lerp,
    hexToRgb: hexToRgb, rgbToHex: rgbToHex, hslToRgb: hslToRgb,
    spirograph: spirograph, rosette: rosette, ringLine: ringLine,
    waveLine: waveLine, frameLine: frameLine, weave: weave,
    spiral: spiral, fan: fan,
    imageRows: imageRows, imageRosette: imageRosette,
    strokeToOutline: strokeToOutline, xform: xform, copyColor: copyColor
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  return api;
})();
