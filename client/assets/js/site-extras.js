/* ══════════════════════════════════════════════════════════════
   Dr. Osama Ghattas — shared page behaviour (AR + EN)
   · Achievements: cards reveal on scroll + horizontal slider
   · English WhatsApp booking form
   Works in both RTL and LTR.
══════════════════════════════════════════════════════════════ */
(function () {
  var isRTL = document.documentElement.dir === 'rtl';
  var isAR  = (document.documentElement.lang || '').indexOf('ar') === 0;

  /* ── Achievements: reveal cards as they come into view ── */
  (function () {
    var sec = document.querySelector('.ach-section');
    if (!sec) return;
    var cards = sec.querySelectorAll('.ach-card');
    if (!cards.length) return;
    if (!('IntersectionObserver' in window)) return;          // cards stay visible
    sec.classList.add('ach-anim');
    var io = new IntersectionObserver(function (entries) {
      // cards arriving together come in one after another (in reading order)
      var n = 0;
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target, d = 250 + n++ * 140;
        setTimeout(function () { el.classList.add('is-in'); }, d);
        io.unobserve(el);
      });
    }, { threshold: 0.2 });
    cards.forEach(function (c) { io.observe(c); });
  })();

  /* ── Achievements slider: snap track + arrows, dots, autoplay ── */
  (function () {
    var sec   = document.querySelector('.ach-section');
    var track = sec && sec.querySelector('.ach-grid');
    var ctrl  = sec && sec.querySelector('.ach-slider-ctrl');
    if (!track || !ctrl) return;
    if (sec.classList.contains('ach2')) return;   /* coverflow (achievements.js) drives this one */
    var cards = Array.prototype.slice.call(track.querySelectorAll('.ach-card'));
    var dotsWrap = ctrl.querySelector('.ach-dots');
    var prev = ctrl.querySelector('.ach-prev'), next = ctrl.querySelector('.ach-next');
    var cur = 0, last = 0, timer = null, inView = false, hover = false;

    function startEdge(el) { var r = el.getBoundingClientRect(); return isRTL ? r.right : r.left; }
    function span(fromCard) {                       // width from a card's start to the end of the last card
      var end = cards[cards.length - 1].getBoundingClientRect();
      return isRTL ? startEdge(fromCard) - end.left : end.right - startEdge(fromCard);
    }
    function calcLast() {
      var w = track.clientWidth;
      for (var i = 0; i < cards.length; i++) if (span(cards[i]) <= w + 2) return i;
      return cards.length - 1;
    }
    function mark() { var ds = dotsWrap.children; for (var k = 0; k < ds.length; k++) ds[k].classList.toggle('active', k === cur); }
    function buildDots() {
      last = calcLast();
      dotsWrap.innerHTML = '';
      for (var i = 0; i <= last; i++) {
        var d = document.createElement('button');
        d.type = 'button'; d.className = 'ach-dot';
        d.setAttribute('aria-label', (isAR ? 'الشريحة ' : 'Slide ') + (i + 1));
        d.addEventListener('click', (function (k) { return function () { go(k); restart(); }; })(i));
        dotsWrap.appendChild(d);
      }
      ctrl.style.display = last ? '' : 'none';
      if (cur > last) cur = last;
      mark();
    }
    function go(i, wrap) {
      if (i > last) i = wrap ? 0 : last;
      if (i < 0)    i = wrap ? last : 0;
      cur = i;
      track.scrollBy({ left: startEdge(cards[cur]) - startEdge(track), behavior: 'smooth' });
      mark();
    }
    function nearest() {
      var edge = startEdge(track), best = 0, bd = Infinity;
      for (var i = 0; i <= last; i++) { var dd = Math.abs(startEdge(cards[i]) - edge); if (dd < bd) { bd = dd; best = i; } }
      return best;
    }
    var st, rt;
    track.addEventListener('scroll', function () { clearTimeout(st); st = setTimeout(function () { cur = nearest(); mark(); }, 120); });
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(buildDots, 150); });
    next.addEventListener('click', function () { go(cur + 1, true); restart(); });
    prev.addEventListener('click', function () { go(cur - 1, true); restart(); });
    track.addEventListener('mouseenter', function () { hover = true; });
    track.addEventListener('mouseleave', function () { hover = false; });
    track.addEventListener('touchstart', function () { restart(); }, { passive: true });

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function tick() { if (inView && !hover && !document.hidden) go(cur + 1, true); }
    function restart() { clearInterval(timer); if (!reduce) timer = setInterval(tick, 4500); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { inView = e[0].isIntersecting; }, { threshold: 0.35 }).observe(sec);
    } else { inView = true; }
    buildDots(); restart();
  })();

  /* ── English WhatsApp booking form ── */
  (function () {
    var f = document.getElementById('waFormEn');
    if (!f) return;
    var WA_NUMBER = '201201118082';
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      ['name', 'area'].forEach(function (n) {
        var el = f[n];
        if (!el.value.trim()) { el.classList.add('error'); ok = false; } else el.classList.remove('error');
      });
      if (!ok) return;
      var lines = ["Hello, I'd like to book a consultation with Dr. Osama Ghattas.", 'Name: ' + f.name.value.trim()];
      if (f.phone.value.trim()) lines.push('Mobile: ' + f.phone.value.trim());
      lines.push('Consultation area: ' + f.area.value);
      window.open('https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(lines.join('\n')), '_blank', 'noopener');
    });
  })();
})();

