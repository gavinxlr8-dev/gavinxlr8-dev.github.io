(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var D2R = Math.PI / 180;

  function progress(el) {
    var r = el.getBoundingClientRect();
    var span = r.height - window.innerHeight;
    if (span <= 0) return 1;
    return clamp(-r.top / span, 0, 1);
  }

  /* ---------------- hero: the swap ---------------- */
  var hero = document.getElementById("swap");
  var boom = document.getElementById("boom");
  var engine = document.getElementById("engineMove");
  var chain = document.getElementById("mainChain");
  var hook = document.getElementById("hook");
  var status = document.getElementById("swapStatus");
  var ram = {
    bo: document.getElementById("ramBarrelO"), b: document.getElementById("ramBarrel"),
    ro: document.getElementById("ramRodO"), r: document.getElementById("ramRod")
  };
  // Geometry (SVG units): boom pivots at the mast top; the engine hangs on a fixed chain under the tip.
  var P = { x: 200, y: 390 }, L = 519.8, RAM_AT = 240, B = { x: 215, y: 690 }, BARREL = 380;
  var TH0 = 55, TH1 = 25.28, CHAIN = 60, HOOK_Y = -372, HOOK_X = 200;

  function setLine(el, x1, y1, x2, y2) {
    el.setAttribute("x1", x1.toFixed(1)); el.setAttribute("y1", y1.toFixed(1));
    el.setAttribute("x2", x2.toFixed(1)); el.setAttribute("y2", y2.toFixed(1));
  }

  var lastHero = -1, seated = null;
  function drawHero(p) {
    if (p === lastHero) return;
    lastHero = p;
    var t = ease(clamp(p / 0.85, 0, 1));
    var th = TH0 + (TH1 - TH0) * t;
    var c = Math.cos(th * D2R), s = Math.sin(th * D2R);
    var tip = { x: P.x + L * c, y: P.y - L * s };
    boom.setAttribute("transform", "rotate(" + (-th).toFixed(3) + " " + P.x + " " + P.y + ")");
    var ox = tip.x - HOOK_X, oy = tip.y + CHAIN - HOOK_Y;
    engine.setAttribute("transform", "translate(" + ox.toFixed(2) + " " + oy.toFixed(2) + ")");
    var hookTop = tip.y + CHAIN - 16;
    setLine(chain, tip.x, tip.y + 18, tip.x, hookTop);
    hook.setAttribute("d", "M" + tip.x.toFixed(1) + "," + hookTop.toFixed(1) +
      " v6 c0,9 -10,9 -10,2");
    // ram: barrel from base toward the boom lug, rod the rest of the way
    var A = { x: P.x + RAM_AT * c, y: P.y - RAM_AT * s };
    var dx = A.x - B.x, dy = A.y - B.y, len = Math.hypot(dx, dy);
    var E = { x: B.x + dx / len * BARREL, y: B.y + dy / len * BARREL };
    setLine(ram.bo, B.x, B.y, E.x, E.y); setLine(ram.b, B.x, B.y, E.x, E.y);
    setLine(ram.ro, E.x - dx / len * 20, E.y - dy / len * 20, A.x, A.y);
    setLine(ram.r, E.x - dx / len * 20, E.y - dy / len * 20, A.x, A.y);
    var isSeated = p >= 0.86;
    if (isSeated !== seated) {
      seated = isSeated;
      hero.classList.toggle("is-seated", isSeated);
      status.textContent = isSeated ? "Seated on the mounts" : "Scroll to set it in";
    }
  }

  /* ---------------- towing: wrecker drives across ---------------- */
  var tow = document.getElementById("tow");
  var truck = document.getElementById("wrecker");
  var wheels = truck ? truck.querySelectorAll(".wheel") : [];
  var lastTow = -1;
  function drawTow(p) {
    if (!truck || p === lastTow) return;
    lastTow = p;
    var vw = document.documentElement.clientWidth;
    var w = truck.getBoundingClientRect().width;
    var x = -w + p * (vw + w);
    truck.style.transform = "translateX(" + x.toFixed(1) + "px)";
    var scale = w / 970;                         // px per SVG unit
    var deg = (x / (47 * scale)) / D2R;          // roll without slip, tyre radius 47
    for (var i = 0; i < wheels.length; i++) wheels[i].style.transform = "rotate(" + deg.toFixed(1) + "deg)";
  }

  /* ---------------- plate: serpentine belt ---------------- */
  // s = +1: ribbed side, inside the loop (turns clockwise). s = -1: smooth backside pulley (turns counter-clockwise).
  var PULLEYS = [
    { id: "ps", x: -115, y: -30, r: 22, s: 1 },
    { id: "wp", x: 0, y: -60, r: 28, s: -1 },
    { id: "alt", x: 120, y: -35, r: 18, s: 1 },
    { id: "ten", x: 70, y: 60, r: 14, s: -1 },
    { id: "crank", x: 0, y: 135, r: 38, s: 1 },
    { id: "ac", x: -120, y: 105, r: 24, s: 1 }
  ];
  var BELT_SPEED = 40; // SVG units per second; matches the 12-unit rib pattern moving every 0.3 s

  function beltPath(p) {
    var n = p.length, seg = [], i;
    for (i = 0; i < n; i++) {
      var A = p[i], Bp = p[(i + 1) % n];
      var dx = Bp.x - A.x, dy = Bp.y - A.y, d = Math.hypot(dx, dy), phi = Math.atan2(dy, dx);
      var k = Bp.s * Bp.r - A.s * A.r;
      var a = phi - Math.asin(k / d);
      var Rx = -Math.sin(a), Ry = Math.cos(a);
      seg.push({
        a: { x: A.x - A.s * A.r * Rx, y: A.y - A.s * A.r * Ry },
        b: { x: Bp.x - Bp.s * Bp.r * Rx, y: Bp.y - Bp.s * Bp.r * Ry }
      });
    }
    var f = function (v) { return v.toFixed(2); };
    var out = "M" + f(seg[0].a.x) + "," + f(seg[0].a.y);
    for (i = 0; i < n; i++) {
      var sg = seg[i], C = p[(i + 1) % n], nx = seg[(i + 1) % n].a;
      out += " L" + f(sg.b.x) + "," + f(sg.b.y);
      var a1 = Math.atan2(sg.b.y - C.y, sg.b.x - C.x), a2 = Math.atan2(nx.y - C.y, nx.x - C.x);
      var delta = C.s > 0 ? a2 - a1 : a1 - a2;
      delta = ((delta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      out += " A" + C.r + "," + C.r + " 0 " + (delta > Math.PI ? 1 : 0) + " " + (C.s > 0 ? 1 : 0) + " " + f(nx.x) + "," + f(nx.y);
    }
    return out + " Z";
  }

  var NS = "http://www.w3.org/2000/svg";
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var key in attrs) e.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(e);
    return e;
  }

  function buildPlate() {
    var holder = document.getElementById("pulleys");
    if (!holder) return;
    PULLEYS.forEach(function (q) {
      var g = el("g", { "class": "pulley" + (q.s < 0 ? " back" : "") }, holder);
      g.style.setProperty("--t", (2 * Math.PI * q.r / BELT_SPEED).toFixed(2) + "s");
      el("circle", { "class": "pr", cx: q.x, cy: q.y, r: q.r }, g);
      if (q.s > 0) {
        el("circle", { "class": "pg", cx: q.x, cy: q.y, r: q.r - 4 }, g);
        el("circle", { "class": "pg", cx: q.x, cy: q.y, r: Math.max(5, q.r * 0.38) }, g);
        var holes = q.id === "crank" ? 4 : 3;
        for (var h = 0; h < holes; h++) {
          var ang = h * 2 * Math.PI / holes;
          el("circle", { "class": "ph", cx: (q.x + Math.cos(ang) * q.r * 0.62).toFixed(2), cy: (q.y + Math.sin(ang) * q.r * 0.62).toFixed(2), r: q.id === "crank" ? 3 : 2.2 }, g);
        }
        if (q.id === "crank") el("line", { "class": "pm", x1: q.x, y1: q.y - q.r + 2, x2: q.x, y2: q.y - q.r + 12 }, g);
      } else {
        el("circle", { "class": "pg", cx: q.x, cy: q.y, r: q.r * 0.55 }, g);
        for (var j = 0; j < 6; j++) {
          var aj = j * Math.PI / 3;
          el("circle", { "class": "ph", cx: (q.x + Math.cos(aj) * q.r * 0.78).toFixed(2), cy: (q.y + Math.sin(aj) * q.r * 0.78).toFixed(2), r: 1.4 }, g);
        }
        el("circle", { "class": "ph", cx: q.x, cy: q.y, r: 3 }, g);
      }
    });
    var d = beltPath(PULLEYS);
    ["beltO", "belt", "beltRibs"].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.setAttribute("d", d);
    });
  }

  /* ---------------- wiring ---------------- */
  buildPlate();

  var plate = document.querySelector(".plate");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.target === plate) plate.classList.toggle("run", e.isIntersecting && !reduce);
        if (e.target === tow) tow.classList.toggle("lit", e.isIntersecting && !reduce);
      });
    }, { threshold: 0.05 });
    if (plate) io.observe(plate);
    if (tow) io.observe(tow);
  } else if (!reduce) {
    if (plate) plate.classList.add("run");
    if (tow) tow.classList.add("lit");
  }

  if (reduce) {
    // Show the finished states without scroll-driven motion.
    drawHero(1);
    var parkTow = function () { lastTow = -1; drawTow(0.5); };
    parkTow();
    window.addEventListener("resize", parkTow);
    return;
  }

  var ticking = false;
  function frame() {
    ticking = false;
    drawHero(progress(hero));
    if (tow) drawTow(progress(tow));
  }
  function request() {
    if (!ticking) { ticking = true; requestAnimationFrame(frame); }
  }
  window.addEventListener("scroll", request, { passive: true });
  window.addEventListener("resize", function () { lastHero = -1; lastTow = -1; request(); });
  frame();
})();
