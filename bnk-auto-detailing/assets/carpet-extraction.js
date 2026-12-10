/* Carpet hot-water extraction cross-section.
   Tufted carpet (fibres, primary backing, latex, pad). An extractor wand
   travels across as #process scrolls: jets ahead of the head spray solution
   into the pile, the vacuum slot behind them pulls dirt up the wand, then a
   fabric guard coats each fibre and a water drop beads on top.
   The same drawing is reused as a cropped still in the hero. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var W = 1200, H = 520;
  var TIP = 272, BACK = 420, LATEX = 440, PAD = 458, FLOOR = 500;
  var WX0 = 140, WX1 = W + 160;   // wand x travel (head is drawn around x = 0)
  var SLOT = -53;                 // vacuum slot centre, relative to the wand
  var REACH = 170;                // where the spray lands ahead of the wand
  var DROP_X = 760;

  // deterministic noise so the carpet looks the same every load
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function f1(n) { return n.toFixed(1); }

  // cut-pile tufts: 4 yarn strands per tuft rising from the backing,
  // plus the U-loop each tuft makes under the primary backing
  var fibres = '', loops = '';
  for (var x0 = 14; x0 < W; x0 += 26) {
    var sway = (rnd() - 0.5) * 10;
    for (var i = 0; i < 4; i++) {
      var o = i - 1.5, bx = x0 + o * 3, tx = x0 + o * 7 + sway, ty = TIP + rnd() * 14;
      fibres += 'M' + f1(bx) + ',' + BACK + ' C' + f1(bx) + ',' + (BACK - 60) + ' ' +
        f1(tx - sway * 0.3) + ',' + f1(ty + 50) + ' ' + f1(tx) + ',' + f1(ty) + ' ';
    }
    loops += 'M' + (x0 - 5) + ',' + BACK + ' q0,14 5,14 q5,0 5,-14 ';
  }
  // ground-in dirt sits low in the pile
  var dirt = [];
  for (var k = 0; k < 44; k++) dirt.push({ x: 160 + rnd() * (W - 200), y: 300 + rnd() * 110, r: 3.5 + rnd() * 3.5 });
  var foam = [];
  for (var m = 0; m < 70; m++) foam.push([rnd() * W, PAD + 7 + rnd() * (FLOOR - PAD - 14), 2 + rnd() * 4]);

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var a in attrs) e.setAttribute(a, attrs[a]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, str, cls, fill, anchor) {
    var t = el('text', { x: x, y: y, 'class': cls, fill: fill, 'text-anchor': anchor || 'start' }, parent);
    t.textContent = str;
    return t;
  }
  function span(r, a, b) {
    r.setAttribute('x', f1(a));
    r.setAttribute('width', f1(Math.max(0, b - a)));
  }

  function build(host, opts) {
    var pre = opts.prefix;
    var svg = el('svg', { viewBox: opts.viewBox || '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', focusable: 'false' });
    var defs = el('defs', {}, svg);
    function clip(name) {
      var c = el('clipPath', { id: pre + '-' + name }, defs);
      return el('rect', { x: 0, y: -200, width: 0, height: H + 400 }, c);
    }
    function url(name) { return 'url(#' + pre + '-' + name + ')'; }
    var cClean = clip('clean'), cDirty = clip('dirty'), cWet = clip('wet'), cGuard = clip('guard');

    // pad, latex + secondary backing, woven primary backing
    el('rect', { x: 0, y: PAD, width: W, height: FLOOR - PAD, fill: '#3a4048' }, svg);
    foam.forEach(function (f) { el('circle', { cx: f1(f[0]), cy: f1(f[1]), r: f1(f[2]), fill: '#4a515b' }, svg); });
    el('rect', { x: 0, y: LATEX, width: W, height: PAD - LATEX, fill: '#6e6558' }, svg);
    el('rect', { x: 0, y: BACK, width: W, height: LATEX - BACK, fill: '#b2a78f' }, svg);
    el('line', { x1: 0, y1: BACK + 10, x2: W, y2: BACK + 10, stroke: '#998e76', 'stroke-width': 8, 'stroke-dasharray': '12 6' }, svg);
    el('path', { d: loops, fill: 'none', stroke: '#7d705a', 'stroke-width': 4 }, svg);

    // fibres: guard halo (under), dirty, clean
    el('path', { d: fibres, fill: 'none', stroke: '#3cc8ff', 'stroke-width': 10, 'stroke-opacity': 0.6, 'stroke-linecap': 'round', 'clip-path': url('guard') }, svg);
    el('path', { d: fibres, fill: 'none', stroke: '#8a7a60', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'clip-path': url('dirty') }, svg);
    el('path', { d: fibres, fill: 'none', stroke: '#ece2cc', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'clip-path': url('clean') }, svg);
    // cleaning solution in the pile, between where the jets land and the slot
    el('rect', { x: 0, y: TIP - 8, width: W, height: BACK - TIP + 8, fill: '#3cc8ff', 'fill-opacity': 0.22, 'clip-path': url('wet') }, svg);

    // extractor wand, side cross-section, drawn around x = 0
    var wand = el('g', {}, svg);
    el('line', { x1: 200, y1: -120, x2: 96, y2: 232, stroke: '#3cc8ff', 'stroke-width': 5, 'stroke-linecap': 'round' }, wand); // solution line
    el('line', { x1: SLOT, y1: 196, x2: 179, y2: -120, stroke: '#6b7480', 'stroke-width': 30 }, wand);                        // wand tube
    el('line', { x1: SLOT, y1: 196, x2: 179, y2: -120, stroke: '#0b0d10', 'stroke-width': 14 }, wand);                        // vacuum channel
    el('path', { d: 'M-104,268 L-104,212 Q-104,186 -78,186 L58,186 Q84,186 88,210 L92,268 Z', fill: '#c3cad3', stroke: '#0b0d10', 'stroke-width': 3 }, wand); // head
    el('rect', { x: -24, y: 206, width: 84, height: 10, rx: 5, fill: '#3cc8ff', 'fill-opacity': 0.85 }, wand);
    el('rect', { x: SLOT - 9, y: 186, width: 18, height: 82, fill: '#0b0d10' }, wand);                                       // vacuum slot
    el('line', { x1: -104, y1: 268, x2: SLOT - 9, y2: 268, stroke: '#8b949f', 'stroke-width': 4 }, wand);                     // rear glide lip
    el('line', { x1: SLOT + 9, y1: 268, x2: 92, y2: 268, stroke: '#8b949f', 'stroke-width': 4 }, wand);                       // front glide lip
    el('rect', { x: 86, y: 224, width: 14, height: 14, fill: '#6b7480' }, wand);                                             // jet bracket
    el('rect', { x: 96, y: 236, width: 10, height: 8, fill: '#1b1f25' }, wand);                                              // spray tip
    el('path', {
      d: 'M101,244 L112,330 M101,244 L126,330 M101,244 L140,326 M101,244 L154,320 M101,244 L168,312',
      fill: 'none', stroke: '#8fe2ff', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': '3 9', 'class': 'spray-flow'
    }, wand);

    // dirt particles (drawn after the wand so they show rising in the slot)
    var dots = dirt.map(function (d) {
      return el('circle', { cx: d.x, cy: d.y, r: f1(d.r), fill: '#3b2a1c', stroke: '#1d140c', 'stroke-width': 1.5 }, svg);
    });

    // water drop that beads on the guarded fibres
    var drop = el('g', { opacity: 0 }, svg);
    var dropBody = el('ellipse', { cx: DROP_X, cy: 0, rx: 15, ry: 20, fill: '#8fe2ff', 'fill-opacity': 0.9, stroke: '#ffffff', 'stroke-width': 2 }, drop);
    var dropHi = el('ellipse', { cx: DROP_X - 7, cy: 0, rx: 5, ry: 4, fill: '#ffffff' }, drop);

    var L = {};
    if (opts.labels) {
      text(svg, 20, 436, 'Backing', 'svg-label', '#1b1f25');
      text(svg, 20, 487, 'Pad', 'svg-label', '#d7dbe0');
      L.jet = text(svg, 0, 230, 'Hot solution sprays in', 'svg-tag', '#8fe2ff');
      L.slot = text(svg, 0, 226, 'Vacuum slot pulls dirt up', 'svg-tag', '#ffffff', 'end');
      L.guard = text(svg, 380, 150, 'Fabric guard coats each fibre', 'svg-tag', '#3cc8ff', 'middle');
      L.bead = text(svg, DROP_X + 44, 240, 'Water beads on top', 'svg-tag', '#ffffff');
    }
    if (opts.split) {
      text(svg, 420, 488, 'Clean', 'svg-tag', '#ece2cc');
      text(svg, 860, 488, 'Dirty', 'svg-tag', '#c9a67a', 'end');
    }
    host.appendChild(svg);

    function show(t, on) { if (t) t.setAttribute('opacity', on ? 1 : 0); }

    function draw(p) {
      var wx = WX0 + clamp(p / 0.6) * (WX1 - WX0), sx = wx + SLOT;
      span(cClean, 0, sx);
      span(cDirty, sx, W);
      span(cWet, sx, wx + REACH);
      wand.setAttribute('transform', 'translate(' + f1(wx) + ',0)');

      // each particle slides to the slot through the pile, then rises up the wand
      var removed = 0;
      dirt.forEach(function (d, n) {
        var t = clamp((sx - (d.x - 60)) / 90);
        var ex = clamp(t / 0.4), ey = clamp((t - 0.4) / 0.6);
        dots[n].setAttribute('cx', f1(d.x + (sx - d.x) * ex));
        dots[n].setAttribute('cy', f1(d.y + (196 - d.y) * ey));
        dots[n].setAttribute('opacity', ey >= 1 ? 0 : 1);
        if (t >= 1) removed++;
      });

      var g = clamp((p - 0.62) / 0.18);
      span(cGuard, 0, g * W);

      var fall = clamp((p - 0.82) / 0.1), bead = clamp((p - 0.92) / 0.08);
      var rx = 15 + 13 * bead, ry = 20 + bead;
      var cy = p < 0.92 ? -40 + (TIP - ry + 40) * fall * fall : TIP - ry;
      drop.setAttribute('opacity', p >= 0.82 ? 1 : 0);
      dropBody.setAttribute('rx', f1(rx));
      dropBody.setAttribute('ry', f1(ry));
      dropBody.setAttribute('cy', f1(cy));
      dropHi.setAttribute('cy', f1(cy - 7));

      show(L.jet, p < 0.6 && wx + 190 + 320 < W);
      if (L.jet) L.jet.setAttribute('x', f1(wx + 190));
      show(L.slot, p < 0.6 && wx - 118 - 360 > 0);
      if (L.slot) L.slot.setAttribute('x', f1(wx - 118));
      show(L.guard, g > 0);
      show(L.bead, bead > 0.5);

      return {
        removed: Math.round(removed / dirt.length * 100),
        stage: p < 0.3 ? 0 : p < 0.6 ? 1 : p < 0.8 ? 2 : 3
      };
    }
    return { draw: draw };
  }

  // hero still: cropped on the wand head, slot at x = 600 (clean left, dirty right)
  var hero = document.getElementById('hero-diagram');
  if (hero) build(hero, { prefix: 'hx', viewBox: '400 40 480 460', split: true }).draw((600 - SLOT - WX0) / (WX1 - WX0) * 0.6);

  var host = document.getElementById('carpet-diagram');
  if (!host) return;
  var diagram = build(host, { prefix: 'cx', labels: true });
  var section = document.getElementById('process');
  var readout = document.getElementById('readout-val');
  var list = document.getElementById('steps');
  var steps = list ? list.querySelectorAll('li') : [];
  var last = -1;

  function render(p) {
    var r = diagram.draw(p);
    if (readout) readout.textContent = r.removed + '%';
    if (r.stage !== last) {
      for (var s = 0; s < steps.length; s++) steps[s].classList.toggle('active', s === r.stage);
      last = r.stage;
    }
  }

  function progress() {
    var r = section.getBoundingClientRect();
    var range = section.offsetHeight - window.innerHeight;
    if (range <= 0) return 0.25;
    return clamp(-r.top / range);
  }

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    render(0.25);
    if (list) list.classList.add('static');
    return;
  }
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { render(progress()); ticking = false; });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  render(progress());
})();