/* ── Doctor videos: swap the thumbnail for the YouTube player on click ── */
(function () {
  var playing = null;   // { btn, box }
  function stop() {
    if (!playing) return;
    playing.box.parentNode.replaceChild(playing.btn, playing.box);
    playing = null;
  }
  Array.prototype.forEach.call(document.querySelectorAll('.dv-card[data-yt]'), function (btn) {
    btn.addEventListener('click', function () {
      // YouTube refuses embeds without a referrer (Error 153) — e.g. when the page
      // is opened straight from disk (file://). Open the video on YouTube instead.
      if (location.protocol === 'file:') {
        window.open('https://www.youtube.com/watch?v=' + btn.getAttribute('data-yt'), '_blank', 'noopener');
        return;
      }
      stop();
      var box = document.createElement('div');
      box.className = 'dv-card is-playing';
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube.com/embed/' + btn.getAttribute('data-yt') + '?autoplay=1&playsinline=1&rel=0&modestbranding=1&origin=' + encodeURIComponent(location.origin);
      f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.title = btn.getAttribute('aria-label') || 'YouTube video';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      f.allowFullscreen = true;
      box.appendChild(f);
      btn.parentNode.replaceChild(box, btn);
      playing = { btn: btn, box: box };
    });
  });
})();

/* ── Booking form: brand-styled dropdown (the native <select> stays as the
      source of truth, hidden, so validation + WhatsApp message keep working) ── */
