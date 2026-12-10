(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- paint booth: scroll paints the car ---------- */
  const booth = document.getElementById('top');
  const stage = booth.querySelector('.booth-stage');
  const car = booth.querySelector('.car');
  const haze = document.getElementById('haze');
  const wet = document.getElementById('wet');
  const dry = document.getElementById('dry');
  const spec = document.getElementById('spec-band');
  const gun = document.getElementById('gun');
  const drops = document.getElementById('drops');
  const coat = document.getElementById('coat');
  const coatBar = document.getElementById('coat-bar');
  const X0 = 30, X1 = 1170;
  const NS = 'http://www.w3.org/2000/svg';

  const dots = [];
  for (let i = 0; i < 26; i++) {
    const c = document.createElementNS(NS, 'circle');
    drops.appendChild(c);
    dots.push(c);
  }

  let intro = 0;
  let last = -1;

  function scrollProgress() {
    const r = booth.getBoundingClientRect();
    const run = r.height - window.innerHeight;
    if (run <= 0) return 0;
    return Math.min(1, Math.max(0, -r.top / run));
  }

  function paint(p) {
    const x = X0 + p * (X1 - X0);
    wet.setAttribute('width', x.toFixed(1));
    dry.setAttribute('x', x.toFixed(1));
    dry.setAttribute('width', (1200 - x).toFixed(1));
    // the highlight trails the wet edge, like light catching fresh clear
    spec.setAttribute('x', (x - 240 + 70).toFixed(1));
    const live = p > 0.003 && p < 0.997;
    gun.setAttribute('opacity', live ? '1' : '0');
    gun.setAttribute('transform', `translate(${x.toFixed(1)} 0)`);
    if (live && !reduce) {
      for (const d of dots) {
        d.setAttribute('cx', (Math.random() * 56 - 20).toFixed(1));
        d.setAttribute('cy', (110 + Math.random() * 240).toFixed(1));
        d.setAttribute('r', (0.6 + Math.random() * 2.2).toFixed(1));
        d.setAttribute('opacity', (0.25 + Math.random() * 0.6).toFixed(2));
      }
      // overspray hangs where the gun is, then settles when it stops
      const cr = car.getBoundingClientRect();
      const sr = stage.getBoundingClientRect();
      if (sr.width > 0) {
        const hx = (cr.left - sr.left + (x / 1200) * cr.width) / sr.width * 100;
        stage.style.setProperty('--hx', hx.toFixed(1) + '%');
      }
    }
    if (haze) haze.style.opacity = live && !reduce ? '1' : '0';
    coat.textContent = Math.round(p * 100) + '%';
    coatBar.style.transform = `scaleX(${p.toFixed(3)})`;
  }

  function frame() {
    const p = Math.max(intro, scrollProgress());
    if (Math.abs(p - last) > 0.0005) { paint(p); last = p; }
  }

  if (reduce) {
    paint(1);
  } else {
    // first coat on arrival, then the scroll takes the gun
    const start = performance.now();
    // when the booth has no scroll run (short phones), the gun finishes the coat itself
    const auto = booth.offsetHeight < window.innerHeight * 1.2;
    const DUR = auto ? 2600 : 1700, TARGET = auto ? 1 : 0.24;
    const step = (t) => {
      const k = Math.min(1, Math.max(0, (t - start) / DUR));
      intro = TARGET * (1 - Math.pow(1 - k, 3));
      frame();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; frame(); });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
  }

  /* ---------- paint-chip index: mark the section in view ---------- */
  const chips = [...document.querySelectorAll('[data-chip]')];
  const sections = chips.map((c) => document.getElementById(c.dataset.chip));
  const setActive = (id) => chips.forEach((c) => c.setAttribute('aria-current', String(c.dataset.chip === id)));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => s && io.observe(s));
    new IntersectionObserver(([e]) => { if (e.isIntersecting) setActive(''); }, { rootMargin: '0px 0px -60% 0px' }).observe(booth);
  }

  /* ---------- color matcher: the lens scans and locks ---------- */
  const matcher = document.querySelector('.matcher');
  const lens = matcher.querySelector('.lens');
  const cells = [...matcher.querySelectorAll('.candidates i')];
  const hit = cells.findIndex((c) => c.classList.contains('hit'));
  const stateEl = matcher.querySelector('.state');
  const hexEl = matcher.querySelector('.hex');
  const deEl = matcher.querySelector('.de-val');
  const place = (i) => `translateX(calc(${i} * (100% - 8px + 6px)))`;

  // CIE76 colour difference against the target chip, computed from the swatches themselves
  const lab = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [n >> 16 & 255, n >> 8 & 255, n & 255].map((v) => {
      v /= 255;
      return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const fx = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
    const fy = f(r * 0.2126 + g * 0.7152 + b * 0.0722);
    const fz = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  };
  const hexes = cells.map((c) => c.style.getPropertyValue('--c').trim().toUpperCase());
  const ref = lab(hexes[hit]);
  const deltas = hexes.map((h) => {
    const l = lab(h);
    return Math.hypot(l[0] - ref[0], l[1] - ref[1], l[2] - ref[2]);
  });

  let shown = -1;
  function show(i) {
    if (i === shown) return;
    shown = i;
    hexEl.textContent = hexes[i];
    deEl.textContent = deltas[i].toFixed(1);
  }

  function lock() {
    lens.style.transform = place(hit);
    show(hit);
    matcher.classList.add('done');
    stateEl.textContent = 'Match found';
  }

  if (reduce || !('IntersectionObserver' in window) || !lens.animate) {
    lock();
  } else {
    lens.style.transform = place(0);
    show(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const path = [0, 8, 2, 6, 3, hit];
      const anim = lens.animate(path.map((i) => ({ transform: place(i) })), {
        duration: 2600, easing: 'cubic-bezier(.77,0,.175,1)', fill: 'forwards'
      });
      let running = true;
      // the readout follows whichever chip is under the lens
      const track = () => {
        if (!running) return;
        const lr = lens.getBoundingClientRect();
        const cx = lr.left + lr.width / 2;
        let best = 0, bd = Infinity;
        cells.forEach((c, i) => {
          const r = c.getBoundingClientRect();
          const d = Math.abs(r.left + r.width / 2 - cx);
          if (d < bd) { bd = d; best = i; }
        });
        show(best);
        requestAnimationFrame(track);
      };
      requestAnimationFrame(track);
      anim.onfinish = () => { running = false; lock(); };
    }, { threshold: 0.5 });
    io.observe(matcher);
  }
})();
