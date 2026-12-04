/* FV Guilloche Studio - Illustrator host script (ExtendScript ES3).
   Receives serialized path data from the panel in chunks, then draws.
   Protocol per line:  S|closed|COLDESC|widthHundredthsMm#x,y x,y ...
   COLDESC: R,r,g,b  |  C,c,m,y,k  |  P,spotname,c,m,y,k,tint
   All coordinates mm, y-up. Converted to points here. */

var FVG_DATA = (typeof FVG_DATA !== 'undefined') ? FVG_DATA : '';

function FVG_reset() { FVG_DATA = ''; return 'ok'; }

function FVG_store(chunk) { FVG_DATA += chunk; return String(FVG_DATA.length); }

function FVG_mm(v) { return v * 2.834645669; }

function FVG_makeColor(desc, doc, isFill) {
  var p = desc.split(',');
  if (p[0] === 'C') {
    var c = new CMYKColor();
    c.cyan = Number(p[1]); c.magenta = Number(p[2]); c.yellow = Number(p[3]); c.black = Number(p[4]);
    return c;
  }
  if (p[0] === 'P') {
    var name = p[1];
    var spot = null;
    for (var i = 0; i < doc.spots.length; i++) {
      if (doc.spots[i].name === name) { spot = doc.spots[i]; break; }
    }
    if (!spot) {
      spot = doc.spots.add();
      spot.name = name;
      var sc = new CMYKColor();
      sc.cyan = Number(p[2]); sc.magenta = Number(p[3]); sc.yellow = Number(p[4]); sc.black = Number(p[5]);
      spot.color = sc;
      spot.colorModel = ColorModel.PROCESS;
    }
    var tc = new SpotColor();
    tc.spot = spot;
    tc.tint = Number(p[6]);
    return tc;
  }
  var r = new RGBColor();
  r.red = Number(p[1]); r.green = Number(p[2]); r.blue = Number(p[3]);
  return r;
}

function FVG_ok(v) { return typeof v === 'number' && v === v && v > -1e6 && v < 1e6; }

