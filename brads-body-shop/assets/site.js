(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- paint booth: scroll paints the car ---------- */
  const booth = document.getElementById('top');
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
        d.setAttribute('cy', (110 + Math.random() * 220).toFixed(1));
        d.setAttribute('r', (0.6 + Math.random() * 2.2).toFixed(1));
        d.setAttribute('opacity', (0.25 + Math.random() * 0.6).toFixed(2));
      }
    }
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
      const k = Math.min(1, (t - start) / DUR);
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
  const label = matcher.querySelector('.readout span');
  const place = (i) => `translateX(calc(${i} * (100% - 8px + 6px)))`;

  function lock() {
    lens.style.transform = place(hit);
    matcher.classList.add('done');
    label.textContent = 'Match found';
  }

  if (reduce || !('IntersectionObserver' in window) || !lens.animate) {
    lock();
  } else {
    lens.style.transform = place(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const path = [0, 8, 2, 6, 3, hit];
      const anim = lens.animate(path.map((i) => ({ transform: place(i) })), {
        duration: 2600, easing: 'cubic-bezier(.77,0,.175,1)', fill: 'forwards'
      });
      anim.onfinish = lock;
    }, { threshold: 0.5 });
    io.observe(matcher);
  }
})();
