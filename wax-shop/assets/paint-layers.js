/* Paint cross-section drawing, driven by scroll through .shine-body.
   States: 0 factory stack, 1 swirls, 2 corrected, 3 ceramic coated. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var svg = document.getElementById('paint-svg');
  var body = document.querySelector('.shine-body');
  if (!svg || !body) return;

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    (parent || svg).appendChild(e);
    return e;
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  // Geometry (viewBox 800 x 500). Layer thicknesses exaggerated, clear coat most of all.
  var X0 = 30, X1 = 560;
  var SURF = 200, CLEAR_B = 296, BASE_B = 340, PRIMER_B = 374, ECOAT_B = 394, STEEL_B = 470;
  var LEVEL = 12;   // clear coat removed by correction
  var COAT = 9;     // ceramic layer thickness
  var HX = 250;     // where the light ray hits
  var notches = [
    { c: 110, w: 14, d: 11 }, { c: 175, w: 8, d: 8 }, { c: 250, w: 18, d: 11 },
    { c: 330, w: 12, d: 26 }, { c: 405, w: 12, d: 12 }, { c: 470, w: 7, d: 7 }, { c: 520, w: 12, d: 10 }
  ];

  var xs = [];
  for (var x = X0; x <= X1; x += 2) xs.push(x);
  var D = xs.map(function (x) {
    var d = 0;
    notches.forEach(function (n) {
      var k = 1 - Math.abs(x - n.c) / (n.w / 2);
      if (k > 0) d = Math.max(d, n.d * k);
    });
    return d;
  });
  var hIdx = (HX - X0) / 2;

  // ---- defs ----
  var defs = el('defs', {});
  var g = el('linearGradient', { id: 'pl-base', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: '0', 'stop-color': '#e0425a' }, g);
  el('stop', { offset: '1', 'stop-color': '#7d0c20' }, g);
  var gc = el('linearGradient', { id: 'pl-clear', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  el('stop', { offset: '0', 'stop-color': '#d9f1f7', 'stop-opacity': '.34' }, gc);
  el('stop', { offset: '1', 'stop-color': '#bfe3ee', 'stop-opacity': '.14' }, gc);
  var gd = el('radialGradient', { id: 'pl-drop', cx: '.35', cy: '.3', r: '.75' }, defs);
  el('stop', { offset: '0', 'stop-color': '#ffffff', 'stop-opacity': '.95' }, gd);
  el('stop', { offset: '.35', 'stop-color': '#bfe9f5', 'stop-opacity': '.55' }, gd);
  el('stop', { offset: '1', 'stop-color': '#6cc3dc', 'stop-opacity': '.35' }, gd);
  var hatch = el('pattern', { id: 'pl-hatch', width: 10, height: 10, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('rect', { width: 10, height: 10, fill: '#4b525c' }, hatch);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 10, stroke: '#5f6772', 'stroke-width': 3 }, hatch);
  var baseClip = el('clipPath', { id: 'pl-baseclip' }, defs);
  el('rect', { x: X0, y: CLEAR_B, width: X1 - X0, height: BASE_B - CLEAR_B }, baseClip);
  var coatClip = el('clipPath', { id: 'pl-coatclip' }, defs);
  var coatRect = el('rect', { x: X0 - 10, y: 0, width: 0, height: 500 }, coatClip);

  // ---- static layers, bottom up ----
  el('rect', { x: X0, y: ECOAT_B, width: X1 - X0, height: STEEL_B - ECOAT_B, fill: 'url(#pl-hatch)' });
  el('rect', { x: X0, y: PRIMER_B, width: X1 - X0, height: ECOAT_B - PRIMER_B, fill: '#3d4a45' });
  el('rect', { x: X0, y: BASE_B, width: X1 - X0, height: PRIMER_B - BASE_B, fill: '#9aa0a6' });
  el('rect', { x: X0, y: CLEAR_B, width: X1 - X0, height: BASE_B - CLEAR_B, fill: 'url(#pl-base)' });
  // metallic flecks in the base coat (seeded so they never jump)
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var fl = el('g', { 'clip-path': 'url(#pl-baseclip)' });
  for (var i = 0; i < 90; i++) {
    var fx = X0 + rnd() * (X1 - X0), fy = CLEAR_B + 3 + rnd() * (BASE_B - CLEAR_B - 6);
    el('rect', {
      x: fx.toFixed(1), y: fy.toFixed(1),
      width: (2 + rnd() * 4).toFixed(1), height: 1.6, fill: '#ffd0d6', opacity: (0.25 + rnd() * 0.5).toFixed(2),
      transform: 'rotate(' + Math.round(rnd() * 180) + ' ' + fx.toFixed(1) + ' ' + fy.toFixed(1) + ')'
    }, fl);
  }

  var clear = el('path', { fill: 'url(#pl-clear)' });
  var drops = el('g', { opacity: 0 });
  var dropXs = [395, 450, 505];
  var dropEls = dropXs.map(function (dx, n) {
    var r = [13, 10, 15][n];
    return el('ellipse', { cx: dx, cy: 0, rx: r, ry: r * 0.88, fill: 'url(#pl-drop)', stroke: '#e7f7fb', 'stroke-opacity': '.6', 'stroke-width': 1 }, drops);
  });
  var coat = el('path', { fill: '#7fd3e6', 'fill-opacity': '.62', 'clip-path': 'url(#pl-coatclip)' });
  var edge = el('path', { fill: 'none', stroke: '#f4fbfd', 'stroke-width': 1.6, 'stroke-linejoin': 'round', opacity: '.9' });

  // layer side edges
  el('line', { x1: X0, y1: SURF - 2, x2: X0, y2: STEEL_B, stroke: '#0b0d10', 'stroke-width': 1 });
  el('line', { x1: X0, y1: STEEL_B, x2: X1, y2: STEEL_B, stroke: '#2a2f36', 'stroke-width': 1 });

  // ---- polisher (dual-action head, side view) ----
  var pol = el('g', { opacity: 0 });
  el('rect', { x: -58, y: -150, width: 116, height: 44, rx: 12, fill: '#4a5059' }, pol);
  el('rect', { x: -50, y: -146, width: 30, height: 6, rx: 3, fill: '#e0425a' }, pol);
  el('rect', { x: -15, y: -106, width: 30, height: 64, fill: '#353a42' }, pol);
  el('rect', { x: -42, y: -42, width: 84, height: 10, rx: 3, fill: '#22262c' }, pol);
  el('rect', { x: -48, y: -32, width: 96, height: 22, rx: 7, fill: '#e09a32' }, pol);
  el('line', { x1: -40, y1: -24, x2: 40, y2: -24, stroke: '#c47f1f', 'stroke-width': 1.5 }, pol);

  // ---- light ----
  var light = el('g', {});
  var rayIn = el('line', { x1: 100, y1: 30, stroke: '#ffe7a3', 'stroke-width': 3, 'stroke-linecap': 'round' }, light);
  var rayOut = el('line', { x2: 2 * HX - 100, y2: 30, stroke: '#ffe7a3', 'stroke-width': 3, 'stroke-linecap': 'round' }, light);
  var scatter = el('g', { opacity: 0 }, light);
  var scatterDefs = [[18, 70], [48, 92], [78, 60], [112, 86], [146, 74], [168, 58]].map(function (a) {
    return { a: a[0] * Math.PI / 180, len: a[1], line: el('line', { stroke: '#ffe7a3', 'stroke-width': 2, 'stroke-dasharray': '4 5', 'stroke-linecap': 'round' }, scatter) };
  });
  var hitDot = el('circle', { r: 4, cx: HX, fill: '#fff6d6' }, light);

  // ---- labels ----
  var LX = 596;
  function label(y, text) {
    var gL = el('g', {});
    el('line', { x1: X1 + 6, y1: y, x2: LX - 10, y2: y, stroke: '#6b727c', 'stroke-width': 1.5, 'stroke-dasharray': '3 4' }, gL);
    var t = el('text', { x: LX, y: y + 8, fill: '#d6dae0', 'font-family': 'Instrument Sans, system-ui, sans-serif', 'font-size': 23, 'font-weight': 600, 'letter-spacing': 1.2 }, gL);
    t.textContent = text;
    return gL;
  }
  label((SURF + CLEAR_B) / 2 + 8, 'CLEAR COAT');
  label((CLEAR_B + BASE_B) / 2, 'BASE COAT');
  label((BASE_B + PRIMER_B) / 2, 'PRIMER');
  label((PRIMER_B + ECOAT_B) / 2, 'E-COAT');
  label((ECOAT_B + STEEL_B) / 2, 'STEEL');
  var coatLabel = label(SURF + 4, 'CERAMIC');
  coatLabel.setAttribute('opacity', 0);
  coatLabel.querySelector('text').setAttribute('fill', '#ffffff');

  function callout(tx, ty, px, py, text) {
    var gC = el('g', { opacity: 0 });
    el('line', { x1: tx - 6, y1: ty + 6, x2: px, y2: py, stroke: '#ffffff', 'stroke-width': 1.5 }, gC);
    el('circle', { cx: px, cy: py, r: 3.5, fill: '#fff' }, gC);
    var t = el('text', { x: tx, y: ty, fill: '#ffffff', 'font-family': 'Instrument Sans, system-ui, sans-serif', 'font-size': 22, 'font-weight': 600, 'letter-spacing': 1.2 }, gC);
    t.textContent = text;
    return gC;
  }
  var swirlCall = callout(440, 110, 405, SURF + 6, 'SWIRLS');
  var deepCall = callout(440, 110, 330, SURF + 20, 'DEEP: REDUCED');

  // ---- render ----
  var stateText = document.getElementById('fig-state');
  var steps = document.querySelectorAll('.step');
  var dots = document.querySelectorAll('.fig-dots li');
  var captions = [
    'Clean surface: light reflects straight back.',
    'Scratched: light scatters, paint looks dull.',
    'Levelled: the reflection comes back.',
    'Coated: water beads up and rolls off.'
  ];
  var lastActive = -1;

  function pathFrom(ys, off) {
    var s = 'M' + xs[0] + ' ' + (ys[0] - off).toFixed(1);
    for (var i = 1; i < xs.length; i++) s += 'L' + xs[i] + ' ' + (ys[i] - off).toFixed(1);
    return s;
  }

  function render(v) {
    var a = clamp(v, 0, 1);            // swirls appear
    var b = clamp(v - 1, 0, 1);        // polisher pass
    var c = clamp(v - 2, 0, 1);        // coating spreads
    var padX = X0 - 60 + b * (X1 - X0 + 120);

    var corr = xs.map(function (x) { return clamp((padX - x) / 40, 0, 1); });
    var ys = D.map(function (d, i) {
      var scratched = SURF + d * a;
      var corrected = SURF + Math.max(LEVEL, d);
      return scratched + (corrected - scratched) * corr[i];
    });

    var top = pathFrom(ys, 0);
    clear.setAttribute('d', top + 'L' + X1 + ' ' + CLEAR_B + 'L' + X0 + ' ' + CLEAR_B + 'Z');
    edge.setAttribute('d', top);

    // ceramic layer follows the corrected surface
    var back = '';
    for (var i = xs.length - 1; i >= 0; i--) back += 'L' + xs[i] + ' ' + ys[i].toFixed(1);
    coat.setAttribute('d', pathFrom(ys, COAT) + back + 'Z');
    coatRect.setAttribute('width', ((X1 - X0 + 20) * c).toFixed(1));
    coatLabel.setAttribute('opacity', smooth((c - 0.5) / 0.5));

    var dropOp = smooth((c - 0.55) / 0.35);
    drops.setAttribute('opacity', dropOp);
    dropEls.forEach(function (d, n) {
      var idx = Math.round((dropXs[n] - X0) / 2);
      var ry = parseFloat(d.getAttribute('ry'));
      d.setAttribute('cy', (ys[idx] - COAT - ry * 0.62).toFixed(1));
    });

    pol.setAttribute('transform', 'translate(' + padX.toFixed(1) + ',' + (SURF + LEVEL - 2) + ')');
    pol.setAttribute('opacity', (clamp((v - 1) * 10, 0, 1) * clamp((2 - v) * 10, 0, 1)).toFixed(2));

    // light: specular when level, scattered when scratched
    var coatAtHit = clamp((c * (X1 - X0 + 20) - (HX - X0 + 10)) / 20, 0, 1);
    var yHit = ys[hIdx] - COAT * coatAtHit;
    var s = a * (1 - corr[hIdx]);
    rayIn.setAttribute('x2', HX); rayIn.setAttribute('y2', yHit.toFixed(1));
    rayOut.setAttribute('x1', HX); rayOut.setAttribute('y1', yHit.toFixed(1));
    rayOut.setAttribute('opacity', (1 - 0.92 * s).toFixed(2));
    hitDot.setAttribute('cy', yHit.toFixed(1));
    scatter.setAttribute('opacity', s.toFixed(2));
    scatterDefs.forEach(function (r) {
      r.line.setAttribute('x1', HX); r.line.setAttribute('y1', yHit.toFixed(1));
      r.line.setAttribute('x2', (HX + Math.cos(r.a) * r.len).toFixed(1));
      r.line.setAttribute('y2', (yHit - Math.sin(r.a) * r.len).toFixed(1));
    });

    swirlCall.setAttribute('opacity', (smooth(a) * (1 - smooth(b * 3))).toFixed(2));
    deepCall.setAttribute('opacity', (smooth((b - 0.75) / 0.25) * (1 - smooth(c * 2))).toFixed(2));

    var active = Math.min(3, Math.round(v));
    if (active !== lastActive) {
      lastActive = active;
      steps.forEach(function (st, n) { st.classList.toggle('is-active', n === active); });
      dots.forEach(function (d, n) { d.classList.toggle('on', n <= active); });
      if (stateText) stateText.textContent = captions[active];
    }
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Track the viewport centre against each step's centre, so the drawing state
  // matches the step being read whatever the step height. Each state holds,
  // then transitions while the centre crosses the boundary between two steps.
  function valueFromScroll() {
    var c = window.innerHeight / 2;
    var n = steps.length;
    if (!n) return 0;
    var cs = [];
    for (var k = 0; k < n; k++) {
      var r = steps[k].getBoundingClientRect();
      cs.push(r.top + r.height / 2);
    }
    var v = n - 1;
    if (c <= cs[0]) v = 0;
    else {
      for (var j = 0; j < n - 1; j++) {
        if (c < cs[j + 1]) {
          var f = (c - cs[j]) / Math.max(1, cs[j + 1] - cs[j]);
          v = j + smooth((f - 0.3) / 0.4);
          break;
        }
      }
    }
    v = Math.min(3, v);
    return reduce ? Math.round(v) : v;
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; render(valueFromScroll()); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  render(valueFromScroll());
})();
