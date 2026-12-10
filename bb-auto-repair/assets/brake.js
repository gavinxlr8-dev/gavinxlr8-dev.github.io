/* Exploded front disc brake, drawn in an oblique (cabinet-style) projection.
   World axes: x = wheel axis (positive = outboard, toward the viewer's right),
   y = up, z = toward the viewer. Screen: X = OX + x - K*z, Y = OY - y. */
(function () {
  'use strict';
  var svg = document.getElementById('brake');
  if (!svg) return;

  var NS = 'http://www.w3.org/2000/svg';
  var K = 0.48, OX = 600, OY = 520, DEG = Math.PI / 180;

  function r1(n) { return Math.round(n * 10) / 10; }
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function P(x, y, z) { return [OX + x - K * z, OY - y]; }
  function pts(list) { return list.map(function (p) { return r1(p[0]) + ',' + r1(p[1]); }).join(' '); }
  function polar(r, a) { return [r * Math.sin(a * DEG), r * Math.cos(a * DEG)]; } // [y, z]
  function ra(list) { return list.map(function (q) { return polar(q[0], q[1]); }); }
  function Q(x, r, a) { var c = polar(r, a); return P(x, c[0], c[1]); }
  function fmt(p) { return r1(p[0]) + ',' + r1(p[1]); }
  /* elliptical arc along the circle of radius r in the plane x, from angle a0 to a1 (< 180 deg) */
  function arcTo(x, r, a0, a1) {
    return ' A' + r1(K * r) + ',' + r1(r) + ' 0 0 ' + (a1 > a0 ? 1 : 0) + ' ' + fmt(Q(x, r, a1));
  }
  /* points along an arc, [y, z] pairs, from angle a to b */
  function arcPts(r, a, b, step) {
    var out = [], n = Math.max(1, Math.round(Math.abs(b - a) / step));
    for (var i = 0; i <= n; i++) out.push(polar(r, a + (b - a) * i / n));
    return out;
  }

  /* circle of radius r in the plane x, centred at (yc, zc) */
  function ellipse(g, x, r, cls, yc, zc) {
    var c = P(x, yc || 0, zc || 0);
    return el('ellipse', { cx: r1(c[0]), cy: r1(c[1]), rx: r1(K * r), ry: r1(r), 'class': cls }, g);
  }
  /* cylinder along x from x1 to x2 (x1 < x2); the +x cap faces the viewer */
  function cyl(g, x1, x2, r, sideCls, capCls, yc, zc) {
    var a = P(x1, yc || 0, zc || 0), b = P(x2, yc || 0, zc || 0), rx = r1(K * r);
    var d = 'M' + r1(a[0]) + ',' + r1(a[1] - r) +
      ' A' + rx + ',' + r + ' 0 0 0 ' + r1(a[0]) + ',' + r1(a[1] + r) +
      ' L' + r1(b[0]) + ',' + r1(b[1] + r) +
      ' A' + rx + ',' + r + ' 0 0 0 ' + r1(b[0]) + ',' + r1(b[1] - r) + ' Z';
    el('path', { d: d, 'class': sideCls }, g);
    return ellipse(g, x2, r, capCls, yc, zc);
  }
  /* visible (front) half of a circle: used for grooves and threads */
  function halfArc(g, x, r, cls, yc, zc) {
    var c = P(x, yc || 0, zc || 0);
    el('path', { d: 'M' + r1(c[0]) + ',' + r1(c[1] - r) + ' A' + r1(K * r) + ',' + r + ' 0 0 0 ' + r1(c[0]) + ',' + r1(c[1] + r), 'class': cls }, g);
  }
  /* straight prism: profile [[y,z]...] extruded along x from x1 to x2.
     Two passes: a heavy ink outline of every side piece, then the same pieces
     filled, so only the true silhouette keeps a line (no facet seams). */
  function prism(g, poly, x1, x2, faceCls, sideCls) {
    var back = poly.map(function (q) { return P(x1, q[0], q[1]); });
    var front = poly.map(function (q) { return P(x2, q[0], q[1]); });
    var shapes = [pts(back)];
    for (var i = 0; i < poly.length; i++) {
      var j = (i + 1) % poly.length;
      shapes.push(pts([back[i], back[j], front[j], front[i]]));
    }
    var fillCls = sideCls.replace(/^b-/, 'bf-');
    shapes.forEach(function (s) { el('polygon', { points: s, 'class': 'b-sil' }, g); });
    shapes.forEach(function (s) { el('polygon', { points: s, 'class': fillCls }, g); });
    return el('polygon', { points: pts(front), 'class': faceCls }, g);
  }
  /* annular sector profile: radii r1..r2, angles a1..a2 (deg, 90 = straight up) */
  function arcProfile(rIn, rOut, a1, a2, n) {
    var out = [], i;
    for (i = 0; i <= n; i++) out.push(polar(rOut, a1 + (a2 - a1) * i / n));
    for (i = n; i >= 0; i--) out.push(polar(rIn, a1 + (a2 - a1) * i / n));
    return out;
  }
  function line(g, p, q, cls) {
    return el('line', { x1: r1(p[0]), y1: r1(p[1]), x2: r1(q[0]), y2: r1(q[1]), 'class': cls }, g);
  }

  /* ---- swept castings (the caliper) ----
     A casting is a closed counter-clockwise profile [[x, r]...] in the axial
     plane, swept around the wheel axis from angle a1 to a2. Every profile edge
     becomes one smooth surface (plane, cylinder or cone) drawn with true
     elliptical arcs, so there are no facets. Fills carry no ink; ink is drawn
     only on real edges. xlo..xhi limits which slice is drawn, so one casting can
     be split across two layers (behind / in front of the rotor) without a seam. */
  // angles where a surface with outward normal (nx along the axis, nr radial) faces the viewer
  function visRange(nx, nr, a1, a2) {
    if (Math.abs(nr) < 1e-9) return K * nx > 0 ? [a1, a2] : null;
    var c = -K * nx / nr, lim;
    if (nr > 0) {
      if (c <= -1) return [a1, a2];
      if (c >= 1) return null;
      lim = Math.min(a2, Math.acos(c) / DEG);
      return lim > a1 ? [a1, lim] : null;
    }
    if (c >= 1) return [a1, a2];
    if (c <= -1) return null;
    lim = Math.max(a1, Math.acos(c) / DEG);
    return a2 > lim ? [lim, a2] : null;
  }
  function clipX(poly, lim, keepAbove) {
    var out = [];
    for (var i = 0; i < poly.length; i++) {
      var p = poly[i], q = poly[(i + 1) % poly.length];
      var pin = keepAbove ? p[0] >= lim : p[0] <= lim;
      var qin = keepAbove ? q[0] >= lim : q[0] <= lim;
      if (pin) out.push(p);
      if (pin !== qin) out.push([lim, p[1] + (q[1] - p[1]) * (lim - p[0]) / (q[0] - p[0])]);
    }
    return out;
  }
  function sweep(g, prof, a1, a2, xlo, xhi, tone) {
    var n = prof.length, items = [], i;
    for (i = 0; i < n; i++) {
      var p = prof[i], q = prof[(i + 1) % n], dx = q[0] - p[0], dr = q[1] - p[1];
      var vr = visRange(dr, -dx, a1, a2);
      if (!vr || vr[1] - vr[0] < 0.2) continue;
      var A = p, B = q, cutA = false, cutB = false;
      if (dx === 0) {
        if (p[0] < xlo || p[0] > xhi) continue;
      } else {
        var t0 = (xlo - p[0]) / dx, t1 = (xhi - p[0]) / dx;
        var tl = Math.max(0, Math.min(t0, t1)), th = Math.min(1, Math.max(t0, t1));
        if (th - tl < 1e-6) continue;
        if (tl > 0) { A = [p[0] + dx * tl, p[1] + dr * tl]; cutA = true; }
        if (th < 1) { B = [p[0] + dx * th, p[1] + dr * th]; cutB = true; }
      }
      items.push({
        A: A, B: B, s: vr[0], e: vr[1], cutA: cutA, cutB: cutB,
        cls: dr === 0 ? tone.side : (dx === 0 ? tone.face : tone.mid),
        depth: K * (A[0] + B[0]) / 2 + (A[1] + B[1]) / 2 * Math.cos((vr[0] + vr[1]) / 2 * DEG)
      });
    }
    items.sort(function (m, k) { return m.depth - k.depth; });   // far surfaces first
    items.forEach(function (it) {
      var A = it.A, B = it.B, s = it.s, e = it.e;
      el('path', {
        d: 'M' + fmt(Q(A[0], A[1], s)) + arcTo(A[0], A[1], s, e) +
          ' L' + fmt(Q(B[0], B[1], e)) + arcTo(B[0], B[1], e, s) + ' Z',
        'class': it.cls
      }, g);
      var d = 'M' + fmt(Q(A[0], A[1], e)) + ' L' + fmt(Q(B[0], B[1], e)) +
        ' M' + fmt(Q(B[0], B[1], s)) + ' L' + fmt(Q(A[0], A[1], s));
      if (!it.cutA) d += ' M' + fmt(Q(A[0], A[1], s)) + arcTo(A[0], A[1], s, e);
      if (!it.cutB) d += ' M' + fmt(Q(B[0], B[1], e)) + arcTo(B[0], B[1], e, s);
      el('path', { d: d, 'class': 'b-edge' }, g);
    });
    // the end facing the viewer (angle a1) shows the whole profile
    var cap = clipX(clipX(prof, xlo, true), xhi, false);
    if (cap.length < 3) return;
    var cp = cap.map(function (v) { return Q(v[0], v[1], a1); });
    el('polygon', { points: pts(cp), 'class': tone.cap }, g);
    var ed = '';
    for (i = 0; i < cap.length; i++) {
      var u = cap[i], w = cap[(i + 1) % cap.length];
      var onCut = (Math.abs(u[0] - xlo) < 1e-6 && Math.abs(w[0] - xlo) < 1e-6) ||
        (Math.abs(u[0] - xhi) < 1e-6 && Math.abs(w[0] - xhi) < 1e-6);
      if (!onCut) ed += ' M' + fmt(cp[i]) + ' L' + fmt(cp[(i + 1) % cap.length]);
    }
    if (ed) el('path', { d: ed, 'class': 'b-edge' }, g);
  }
  var RED = { face: 'bf-red', mid: 'bf-red-mid', side: 'bf-red-side', cap: 'bf-red-mid' };

  /* ---------------- groups ---------------- */
  var G = {};
  var names = ['axis', 'pins', 'housing', 'pinsFront', 'pistons', 'bracket', 'padIn', 'hubBack', 'rotor', 'hubFront', 'padOut', 'calFront', 'labels'];
  names.forEach(function (n) { G[n] = el('g', { 'class': 'part part-' + n }); });

  /* centre line of the wheel axis, drawn like a chain line on a print */
  el('line', { x1: 40, y1: OY, x2: 900, y2: OY, 'class': 'b-axis' }, G.axis);

  /* ---- caliper slide pins: bolt head on the caliper ear, shank through the
     ear into the bracket, rubber boot bridging the gap between the two ---- */
  var PIN_A = [56, 124], PIN_R = 241;
  function pinBack(a) {
    var c = polar(PIN_R, a);
    cyl(G.pins, -128, -116, 12, 'b-steel-side', 'b-steel', c[0], c[1]);   // bolt head
    cyl(G.pins, -116, -40, 7, 'b-steel-side', 'b-steel', c[0], c[1]);     // shank
    for (var x = -112; x < -94; x += 3) halfArc(G.pins, x, 7, 'b-thread', c[0], c[1]);
  }
  function pinBoot(g, a) {
    var c = polar(PIN_R, a);
    cyl(g, -82, -58, 10.5, 'b-rubber', 'b-rubber', c[0], c[1]);
    [-76, -70, -64].forEach(function (x) { halfArc(g, x, 10.5, 'b-mach', c[0], c[1]); });
  }
  pinBack(PIN_A[1]); pinBoot(G.pins, PIN_A[1]);   // far pin sits wholly behind the caliper
  pinBack(PIN_A[0]); pinBoot(G.pinsFront, PIN_A[0]);

  /* ---- caliper: one single-piston floating casting ----
     C-shaped section: inboard leg (piston bore, boss bulge on the back),
     bridge over the rotor rim, outboard leg pressing the outer pad. */
  var CAL_A1 = 62, CAL_A2 = 118;
  var CAL = [[-110, 140], [-102, 132], [-46, 132], [-46, 236], [20, 236], [20, 132], [34, 132], [42, 140],
    [42, 254], [34, 262], [-94, 262], [-102, 254], [-102, 224], [-110, 216]];
  var EAR = [[-113, 226], [-85, 226], [-82, 229], [-82, 253], [-85, 256], [-113, 256], [-116, 253], [-116, 229]];
  var H = G.housing;
  // inboard slice (behind the rotor), overlapping the front slice by 8 so the join is hidden
  sweep(H, EAR, 118, 130, -1e9, 1e9, RED);                 // far guide-pin ear
  sweep(H, CAL, CAL_A1, CAL_A2, -1e9, -20, RED);
  sweep(H, EAR, 50, CAL_A1, -1e9, 1e9, RED);               // near guide-pin ear
  var pc = polar(178, 90);                                 // piston bore centre
  ellipse(H, -46, 38, 'b-rubber', pc[0], pc[1]);           // piston dust boot
  halfArc(H, -46, 35, 'b-mach', pc[0], pc[1]);
  // bleeder screw standing on top of the casting
  var bl = P(-88, 262, 0);
  el('rect', { x: r1(bl[0] - 8), y: r1(bl[1] - 9), width: 16, height: 10, 'class': 'b-steel-side' }, H);
  line(H, [bl[0] - 3, bl[1] - 9], [bl[0] - 3, bl[1]], 'b-thread');
  line(H, [bl[0] + 3, bl[1] - 9], [bl[0] + 3, bl[1]], 'b-thread');
  el('rect', { x: r1(bl[0] - 3.5), y: r1(bl[1] - 21), width: 7, height: 12, rx: 1.5, 'class': 'b-steel' }, H);

  /* ---- single piston ---- */
  cyl(G.pistons, -74, -46, 34, 'b-steel-side', 'b-steel', pc[0], pc[1]);
  ellipse(G.pistons, -46, 29, 'b-mach', pc[0], pc[1]);
  ellipse(G.pistons, -46, 25, 'b-hole', pc[0], pc[1]);         // hollow cup
  halfArc(G.pistons, -66, 34, 'b-groove', pc[0], pc[1]);        // seal groove

  /* ---- caliper bracket: bolted to the knuckle behind the pads, two arms
     whose ears take the slide pins, tie bar under the pads ---- */
  var BR = G.bracket;
  var bracket = [].concat(arcPts(256, 46, 60, 2), arcPts(128, 60, 120, 3), arcPts(256, 120, 134, 2), arcPts(108, 134, 46, 3));
  prism(BR, bracket, -58, -34, 'b-plate', 'b-plate-side');
  [53, 127].forEach(function (a) {                          // mounting bolt ends
    var c = polar(146, a);
    ellipse(BR, -34, 8, 'b-steel', c[0], c[1]);
    ellipse(BR, -34, 3.5, 'b-mach', c[0], c[1]);
  });

  /* ---- pads ---- */
  // backing plate: smooth arc top, abutment tabs tucked inside the caliper span
  var backing = [].concat(arcPts(222, 63, 117, 2), ra([[204, 117], [204, 113], [142, 113]]),
    arcPts(134, 110, 70, 4), ra([[142, 67], [204, 67], [204, 63]]));
  var friction = arcProfile(140, 216, 68, 112, 22);

  // inboard pad: plate -46..-40, friction -40..-28 (friction face is visible from +x)
  prism(G.padIn, backing, -46, -40, 'b-plate', 'b-plate-side');
  prism(G.padIn, friction, -40, -28, 'b-pad', 'b-pad-side');
  line(G.padIn, P(-28, polar(144, 90)[0], 0), P(-28, polar(212, 90)[0], 0), 'b-slot'); // centre slot
  [[69, 75], [111, 105]].forEach(function (c) {  // end chamfers
    line(G.padIn, P(-28, polar(141, c[0])[0], polar(141, c[0])[1]), P(-28, polar(215, c[1])[0], polar(215, c[1])[1]), 'b-mach');
  });

  // outboard pad: friction 0..12 (faces the rotor), plate 12..18, shim 18..20
  prism(G.padOut, friction, 0, 12, 'b-pad', 'b-pad-side');
  prism(G.padOut, backing, 12, 18, 'b-plate', 'b-plate-side');
  prism(G.padOut, arcProfile(146, 212, 70, 110, 20), 18, 20, 'b-shim', 'b-shim');
  // wear indicator: spring-steel tab whose tip stops just short of the rotor face
  prism(G.padOut, ra([[134, 67], [134, 72], [124, 72], [124, 67]]), 3, 18, 'b-steel', 'b-steel-side');

  /* ---- hub, inboard of the rotor: bearing barrel, ABS tone ring, flange ---- */
  var HB = G.hubBack;
  cyl(HB, -130, -24, 58, 'b-steel-side', 'b-steel');
  halfArc(HB, -104, 58, 'b-groove');
  halfArc(HB, -98, 58, 'b-mach');
  halfArc(HB, -70, 58, 'b-groove');
  cyl(HB, -24, -4, 66, 'b-steel-side', 'b-steel');
  for (var ta = -84; ta <= 84; ta += 6) {
    var tp = polar(66, ta);
    line(HB, P(-24, tp[0], tp[1]), P(-4, tp[0], tp[1]), 'b-mach');
  }
  ellipse(HB, -4, 60, 'b-mach');
  cyl(HB, -4, 26, 58, 'b-steel-side', 'b-steel');
  cyl(HB, 26, 40, 100, 'b-steel-side', 'b-steel');
  ellipse(HB, 40, 86, 'b-mach');
  // the lengths of pilot boss and studs that sit inside the rotor hat (x 40..48)
  cyl(HB, 40, 48, 38, 'b-steel-side', 'b-steel');
  var studAngles = [90, 162, 234, 306, 18];
  function byDepth(m, n) { return polar(70, m)[1] - polar(70, n)[1]; }
  studAngles.slice().sort(byDepth).forEach(function (a) {
    var c = polar(70, a);
    cyl(HB, 40, 48, 7.6, 'b-steel-side', 'b-steel', c[0], c[1]);
  });

  /* ---- rotor: vented friction ring -28..0, hat 0..48 ---- */
  var R = G.rotor;
  cyl(R, -28, 0, 230, 'b-iron-side', 'b-iron');
  // cooling-vane passage between the two friction plates (x -19..-9)
  var g1 = P(-19, 230, 0), g2 = P(-19, -230, 0), g3 = P(-9, -230, 0), g4 = P(-9, 230, 0);
  el('path', {
    d: 'M' + r1(g1[0]) + ',' + r1(g1[1]) + ' A' + r1(K * 230) + ',230 0 0 0 ' + r1(g2[0]) + ',' + r1(g2[1]) +
      ' L' + r1(g3[0]) + ',' + r1(g3[1]) + ' A' + r1(K * 230) + ',230 0 0 1 ' + r1(g4[0]) + ',' + r1(g4[1]) + ' Z',
    'class': 'b-gap'
  }, R);
  // 36 vanes, every 10 degrees; only the front half is visible
  for (var va = -85; va <= 85; va += 10) {
    var v1 = polar(230, va - 1.1), v2 = polar(230, va + 1.1);
    el('polygon', { points: pts([P(-19, v1[0], v1[1]), P(-9, v1[0], v1[1]), P(-9, v2[0], v2[1]), P(-19, v2[0], v2[1])]), 'class': 'b-iron-side' }, R);
  }
  // machined friction face: turning marks + heat-dam groove
  for (var mr = 140; mr <= 222; mr += 12) ellipse(R, 0, mr, 'b-mach');
  ellipse(R, 0, 121, 'b-groove');
  // hat
  cyl(R, 0, 48, 112, 'b-iron-side', 'b-iron');
  ellipse(R, 48, 100, 'b-mach');
  ellipse(R, 48, 40, 'b-hole');                       // centre bore (pilot boss fits it)
  studAngles.forEach(function (a) { var c = polar(70, a); ellipse(R, 48, 8.5, 'b-hole', c[0], c[1]); });
  var sh = polar(70, 126); ellipse(R, 48, 4, 'b-hole', sh[0], sh[1]); // rotor retaining-screw hole

  /* ---- hub, outboard: pilot boss + five wheel studs, all starting at the hat face ---- */
  var HF = G.hubFront;
  cyl(HF, 48, 62, 38, 'b-steel-side', 'b-steel');
  ellipse(HF, 62, 24, 'b-mach');
  ellipse(HF, 62, 9, 'b-hole');
  studAngles.slice().sort(byDepth).forEach(function (a) {
    var c = polar(70, a);
    cyl(HF, 48, 54, 7.6, 'b-steel-side', 'b-steel', c[0], c[1]);   // knurled shoulder
    cyl(HF, 54, 104, 6.4, 'b-steel-side', 'b-steel', c[0], c[1]);  // threaded shank
    for (var x = 58; x <= 100; x += 3.5) halfArc(HF, x, 6.4, 'b-thread', c[0], c[1]);
    ellipse(HF, 104, 4.2, 'b-mach', c[0], c[1]);                   // chamfered tip
  });

  /* ---- caliper, outboard slice: bridge over the rim + outboard leg ---- */
  var CF = G.calFront;
  sweep(CF, CAL, CAL_A1, CAL_A2, -28, 1e9, RED);
  el('path', { d: 'M' + fmt(Q(42, 247, 65)) + arcTo(42, 247, 65, 115), 'class': 'b-mach' }, CF); // cast fillet line

  /* ---------------- motion ---------------- */
  // part offsets at full explosion (world units): [dx, dy]
  var OFF = {
    hub: [-340, 0], cal: [-110, 170], pistons: [-80, 170], pins: [-200, 170],
    padIn: [-50, 40], padOut: [50, 40], rotor: [0, 0], bracket: [0, 0]
  };
  var partOf = {
    pins: 'pins', pinsFront: 'pins', housing: 'cal', pistons: 'pistons', bracket: 'bracket', padIn: 'padIn', hubBack: 'hub',
    rotor: 'rotor', hubFront: 'hub', padOut: 'padOut', calFront: 'cal'
  };

  // trace lines (dashed) from each moving part back to where it lives
  var traces = [
    { part: 'cal', pt: [-10, 262, 0] },
    { part: 'padIn', pt: [-37, 222, 0] },
    { part: 'padOut', pt: [15, 222, 0] }
  ].map(function (t) { t.el = el('line', { 'class': 'b-trace' }, G.labels); return t; });

  var callouts = [
    { t: 'Slide pins', part: 'pins', pt: [-128].concat(polar(241, 56)), off: [-20, -64], end: true },
    { t: 'Pistons', part: 'pistons', pt: [-46].concat(polar(178, 80)), off: [150, -44] },
    { t: 'Caliper', part: 'cal', pt: [30, 262, 0], off: [110, -52] },
    { t: 'Pads + backing plates', part: 'padOut', pt: [18, 222, 0], off: [40, -40] },
    { t: 'Wear indicator', part: 'padOut', pt: [10].concat(polar(129, 70)), off: [100, 22] },
    { t: 'Wheel studs', part: 'hub', pt: [104, 70, 0], off: [-30, -80], end: true },
    { t: 'Hub + bearing', part: 'hub', pt: [-110, -58, 0], off: [-10, 150] },
    { t: 'Cooling vanes', part: 'rotor', pt: [-14].concat(polar(230, -30)), off: [-60, 74], end: true },
    { t: 'Vented rotor', part: 'rotor', pt: [0, 0, -230], off: [40, 62] },
    { t: 'Rotor hat', part: 'rotor', pt: [48, -80, 0], off: [70, 110] }
  ].map(function (c) {
    c.g = el('g', {}, G.labels);
    c.line = el('polyline', { 'class': 'b-lead' }, c.g);
    c.dot = el('circle', { r: 3, 'class': 'b-dot' }, c.g);
    c.text = el('text', { 'class': 'b-label', 'text-anchor': c.end ? 'end' : 'start' }, c.g);
    c.text.textContent = c.t;
    return c;
  });

  var ORDER_ASSEMBLED = ['axis', 'pins', 'housing', 'pinsFront', 'pistons', 'bracket', 'padIn', 'hubBack', 'rotor', 'hubFront', 'padOut', 'calFront', 'labels'];
  var ORDER_EXPLODED = ['axis', 'hubBack', 'hubFront', 'pins', 'housing', 'pinsFront', 'pistons', 'bracket', 'padIn', 'rotor', 'padOut', 'calFront', 'labels'];
  var currentOrder = null;
  function setOrder(list) {
    if (currentOrder === list) return;
    currentOrder = list;
    list.forEach(function (n) { svg.appendChild(G[n]); });
  }

  function smooth(t) { return t * t * (3 - 2 * t); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var hero = document.querySelector('.hero');
  function render(p) {
    var e = smooth(clamp(p, 0, 1));
    for (var n in partOf) {
      var o = OFF[partOf[n]];
      G[n].setAttribute('transform', 'translate(' + r1(o[0] * e) + ',' + r1(-o[1] * e) + ')');
    }
    // studs clear the rotor hat face once their tips pass x = 48
    setOrder(e > 0.165 ? ORDER_EXPLODED : ORDER_ASSEMBLED);

    var op = clamp((e - 0.55) / 0.3, 0, 1);
    G.labels.setAttribute('opacity', r1(op * 100) / 100);
    if (op > 0) {
      callouts.forEach(function (c) {
        var o = OFF[c.part];
        var a = P(c.pt[0] + o[0] * e, c.pt[1] + o[1] * e, c.pt[2]);
        var b = [a[0] + c.off[0], a[1] + c.off[1]];
        var tail = [b[0] + (c.end ? -10 : 10), b[1]];
        c.line.setAttribute('points', pts([a, b, tail]));
        c.dot.setAttribute('cx', r1(a[0])); c.dot.setAttribute('cy', r1(a[1]));
        c.text.setAttribute('x', r1(tail[0] + (c.end ? -6 : 6)));
        c.text.setAttribute('y', r1(tail[1] + 5));
      });
      traces.forEach(function (t) {
        var o = OFF[t.part];
        var a = P(t.pt[0], t.pt[1], t.pt[2]);
        var b = P(t.pt[0] + o[0] * e, t.pt[1] + o[1] * e, t.pt[2]);
        t.el.setAttribute('x1', r1(a[0])); t.el.setAttribute('y1', r1(a[1]));
        t.el.setAttribute('x2', r1(b[0])); t.el.setAttribute('y2', r1(b[1]));
      });
    }
    if (hero) hero.style.setProperty('--p', r1(e * 100) / 100);
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !hero) { render(0.9); return; }

  function scrollP() {
    var r = hero.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    if (span <= 0) return 0;
    return clamp((-r.top / span) * 1.15, 0, 1);
  }

  var INTRO = 1900, DELAY = 350, t0 = null, cur = 1, running = false;
  function introValue(now) {
    if (t0 === null) return 1;
    var k = clamp((now - t0 - DELAY) / INTRO, 0, 1);
    return 1 - (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  }
  function tick(now) {
    if (t0 === null) t0 = now;
    var introOn = now - t0 < DELAY + INTRO;
    var target = Math.max(introValue(now), scrollP());
    cur = introOn ? target : cur + (target - cur) * 0.16;
    if (Math.abs(target - cur) < 0.0008) cur = target;
    render(cur);
    if (introOn || cur !== target) requestAnimationFrame(tick);
    else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }

  render(1);
  kick();
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
})();