(function () {
  var selects = document.querySelectorAll('.wa-band-form select');
  Array.prototype.forEach.call(selects, function (sel, si) {
    var wrap = document.createElement('div');
    wrap.className = 'bs-wrap';
    sel.parentNode.insertBefore(wrap, sel);
    wrap.appendChild(sel);
    sel.classList.add('bs-native');
    sel.tabIndex = -1;
    sel.setAttribute('aria-hidden', 'true');

    var listId = 'bsList' + si;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'bs-trigger';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', listId);
    var lbl = document.querySelector('label[for="' + sel.id + '"]');
    if (lbl) { lbl.id = lbl.id || sel.id + 'Lbl'; btn.setAttribute('aria-labelledby', lbl.id + ' ' + sel.id + 'Val'); }
    var val = document.createElement('span');
    val.className = 'bs-value';
    val.id = sel.id + 'Val';
    btn.appendChild(val);
    wrap.appendChild(btn);
    if (lbl) lbl.addEventListener('click', function (e) { e.preventDefault(); btn.focus(); });

    var list = document.createElement('ul');
    list.className = 'bs-list';
    list.id = listId;
    list.setAttribute('role', 'listbox');
    list.hidden = true;
    var items = Array.prototype.map.call(sel.options, function (o, i) {
      var li = document.createElement('li');
      li.setAttribute('role', 'option');
      li.textContent = o.textContent;
      li.dataset.i = i;
      if (!o.value) li.classList.add('bs-placeholder');
      list.appendChild(li);
      return li;
    });
    wrap.appendChild(list);

    var active = -1;
    function sync() {
      var i = sel.selectedIndex;
      val.textContent = sel.options[i] ? sel.options[i].textContent : '';
      btn.classList.toggle('is-empty', !sel.value);
      items.forEach(function (li, k) { li.setAttribute('aria-selected', k === i ? 'true' : 'false'); });
    }
    function setActive(k) {
      if (active > -1) items[active].classList.remove('is-active');
      active = Math.max(0, Math.min(items.length - 1, k));
      items[active].classList.add('is-active');
      items[active].scrollIntoView({ block: 'nearest' });
    }
    function open() {
      if (!list.hidden) return;
      list.hidden = false;
      wrap.classList.add('is-open');
      var band = wrap.closest('.wa-band'); if (band) band.classList.add('bs-raised');
      btn.setAttribute('aria-expanded', 'true');
      setActive(sel.selectedIndex > 0 ? sel.selectedIndex : 1);
      document.addEventListener('mousedown', outside);
    }
    function close() {
      if (list.hidden) return;
      list.hidden = true;
      wrap.classList.remove('is-open');
      var band = wrap.closest('.wa-band'); if (band) band.classList.remove('bs-raised');
      btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('mousedown', outside);
    }
    function outside(e) { if (!wrap.contains(e.target)) close(); }
    function choose(k) {
      sel.selectedIndex = k;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
      if (sel.value) sel.classList.remove('error');
      sync(); close(); btn.focus();
    }

    btn.addEventListener('click', function () { list.hidden ? open() : close(); });
    btn.addEventListener('keydown', function (e) {
      var k = e.key;
      if (list.hidden) {
        if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'Enter' || k === ' ') { e.preventDefault(); open(); }
        return;
      }
      if (k === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (k === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (k === 'Home') { e.preventDefault(); setActive(0); }
      else if (k === 'End') { e.preventDefault(); setActive(items.length - 1); }
      else if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(active); }
      else if (k === 'Escape' || k === 'Tab') { close(); }
    });
    list.addEventListener('mousemove', function (e) {
      var li = e.target.closest('li'); if (li) setActive(+li.dataset.i);
    });
    list.addEventListener('click', function (e) {
      var li = e.target.closest('li'); if (li) choose(+li.dataset.i);
    });

    // mirror the form's validation state (.error is set on the native select)
    new MutationObserver(function () { btn.classList.toggle('error', sel.classList.contains('error')); })
      .observe(sel, { attributes: true, attributeFilter: ['class'] });
    sel.addEventListener('change', sync);
    if (sel.form) sel.form.addEventListener('reset', function () { setTimeout(sync, 0); });
    sync();
  });
})();

