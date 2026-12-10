(function () {
  "use strict";
  document.documentElement.classList.add("js");

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var els = document.querySelectorAll("[data-reveal]");
  if (reduce || !("IntersectionObserver" in window)) {
    for (var m = 0; m < els.length; m++) els[m].classList.add("in");
    return;
  }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  for (var n = 0; n < els.length; n++) io.observe(els[n]);
  // anchors jumped to before reveal (hero part links) should never stay hidden
  function showTarget() {
    var t = document.getElementById(location.hash.slice(1));
    if (t) t.classList.add("in");
  }
  window.addEventListener("hashchange", showTarget);
  if (location.hash) showTarget();
})();
