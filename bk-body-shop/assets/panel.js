/* B&K Body Shop: animated panel cross-section.
   One drawn mechanism: a steel body panel seen edge-on, moving through
   four repair stages as t goes 0 -> 3 (damage, pull, fill/prime, paint).
   Exposes window.PanelDrawing.draw(canvas, t). */
(function () {
  var C = {
    bg: "#1b2027", grid: "#232a33", steel: "#9aa4b1", steelHi: "#cfd6df",
    filler: "#d9c9a3", primer: "#7c8794", base: "#c8372d", clear: "rgba(255,255,255,.55)",
    amber: "#f0b429", label: "#9aa4b1", dim: "#4a5360"
  };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function ease(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }

  // Panel surface height at normalized x (0..1). dentDepth in px.
  function surface(x, dentDepth) {
    var d = (x - 0.5) / 0.16;
    return dentDepth * Math.exp(-d * d);
  }

  function draw(canvas, t) {
    var ctx = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height;
    var s = W / 640; // scale everything from a 640-wide design
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);

    // blueprint grid
    ctx.strokeStyle = C.grid; ctx.lineWidth = 1;
    for (var gx = 0; gx <= W; gx += 32 * s) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
    for (var gy = 0; gy <= H; gy += 32 * s) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

    var x0 = 60 * s, x1 = W - 60 * s, span = x1 - x0;
    var baseY = H * 0.52;
    var steelT = 10 * s;

    // stage progress
    var pull = ease(t - 0.15);          // 0..1 during stage 1
    var fill = ease((t - 1.15) * 1.4);  // filler grows
    var prime = ease((t - 1.75) * 1.6); // primer
    var paint = ease((t - 2.15) * 1.4); // basecoat
    var gloss = ease((t - 2.7) * 2.5);  // clear + shine

    var dent = 64 * s * (1 - pull * 0.86); // residual low spot after pulling
    var N = 120;

    function yAt(i) { return baseY + surface(i / N, dent); }
    function xAt(i) { return x0 + span * i / N; }

    // --- steel panel (filled band) ---
    ctx.beginPath();
    for (var i = 0; i <= N; i++) { var px = xAt(i), py = yAt(i); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    for (i = N; i >= 0; i--) ctx.lineTo(xAt(i), yAt(i) + steelT);
    ctx.closePath();
    var g = ctx.createLinearGradient(0, baseY - 10 * s, 0, baseY + 80 * s);
    g.addColorStop(0, C.steelHi); g.addColorStop(1, C.steel);
    ctx.fillStyle = g; ctx.fill();

    // hatch on steel
    ctx.save(); ctx.clip();
    ctx.strokeStyle = "rgba(20,24,29,.25)"; ctx.lineWidth = 1;
    for (var hx = x0 - 100 * s; hx < x1 + 100 * s; hx += 7 * s) {
      ctx.beginPath(); ctx.moveTo(hx, baseY - 20 * s); ctx.lineTo(hx + 90 * s, baseY + 100 * s); ctx.stroke();
    }
    ctx.restore();

    // factory line (dashed target)
    ctx.setLineDash([6 * s, 6 * s]); ctx.strokeStyle = C.amber; ctx.lineWidth = 1.5 * s;
    ctx.beginPath(); ctx.moveTo(x0, baseY); ctx.lineTo(x1, baseY); ctx.stroke();
    ctx.setLineDash([]);

    // --- layers stacked on top: filler -> primer -> base -> clear ---
    // each layer is a band whose top edge lerps toward a flat line.
    function layer(prevTop, thick, amt, color) {
      var tops = [];
      for (var k = 0; k <= N; k++) {
        var p = prevTop[k];
        tops.push(p - thick * amt);
      }
      if (amt <= 0.001) return prevTop;
      ctx.beginPath();
      for (k = 0; k <= N; k++) { k ? ctx.lineTo(xAt(k), tops[k]) : ctx.moveTo(xAt(k), tops[k]); }
      for (k = N; k >= 0; k--) ctx.lineTo(xAt(k), prevTop[k]);
      ctx.closePath(); ctx.fillStyle = color; ctx.fill();
      return tops;
    }

    var top = [];
    for (i = 0; i <= N; i++) top.push(yAt(i));

    // filler: fills the low spot up to the factory line (only inside the dent)
    if (fill > 0) {
      var fTop = [];
      for (i = 0; i <= N; i++) {
        var depth = top[i] - baseY; // >0 inside the dent
        fTop.push(top[i] - Math.max(0, depth) * fill);
      }
      ctx.beginPath();
      for (i = 0; i <= N; i++) { i ? ctx.lineTo(xAt(i), fTop[i]) : ctx.moveTo(xAt(i), fTop[i]); }
      for (i = N; i >= 0; i--) ctx.lineTo(xAt(i), top[i]);
      ctx.closePath(); ctx.fillStyle = C.filler; ctx.fill();
      top = fTop;
    }
    top = layer(top, 7 * s, prime, C.primer);
    top = layer(top, 8 * s, paint, C.base);
    top = layer(top, 4 * s, gloss, C.clear);

    // outline of current top surface
    ctx.strokeStyle = "rgba(255,255,255,.65)"; ctx.lineWidth = 1.2 * s;
    ctx.beginPath();
    for (i = 0; i <= N; i++) { i ? ctx.lineTo(xAt(i), top[i]) : ctx.moveTo(xAt(i), top[i]); }
    ctx.stroke();

    // --- tools / annotations per stage ---
    var cx = x0 + span * 0.5;
    // Labels are sized in CSS pixels (11px) so they stay readable on phones.
    var dpr = parseFloat(canvas.getAttribute("data-dpr")) || 1;
    var fs = Math.round(11 * dpr);
    ctx.font = "700 " + fs + "px JetBrains Mono, monospace";
    ctx.textBaseline = "middle";

    // stage 0: impact arrow + depth gauge
    var a0 = clamp(1 - Math.abs(t - 0) * 1.6, 0, 1);
    if (a0 > 0) {
      ctx.globalAlpha = a0;
      arrow(ctx, cx, baseY - 150 * s, cx, baseY - 26 * s, "#c8372d");
      ctx.fillStyle = C.label; ctx.fillText("IMPACT", cx + 14 * s, baseY - 140 * s);
      dim(ctx, cx + 110 * s, baseY, baseY + dent, "DEPTH " + Math.round(dent / s / 8) + " mm", s);
      ctx.globalAlpha = 1;
    }

    // stage 1: puller tabs pulling up
    var a1 = clamp(1 - Math.abs(t - 1) * 1.4, 0, 1);
    if (a1 > 0) {
      ctx.globalAlpha = a1;
      [-0.06, 0, 0.06].forEach(function (o) {
        var px = cx + span * o, py = baseY + surface(0.5 + o, dent) - 6 * s;
        ctx.fillStyle = C.amber; ctx.fillRect(px - 6 * s, py - 6 * s, 12 * s, 6 * s);
        ctx.strokeStyle = C.amber; ctx.lineWidth = 2 * s;
        ctx.beginPath(); ctx.moveTo(px, py - 6 * s); ctx.lineTo(px, baseY - 120 * s); ctx.stroke();
      });
      ctx.fillStyle = C.amber; ctx.fillRect(cx - span * 0.1, baseY - 128 * s, span * 0.2, 10 * s);
      arrow(ctx, cx, baseY - 132 * s, cx, baseY - 180 * s, C.amber);
      ctx.fillStyle = C.label; ctx.fillText("PULL TABS", cx + span * 0.11, baseY - 124 * s);
      ctx.globalAlpha = 1;
    }

    // stage 2: sanding block sweeping across
    var a2 = clamp(1 - Math.abs(t - 2) * 1.4, 0, 1);
    if (a2 > 0) {
      ctx.globalAlpha = a2;
      var sweep = Math.sin((t - 1.5) * Math.PI * 2) * span * 0.18;
      var bx = cx + sweep, by = baseY - 22 * s;
      ctx.fillStyle = "#3a434f"; ctx.fillRect(bx - 70 * s, by - 26 * s, 140 * s, 22 * s);
      ctx.fillStyle = C.filler; ctx.fillRect(bx - 70 * s, by - 4 * s, 140 * s, 4 * s);
      ctx.fillStyle = C.label; ctx.fillText("LONG BLOCK", bx - 70 * s, by - 40 * s);
      ctx.globalAlpha = 1;
    }

    // stage 3: spray fan
    var a3 = clamp(1 - Math.abs(t - 3) * 1.4, 0, 1);
    if (a3 > 0) {
      ctx.globalAlpha = a3;
      var nx = cx - span * 0.05 + Math.sin(t * 6) * span * 0.08, ny = baseY - 170 * s;
      var fan = ctx.createLinearGradient(nx, ny, nx, baseY - 20 * s);
      fan.addColorStop(0, "rgba(200,55,45,.55)"); fan.addColorStop(1, "rgba(200,55,45,0)");
      ctx.fillStyle = fan;
      ctx.beginPath(); ctx.moveTo(nx - 6 * s, ny); ctx.lineTo(nx - 90 * s, baseY - 20 * s);
      ctx.lineTo(nx + 90 * s, baseY - 20 * s); ctx.lineTo(nx + 6 * s, ny); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C.steelHi; ctx.fillRect(nx - 10 * s, ny - 22 * s, 20 * s, 22 * s);
      ctx.fillStyle = C.label; ctx.fillText("BASE + CLEAR", nx + 18 * s, ny - 10 * s);
      // gloss highlight
      if (gloss > 0) {
        ctx.globalAlpha = a3 * gloss;
        var hg = ctx.createLinearGradient(x0, 0, x1, 0);
        hg.addColorStop(0, "rgba(255,255,255,0)"); hg.addColorStop(0.5, "rgba(255,255,255,.9)"); hg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.strokeStyle = hg; ctx.lineWidth = 2 * s;
        ctx.beginPath(); ctx.moveTo(x0, top[0] + 2 * s); ctx.lineTo(x1, top[N] + 2 * s); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // legend
    // legend: wraps to a second row when the canvas is narrow
    var ly = H - 56 * s, lx = x0, rowH = fs * 1.9, sw = fs;
    [["STEEL", C.steel, 1], ["FILLER", C.filler, fill], ["PRIMER", C.primer, prime], ["BASE", C.base, paint], ["CLEAR", "#e6e9ee", gloss]]
      .forEach(function (it) {
        var w = sw + fs * 0.6 + ctx.measureText(it[0]).width;
        if (lx > x0 && lx + w > x1) { lx = x0; ly += rowH; }
        ctx.globalAlpha = 0.35 + 0.65 * clamp(it[2], 0, 1);
        ctx.fillStyle = it[1]; ctx.fillRect(lx, ly - sw / 2, sw, sw);
        ctx.fillStyle = C.label; ctx.fillText(it[0], lx + sw + fs * 0.6, ly);
        lx += w + fs * 1.6;
      });
    ctx.globalAlpha = 1;

    // header line (shortened when the canvas is narrow)
    var head = "SECTION A-A  /  DOOR SKIN  /  NOT TO SCALE";
    if (ctx.measureText(head).width > span) head = "SECTION A-A / DOOR SKIN";
    ctx.fillStyle = C.dim; ctx.fillText(head, x0, 34 * s);
  }

  function arrow(ctx, xa, ya, xb, yb, color) {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xb, yb); ctx.stroke();
    var ang = Math.atan2(yb - ya, xb - xa), h = 12;
    ctx.beginPath(); ctx.moveTo(xb, yb);
    ctx.lineTo(xb - h * Math.cos(ang - 0.45), yb - h * Math.sin(ang - 0.45));
    ctx.lineTo(xb - h * Math.cos(ang + 0.45), yb - h * Math.sin(ang + 0.45));
    ctx.closePath(); ctx.fill();
  }

  function dim(ctx, x, ya, yb, text, s) {
    if (yb - ya < 4) return;
    ctx.strokeStyle = "#9aa4b1"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, ya); ctx.lineTo(x, yb);
    ctx.moveTo(x - 6 * s, ya); ctx.lineTo(x + 6 * s, ya);
    ctx.moveTo(x - 6 * s, yb); ctx.lineTo(x + 6 * s, yb); ctx.stroke();
    ctx.fillStyle = "#9aa4b1"; ctx.fillText(text, x + 10 * s, (ya + yb) / 2);
  }

  window.PanelDrawing = { draw: draw };
})();
