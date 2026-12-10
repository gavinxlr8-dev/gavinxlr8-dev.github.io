/* WenMac hero: a MacPherson front strut corner, exploded along the strut axis.
   Drawn in an oblique projection, same print style as the B&B brake.
   World axes: x = outboard (toward the wheel), y = up (the strut axis),
   z = toward the front of the car, which is also toward the viewer.
   Screen: X = x - A*z, Y = -y + B*z, so the receding axis climbs up and to the right
   and the corner is seen from slightly above. Visible faces are +x, +y and +z. */
(function () {
  'use strict';
  var svg = document.getElementById('strut');
  if (!svg) return;

  var NS = 'http://www.w3.org/2000/svg';
  var A = 0.42, B = 0.26, TAU = Math.PI * 2, DEG = Math.PI / 180;
  var V = [A, B, 1];                 // direction toward the viewer
  var AX = { x: 0, y: 1, z: 2 };

  function r1(n) { return Math.round(n * 10) / 10; }
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function P(p) { return [p[0] - A * p[2], -p[1] + B * p[2]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function pts(list) { return list.map(function (q) { return r1(q[0]) + ',' + r1(q[1]); }).join(' '); }
  function xy(list, z) { return list.map(function (q) { return [q[0], q[1], z]; }); }
  function xz(list, y) { return list.map(function (q) { return [q[0], y, q[1]]; }); }

  /* circle of radius r in the plane normal to `axis`, centred at c */
  function ring(axis, c, r, n) {
    n = n || 56;
    var out = [];
    for (var i = 0; i < n; i++) {
      var t = TAU * i / n, u = r * Math.cos(t), v = r * Math.sin(t);
      if (axis === 'y') out.push([c[0] + u, c[1], c[2] + v]);
      else if (axis === 'x') out.push([c[0], c[1] + u, c[2] + v]);
      else out.push([c[0] + u, c[1] + v, c[2]]);
    }
    return out;
  }
  function at(axis, c, h) { var p = c.slice(); p[AX[axis]] = h; return p; }

  function hull(list) {
    var p = list.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [], i;
    for (i = 0; i < p.length; i++) {
      while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p[i]) <= 0) lo.pop();
      lo.push(p[i]);
    }
    for (i = p.length - 1; i >= 0; i--) {
      while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p[i]) <= 0) up.pop();
      up.push(p[i]);
    }
    up.pop(); lo.pop();
    return lo.concat(up);
  }

  function disc(g, axis, c, r, cls) {
    return el('polygon', { points: pts(ring(axis, c, r).map(P)), 'class': cls }, g);
  }
  /* cylinder (or frustum, radius ra -> rb) along `axis` from h1 to h2; the +axis cap faces the viewer */
  function cyl(g, axis, c, h1, h2, ra, rb, sideCls, capCls) {
    var a = ring(axis, at(axis, c, h1), ra).map(P);
    var b = ring(axis, at(axis, c, h2), rb).map(P);
    el('polygon', { points: pts(hull(a.concat(b))), 'class': sideCls }, g);
    if (capCls) el('polygon', { points: pts(b), 'class': capCls }, g);
  }
  /* the visible half of a circle: grooves, threads, weld beads */
  function arc(g, axis, c, r, cls) {
    var rg = ring(axis, c, r, 72), n = rg.length, vis = [], i, start = -1;
    for (i = 0; i < n; i++) vis.push(dot([rg[i][0] - c[0], rg[i][1] - c[1], rg[i][2] - c[2]], V) >= 0);
    for (i = 0; i < n; i++) if (vis[i] && !vis[(i + n - 1) % n]) { start = i; break; }
    if (start < 0) return;
    var line = [];
    for (i = 0; i < n && vis[(start + i) % n]; i++) line.push(P(rg[(start + i) % n]));
    el('polyline', { points: pts(line), 'class': cls }, g);
  }
  /* flat profile (world points in one plane) extruded by vector ext */
  function prism(g, poly, ext, faceCls, sideCls) {
    var front = poly.map(function (p) { return add(p, ext); });
    var sides = [], n = poly.length;
    for (var i = 0; i < n; i++) {
      var j = (i + 1) % n, q = [poly[i], poly[j], front[j], front[i]], m = [0, 0, 0];
      q.forEach(function (p) { m = add(m, p); });
      sides.push([dot(m, V), q]);
    }
    sides.sort(function (a, b) { return a[0] - b[0]; });
    var near = dot(ext, V) > 0 ? front : poly, far = near === front ? poly : front;
    el('polygon', { points: pts(far.map(P)), 'class': sideCls }, g);
    sides.forEach(function (s) { el('polygon', { points: pts(s[1].map(P)), 'class': sideCls }, g); });
    return el('polygon', { points: pts(near.map(P)), 'class': faceCls }, g);
  }
  function byDepth(a, b) { return dot(a, V) - dot(b, V); }

  /* ---------------- groups, back to front ---------------- */
  var root = el('g', {}, svg);
  var G = {};
  ['axis', 'arm', 'knuckle', 'bodyBack', 'bodyLow', 'bodySeat', 'springBack', 'bodyHigh',
    'boot', 'bump', 'springFront', 'seat', 'mount', 'labels'].forEach(function (n) {
    G[n] = el('g', { 'class': 's-' + n }, root);
  });
  G.labels.setAttribute('aria-hidden', 'true');

  /* strut axis, drawn as a chain line */
  var ax1 = P([0, -440, 0]), ax2 = P([0, 720, 0]);
  el('line', { x1: ax1[0], y1: ax1[1], x2: ax2[0], y2: ax2[1], 'class': 's-axis' }, G.axis);

  /* ---- lower control arm, bushings and lower ball joint ---- */
  var AR = G.arm;
  function bushing(z1, z2) {
    var c = [-250, -255, 0];
    cyl(AR, 'z', c, z1, z2, 20, 20, 's-steel-side', 's-steel');
    disc(AR, 'z', [-250, -255, z2], 15, 's-rubber');
    disc(AR, 'z', [-250, -255, z2], 7, 's-steel');
    disc(AR, 'z', [-250, -255, z2], 3.5, 's-hole');
  }
  bushing(-134, -92);                                   // rear pivot bushing
  prism(AR, xz([[40, -16], [40, 16], [-6, 42], [-236, 108], [-262, 104], [-262, 78], [-90, 18],
    [-90, -18], [-262, -82], [-262, -108], [-236, -112], [-6, -42]], -262), [0, 14, 0], 's-plate', 's-plate-side');
  bushing(70, 112);                                     // front pivot bushing
  var BJ = [20, 0, 0];
  cyl(AR, 'y', BJ, -268, -240, 23, 23, 's-steel-side', 's-steel');   // pressed-in housing
  arc(AR, 'y', [20, -244, 0], 23, 's-groove');                        // crimped rim
  cyl(AR, 'y', BJ, -240, -216, 21, 11, 's-rubber', 's-rubber-cap');   // grease boot
  cyl(AR, 'y', BJ, -216, -196, 11, 8, 's-steel-side', 's-steel');     // tapered stud
  cyl(AR, 'y', BJ, -196, -180, 7, 7, 's-steel-side', 's-steel');      // threaded end
  for (var ty = -193; ty < -181; ty += 3) arc(AR, 'y', [20, ty, 0], 7, 's-thread');

  /* ---- steering knuckle with hub ---- */
  var KN = G.knuckle;
  // steering arm, reaching rearward (-z) to the tie-rod end
  prism(KN, xz([[-18, -12], [18, -12], [12, -106], [0, -118], [-12, -106]], -150), [0, 14, 0], 's-iron', 's-iron-side');
  disc(KN, 'y', [0, -136, -106], 7, 's-hole');
  // upright: clamp arm at the top, ball-joint eye at the bottom
  prism(KN, xy([[-22, 86], [22, 86], [22, 10], [30, -20], [32, -120], [38, -160], [36, -190],
    [4, -190], [-6, -160], [-26, -120], [-28, -20], [-22, 10]], -18), [0, 0, 36], 's-iron', 's-iron-side');
  [30, 68].forEach(function (y) { disc(KN, 'z', [0, y, 18], 11, 's-mach'); disc(KN, 'z', [0, y, 18], 7, 's-hole'); });
  // wheel-bearing boss
  cyl(KN, 'x', [0, -60, 0], -34, 36, 54, 54, 's-iron-side', 's-iron');
  disc(KN, 'x', [36, -60, 0], 46, 's-mach');
  // hub: bearing seal, flange, pilot
  cyl(KN, 'x', [0, -60, 0], 36, 50, 40, 40, 's-steel-side', 's-steel');
  cyl(KN, 'x', [0, -60, 0], 50, 60, 72, 72, 's-steel-side', 's-steel');
  disc(KN, 'x', [60, -60, 0], 62, 's-mach');
  cyl(KN, 'x', [0, -60, 0], 60, 76, 28, 28, 's-steel-side', 's-steel');
  disc(KN, 'x', [76, -60, 0], 13, 's-hole');
  [0, 1, 2, 3, 4].map(function (k) {
    var t = (90 + 72 * k) * DEG;
    return [60, -60 + 50 * Math.cos(t), 50 * Math.sin(t)];
  }).sort(byDepth).forEach(function (s) {
    cyl(KN, 'x', s, 60, 106, 5.5, 5.5, 's-steel-side', 's-steel');
    for (var x = 66; x <= 102; x += 4) arc(KN, 'x', [x, s[1], s[2]], 5.5, 's-thread');
    disc(KN, 'x', [106, s[1], s[2]], 3.4, 's-mach');
  });

  /* ---- strut body: clevis bracket, tube, lower spring seat, rod ---- */
  var EAR = [[-34, 10], [34, 10], [38, 22], [38, 100], [-38, 100], [-38, 22]];
  prism(G.bodyBack, xy(EAR, -28), [0, 0, 8], 's-steel', 's-steel-side');
  prism(G.bodyBack, [[-38, 10, -20], [-38, 100, -20], [-38, 100, 20], [-38, 10, 20]], [8, 0, 0], 's-steel', 's-steel-side');

  var BL = G.bodyLow;
  cyl(BL, 'y', [0, 0, 0], 90, 200, 30, 30, 's-steel-side', null);
  arc(BL, 'y', [0, 104, 0], 30, 's-groove');                          // weld bead
  prism(BL, xy([[-30, 128], [-54, 132], [-54, 150], [-30, 154]], -4), [0, 0, 8], 's-steel', 's-steel-side'); // hose bracket
  disc(BL, 'z', [-46, 141, 4], 3.5, 's-hole');
  prism(BL, xy(EAR, 20), [0, 0, 8], 's-steel', 's-steel-side');
  [30, 68].forEach(function (y) { disc(BL, 'z', [0, y, 28], 11, 's-mach'); disc(BL, 'z', [0, y, 28], 7, 's-hole'); });

  cyl(G.bodySeat, 'y', [0, 0, 0], 200, 206, 84, 84, 's-steel-side', 's-steel');
  disc(G.bodySeat, 'y', [0, 206, 0], 40, 's-mach');

  var BH = G.bodyHigh;
  cyl(BH, 'y', [0, 0, 0], 206, 260, 30, 30, 's-steel-side', 's-steel');
  disc(BH, 'y', [0, 260, 0], 17, 's-mach');                           // rod seal
  cyl(BH, 'y', [0, 0, 0], 260, 404, 10, 10, 's-steel-side', 's-steel');  // piston rod
  cyl(BH, 'y', [0, 0, 0], 404, 456, 8, 8, 's-steel-side', 's-steel');    // threaded end
  for (var ry = 408; ry < 455; ry += 4) arc(BH, 'y', [0, ry, 0], 8, 's-thread');

  /* ---- dust boot ---- */
  var BO = G.boot;
  cyl(BO, 'y', [0, 0, 0], 252, 262, 33, 33, 's-rubber', 's-rubber-cap');
  for (var bi = 0; bi < 10; bi++) {
    var y0 = 262 + bi * 8.8;
    cyl(BO, 'y', [0, 0, 0], y0, y0 + 4.4, 21, 26, 's-rubber', 's-rubber-cap');
    cyl(BO, 'y', [0, 0, 0], y0 + 4.4, y0 + 8.8, 26, 21, 's-rubber', 's-rubber-cap');
  }
  cyl(BO, 'y', [0, 0, 0], 350, 356, 13, 13, 's-rubber', 's-rubber-cap');
  disc(BO, 'y', [0, 356, 0], 9, 's-hole');

  /* ---- bump stop (jounce bumper) ---- */
  var BU = G.bump;
  cyl(BU, 'y', [0, 0, 0], 358, 382, 22, 22, 's-ure-side', 's-ure');
  arc(BU, 'y', [0, 366, 0], 22, 's-groove');
  arc(BU, 'y', [0, 374, 0], 22, 's-groove');
  cyl(BU, 'y', [0, 0, 0], 382, 394, 22, 13, 's-ure-side', 's-ure');
  disc(BU, 'y', [0, 394, 0], 8.5, 's-hole');

  /* ---- coil spring: closed ends, open middle; split at the silhouette so it wraps the strut ---- */
  var SR = 72, SW = 9, S0 = 206 + SW, S1 = 404 - SW, TURNS = 5.5, END = 0.75, EP = 2 * SW;
  var midPitch = (S1 - S0 - 2 * END * EP) / (TURNS - 2 * END);
  function springY(u) {
    if (u <= END) return S0 + u * EP;
    if (u >= TURNS - END) return S1 - (TURNS - u) * EP;
    return S0 + END * EP + (u - END) * midPitch;
  }
  function springPt(u) { var t = u * TAU; return [SR * Math.cos(t), springY(u), SR * Math.sin(t)]; }
  var seg = null, segFront = false;
  function flush() {
    if (!seg || seg.length < 2) return;
    var g = segFront ? G.springFront : G.springBack;
    var d = 'M' + seg.map(function (q) { return r1(q[0]) + ',' + r1(q[1]); }).join(' L');
    el('path', { d: d, 'class': 's-coil-o' }, g);
    el('path', { d: d, 'class': segFront ? 's-coil-f' : 's-coil-b' }, g);
  }
  for (var k = 0; k <= TURNS * 72; k++) {
    var u = k / 72, t = u * TAU, front = A * Math.cos(t) + Math.sin(t) >= 0, q = P(springPt(u));
    if (seg === null) { seg = [q]; segFront = front; }
    else if (front !== segFront) { seg.push(q); flush(); seg = [q]; segFront = front; }
    else seg.push(q);
  }
  flush();

  /* ---- bearing plate (upper spring seat + strut bearing) ---- */
  var SE = G.seat;
  cyl(SE, 'y', [0, 0, 0], 404, 411, 86, 86, 's-plate-side', 's-plate');
  disc(SE, 'y', [0, 411, 0], 78, 's-mach');
  cyl(SE, 'y', [0, 0, 0], 411, 424, 48, 48, 's-steel-side', 's-steel');
  arc(SE, 'y', [0, 417, 0], 48, 's-groove');
  disc(SE, 'y', [0, 424, 0], 34, 's-mach');
  disc(SE, 'y', [0, 424, 0], 16, 's-hole');

  /* ---- top mount: rubber isolator, plate, three studs, rod nut ---- */
  var MO = G.mount;
  cyl(MO, 'y', [0, 0, 0], 426, 440, 64, 58, 's-rubber', 's-rubber-cap');
  cyl(MO, 'y', [0, 0, 0], 440, 446, 74, 74, 's-steel-side', 's-steel');
  disc(MO, 'y', [0, 446, 0], 66, 's-mach');
  var mountItems = [90, 210, 330].map(function (a) { return { stud: true, p: [56 * Math.cos(a * DEG), 446, 56 * Math.sin(a * DEG)] }; });
  mountItems.push({ stud: false, p: [0, 446, 0] });
  mountItems.sort(function (m, n) { return byDepth(m.p, n.p); }).forEach(function (it) {
    if (it.stud) {
      cyl(MO, 'y', it.p, 446, 478, 5, 5, 's-steel-side', 's-steel');
      for (var y = 450; y <= 475; y += 3.5) arc(MO, 'y', [it.p[0], y, it.p[2]], 5, 's-thread');
    } else {
      cyl(MO, 'y', it.p, 446, 449, 19, 19, 's-steel-side', 's-steel');   // washer
      var hex = []; for (var h = 0; h < 6; h++) hex.push([15 * Math.cos((h * 60 + 30) * DEG), 15 * Math.sin((h * 60 + 30) * DEG)]);
      prism(MO, xz(hex, 449), [0, 12, 0], 's-steel', 's-steel-side');
      disc(MO, 'y', [0, 461, 0], 7, 's-hole');
    }
  });

  /* ---------------- motion ---------------- */
  // part offsets at full explosion, world units [dx, dy]: everything moves along the strut axis
  var OFF = {
    mount: [0, 205], seat: [0, 152], bump: [0, 108], boot: [0, 62], spring: [0, 25],
    body: [0, 0], knuckle: [0, -78], arm: [0, -150]
  };
  var partOf = {
    arm: 'arm', knuckle: 'knuckle', bodyBack: 'body', bodyLow: 'body', bodySeat: 'body', bodyHigh: 'body',
    springBack: 'spring', springFront: 'spring', boot: 'boot', bump: 'bump', seat: 'seat', mount: 'mount'
  };

  var traces = [
    { part: 'mount', pt: [-74, 443, 0] },
    { part: 'seat', pt: [-86, 407, 0] },
    { part: 'bump', pt: [-22, 370, 0] },
    { part: 'knuckle', pt: [36, -190, 0] },
    { part: 'arm', pt: [40, -248, 0] }
  ].map(function (t) { t.el = el('line', { 'class': 's-trace' }, G.labels); return t; });

  var callouts = [
    { t: 'Top mount', href: '#bay-susp', part: 'mount', pt: [74, 443, 0], off: [130, -40] },
    { t: 'Bearing plate', href: '#bay-susp', part: 'seat', pt: [86, 407, 0], off: [110, -4] },
    { t: 'Bump stop', href: '#bay-susp', part: 'bump', pt: [22, 372, 0], off: [150, 12] },
    { t: 'Coil spring', href: '#bay-susp', part: 'spring', pt: springPt(3), off: [100, 6] },
    { t: 'Dust boot', href: '#bay-susp', part: 'boot', pt: [-26, 306, 0], off: [-200, -14], end: true },
    { t: 'Strut', href: '#bay-susp', part: 'body', pt: [-30, 160, 0], off: [-150, 0], end: true },
    { t: 'Steering knuckle', href: '#bay-susp', part: 'knuckle', pt: [-27, -100, 0], off: [-150, 14], end: true },
    { t: 'Hub + wheel studs', href: '#bay-brakes', part: 'knuckle', pt: [60, 12, 0], off: [110, -26] },
    { t: 'Ball joint', href: '#bay-susp', part: 'arm', pt: [23, -254, 0], off: [130, 10] },
    { t: 'Lower control arm', href: '#bay-susp', part: 'arm', pt: [-170, -248, 70], off: [-60, 84], end: true }
  ].map(function (c) {
    c.g = el('a', { href: c.href, 'class': 's-call', tabindex: '-1' }, G.labels);
    c.line = el('polyline', { 'class': 's-lead' }, c.g);
    c.dot = el('circle', { r: 4, 'class': 's-dot' }, c.g);
    c.text = el('text', { 'class': 's-label', 'text-anchor': c.end ? 'end' : 'start' }, c.g);
    c.text.textContent = c.t;
    return c;
  });

  function smooth(t) { return t * t * (3 - 2 * t); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  var hero = document.querySelector('.hero');
  var cap = document.querySelector('.cap-scroll');
  var capOpen = null;
  function render(p) {
    var e = smooth(clamp(p, 0, 1));
    for (var n in partOf) {
      var o = OFF[partOf[n]];
      G[n].setAttribute('transform', 'translate(' + r1(o[0] * e) + ',' + r1(-o[1] * e) + ')');
    }
    var op = clamp((e - 0.55) / 0.3, 0, 1);
    G.labels.setAttribute('opacity', r1(op * 100) / 100);
    svg.classList.toggle('is-open', op > 0.6);
    callouts.forEach(function (c) {
      var o = OFF[c.part];
      var a = P([c.pt[0] + o[0] * e, c.pt[1] + o[1] * e, c.pt[2]]);
      var b = [a[0] + c.off[0], a[1] + c.off[1]];
      var tail = [b[0] + (c.end ? -12 : 12), b[1]];
      c.line.setAttribute('points', pts([a, b, tail]));
      c.dot.setAttribute('cx', r1(a[0])); c.dot.setAttribute('cy', r1(a[1]));
      c.text.setAttribute('x', r1(tail[0] + (c.end ? -7 : 7)));
      c.text.setAttribute('y', r1(tail[1] + 6));
    });
    traces.forEach(function (t) {
      var o = OFF[t.part];
      var a = P(t.pt), b = P([t.pt[0] + o[0] * e, t.pt[1] + o[1] * e, t.pt[2]]);
      t.el.setAttribute('x1', r1(a[0])); t.el.setAttribute('y1', r1(a[1]));
      t.el.setAttribute('x2', r1(b[0])); t.el.setAttribute('y2', r1(b[1]));
    });
    if (hero) hero.style.setProperty('--p', r1(e * 100) / 100);
    var open = e > 0.85;
    if (cap && open !== capOpen) {
      capOpen = open;
      cap.textContent = open ? 'Tap a part for the bay that handles it' : 'Scroll to take it apart';
    }
  }

  /* fit the viewBox to the fully exploded drawing; phones hide the labels, so they get a tighter box */
  var narrow = window.matchMedia('(max-width: 899px)');
  var cur = 1;
  function box(b, pad) { return [b.x - pad, b.y - pad, b.width + 2 * pad, b.height + 2 * pad].map(r1).join(' '); }
  function fit() {
    render(1);
    var vb;
    if (narrow.matches) {
      G.labels.style.display = 'none';
      vb = box(root.getBBox(), 14);
      G.labels.style.display = '';
    } else {
      vb = box(root.getBBox(), 24);
    }
    svg.setAttribute('viewBox', vb);
    render(cur);
  }
  function refit() { try { fit(); } catch (err) { /* keep the static viewBox from the markup */ } }
  if (narrow.addEventListener) narrow.addEventListener('change', refit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refit);

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !hero) { cur = 0.9; refit(); return; }
  refit();

  function scrollP() {
    var r = hero.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    if (span <= 0) return 0;
    return clamp((-r.top / span) * 1.15, 0, 1);
  }

  // on load: start exploded, settle into the assembled corner, then let the scroll take it apart
  var INTRO = 1900, DELAY = 350, t0 = null, running = false;
  function introValue(now) {
    if (t0 === null) return 1;
    var k = clamp((now - t0 - DELAY) / INTRO, 0, 1);
    return 1 - (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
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

  kick();
  window.addEventListener('scroll', kick, { passive: true });
  window.addEventListener('resize', kick);
})();
