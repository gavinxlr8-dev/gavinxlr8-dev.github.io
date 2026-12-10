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

  /* Road film: a grey-brown haze, tire spray thrown up from below in fans of fine
     specks, a mist that thickens toward the bottom, dried water spots with dirt
     collected at their rims, and a few clean rain channels. */
  function paintGrime(ctx, w, h, seed, heavy) {
    const r = rng(seed);
    const s = Math.max(w, h) / 1400;
    const px = Math.max(1, s);
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);

    // 1. the film itself, heavier low down where the tires throw it
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, `rgba(150,142,126,${heavy ? 0.78 : 0.82})`);
    base.addColorStop(0.6, 'rgba(126,116,100,0.88)');
    base.addColorStop(1, 'rgba(94,84,70,0.95)');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // 2. uneven haze, broad and soft
    const tones = [[118, 110, 96], [84, 76, 64], [164, 156, 140], [102, 92, 78]];
    for (let i = 0; i < 90; i++) {
      const x = r() * w, y = r() * h, rad = (60 + r() * 280) * s;
      const c = tones[(r() * tones.length) | 0];
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${0.04 + r() * 0.09})`);
      g.addColorStop(1, `rgba(${c[0]},${c[1]},${c[2]},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }

    // 3. tire spray: fans of fine specks rising from below the bottom edge
    const fans = heavy ? 7 : 4;
    const perFan = heavy ? 1500 : 900;
    ctx.lineCap = 'round';
    for (let f = 0; f < fans; f++) {
      const ox = -0.1 * w + r() * 1.2 * w, oy = h + 30 * s;
      const dir = -Math.PI / 2 + (r() - 0.5) * 0.7;
      const spread = 0.35 + r() * 0.3;
      const reach = h * (0.5 + r() * 0.45);
      for (let i = 0; i < perFan; i++) {
        const a = dir + (r() + r() - 1) * spread;
        const d = reach * (1 - Math.sqrt(r()));
        const x = ox + Math.cos(a) * d, y = oy + Math.sin(a) * d;
        if (y < 0 || y > h || x < 0 || x > w) continue;
        const k = 1 - d / reach;
        const len = (0.6 + r() * 2.6 * k) * px;
        ctx.strokeStyle = `rgba(52,44,34,${0.16 + r() * 0.36})`;
        ctx.lineWidth = (0.5 + r() * 0.9 * k + 0.2) * px;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
        ctx.stroke();
      }
    }

    // 4. fine mist over everything, denser toward the bottom
    const mist = heavy ? 7000 : 3500;
    for (let i = 0; i < mist; i++) {
      const x = r() * w, y = h * Math.pow(r(), 0.45);
      const d = (0.4 + r() * 0.9) * px;
      ctx.fillStyle = r() > 0.2 ? `rgba(46,38,30,${0.12 + r() * 0.3})` : `rgba(228,220,204,${0.1 + r() * 0.2})`;
      ctx.fillRect(x, y, d, d);
    }

    // 5. dried water spots: clearer centre, dirt ring at the drying edge, faint mineral halo
    const spots = heavy ? 260 : 140;
    for (let i = 0; i < spots; i++) {
      const x = r() * w, y = h * (0.15 + 0.85 * Math.pow(r(), 0.8));
      // mostly small, a few larger; outlines wobble because a drying drop is never round
      const rad = (1.5 + Math.pow(r(), 3) * 10) * s + 0.5;
      const n = 12, pts = [];
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2, rr = rad * (0.78 + r() * 0.36);
        pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.9]);
      }
      ctx.beginPath();
      pts.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0,0,0,${0.03 + r() * 0.05})`; ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = `rgba(226,218,200,${0.04 + r() * 0.06})`; ctx.fill();
      ctx.lineWidth = (0.5 + r() * 0.7) * px;
      ctx.strokeStyle = r() > 0.4 ? `rgba(226,218,200,${0.18 + r() * 0.2})` : `rgba(58,48,36,${0.2 + r() * 0.2})`;
      ctx.stroke();
    }
    // tiny dried droplets
    for (let i = 0; i < (heavy ? 420 : 220); i++) {
      const x = r() * w, y = r() * h, rad = (0.5 + r() * 1.2) * px;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.lineWidth = 0.6;
      ctx.strokeStyle = `rgba(232,224,208,${0.12 + r() * 0.18})`; ctx.stroke();
    }

    // 6. rain channels that ran clean
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 16; i++) {
      let x = r() * w, y = -10;
      const len = h * (0.2 + r() * 0.6);
      ctx.beginPath(); ctx.moveTo(x, y);
      while (y < len) { y += 12 + r() * 22; x += (r() - 0.5) * 6; ctx.lineTo(x, y); }
      ctx.lineWidth = (0.6 + r() * 1.4) * px;
      ctx.strokeStyle = `rgba(0,0,0,${0.06 + r() * 0.1})`;
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  /* one water bead: a dark lens edge, a clear body and a specular point */
  function bead(ctx, x, y, rb) {
    ctx.fillStyle = 'rgba(30,34,36,.26)';
    ctx.beginPath(); ctx.arc(x, y + rb * 0.35, rb, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.38)';
    ctx.beginPath(); ctx.arc(x, y, rb * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.beginPath(); ctx.arc(x - rb * 0.3, y - rb * 0.35, rb * 0.28, 0, Math.PI * 2); ctx.fill();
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

    /* Erase from progress a to b. Each pass is one horizontal stroke, alternating direction.
       The blade leaves a line of water beads at the top and bottom of each stroke. */
    function erase(b) {
      if (b <= P) return;
      ctx.save();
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
        ctx.globalCompositeOperation = 'destination-out';
        const g = ctx.createLinearGradient(0, cy - bh / 2, 0, cy + bh / 2);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.1, 'rgba(0,0,0,0.85)');
        g.addColorStop(0.18, 'rgba(0,0,0,1)');
        g.addColorStop(0.9, 'rgba(0,0,0,1)');
        g.addColorStop(0.95, 'rgba(0,0,0,0.7)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x0, cy - bh / 2, x1 - x0, bh);
        ctx.globalCompositeOperation = 'source-over';
        const a = Math.max(0, x0), z = Math.min(W, x1);
        for (let x = a + Math.random() * 8; x < z; x += 5 + Math.random() * 11) {
          bead(ctx, x, cy + bh * 0.42 + (Math.random() - 0.5) * 3, 0.8 + Math.random() * 1.8);
          if (Math.random() > 0.55) bead(ctx, x + 3, cy - bh * 0.37 + (Math.random() - 0.5) * 3, 0.7 + Math.random() * 1.3);
        }
        ctx.restore();
        // the blade sits on the leading edge of the newest stroke
        const head = i % 2 ? x0 : x1;
        blade.classList.toggle('rtl', i % 2 === 1);
        blade.style.transform = `translate(${head - 6}px, ${cy - bh / 2}px) rotate(${tilt[i]}rad)`;
      }
      ctx.restore();
      P = b;
      blade.classList.add('on');
      clearTimeout(bladeTimer);
      bladeTimer = setTimeout(() => blade.classList.remove('on'), 350);
      if (P >= passes && !canvas.dataset.clearing) {
        // the glass dries: fade the beads and any stroke-edge residue out together
        canvas.dataset.clearing = '1';
        canvas.style.transition = 'opacity .9s ease';
        canvas.style.opacity = '0';
        setTimeout(() => { canvas.style.display = 'none'; blade.classList.remove('on'); }, 950);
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
    let pw = 0;
    const paint = () => {
      const r = wipe.getBoundingClientRect();
      if (Math.round(r.width) === pw) return;
      pw = Math.round(r.width);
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

  /* ---------- window tint: the shade picker darkens the car's side glass ---------- */
  const bay = document.querySelector('.tint-bay');
  if (bay) {
    const svg = bay.querySelector('.tint-car');
    const title = svg.querySelector('title');
    const num = bay.querySelector('.tint-num');
    const live = document.querySelector('.tint-live');
    const btns = [...document.querySelectorAll('.panes .pane')];
    // film darkness, how much of the cabin still reads, and how mirror-like the glass looks
    const T = {
      70: { film: 0.26, inside: 0.95, glint: 0.10 },
      50: { film: 0.46, inside: 0.68, glint: 0.12 },
      35: { film: 0.60, inside: 0.45, glint: 0.15 },
      20: { film: 0.76, inside: 0.22, glint: 0.18 },
      5:  { film: 0.93, inside: 0.05, glint: 0.22 }
    };
    let cur = 35, manual = false;
    const setVlt = (v, announce) => {
      if (v === cur) return;
      cur = v;
      const t = T[v];
      svg.style.setProperty('--film', t.film);
      svg.style.setProperty('--inside', t.inside);
      svg.style.setProperty('--glint', t.glint);
      num.textContent = v + '%';
      title.textContent = `Side view of a sedan with ${v} percent film on its side windows`;
      btns.forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.vlt === v)));
      if (announce && live) live.textContent = `${v} percent film selected`;
      if (!reduce) { svg.classList.remove('swept'); void svg.getBoundingClientRect(); svg.classList.add('swept'); }
    };
    btns.forEach(b => b.addEventListener('click', () => { manual = true; setVlt(+b.dataset.vlt, true); }));

    // scrolling through the section steps the film from 70 down to 5, until someone picks one
    if (!reduce) {
      const steps = [70, 50, 35, 20, 5];
      const sec = document.getElementById('tint');
      const onS = () => {
        if (manual) return;
        const r = sec.getBoundingClientRect();
        const p = (innerHeight * 0.6 - r.top) / (r.height * 0.7);
        setVlt(steps[Math.max(0, Math.min(4, Math.floor(p * 5)))], false);
      };
      window.addEventListener('scroll', onS, { passive: true });
      onS();
    }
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
})();
