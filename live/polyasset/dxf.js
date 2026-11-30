/* DXF ASCII (R12 through R2018). The plate is vectors; the PNG twin is one
   flattening. Gameplay draws the paths, not the thumb.

   polyasset 1.27.0 (2026-10-21, Riders v11.51 fortifications): grown from a
   LINE / CIRCLE / POLYLINE reader into one that takes what CAD programs
   actually write. Everything the 1.26 reader returned is returned the same
   way (`lines` [x1,y1,x2,y2], `circles` [cx,cy,r], `polys` [[x,y]...]), so
   every existing caller reads exactly what it read before, plus:

     layers     { NAME: { color, frozen, off } }   from TABLES / LAYER
     byLayer    { NAME: { lines, circles, polys, arcs, texts, points } }
     blocks     { NAME: { base:[x,y], lines, circles, polys, arcs, texts, points } }
     arcs       [cx, cy, r, startDeg, endDeg]       (also flattened into polys)
     texts      { x, y, h, rot, s, layer }          (TEXT / MTEXT, codes decoded)
     points     [x, y]
     header     { insunits, extmin:[x,y], extmax:[x,y], codepage }
     extents    { min:[x,y], max:[x,y] } of what is drawn
     warnings   [string]                            what was skipped, and why

   Entities: LINE, CIRCLE, ARC, ELLIPSE, POLYLINE / VERTEX / SEQEND (bulges,
   the closed flag), LWPOLYLINE (bulges, closed), POINT, TEXT, MTEXT, SPLINE
   (fit or control points), SOLID / 3DFACE / TRACE (as closed polys), INSERT
   and MINSERT (blocks expanded with insertion, scale, rotation and the
   row / column array; an entity on layer "0" inside a block takes the
   INSERT's layer, as AutoCAD draws it). Frozen or switched-off layers are kept
   in `byLayer` but left out of the legacy arrays, the way a viewer leaves them
   off the screen.

   Robust against: CRLF / CR / LF, a BOM, stray blank lines, an odd line
   count, Windows-1252 bytes in an R12 file (UTF-8 tried first), MTEXT
   formatting codes, %%d %%p %%c, \U+XXXX escapes, recursive blocks (depth 8),
   runaway arrays and inserts (100k expanded entities), absurd files (250k
   entities). A binary DXF is refused with a clear error: the PNG twin answers. */
