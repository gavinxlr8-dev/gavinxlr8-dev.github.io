(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Open / closed, in the shop's own time zone (Lima, Ohio = America/New_York).
  const HOURS = { Mon: [8, 17], Tue: [8, 17], Wed: [8, 17], Thu: [8, 17], Fri: [8, 17], Sat: [8, 12], Sun: null };
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const NAMES = { Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' };
  const fmt = h => (h === 12 ? 'noon' : (h % 12 || 12) + (h < 12 ? ' a.m.' : ' p.m.'));
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    }).formatToParts(new Date()).map(x => [x.type, x.value]));
    const day = p.weekday;
    const t = (Number(p.hour) % 24) + Number(p.minute) / 60;
    const today = HOURS[day];
    let msg, open = false;
    if (today && t >= today[0] && t < today[1]) { open = true; msg = `Open now · until ${fmt(today[1])}`; }
    else if (today && t < today[0]) { msg = `Closed now · opens ${fmt(today[0])} today`; }
    else {
      const i = DAYS.indexOf(day);
      for (let k = 1; k <= 7; k++) {
        const d = DAYS[(i + k) % 7];
        if (HOURS[d]) { msg = `Closed now · opens ${k === 1 ? 'tomorrow' : NAMES[d]} at ${fmt(HOURS[d][0])}`; break; }
      }
    }
    document.querySelectorAll('[data-status]').forEach(el => {
      el.textContent = msg;
      el.parentElement.dataset.open = String(open);
    });
    document.querySelectorAll(`[data-day="${day}"]`).forEach(r => r.classList.add('is-today'));
  } catch (e) { /* keep the printed hours */ }

  // Things that "cut in" when they reach the screen.
  const targets = document.querySelectorAll('[data-cut]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-cut'); io.unobserve(e.target); }
      });
    }, { threshold: 0.2 });
    targets.forEach(el => io.observe(el));
  } else {
    targets.forEach(el => el.classList.add('is-cut'));
  }

  // Map: from above / street level.
  const map = document.querySelector('[data-map]');
  const views = document.querySelectorAll('[data-view]');
  views.forEach(b => b.addEventListener('click', () => {
    const v = b.dataset.view;
    if (!map || !map.dataset[v]) return;
    map.src = map.dataset[v];
    map.title = v === 'street'
      ? 'Street View of 1805 McClain Rd, Lima, Ohio'
      : 'Satellite map of 1805 McClain Rd, Lima, Ohio';
    views.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  }));

  // The hero lawn drifts slower than the page, like ground seen from a rising camera.
  if (!reduce) {
    const lawn = document.querySelector('.lawn--hero');
    let ticking = false;
    addEventListener('scroll', () => {
      if (ticking || !lawn) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = Math.min(scrollY, innerHeight * 1.2);
        lawn.style.translate = `0 ${(y * 0.28).toFixed(1)}px`;
        ticking = false;
      });
    }, { passive: true });
  }
})();
