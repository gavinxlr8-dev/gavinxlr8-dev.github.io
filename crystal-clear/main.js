(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Seeded random so the grime looks the same on every load. */
  function rng(seed) {
    return () => {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* Road grime: a dirty film, blotches, dried water spots, specks and rain channels. */
  function paintGrime(ctx, w, h, seed, heavy) {
    const r = rng(seed);
    const s = Math.max(w, h) / 1400;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, `rgba(120,106,84,${heavy ? 0.80 : 0.86})`);
    base.addColorStop(0.55, 'rgba(98,84,62,0.90)');
    base.addColorStop(1, 'rgba(66,55,40,0.96)');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    const tones = [[96, 80, 58], [70, 62, 46], [138, 122, 96], [54, 46, 36], [112, 102, 74], [150, 136, 110]];
    for (let i = 0; i < 240; i++) {
      const x = r() * w, y = r() * h, rad = (20 + r() * 260) * s;
      const c = tones[(r() * tones.length) | 0];
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${0.05 + r() * 0.2})`);
      g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 170; i++) {
      const x = r() * w, y = r() * h, rad = (2 + r() * 13) * s;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(250,244,230,${0.03 + r() * 0.05})`; ctx.fill();
      ctx.lineWidth = 0.6 + r() * 1.2;
      ctx.strokeStyle = `rgba(232,222,200,${0.10 + r() * 0.18})`; ctx.stroke();
    }
    for (let i = 0; i < 2600; i++) {
      const dark = r() > 0.25;
      ctx.fillStyle = dark ? `rgba(38,30,22,${0.25 + r() * 0.5})` : `rgba(220,210,190,${0.15 + r() * 0.3})`;
      const d = (0.6 + r() * 1.8) * Math.max(1, s);
      ctx.fillRect(r() * w, r() * h, d, d);
    }
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 46; i++) {
      let x = r() * w, y = -10;
      const len = h * (0.25 + r() * 0.7);
      ctx.beginPath(); ctx.moveTo(x, y);
      while (y < len) { y += 14 + r() * 26; x += (r() - 0.5) * 5; ctx.lineTo(x, y); }
      ctx.lineWidth = (1 + r() * 3.5) * Math.max(1, s);
      ctx.strokeStyle = `rgba(0,0,0,${0.08 + r() * 0.16})`;
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* ---------- hero: squeegee wipe ---------- */
  const hero = document.querySelector('.hero');
  const canvas = hero && hero.querySelector('.grime');
  const blade = hero && hero.querySelector('.blade');

  if (canvas && !reduce && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1, bh = 120, step = 100, passes = 1;
    let P = 0;            // wiped progress, in passes
    let target = 0;
    let loadP = 0;
    let raf = 0, bladeTimer = 0;
    const tilt = [];

    function layout() {
      const rect = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = Math.round(rect.width); H = Math.round(rect.height);
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bh = Math.max(80, Math.min(170, H * 0.17));
      step = bh * 0.82;
      passes = Math.ceil(H / step) + 1;
      const rr = rng(7);
      tilt.length = 0;
      for (let i = 0; i < passes; i++) tilt.push((rr() - 0.5) * 0.018);
      blade.style.height = bh + 'px';
      // the load wipe clears the whole hero, so the call/email buttons are never under dirt
      loadP = passes;
      paintGrime(ctx, W, H, 1983, true);
      const done = P; P = 0; erase(done);
    }

    /* Erase from progress a to b. Each pass is one horizontal stroke, alternating direction. */
    function erase(b) {
      if (b <= P) return;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      const over = bh * 0.6;
      for (let i = Math.floor(P); i < Math.ceil(b) && i < passes; i++) {
        const f0 = Math.max(0, P - i), f1 = Math.min(1, b - i);
        if (f1 <= f0) continue;
        const span = W + over * 2;
        let x0 = -over + f0 * span, x1 = -over + f1 * span;
        if (i % 2) { x0 = W + over - f1 * span; x1 = W + over - f0 * span; } // right to left
        const cy = i * step + bh / 2 - bh * 0.15;
        ctx.save();
        ctx.translate(W / 2, cy); ctx.rotate(tilt[i]); ctx.translate(-W / 2, -cy);
        const g = ctx.createLinearGradient(0, cy - bh / 2, 0, cy + bh / 2);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.1, 'rgba(0,0,0,0.85)');
        g.addColorStop(0.18, 'rgba(0,0,0,1)');
        g.addColorStop(0.9, 'rgba(0,0,0,1)');
        g.addColorStop(0.95, 'rgba(0,0,0,0.7)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x0, cy - bh / 2, x1 - x0, bh);
        ctx.restore();
        // the blade sits on the leading edge of the newest stroke
        const head = i % 2 ? x0 : x1;
        blade.style.transform = `translate(${head - 6}px, ${cy - bh / 2}px) rotate(${tilt[i]}rad)`;
      }
      ctx.restore();
      P = b;
      blade.classList.add('on');
      clearTimeout(bladeTimer);
      bladeTimer = setTimeout(() => blade.classList.remove('on'), 350);
      if (P >= passes && !canvas.dataset.clearing) {
        // fade any stroke-edge residue out instead of leaving streaks behind
        canvas.dataset.clearing = '1';
        canvas.style.transition = 'opacity .6s ease';
        canvas.style.opacity = '0';
        setTimeout(() => { canvas.style.display = 'none'; blade.classList.remove('on'); }, 650);
      }
    }

    function tick() {
      raf = 0;
      if (target > P + 0.002) {
        erase(Math.min(target, P + Math.max(0.012, (target - P) * 0.12)));
        raf = requestAnimationFrame(tick);
      }
    }
    function go(t) { target = Math.max(target, Math.min(passes, t)); if (!raf) raf = requestAnimationFrame(tick); }

    function onScroll() {
      const f = Math.min(1, Math.max(0, window.scrollY / (H * 0.55)));
      if (f > 0) go(loadP + (passes - loadP) * f);
    }

    /* mouse users can wipe by hand */
    let last = null;
    hero.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || canvas.style.display === 'none') return;
      const rect = hero.getBoundingClientRect();
      const x = e.clientX - rect.left, y = e.clientY - rect.top;
      if (last) {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineCap = 'round'; ctx.lineWidth = Math.min(90, W * 0.06);
        ctx.strokeStyle = 'rgba(0,0,0,0.9)';
        ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(x, y); ctx.stroke();
        ctx.restore();
      }
      last = { x, y };
    });
    hero.addEventListener('pointerleave', () => { last = null; });

    layout();
    let rt;
    window.addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(() => { if (canvas.style.display !== 'none' && Math.abs(hero.offsetWidth - W) > 40) layout(); }, 200);
    });
    window.addEventListener('scroll', onScroll, { passive: true });

    // the opening wipe: one beat of dirty glass, then the squeegee
    const startWipe = () => setTimeout(() => {
      const t0 = performance.now(), dur = 380 * loadP;
      const run = now => {
        const k = Math.min(1, (now - t0) / dur);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        erase(Math.max(P, loadP * e));
        if (k < 1) requestAnimationFrame(run); else onScroll();
      };
      requestAnimationFrame(run);
    }, 450);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { layout(); startWipe(); });
    else startWipe();
  }

  /* ---------- detailing panel ---------- */
  const wipe = document.querySelector('.wipe');
  if (wipe) {
    const c = wipe.querySelector('.wipe-dirt');
    const input = wipe.querySelector('.wipe-range');
    const paint = () => {
      const r = wipe.getBoundingClientRect();
      const d = Math.min(window.devicePixelRatio || 1, 1.5);
      c.width = Math.round(r.width * d); c.height = Math.round(r.height * d);
      const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
      paintGrime(x, r.width, r.height, 52, false);
    };
    paint();
    new ResizeObserver(paint).observe(wipe);
    const set = () => wipe.style.setProperty('--x', input.value + '%');
    input.addEventListener('input', set);
    set();
  }

  /* ---------- phone dock: only once the hero's own buttons are gone ---------- */
  const dock = document.querySelector('.dock');
  if (dock && hero) {
    const d = () => dock.classList.toggle('show', window.scrollY > hero.offsetHeight * 0.75);
    window.addEventListener('scroll', d, { passive: true }); d();
  }

  /* ---------- ticker pause ---------- */
  const tk = document.querySelector('.ticker');
  const tb = tk && tk.querySelector('.ticker-pause');
  if (tb) tb.addEventListener('click', () => {
    const on = tk.classList.toggle('paused');
    tb.setAttribute('aria-pressed', String(on));
    tb.setAttribute('aria-label', on ? 'Play the moving list' : 'Pause the moving list');
  });

  /* ---------- shade rail ---------- */
  const rail = document.querySelector('.rail');
  if (rail && 'IntersectionObserver' in window) {
    const links = [...rail.querySelectorAll('a')];
    const ids = links.map(a => a.getAttribute('href').slice(1));
    const io = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        const id = en.target.id;
        links.forEach(a => a.setAttribute('aria-current', String(a.getAttribute('href') === '#' + id)));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ids.forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
    const shadesTop = document.querySelector('.shades');
    const visit = document.getElementById('visit');
    const show = () => {
      const y = window.scrollY + innerHeight / 2;
      const a = shadesTop.offsetTop + shadesTop.offsetHeight, b = visit.offsetTop;
      rail.classList.toggle('show', y > a && y < b);
    };
    window.addEventListener('scroll', show, { passive: true }); show();
  }

  /* ---------- map / street view ---------- */
  const frame = document.querySelector('.frame');
  if (frame) {
    const ifr = frame.querySelector('iframe');
    frame.querySelectorAll('.ftab').forEach(btn => btn.addEventListener('click', () => {
      frame.querySelectorAll('.ftab').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      const v = btn.dataset.view;
      ifr.src = ifr.dataset[v];
      ifr.title = v === 'street' ? 'Street View of 3495 N. West St., Lima, Ohio' : 'Map of 3495 N. West St., Lima, Ohio';
    }));
  }
})();