(function (root) {
  "use strict";
  var MAX_ENTITIES = 250000, MAX_EXPANDED = 100000, MAX_DEPTH = 8, MAX_ARRAY = 1024;
  var ARC_STEPS = 48;   // segments for a full circle when an arc is flattened

  function textOf(buf) {
    if (typeof buf === "string") return buf;
    var b = buf instanceof ArrayBuffer ? new Uint8Array(buf)
      : (buf && buf.buffer) ? new Uint8Array(buf.buffer, buf.byteOffset || 0, buf.byteLength) : new Uint8Array(0);
    var head = "";
    for (var i = 0; i < Math.min(18, b.length); i++) head += String.fromCharCode(b[i]);
    if (head === "AutoCAD Binary DXF") throw new Error("binary DXF is not read here; use the PNG twin or save as ASCII DXF");
    try { return new TextDecoder("utf-8", { fatal: true }).decode(b); } catch (_) { /* an R12 file in a code page */ }
    try { return new TextDecoder("windows-1252").decode(b); } catch (_) { /* no 1252 decoder: latin-1 by hand */ }
    var s = "";
    for (var k = 0; k < b.length; k++) s += String.fromCharCode(b[k]);
    return s;
  }

  /** The group-code / value pairs, skipping stray blank lines and anything that is not a code. */
  function pairsOf(text) {
    if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
    var raw = text.split(/\r\n|\r|\n/);
    var out = [];
    var i = 0;
    while (i + 1 < raw.length) {
      var t = raw[i].trim();
      if (t === "" || !/^[+-]?\d+$/.test(t)) { i++; continue; }
      out.push([parseInt(t, 10), raw[i + 1]]);   // kept as written: an MTEXT chunk's trailing space is text
      i += 2;
    }
    return out;
  }

  function decodeText(s) {
    return String(s || "")
      .replace(/\\U\+([0-9A-Fa-f]{4})/g, function (_, h) { return String.fromCharCode(parseInt(h, 16)); })
      .replace(/%%[dD]/g, "°").replace(/%%[pP]/g, "±").replace(/%%[cC]/g, "⌀").replace(/%%%/g, "%")
      .replace(/%%[uUoO]/g, "");
  }
  function mtextPlain(s) {
    return decodeText(s)
      .replace(/\\P/g, "\n").replace(/\\~/g, " ")
      .replace(/\\S([^;^]*)\^([^;]*);/g, "$1/$2")
      .replace(/\\[ACcFfHhQTWp][^;]*;/g, "")    // \A1; \C3; \fArial|b0; \H2.5x; \W0.8; \pi1; ...
      .replace(/\\[LlOoKk]/g, "")
      .replace(/[{}]/g, "")
      .replace(/\\\\/g, "\\");
  }

  function num(v, d) { var n = parseFloat(v); return isFinite(n) ? n : d; }

  /** Points along an arc (degrees, counter-clockwise from start to end). */
  function arcPoints(cx, cy, r, a0, a1) {
    var s = a0 * Math.PI / 180, e = a1 * Math.PI / 180;
    while (e <= s) e += Math.PI * 2;
    var n = Math.max(2, Math.ceil(ARC_STEPS * (e - s) / (Math.PI * 2)));
    var pts = [];
    for (var k = 0; k <= n; k++) { var a = s + (e - s) * k / n; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    return pts;
  }
  /**
   * A polyline segment p->q with a bulge (the tangent of a quarter of the
   * included angle; positive turns counter-clockwise), as the points after p,
   * q included. The centre sits off the chord's midpoint along its left normal
   * by chord * (1 - b^2) / (4b): the sagitta relation.
   */
  function bulgePoints(p, q, bulge) {
    if (!bulge) return [q];
    var dx = q[0] - p[0], dy = q[1] - p[1], chord = Math.hypot(dx, dy);
    if (!chord) return [q];
    var nx = -dy / chord, ny = dx / chord;
    var off = chord * (1 - bulge * bulge) / (4 * bulge);
    var cx = (p[0] + q[0]) / 2 + nx * off, cy = (p[1] + q[1]) / 2 + ny * off;
    var r = Math.hypot(p[0] - cx, p[1] - cy);
    var a0 = Math.atan2(p[1] - cy, p[0] - cx);
    var sweep = 4 * Math.atan(bulge);
    var n = Math.max(2, Math.ceil(ARC_STEPS * Math.abs(sweep) / (Math.PI * 2)));
    var out = [];
    for (var k = 1; k < n; k++) { var a = a0 + sweep * k / n; out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
    out.push([q[0], q[1]]);
    return out;
  }
  function ellipsePoints(cx, cy, mx, my, ratio, t0, t1) {
    var a = Math.hypot(mx, my), b = a * ratio, rot = Math.atan2(my, mx);
    var e = t1; while (e <= t0) e += Math.PI * 2;
    var n = Math.max(4, Math.ceil(ARC_STEPS * (e - t0) / (Math.PI * 2)));
    var pts = [];
    for (var k = 0; k <= n; k++) {
      var t = t0 + (e - t0) * k / n, x = Math.cos(t) * a, y = Math.sin(t) * b;
      pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]);
    }
    return pts;
  }

  function bucket() { return { lines: [], circles: [], polys: [], arcs: [], texts: [], points: [] }; }

  function decodeDXF(buf) {
    var pairs = pairsOf(textOf(buf));
    var out = {
      lines: [], circles: [], polys: [], arcs: [], texts: [], points: [],
      layers: {}, byLayer: {}, blocks: {}, header: { insunits: 0, extmin: null, extmax: null, codepage: null },
      extents: null, warnings: [],
    };
    var raw = {};                // the blocks as read: { name: { base, items } }
    var items = [];              // ENTITIES as read
    var section = null, count = 0, tableName = null, layerRec = null, headVar = null;
    var curBlock = null, cur = null, inPoly = null;

    function sink() { return curBlock ? curBlock.items : items; }
    function finish() {
      if (!cur) return;
      if (cur.kind === "_BLOCK") {
        curBlock.name = cur.f[2] ? cur.f[2][0].trim() : (cur.f[3] ? cur.f[3][0].trim() : null);
        curBlock.base = [num(cur.f[10] && cur.f[10][0], 0), num(cur.f[20] && cur.f[20][0], 0)];
      } else if (cur.kind === "POLYLINE") { inPoly = cur; }
      else if (cur.kind === "VERTEX") { if (inPoly) inPoly.verts.push(cur.f); }
      else if (cur.kind !== "_SKIP") sink().push(cur);
      cur = null;
    }
    function closePoly() { if (inPoly) { sink().push(inPoly); inPoly = null; } }
    function finishLayer() {
      if (!layerRec || layerRec.name == null) { layerRec = null; return; }
      var color = layerRec.color == null ? 7 : layerRec.color;
      out.layers[layerRec.name] = { color: Math.abs(color), frozen: !!(layerRec.flags & 1), off: color < 0 };
      layerRec = null;
    }

    for (var pi = 0; pi < pairs.length; pi++) {
      var code = pairs[pi][0], val = pairs[pi][1];
      if (code === 0) {
        var v = val.trim();
        if (section === "TABLES") finishLayer();
        if (v === "SECTION") { finish(); section = "?"; continue; }
        if (v === "ENDSEC") { finish(); closePoly(); section = null; continue; }
        if (v === "EOF") break;
        if (section === "TABLES") {
          if (v === "TABLE") tableName = "?";
          else if (v === "ENDTAB") tableName = null;
          else if (tableName === "LAYER" && v === "LAYER") layerRec = { name: null, color: null, flags: 0 };
          continue;
        }
        if (section !== "BLOCKS" && section !== "ENTITIES") continue;
        finish();
        if (v === "BLOCK") { closePoly(); curBlock = { name: null, base: [0, 0], items: [] }; cur = { kind: "_BLOCK", f: {} }; continue; }
        if (v === "ENDBLK") { closePoly(); if (curBlock && curBlock.name != null) raw[curBlock.name] = curBlock; curBlock = null; cur = { kind: "_SKIP", f: {} }; continue; }
        if (v === "SEQEND") { closePoly(); cur = { kind: "_SKIP", f: {} }; continue; }
        if (v !== "VERTEX") closePoly();
        if (++count > MAX_ENTITIES) { out.warnings.push("more than " + MAX_ENTITIES + " entities: the rest are not read"); break; }
        cur = { kind: v, f: {}, seq: v === "LWPOLYLINE" ? [] : null, verts: v === "POLYLINE" ? [] : null };
        continue;
      }
      if (section === "?") { if (code === 2) section = val.trim(); continue; }
      if (section === "HEADER") {
        if (code === 9) { headVar = val.trim(); continue; }
        if (headVar === "$INSUNITS" && code === 70) out.header.insunits = num(val, 0) | 0;
        else if (headVar === "$DWGCODEPAGE" && code === 3) out.header.codepage = val.trim();
        else if (headVar === "$EXTMIN" || headVar === "$EXTMAX") {
          var key = headVar === "$EXTMIN" ? "extmin" : "extmax";
          if (!out.header[key]) out.header[key] = [0, 0];
          if (code === 10) out.header[key][0] = num(val, 0); else if (code === 20) out.header[key][1] = num(val, 0);
        }
        continue;
      }
      if (section === "TABLES") {
        if (tableName === "?" && code === 2) { tableName = val.trim(); continue; }
        if (layerRec) {
          if (code === 2) layerRec.name = val.trim();
          else if (code === 62) layerRec.color = num(val, 7) | 0;
          else if (code === 70) layerRec.flags = num(val, 0) | 0;
        }
        continue;
      }
      if (cur) {
        (cur.f[code] || (cur.f[code] = [])).push(val);
        if (cur.seq) cur.seq.push([code, val]);
      }
    }
    finish();
    closePoly();

    // ---- geometry, with blocks expanded ----
    var expanded = 0;
    function g1(f, c, d) { return f[c] ? num(f[c][0], d) : d; }
    function layerOf(e, inherited) {
      var L = e.f[8] ? String(e.f[8][0]).trim() : "0";
      return (L === "0" && inherited) ? inherited : L;
    }
    function hidden(L) { var l = out.layers[L]; return !!(l && (l.frozen || l.off)); }
    function put(L, kind, item) {
      if (!out.byLayer[L]) out.byLayer[L] = bucket();
      out.byLayer[L][kind].push(item);
      if (!hidden(L)) out[kind].push(item);
    }
    function polyOut(L, vs, closed, T, add) {
      if (!vs.length) return;
      var pts = [T(vs[0].x, vs[0].y)];
      var n = vs.length, last = closed ? n : n - 1;
      for (var i = 0; i < last; i++) {
        var a = vs[i], b = vs[(i + 1) % n];
        var seg = bulgePoints([a.x, a.y], [b.x, b.y], a.b);
        for (var k = 0; k < seg.length; k++) pts.push(T(seg[k][0], seg[k][1]));
      }
      add(L, "polys", pts);
    }
    function emit(e, T, inherited, depth, add) {
      var f = e.f, L = layerOf(e, inherited);
      if (e.kind === "LINE") {
        var a = T(g1(f, 10, 0), g1(f, 20, 0)), b = T(g1(f, 11, 0), g1(f, 21, 0));
        add(L, "lines", [a[0], a[1], b[0], b[1]]);
      } else if (e.kind === "CIRCLE") {
        var c = T(g1(f, 10, 0), g1(f, 20, 0));
        if (T.uniform) add(L, "circles", [c[0], c[1], g1(f, 40, 1) * T.scale]);
        else add(L, "polys", arcPoints(g1(f, 10, 0), g1(f, 20, 0), g1(f, 40, 1), 0, 360).map(function (p) { return T(p[0], p[1]); }));
      } else if (e.kind === "ARC") {
        var cx = g1(f, 10, 0), cy = g1(f, 20, 0), rr = g1(f, 40, 1), s0 = g1(f, 50, 0), s1 = g1(f, 51, 360);
        var cc = T(cx, cy);
        add(L, "arcs", [cc[0], cc[1], rr * T.scale, s0 + T.rot, s1 + T.rot]);
        add(L, "polys", arcPoints(cx, cy, rr, s0, s1).map(function (p) { return T(p[0], p[1]); }));
      } else if (e.kind === "ELLIPSE") {
        add(L, "polys", ellipsePoints(g1(f, 10, 0), g1(f, 20, 0), g1(f, 11, 1), g1(f, 21, 0), g1(f, 40, 1), g1(f, 41, 0), g1(f, 42, Math.PI * 2))
          .map(function (p) { return T(p[0], p[1]); }));
      } else if (e.kind === "POLYLINE") {
        var vs = (e.verts || []).filter(function (vf) { return vf[10]; })
          .map(function (vf) { return { x: num(vf[10][0], 0), y: num(vf[20] && vf[20][0], 0), b: num(vf[42] && vf[42][0], 0) }; });
        polyOut(L, vs, (g1(f, 70, 0) | 0) & 1, T, add);
      } else if (e.kind === "LWPOLYLINE") {
        // stream order: each 10 starts a vertex, its 20 and 42 follow it
        var lv = [];
        for (var si = 0; si < e.seq.length; si++) {
          var sc = e.seq[si][0], sv = e.seq[si][1];
          if (sc === 10) lv.push({ x: num(sv, 0), y: 0, b: 0 });
          else if (sc === 20 && lv.length) lv[lv.length - 1].y = num(sv, 0);
          else if (sc === 42 && lv.length) lv[lv.length - 1].b = num(sv, 0);
        }
        polyOut(L, lv, (g1(f, 70, 0) | 0) & 1, T, add);
      } else if (e.kind === "POINT") {
        add(L, "points", T(g1(f, 10, 0), g1(f, 20, 0)));
      } else if (e.kind === "TEXT" || e.kind === "MTEXT") {
        var s = e.kind === "MTEXT" ? mtextPlain((f[3] || []).join("") + (f[1] || [""])[0]) : decodeText((f[1] || [""])[0]);
        var tp = T(g1(f, 10, 0), g1(f, 20, 0));
        add(L, "texts", { x: tp[0], y: tp[1], h: g1(f, 40, 1) * T.scale, rot: g1(f, 50, 0) + T.rot, s: s, layer: L });
      } else if (e.kind === "SPLINE") {
        var fx = f[11] || [], fy = f[21] || [];
        var sx = fx.length >= 2 ? fx : (f[10] || []), sy = fx.length >= 2 ? fy : (f[20] || []);
        var sp = [];
        for (var k = 0; k < sx.length; k++) sp.push(T(num(sx[k], 0), num(sy[k], 0)));
        if (sp.length >= 2) add(L, "polys", sp);
      } else if (e.kind === "SOLID" || e.kind === "3DFACE" || e.kind === "TRACE") {
        // a SOLID's third and fourth corners are listed crossed (the AutoCAD bow-tie)
        var q = e.kind === "3DFACE" ? [[10, 20], [11, 21], [12, 22], [13, 23]] : [[10, 20], [11, 21], [13, 23], [12, 22]];
        var qp = q.filter(function (c2) { return f[c2[0]]; }).map(function (c2) { return T(g1(f, c2[0], 0), g1(f, c2[1], 0)); });
        if (qp.length >= 3) { qp.push(qp[0]); add(L, "polys", qp); }
      } else if (e.kind === "INSERT") {
        if (depth >= MAX_DEPTH) { out.warnings.push("blocks nested deeper than " + MAX_DEPTH + ": not expanded"); return; }
        var bname = (f[2] || [""])[0].trim(), blk = raw[bname];
        if (!blk) { out.warnings.push("INSERT of a missing block " + bname); return; }
        var ix = g1(f, 10, 0), iy = g1(f, 20, 0), sxx = g1(f, 41, 1), syy = g1(f, 42, sxx), rot = g1(f, 50, 0);
        var cols = Math.max(1, g1(f, 70, 1) | 0), rows = Math.max(1, g1(f, 71, 1) | 0), csp = g1(f, 44, 0), rsp = g1(f, 45, 0);
        if (cols * rows > MAX_ARRAY) { out.warnings.push("an array of " + cols * rows + " inserts: capped at " + MAX_ARRAY); cols = Math.min(cols, MAX_ARRAY); rows = Math.max(1, Math.floor(MAX_ARRAY / cols)); }
        var ra = rot * Math.PI / 180, cr = Math.cos(ra), sr = Math.sin(ra);
        for (var rI = 0; rI < rows; rI++) for (var cI = 0; cI < cols; cI++) {
          var inner = (function (ox, oy) {
            var fn = function (x, y) {
              var lx = (x - blk.base[0]) * sxx + ox, ly = (y - blk.base[1]) * syy + oy;
              return T(ix + lx * cr - ly * sr, iy + lx * sr + ly * cr);
            };
            fn.scale = T.scale * Math.sqrt(Math.abs(sxx * syy));
            fn.uniform = T.uniform && Math.abs(Math.abs(sxx) - Math.abs(syy)) < 1e-9;
            fn.rot = T.rot + rot;
            return fn;
          })(cI * csp, rI * rsp);
          for (var bi = 0; bi < blk.items.length; bi++) {
            if (++expanded > MAX_EXPANDED) { if (expanded === MAX_EXPANDED + 1) out.warnings.push("more than " + MAX_EXPANDED + " entities from blocks: the rest are not drawn"); return; }
            emit(blk.items[bi], inner, L, depth + 1, add);
          }
        }
      }
    }
    var ID = function (x, y) { return [x, y]; };
    ID.scale = 1; ID.uniform = true; ID.rot = 0;
    for (var ii = 0; ii < items.length; ii++) emit(items[ii], ID, null, 0, put);

    // each block's own geometry, in block coordinates, so a caller may draw one block alone
    for (var name in raw) {
      var own = bucket();
      var into = function (L, kind, item) { own[kind].push(item); };
      for (var bj = 0; bj < raw[name].items.length; bj++) emit(raw[name].items[bj], ID, null, 1, into);
      out.blocks[name] = { name: name, base: raw[name].base, lines: own.lines, circles: own.circles, polys: own.polys, arcs: own.arcs, texts: own.texts, points: own.points };
    }

    // the extents of what is drawn
    var mnx = Infinity, mny = Infinity, mxx = -Infinity, mxy = -Infinity;
    function see(x, y) { if (x < mnx) mnx = x; if (y < mny) mny = y; if (x > mxx) mxx = x; if (y > mxy) mxy = y; }
    out.lines.forEach(function (l) { see(l[0], l[1]); see(l[2], l[3]); });
    out.circles.forEach(function (c) { see(c[0] - c[2], c[1] - c[2]); see(c[0] + c[2], c[1] + c[2]); });
    out.polys.forEach(function (p) { p.forEach(function (q) { see(q[0], q[1]); }); });
    out.points.forEach(function (p) { see(p[0], p[1]); });
    out.texts.forEach(function (t) { see(t.x, t.y); see(t.x, t.y + t.h); });
    if (mnx <= mxx) out.extents = { min: [mnx, mny], max: [mxx, mxy] };
    return out;
  }

  /** The geometry on every layer whose name starts with `prefix` (one sheet of a block library). */
  function dxfLayers(geom, prefix) {
    var o = bucket();
    var by = (geom && geom.byLayer) || {};
    for (var L in by) {
      if (prefix && L.indexOf(prefix) !== 0) continue;
      for (var k in o) o[k] = o[k].concat(by[L][k] || []);
    }
    return o;
  }

  root.decodeDXF = decodeDXF;
  root.dxfLayers = dxfLayers;
})(typeof window !== "undefined" ? window : globalThis);
