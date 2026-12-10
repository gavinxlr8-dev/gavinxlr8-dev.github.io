(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sec = document.querySelector(".lift");
  var rig = document.getElementById("rig");
  var shade = document.getElementById("under-shade");
  var shadow = document.getElementById("shadow");
  var wheels = document.querySelectorAll(".wheel-g");
  var marks = document.querySelectorAll(".mark");
  var items = document.querySelectorAll(".legend li");
  var meter = document.querySelector(".meter i");
  var caps = document.querySelectorAll(".cap");
  var RISE = 150;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  function render(p) {
    var l = ease(clamp((p - 0.06) / 0.46));
    rig.setAttribute("transform", "translate(0 " + (-RISE * l).toFixed(2) + ")");
    for (var i = 0; i < wheels.length; i++) {
      wheels[i].setAttribute("transform", "translate(0 " + (9 * l).toFixed(2) + ")");
    }
    shade.setAttribute("opacity", (0.9 * (1 - clamp((p - 0.42) / 0.16))).toFixed(3));
    var s = 1 - 0.3 * l;
    shadow.setAttribute("transform", "translate(600 466) scale(" + s.toFixed(3) + " 1) translate(-600 -466)");
    shadow.setAttribute("opacity", (0.28 - 0.14 * l).toFixed(3));
    for (var j = 0; j < marks.length; j++) {
      var on = p > 0.58 + j * 0.05;
      marks[j].classList.toggle("on", on);
      if (items[j]) items[j].classList.toggle("on", on);
    }
    if (meter) meter.style.transform = "scaleX(" + l.toFixed(3) + ")";
    var c = p < 0.22 ? 0 : p < 0.56 ? 1 : 2;
    for (var k = 0; k < caps.length; k++) caps[k].classList.toggle("is-on", k === c);
  }

  if (reduce) {
    sec.classList.add("static");
    render(1);
  } else {
    var queued = false;
    var update = function () {
      queued = false;
      var r = sec.getBoundingClientRect();
      var span = sec.offsetHeight - window.innerHeight;
      render(span > 0 ? clamp(-r.top / span) : 1);
    };
    var onScroll = function () {
      if (!queued) { queued = true; window.requestAnimationFrame(update); }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();
  }

  var els = document.querySelectorAll("[data-reveal]");
  if (reduce || !("IntersectionObserver" in window)) {
    for (var m = 0; m < els.length; m++) els[m].classList.add("in");
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    for (var n = 0; n < els.length; n++) io.observe(els[n]);
    // anchors jumped to before reveal should never stay hidden
    window.addEventListener("hashchange", function () {
      var t = document.getElementById(location.hash.slice(1));
      if (t) t.classList.add("in");
    });
  }
})();
