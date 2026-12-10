(function () {
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* open / closed, computed in Ohio time from the posted hours */
  var statusEls = document.querySelectorAll('.js-status');
  if (statusEls.length) {
    try {
      var parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (x) { o[x.type] = x.value; });
      var day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(o.weekday);
      var mins = (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10);
      var sched = [null, [480, 1050], [480, 1050], [480, 1050], [480, 1050], [480, 1050], [480, 720]];
      var names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      var fmt = function (m) {
        var h = Math.floor(m / 60), mm = m % 60, ap = h >= 12 ? 'pm' : 'am';
        h = h % 12 || 12;
        return h + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
      };
      var text = '', open = false;
      if (day >= 0) {
        var s = sched[day];
        if (s && mins >= s[0] && mins < s[1]) {
          open = true;
          text = 'Open now, until ' + fmt(s[1]);
        } else {
          for (var i = 0; i < 8; i++) {
            var d = (day + i) % 7, ss = sched[d];
            if (!ss || (i === 0 && mins >= ss[0])) continue;
            text = 'Closed now. Opens ' + (i === 0 ? 'today' : i === 1 ? 'tomorrow' : names[d]) + ' at ' + fmt(ss[0]);
            break;
          }
        }
      }
      if (text) {
        Array.prototype.forEach.call(statusEls, function (el) {
          el.textContent = text + ' (Ohio time)';
          if (open) el.classList.add('is-open');
        });
      }
    } catch (err) { /* keep the static hours */ }
  }

  /* reveal on scroll */
  var rv = document.querySelectorAll('.rv');
  if (reduce || !('IntersectionObserver' in window)) {
    Array.prototype.forEach.call(rv, function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    Array.prototype.forEach.call(rv, function (el) { io.observe(el); });
  }

  /* stamps hit the service card one after another */
  var card = document.querySelector('.record');
  if (card && !reduce && 'IntersectionObserver' in window) {
    card.classList.add('stamps-pending');
    var so = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { card.classList.add('stamps-in'); so.disconnect(); }
      });
    }, { threshold: 0.3 });
    so.observe(card);
  }
})();
