/* Extra sections: count-up numbers, staggered reveal, one-open-at-a-time FAQ */
(function () {
  var secs = Array.prototype.slice.call(document.querySelectorAll('.ex-section'));
  if (!secs.length) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  secs.forEach(function (s) {
    Array.prototype.forEach.call(s.querySelectorAll('.ex-stat, .ex-step, .ex-q'), function (el, i) { el.style.setProperty('--n', i); });
  });
  function count(el) {
    var to = +el.getAttribute('data-to'), loc = el.getAttribute('data-loc') || 'en-US', fmt = function (v) { return Math.round(v).toLocaleString(loc); };
    if (reduce) { el.textContent = fmt(to); return; }
    el.parentNode.style.setProperty('--g', 0);
    var t0 = performance.now(), dur = 2800;
    (function step(now) {
      var t = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - t, 5);   // fast at first, then slows right down toward the final value
      el.textContent = fmt(to * e);
      el.parentNode.style.setProperty('--g', Math.min(t * 1.15, 1).toFixed(3));   // starts white, gold fades in as the number settles
      if (t < 1) requestAnimationFrame(step);
    })(t0);
  }
  function reveal(s) {
    s.classList.add('is-in');
    Array.prototype.forEach.call(s.querySelectorAll('.ex-count'), count);
  }
  if (!('IntersectionObserver' in window)) { secs.forEach(reveal); }
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } }); }, { threshold: 0.18 });
    secs.forEach(function (s) { io.observe(s); });
  }
  var qs = Array.prototype.slice.call(document.querySelectorAll('.ex-q'));
  qs.forEach(function (q) { q.addEventListener('toggle', function () { if (q.open) qs.forEach(function (o) { if (o !== q) o.open = false; }); }); });
})();
