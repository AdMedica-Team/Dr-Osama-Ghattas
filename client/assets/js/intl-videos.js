/* International videos: featured player + 3 live mini cards. All autoplay muted in place; click a mini card to swap it with the featured one. */
(function () {
  var secBg = document.getElementById('intl-videos');
  if (secBg) { var q = (location.search.match(/[?&]bg=(\w+)/) || [])[1]; secBg.setAttribute('data-bg', ['map', 'photo', 'wall'].indexOf(q) > -1 ? q : 'map'); }
  var stage = document.querySelector('#intl-videos .dv-stage');
  if (!stage) return;
  var mainBox = stage.querySelector('.dv-main-frame'), mainF = mainBox.querySelector('iframe');
  var tagEl = stage.querySelector('.dv-main-tag'), titleEl = stage.querySelector('.dv-main-title');
  var minis = Array.prototype.slice.call(stage.querySelectorAll('.dv-item'));
  var ar = document.documentElement.lang === 'ar', fileMode = location.protocol === 'file:', visible = false, muted = true;
  var main = { id: stage.getAttribute('data-yt'), v: '0', tag: tagEl.textContent, title: titleEl.innerHTML };

  function cmd(f, fn) { try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: [] }), '*'); } catch (e) {} }
  function src(id, sound) { return 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&mute=' + (sound ? 0 : 1) + '&loop=1&playlist=' + id + '&playsinline=1&rel=0&modestbranding=1&controls=0&fs=0&iv_load_policy=3&disablekb=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin); }
  function setSrc(f, id) { f.referrerPolicy = 'strict-origin-when-cross-origin'; f.src = src(id, false); }
  function slotVisible(el) { var r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; }
  function playSoon(f, el) { [0, 600, 1500, 3000].forEach(function (d) { setTimeout(function () { if (slotVisible(el)) cmd(f, 'playVideo'); }, d); }); }

  /* 3D tilt in place: frames lean toward the pointer */
  if (matchMedia('(hover: hover)').matches) {
    [stage.querySelector('.dv-main')].concat(minis).forEach(function (el) {
      el.classList.add('dv-3d');
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        el.style.setProperty('--ry', (x * 12).toFixed(2) + 'deg'); el.style.setProperty('--rx', (-y * 10).toFixed(2) + 'deg');
        el.style.setProperty('--gx', ((x + .5) * 100).toFixed(1) + '%'); el.style.setProperty('--gy', ((y + .5) * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }

  /* sound button on the featured player */
  var ICON_OFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
  var ICON_ON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M3 9v6h4l5 4V5L7 9H3z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>';
  var snd = document.createElement('button'); snd.type = 'button'; snd.className = 'dv-sound';
  function paint() { snd.innerHTML = muted ? ICON_OFF : ICON_ON; snd.setAttribute('aria-label', muted ? (ar ? 'تشغيل الصوت' : 'Turn sound on') : (ar ? 'كتم الصوت' : 'Mute')); }
  snd.addEventListener('click', function () { muted = !muted; cmd(mainF, muted ? 'mute' : 'unMute'); if (!muted) cmd(mainF, 'playVideo'); paint(); });
  paint(); mainBox.appendChild(snd);

  /* file:// — YouTube refuses to embed (Error 153): thumbnails that open YouTube */
  function fallback(box, f, id) {
    var a = document.createElement('a'); a.className = 'dv-fallback'; a.href = 'https://www.youtube.com/watch?v=' + id; a.target = '_blank'; a.rel = 'noopener';
    a.innerHTML = '<img src="https://i.ytimg.com/vi/' + id + '/maxresdefault.jpg" alt="" loading="lazy"><span class="dv-fallback-play"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></span>';
    box.replaceChild(a, f);
  }
  if (fileMode) {
    stage.classList.add('dv-stage--file');
    fallback(mainBox, mainF, main.id);
    minis.forEach(function (m) { fallback(m.querySelector('.dv-mini'), m.querySelector('iframe'), m.getAttribute('data-yt')); });
    return;
  }

  /* swap a mini card with the featured player */
  function swap(m) {
    var mf = m.querySelector('iframe'), o = { id: m.getAttribute('data-yt'), v: m.getAttribute('data-v'), tag: m.getAttribute('data-tag'), title: m.getAttribute('data-title') };
    m.setAttribute('data-yt', main.id); m.setAttribute('data-v', main.v); m.setAttribute('data-tag', main.tag); m.setAttribute('data-title', main.title);
    m.classList.toggle('dv-item--v', main.v === '1');
    m.querySelector('.dv-item-tag').textContent = main.tag; m.querySelector('.dv-item-title').innerHTML = main.title; mf.title = main.title;
    main = o; stage.setAttribute('data-yt', o.id);
    tagEl.textContent = o.tag; titleEl.innerHTML = o.title; mainF.title = o.title;
    muted = true; paint();
    setSrc(mf, m.getAttribute('data-yt')); setSrc(mainF, o.id);
    var r = mainBox.getBoundingClientRect();
    if (r.top < 70 || r.bottom > innerHeight - 20) mainBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  minis.forEach(function (m) { m.addEventListener('click', function () { swap(m); }); });

  /* load a screen ahead, play when visible, pause when away */
  var all = [{ el: mainBox, f: mainF }].concat(minis.map(function (m) { return { el: m, f: m.querySelector('iframe') }; }));
  all.forEach(function (s) { s.f.addEventListener('load', function () { if (slotVisible(s.el)) playSoon(s.f, s.el); }); });
  function loadSlot(s) { if (s.f.getAttribute('src')) return; setSrc(s.f, s.el === mainBox ? main.id : s.el.getAttribute('data-yt')); }
  if (!('IntersectionObserver' in window)) { all.forEach(loadSlot); return; }
  var pre = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { all.forEach(function (s) { if (s.el === e.target) loadSlot(s); }); pre.unobserve(e.target); } }); }, { rootMargin: '900px 0px' });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      all.forEach(function (s) {
        if (s.el !== e.target) return;
        if (e.isIntersecting) { loadSlot(s); playSoon(s.f, s.el); } else if (s.f.getAttribute('src')) cmd(s.f, 'pauseVideo');
      });
    });
  }, { threshold: 0.2 });
  all.forEach(function (s) { pre.observe(s.el); io.observe(s.el); });
})();
