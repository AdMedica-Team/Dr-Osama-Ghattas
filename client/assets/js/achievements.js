/* Achievements — 3D coverflow: centre card in focus, neighbours tilted and fading away. */
(function () {
  var sec = document.querySelector('.ach-section.ach2');
  if (!sec) return;
  var stage = sec.querySelector('.ach-grid');
  var ctrl = sec.querySelector('.ach-slider-ctrl');
  if (!stage || !ctrl) return;
  var cards = Array.prototype.slice.call(stage.querySelectorAll('.ach-card'));
  var n = cards.length, cur = 0, timer = null, hover = false, inView = false;
  var dots = ctrl.querySelector('.ach-dots');
  var prev = ctrl.querySelector('.ach-prev'), next = ctrl.querySelector('.ach-next');
  var half = Math.floor(n / 2);
  sec.classList.add('ach-cf');

  dots.innerHTML = '';
  cards.forEach(function (c, i) {
    var d = document.createElement('button');
    d.type = 'button'; d.className = 'ach-dot';
    d.setAttribute('aria-label', (document.documentElement.lang === 'ar' ? 'الإنجاز ' : 'Achievement ') + (i + 1));
    d.addEventListener('click', function () { go(i); restart(); });
    dots.appendChild(d);
    c.addEventListener('click', function () { if (i !== cur) { go(i); restart(); } });
  });

  /* look per distance from the centre: x (in card widths), tilt (deg), scale, opacity, brightness */
  var LOOK = [
    { x: 0,    r: 0,  s: 1,    op: 1,   br: 1   },
    { x: 1.04, r: 28, s: .93,  op: 1,   br: .88 },
    { x: 1.8,  r: 38, s: .82,  op: .8,  br: .72 },
    { x: 2.4,  r: 46, s: .72,  op: .35, br: .62 },
    { x: 2.9,  r: 52, s: .64,  op: 0,   br: .55 }
  ];
  var rtlDir = getComputedStyle(document.documentElement).direction === 'rtl' ? -1 : 1;
  function look(a) {                       // continuous interpolation over the distance from the centre
    var i = Math.min(Math.floor(a), LOOK.length - 2), t = Math.min(a - i, 1), A = LOOK[i], B = LOOK[i + 1], o = {};
    for (var k in A) o[k] = A[k] + (B[k] - A[k]) * t;
    return o;
  }
  var pos = 0, anim = null, leaving = -1;                // pos: fractional index of the card at the centre (it moves along the ring)
  function layout() {
    cards.forEach(function (c, i) {
      var o = ((i - pos) % n + n + half) % n - half;      // signed distance, wraps around the ring
      var a = Math.abs(o), L = look(a), sg = (o < 0 ? -1 : 1) * rtlDir;
      c.style.setProperty('--a', Math.round(a));
      c.style.setProperty('--x', L.x * sg);
      var swing = (i === leaving && a < 1) ? 52 * Math.sin(Math.PI * a) : 0;       // extra horizontal turn while the front card swings away / in
      c.style.setProperty('--r', -(L.r + swing) * sg);          // facing the centre; passes through 0 so the card turns as it moves
      c.style.setProperty('--s', L.s);
      c.style.setProperty('--op', L.op);
      c.style.setProperty('--br', L.br);
      c.setAttribute('aria-hidden', a > 2.5 ? 'true' : 'false');
    });
  }
  function render() {
    cards.forEach(function (c, i) { var on = i === cur; c.classList.toggle('is-active', on); c.tabIndex = on ? 0 : -1; });
    for (var k = 0; k < dots.children.length; k++) dots.children[k].classList.toggle('active', k === cur);
  }
  function go(i) {
    var target = (i + n) % n, from = pos;
    var d = ((target - from) % n + n + half) % n - half;        // shortest way round the ring
    leaving = Math.round(((from % n) + n) % n) % n; cur = target; render();
    if (anim) cancelAnimationFrame(anim);
    if (reduce || !d) { pos = from + d; layout(); return; }
    var t0 = performance.now(), dur = 620;
    (function step(now) {
      var t = Math.min((now - t0) / dur, 1), e = t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;   // ease in-out
      pos = from + d * e; layout();
      if (t < 1) anim = requestAnimationFrame(step); else { pos = ((target % n) + n) % n; leaving = -1; layout(); }
    })(t0);
  }
  var rtl = getComputedStyle(document.documentElement).direction === 'rtl';
  prev.addEventListener('click', function () { go(cur - 1); restart(); });
  next.addEventListener('click', function () { go(cur + 1); restart(); });

  /* swipe / drag */
  var sx = null;
  stage.addEventListener('pointerdown', function (e) { sx = e.clientX; });
  window.addEventListener('pointerup', function (e) {
    if (sx === null) return;
    var dx = e.clientX - sx; sx = null;
    if (Math.abs(dx) > 40) { go(cur + ((dx < 0) === !rtl ? 1 : -1)); restart(); }
  });
  sec.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { (rtl ? next : prev).click(); }
    if (e.key === 'ArrowRight') { (rtl ? prev : next).click(); }
  });

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tick() { if (inView && !hover && !document.hidden) go(cur + 1); }
  function restart() { clearInterval(timer); if (!reduce) timer = setInterval(tick, 3200); }
  stage.addEventListener('mouseenter', function () { hover = true; });
  stage.addEventListener('mouseleave', function () { hover = false; });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { inView = e[0].isIntersecting; }, { threshold: 0.35 }).observe(sec);
  } else { inView = true; }
  layout(); render(); restart();
})();
