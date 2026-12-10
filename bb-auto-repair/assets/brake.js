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
  /* straight prism: profile [[y,z]...] extruded along x from x1 to x2 */
  function prism(g, poly, x1, x2, faceCls, sideCls) {
    var back = poly.map(function (q) { return P(x1, q[0], q[1]); });
    var front = poly.map(function (q) { return P(x2, q[0], q[1]); });
    el('polygon', { points: pts(back), 'class': sideCls }, g);
    var sides = [];
    for (var i = 0; i < poly.length; i++) {
      var j = (i + 1) % poly.length;
      sides.push([(poly[i][1] + poly[j][1]) / 2, [back[i], back[j], front[j], front[i]]]);
    }
    sides.sort(function (m, n) { return m[0] - n[0]; });
    sides.forEach(function (s) { el('polygon', { points: pts(s[1]), 'class': sideCls }, g); });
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

  /* ---------------- groups ---------------- */
  var G = {};
  var names = ['axis', 'pins', 'housing', 'pistons', 'padIn', 'hubBack', 'rotor', 'hubFront', 'padOut', 'calFront', 'labels'];
  names.forEach(function (n) { G[n] = el('g', { 'class': 'part part-' + n }); });

  /* centre line of the wheel axis, drawn like a chain line on a print */
  el('line', { x1: 40, y1: OY, x2: 900, y2: OY, 'class': 'b-axis' }, G.axis);

  /* ---- caliper slide pins (bolt head, shank, rubber boot) ---- */
  [124, 56].forEach(function (a) {
    var c = polar(241, a);
    cyl(G.pins, -128, -116, 12, 'b-steel-side', 'b-steel', c[0], c[1]);
    cyl(G.pins, -116, -60, 7, 'b-steel-side', 'b-steel', c[0], c[1]);
    for (var x = -112; x < -94; x += 3) halfArc(G.pins, x, 7, 'b-thread', c[0], c[1]);
    cyl(G.pins, -66, -52, 10.5, 'b-rubber', 'b-rubber', c[0], c[1]);
    halfArc(G.pins, -62, 10.5, 'b-mach', c[0], c[1]);
    halfArc(G.pins, -57, 10.5, 'b-mach', c[0], c[1]);
  });

  /* ---- caliper housing (inboard half with the piston bores) ---- */
  var H = G.housing;
  prism(H, arcProfile(226, 256, 118, 130, 3), -96, -60, 'b-red', 'b-red-side'); // rear ear
  prism(H, arcProfile(140, 262, 62, 118, 8), -96, -46, 'b-red', 'b-red-side');  // body
  prism(H, arcProfile(226, 256, 50, 62, 3), -96, -60, 'b-red', 'b-red-side');   // front ear
  [100, 80].forEach(function (a) {
    var c = polar(178, a);
    ellipse(H, -46, 26, 'b-rubber', c[0], c[1]);   // dust boot
    halfArc(H, -46, 23.5, 'b-mach', c[0], c[1]);
  });
  // cast rib across the body face
  var rib = []; for (var ai = 64; ai <= 116; ai += 4) rib.push(P(-46, polar(150, ai)[0], polar(150, ai)[1]));
  el('polyline', { points: pts(rib), 'class': 'b-groove' }, H);
  // bleeder screw on top of the housing
  var bl = P(-78, 262, 0);
  el('rect', { x: r1(bl[0] - 9), y: r1(bl[1] - 10), width: 18, height: 10, 'class': 'b-steel-side' }, H);
  el('rect', { x: r1(bl[0] - 5), y: r1(bl[1] - 24), width: 10, height: 14, 'class': 'b-steel-side' }, H);
  el('ellipse', { cx: r1(bl[0]), cy: r1(bl[1] - 24), rx: 5, ry: 2.4, 'class': 'b-steel' }, H);
  el('ellipse', { cx: r1(bl[0]), cy: r1(bl[1] - 24), rx: 1.8, ry: 0.9, 'class': 'b-hole' }, H);
  // brake hose banjo fitting on the back of the housing
  var bj = polar(205, 100);
  cyl(H, -112, -96, 10, 'b-steel-side', 'b-steel', bj[0], bj[1]);

  /* ---- twin pistons ---- */
  [100, 80].forEach(function (a) {
    var c = polar(178, a);
    cyl(G.pistons, -74, -46, 21, 'b-steel-side', 'b-steel', c[0], c[1]);
    ellipse(G.pistons, -46, 15, 'b-hole', c[0], c[1]);          // hollow cup
    ellipse(G.pistons, -46, 18, 'b-mach', c[0], c[1]);
    halfArc(G.pistons, -66, 21, 'b-groove', c[0], c[1]);         // seal groove
  });

  /* ---- pads ---- */
  // backing plate with abutment tabs at both ends
  var backing = ra([[222, 60], [222, 72], [222, 84], [222, 96], [222, 108], [222, 120],
    [198, 120], [198, 114], [132, 114], [130, 102], [129, 90], [130, 78], [132, 66], [198, 66], [198, 60]]);
  var friction = arcProfile(136, 216, 68, 112, 6);

  // inboard pad: plate -46..-40, friction -40..-28 (friction face is visible from +x)
  prism(G.padIn, backing, -46, -40, 'b-plate', 'b-plate-side');
  prism(G.padIn, friction, -40, -28, 'b-pad', 'b-pad-side');
  line(G.padIn, P(-28, polar(140, 90)[0], 0), P(-28, polar(212, 90)[0], 0), 'b-slot'); // centre slot
  [[69, 75], [111, 105]].forEach(function (c) {  // end chamfers
    line(G.padIn, P(-28, polar(137, c[0])[0], polar(137, c[0])[1]), P(-28, polar(215, c[1])[0], polar(215, c[1])[1]), 'b-mach');
  });

  // outboard pad: friction 0..12 (faces the rotor), plate 12..18, shim 18..20
  prism(G.padOut, friction, 0, 12, 'b-pad', 'b-pad-side');
  prism(G.padOut, backing, 12, 18, 'b-plate', 'b-plate-side');
  prism(G.padOut, arcProfile(142, 212, 70, 110, 5), 18, 20, 'b-shim', 'b-shim');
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
  ellipse(R, 48, 46, 'b-mach');
  ellipse(R, 48, 40, 'b-hole');                       // centre bore
  var studAngles = [90, 162, 234, 306, 18];
  studAngles.forEach(function (a) { var c = polar(70, a); ellipse(R, 48, 8.5, 'b-hole', c[0], c[1]); });
  var sh = polar(70, 126); ellipse(R, 48, 4, 'b-hole', sh[0], sh[1]); // rotor retaining-screw hole

  /* ---- hub, outboard: pilot boss + five wheel studs ---- */
  var HF = G.hubFront;
  cyl(HF, 40, 62, 38, 'b-steel-side', 'b-steel');
  ellipse(HF, 62, 24, 'b-mach');
  ellipse(HF, 62, 9, 'b-hole');
  studAngles.slice().sort(function (m, n) { return polar(70, m)[1] - polar(70, n)[1]; }).forEach(function (a) {
    var c = polar(70, a);
    cyl(HF, 40, 54, 7.6, 'b-steel-side', 'b-steel', c[0], c[1]);   // knurled shoulder
    cyl(HF, 54, 104, 6.4, 'b-steel-side', 'b-steel', c[0], c[1]);  // threaded shank
    for (var x = 58; x <= 100; x += 3.5) halfArc(HF, x, 6.4, 'b-thread', c[0], c[1]);
    ellipse(HF, 104, 4.2, 'b-mach', c[0], c[1]);                   // chamfered tip
  });

  /* ---- caliper bridge + split outboard fingers (in front of the rotor) ---- */
  var CF = G.calFront;
  prism(CF, arcProfile(234, 262, 62, 118, 8), -50, 18, 'b-red', 'b-red-side');
  prism(CF, arcProfile(150, 262, 96, 116, 4), 18, 42, 'b-red', 'b-red-side');
  prism(CF, arcProfile(212, 262, 84, 96, 2), 18, 42, 'b-red', 'b-red-side');
  prism(CF, arcProfile(150, 262, 64, 84, 4), 18, 42, 'b-red', 'b-red-side');

  /* ---------------- motion ---------------- */
  // part offsets at full explosion (world units): [dx, dy]
  var OFF = {
    hub: [-340, 0], cal: [-110, 170], pistons: [-80, 170], pins: [-200, 170],
    padIn: [-50, 40], padOut: [50, 40], rotor: [0, 0]
  };
  var partOf = {
    pins: 'pins', housing: 'cal', pistons: 'pistons', padIn: 'padIn', hubBack: 'hub',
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

  var ORDER_ASSEMBLED = ['axis', 'pins', 'housing', 'pistons', 'padIn', 'hubBack', 'rotor', 'hubFront', 'padOut', 'calFront', 'labels'];
  var ORDER_EXPLODED = ['axis', 'hubBack', 'hubFront', 'pins', 'housing', 'pistons', 'padIn', 'rotor', 'padOut', 'calFront', 'labels'];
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