/* ── Footer: hotline number counts up when the footer comes into view ── */
(function () {
  var foot = document.getElementById('contact');
  var num = foot && foot.querySelector('.ogf-number');
  if (!num || !('IntersectionObserver' in window)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var target = parseInt(num.textContent.replace(/\D/g, ''), 10);
  if (!target) return;
  var final = num.textContent;
  var io = new IntersectionObserver(function (e) {
    if (!e[0].isIntersecting) return;
    io.disconnect();
    var t0 = null, dur = 1500, delay = 300;
    function step(ts) {
      if (t0 === null) t0 = ts + delay;
      var p = Math.max(0, Math.min(1, (ts - t0) / dur));
      var eased = 1 - Math.pow(1 - p, 4);
      num.textContent = p < 1 ? String(Math.round(target * eased)) : final;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }, { threshold: 0.3 });
  io.observe(foot);
})();

/* ── About: Dr. Osama's welcome clip, on the spinning play badge over his photo.
      It plays by itself once per page load, as soon as the About section reaches
      the screen. Browsers block sound until the visitor has
      clicked/tapped/pressed a key on the page; then it starts on the visitor's
      first tap anywhere, as long as the About section is still on screen.
      The badge plays/pauses it at any time. ── */
(function () {
  var btn = document.querySelector('.voice-btn[data-audio][data-autoplay]');
  if (!btn || !('IntersectionObserver' in window)) return;
  var audio = new Audio(btn.getAttribute('data-audio'));
  audio.preload = 'auto';
  // Watch the section's top edge entering the screen (not a share of it: the
  // section is taller than a phone screen; and not the heading: its entrance
  // animation keeps it hidden and shifted until it is revealed).
  var section = btn.closest('section') || btn;
  var reached = false, inSection = false, done = false;
  var GESTURES = ['pointerdown', 'keydown', 'touchend'];
  function set(on) { btn.classList.toggle('is-playing', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false'); }
  audio.addEventListener('play', function () {
    done = true; set(true);
    GESTURES.forEach(function (t) { document.removeEventListener(t, onGesture, true); });
  });
  audio.addEventListener('pause', function () { set(false); });
  audio.addEventListener('ended', function () { set(false); });
  btn.addEventListener('click', function () {
    if (audio.paused) { done = true; audio.currentTime = audio.ended ? 0 : audio.currentTime; audio.play(); }
    else audio.pause();
  });
  function play() {
    if (done) return;
    var p = audio.play();
    if (p && p.catch) p.catch(function () {});   // blocked: wait for the first tap
  }
  function onGesture() { if (reached && inSection) play(); }
  GESTURES.forEach(function (t) { document.addEventListener(t, onGesture, true); });
  new IntersectionObserver(function (entries) {
    if (entries[0].isIntersecting && !reached) { reached = true; play(); }
  }, { threshold: 0, rootMargin: '0px 0px -30% 0px' }).observe(section);
  new IntersectionObserver(function (entries) {
    inSection = entries[0].isIntersecting;
  }, { threshold: 0 }).observe(section);
})();

/* ── About: rotate the front portrait between matching cut-out photos ── */
(function () {
  var base = document.querySelector('.about-stage img.about-cutout[data-alts]');
  if (!base) return;
  var srcs = [base.getAttribute('src')].concat(base.getAttribute('data-alts').split(','));
  if (srcs.length < 2) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var layers = [base];
  srcs.slice(1).forEach(function (src) {
    var img = base.cloneNode(false);
    img.removeAttribute('data-alts');
    img.setAttribute('src', src);
    img.setAttribute('alt', '');
    img.setAttribute('aria-hidden', 'true');
    img.classList.add('about-cutout--alt');
    base.parentNode.insertBefore(img, base.nextSibling);
    layers.push(img);
  });
  function place() {
    if (getComputedStyle(base).position === 'absolute') {   // desktop: CSS positions every layer
      for (var j = 1; j < layers.length; j++) { var t = layers[j].style; t.left = t.top = t.width = t.height = ''; }
      return;
    }
    for (var i = 1; i < layers.length; i++) {
      var s = layers[i].style;
      s.left = base.offsetLeft + 'px'; s.top = base.offsetTop + 'px';
      s.width = base.offsetWidth + 'px'; s.height = base.offsetHeight + 'px';
    }
  }
  if (base.complete) place(); else base.addEventListener('load', place);
  window.addEventListener('resize', place);
  if (reduce) return;
  var cur = 0, timer = null;
  function next() {
    // smooth overlapping crossfade: the old photo leaves quickly, the new one
    // arrives with a short delay (CSS), so the two outlines barely overlap
    var n = (cur + 1) % layers.length;
    layers[cur].classList.remove('is-front');
    layers[n].classList.add('is-front');
    cur = n;
  }
  layers[0].classList.add('is-front');
  base.parentNode.classList.add('is-rotating');
  new IntersectionObserver(function (e) {
    if (e[0].isIntersecting) { place(); if (!timer) timer = setInterval(next, 4500); }
    else if (timer) { clearInterval(timer); timer = null; }
  }).observe(base);
})();

/* ── About: light up the expertise chips one after another (pauses while the visitor hovers) ── */
(function () {
  var list = document.querySelector('.about-v2-specs');
  if (!list) return;
  var items = list.querySelectorAll('li');
  if (items.length < 2) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var i = -1, timer = null, hovering = false;
  function step() {
    if (hovering) return;
    if (i >= 0) items[i].classList.remove('is-lit');
    i = (i + 1) % items.length;
    items[i].classList.add('is-lit');
  }
  function start() { if (!timer) { step(); timer = setInterval(step, 1600); } }
  function stop() { clearInterval(timer); timer = null; if (i >= 0) items[i].classList.remove('is-lit'); }
  list.addEventListener('mouseenter', function () { hovering = true; if (i >= 0) items[i].classList.remove('is-lit'); });
  list.addEventListener('mouseleave', function () { hovering = false; });
  new IntersectionObserver(function (e) { e[0].isIntersecting ? start() : stop(); }, { threshold: 0.3 }).observe(list);
})();
