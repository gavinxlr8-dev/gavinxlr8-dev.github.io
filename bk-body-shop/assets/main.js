/* B&K Body Shop preview: drives the panel drawing from scroll position. */
(function () {
  var draw = window.PanelDrawing && window.PanelDrawing.draw;
  if (!draw) return;

  var hero = document.getElementById("panel");
  var big = document.getElementById("panel-lg");
  var label = document.getElementById("stage-label");
  var steps = Array.prototype.slice.call(document.querySelectorAll(".step"));
  var names = ["01 \u00b7 Damage", "02 \u00b7 Pulled", "03 \u00b7 Filled + primed", "04 \u00b7 Painted"];
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var heroT = 0, bigT = 0, ticking = false, introDone = false;

  // Sharp canvases on high-DPI screens; keeps each canvas's original aspect ratio.
  function fit(c) {
    var w0 = c.getBoundingClientRect().width;
    if (!w0) return;
    var ratio = parseFloat(c.getAttribute("data-ratio")) || c.height / c.width;
    c.setAttribute("data-ratio", ratio);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(w0 * dpr);
    c.height = Math.round(c.width * ratio);
    c.setAttribute("data-dpr", dpr);
  }

  function update() {
    ticking = false;
    // Hero drawing advances 0 -> 3 as the hero scrolls out of view.
    var hr = hero.getBoundingClientRect();
    heroT = Math.max(0, Math.min(3, (-hr.top / Math.max(1, hr.height)) * 3.2));

    // Process drawing follows the step nearest the middle of the screen.
    var mid = window.innerHeight * 0.5, best = 0, bestD = Infinity;
    steps.forEach(function (s, i) {
      var r = s.getBoundingClientRect();
      var d = Math.abs((r.top + r.bottom) / 2 - mid);
      if (d < bestD) { bestD = d; best = i; }
    });
    steps.forEach(function (s, i) { s.classList.toggle("active", i === best); });

    if (reduce) bigT = best;
    else {
      bigT += (best - bigT) * 0.18;
      if (Math.abs(best - bigT) > 0.01) requestTick(); else bigT = best;
    }

    if (introDone) {
      draw(hero, heroT);
      label.textContent = names[Math.round(Math.min(3, heroT))];
    }
    draw(big, bigT);
  }

  function requestTick() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }

  function resize() { fit(hero); fit(big); update(); }

  // Intro: play the hero drawing 0 -> 3 -> 0 once on load so the visitor sees it work.
  function intro() {
    if (reduce) { introDone = true; update(); return; }
    var t0 = performance.now(), dur = 4200;
    (function loop(now) {
      var p = (now - t0) / dur;
      if (p >= 1 || window.scrollY > 40) { introDone = true; update(); return; }
      var v = p < 0.6 ? (p / 0.6) * 3 : 3 * (1 - (p - 0.6) / 0.4);
      draw(hero, v);
      label.textContent = names[Math.round(Math.min(3, v))];
      requestAnimationFrame(loop);
    })(t0);
  }

  window.addEventListener("scroll", requestTick, { passive: true });
  window.addEventListener("resize", resize);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  resize();
  intro();
})();