function FVG_draw(newDoc, docWmm, docHmm, layerName) {
  try {
    if (!FVG_DATA || !FVG_DATA.length) return 'ERR|no data';
    var lines = FVG_DATA.split('\n');
    var doc, i;
    if (String(newDoc) === '1') {
      doc = app.documents.add(DocumentColorSpace.RGB, FVG_mm(Number(docWmm) || 180), FVG_mm(Number(docHmm) || 127));
    } else {
      if (!app.documents.length) return 'ERR|no open document';
      doc = app.activeDocument;
    }

    /* overall bbox for centring */
    var x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18;
    var totalPts = 0;
    for (i = 0; i < lines.length; i++) {
      var hash = lines[i].indexOf('#');
      if (hash < 0) continue;
      var pts = lines[i].substr(hash + 1).split(' ');
      for (var j = 0; j < pts.length; j++) {
        var xy = pts[j].split(',');
        var x = Number(xy[0]), y = Number(xy[1]);
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
        totalPts++;
      }
    }
    if (totalPts === 0) return 'ERR|no points';

    var ab = doc.artboards[0].artboardRect; // [left, top, right, bottom] in pt
    var abCx = (ab[0] + ab[2]) / 2, abCy = (ab[1] + ab[3]) / 2;
    var offX = abCx - FVG_mm((x0 + x1) / 2);
    var offY = abCy - FVG_mm((y0 + y1) / 2);

    var layer = doc.layers.add();
    layer.name = layerName || 'FV Guilloche';

    var drawn = 0, failed = 0, firstErr = '', badPts = 0, styleErrs = 0, firstStyle = '';
    for (i = 0; i < lines.length; i++) {
      var line = lines[i];
      var h2 = line.indexOf('#');
      if (h2 < 0) continue;
      var head = line.substr(0, h2).split('|');
      var isFill = head[0] === 'F';
      var closed = head[1] === '1';
      var colorDesc = head[2];
      var wMm = Number(head[3]) / 100;
      var opacity = head.length > 4 ? Number(head[4]) : 100;
      var dashSpec = head.length > 5 ? head[5] : '-';
      var raw = line.substr(h2 + 1).split(' ');
      var arr = [], badPt = false;
      for (var k = 0; k < raw.length; k++) {
        var pr = raw[k].split(',');
        var px = offX + FVG_mm(Number(pr[0])), py = offY + FVG_mm(Number(pr[1]));
        if (!FVG_ok(px) || !FVG_ok(py)) { badPt = true; continue; }
        arr.push([px, py]);
      }
      if (badPt) badPts++;
      if (arr.length < 2) continue;
      var stage = 'add';
      var path = null;
      try {
        try { path = layer.pathItems.add(); } catch (ea) { path = doc.pathItems.add(); }
        stage = 'setEntirePath';
        try { path.setEntirePath(arr); }
        catch (e1) {
          /* fallback: build point by point */
          stage = 'pathPoints';
          while (path.pathPoints.length > 0) { path.pathPoints[0].remove(); }
          for (var q = 0; q < arr.length; q++) {
            var pp = path.pathPoints.add();
            pp.anchor = arr[q]; pp.leftDirection = arr[q]; pp.rightDirection = arr[q];
            pp.pointType = PointType.CORNER;
          }
        }
        stage = 'closed'; path.closed = closed;
        drawn++;
      } catch (pe) {
        failed++;
        if (!firstErr) firstErr = 'stage=' + stage + ' msg=' + String(pe.message || pe) + ' n=' + arr.length + ' p0=' + arr[0][0] + ',' + arr[0][1];
        continue;
      }
      /* style: each property separately so one bad value does not lose the path */
      var sw = '';
      try { stage = 'fill/stroke'; path.stroked = !isFill; path.filled = isFill; } catch (s1) { sw += 'fs:' + s1 + ' '; }
      try {
        stage = 'color';
        var col = FVG_makeColor(colorDesc, doc, isFill);
        if (isFill) path.fillColor = col; else path.strokeColor = col;
      } catch (s2) { sw += 'color(' + colorDesc + '):' + s2 + ' '; }
      if (!isFill) {
        try { stage = 'width'; path.strokeWidth = FVG_ok(wMm) ? Math.max(0.05, FVG_mm(wMm)) : 0.5; } catch (s3) { sw += 'width:' + s3 + ' '; }
        try { stage = 'cap'; path.strokeCap = StrokeCap.ROUNDENDCAP; path.strokeJoin = StrokeJoinStyle.ROUNDENDJOIN; } catch (s4) { sw += 'cap:' + s4 + ' '; }
        if (dashSpec && dashSpec !== '-') {
          try {
            stage = 'dash';
            var dd = dashSpec.split(',');
            var d1 = Math.max(0.1, FVG_mm(Number(dd[0]) / 100)), d2 = Math.max(0.1, FVG_mm(Number(dd[1]) / 100));
            if (FVG_ok(d1) && FVG_ok(d2)) path.strokeDashes = [d1, d2];
          } catch (s5) { sw += 'dash:' + s5 + ' '; }
        }
      }
      try { stage = 'opacity'; if (FVG_ok(opacity) && opacity >= 1 && opacity < 100) path.opacity = opacity; } catch (s6) { sw += 'opacity:' + s6 + ' '; }
      if (sw) { styleErrs++; if (!firstStyle) firstStyle = sw; }
    }
    doc.selection = null;
    var clean = function (s) { return String(s).replace(/[|\n\r#]/g, ' '); };
    if (drawn === 0 && failed > 0) return 'ERR|all paths failed: ' + clean(firstErr);
    return 'OK|paths=' + drawn + '|failed=' + failed + (firstErr ? '|first=' + clean(firstErr) : '') + (badPts ? '|badPts=' + badPts : '') + (styleErrs ? '|styleErrs=' + styleErrs + ' ' + clean(firstStyle) : '') + '|doc=' + (String(newDoc) === '1' ? 'new' : 'active');
  } catch (e) {
    return 'ERR|' + String(e.message || e).replace(/[|\n\r#]/g, ' ');
  }
}


function FVG_ping() {
  var d = 0;
  try { d = app.documents.length; } catch (e) { d = -1; }
  return 'Illustrator ' + app.version + ' | docs=' + d + ' | data=' + FVG_DATA.length;
}

function FVG_saveSVG() {
  try {
    if (!FVG_DATA || !FVG_DATA.length) return 'ERR|no data';
    var f = File.saveDialog('Save SVG', 'SVG:*.svg');
    if (!f) return 'CANCEL';
    var nm = decodeURI(f.name);
    if (!/\.svg$/i.test(nm)) f = new File(f.fsName + '.svg');
    f.encoding = 'UTF-8';
    if (!f.open('w')) return 'ERR|cannot open ' + f.fsName + ' ' + f.error;
    f.write(FVG_DATA);
    f.close();
    return 'OK|saved=' + f.fsName + '|bytes=' + FVG_DATA.length;
  } catch (e) {
    return 'ERR|' + String(e.message || e).replace(/[|\n\r#]/g, ' ');
  }
}
