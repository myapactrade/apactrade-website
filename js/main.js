/* APACTRADE: small, dependency-free interactions.
   1 intro (unused) · 2 mobile menu · 3 parallax · 4 reveals · 5 lazy videos · 6 horizontal scroll · 7 spin · 8 cursor
   9 jump links · 11 academy fx · 12 crew · 13 sticky header · 14 motion toggle · 15 phone section tabs · 17 back to top */
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var store = { get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
                set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} } };
  var root = document.documentElement;
  // Motion is paused by the visitor (button, §14) or by the OS "reduce motion" setting
  var motionPaused = reduce || (!!document.querySelector('[data-motion]') && store.get('motion') === 'off');   // no pause button: follow the OS setting only
  if (motionPaused) root.classList.add('motion-paused');
  // Slow or data-saving connections keep the still posters instead of loading video
  var conn = navigator.connection || {};
  var lite = !!conn.saveData || /(^|-)2g|3g/.test(conn.effectiveType || '');

  /* 1. Intro overlay: plays once per visit, then fades into the page */
  var intro = document.querySelector('[data-intro]');
  if (intro) {
    var iv = intro.querySelector('video');
    var done = function () { intro.classList.add('is-done'); document.documentElement.classList.remove('intro-on'); store.set('introSeen', '1'); if (iv) iv.pause(); };
    if (reduce || store.get('introSeen') || !iv) { intro.remove(); }
    else {
      document.documentElement.classList.add('intro-on');
      iv.addEventListener('ended', done);
      iv.addEventListener('error', done);
      setTimeout(done, (+intro.dataset.max || 10) * 1000);
      var skip = intro.querySelector('[data-skip]');
      if (skip) skip.addEventListener('click', done);
      setTimeout(function () { if (iv.readyState < 2) done(); }, 2500);   // file missing or too slow: skip
      if (iv.error || iv.networkState === 3) done(); else iv.play().catch(done);
    }
  }

  /* 2. Mobile menu */
  var btn = document.querySelector('[data-menu]');
  if (btn) btn.addEventListener('click', function () {
    var open = document.body.classList.toggle('nav-open');
    btn.setAttribute('aria-expanded', open);
  });
  // close the menu when a link in it is used (same-page anchors stay on the page)
  document.querySelectorAll('.nav-a a, .nav-b a').forEach(function (a) {
    a.addEventListener('click', function () { document.body.classList.remove('nav-open'); if (btn) btn.setAttribute('aria-expanded', 'false'); });
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && document.body.classList.contains('nav-open')) { document.body.classList.remove('nav-open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); } });

  /* 3. Parallax: any element with data-parallax="0.15" (speed) moves while its section scrolls */
  var px = [].slice.call(document.querySelectorAll('[data-parallax]'));
  if (px.length && !reduce) {
    var ticking = false;
    var update = function () {
      var vh = window.innerHeight;
      px.forEach(function (el) {
        var box = (el.closest('section, header, footer') || el).getBoundingClientRect();
        if (box.bottom < -200 || box.top > vh + 200) return;
        var progress = (box.top + box.height / 2 - vh / 2) / vh;   // -1 .. 1 around centre
        var s = parseFloat(el.dataset.parallax) || 0.15;
        var extra = el.dataset.rotate ? ' rotate(' + (progress * parseFloat(el.dataset.rotate)).toFixed(2) + 'deg)' : '';
        el.style.transform = 'translate3d(0,' + (progress * s * -100).toFixed(1) + 'px,0)' + extra;
      });
      ticking = false;
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* 4. Reveals (.reveal and .chapter get .is-visible once in view) */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } });
  }, { threshold: 0.15 }) : null;
  document.querySelectorAll('.reveal, .chapter').forEach(function (el) { io ? io.observe(el) : el.classList.add('is-visible'); });

  /* 5. Videos with data-src: load + play only while visible.
        data-src-m = smaller file for phones. No video at all on slow or data-saving connections. */
  var vids = [].slice.call(document.querySelectorAll('video[data-src]'));
  var small = window.matchMedia('(max-width: 900px)').matches;
  // v69: data-m-max = widest screen that still gets the phone file (Cleanhale: tablets use the wide file so the whole spray tool shows)
  var srcOf = function (v) { var m = small && v.dataset.srcM && !(v.dataset.mMax && window.innerWidth > +v.dataset.mMax); return (m && v.dataset.srcM) || v.dataset.src; };
  var visible = new Set();
  // v54: warm up = show the poster and start buffering about one screen before a video scrolls in,
  // so it is already playing the moment it becomes visible
  // v79: data-always = small decorative loop (footer circle) that plays everywhere, also on slow connections
  //      and with "reduce motion" switched on
  var always = function (v) { return v.hasAttribute('data-always'); };
  var warm = function (v) {
    if (v.__warm) return; v.__warm = true;
    if (v.dataset.poster) v.poster = v.dataset.poster;
    if (lite && !always(v)) return;
    v.preload = 'auto';
    if (!v.getAttribute('src')) v.src = srcOf(v);
  };
  var playVid = function (v) {
    warm(v);
    if (lite && !always(v)) return;
    if (!motionPaused || always(v)) {
      v.muted = true; v.loop = true; v.playsInline = true;
      v.play().catch(function () {});
    }
  };
  // v79: some phones (e.g. iPhone in Low Power Mode) block autoplay until the first touch or scroll:
  // try again then, and whenever the page comes back into view
  var retryPlay = function () { visible.forEach(function (v) { if (v.paused) playVid(v); }); };
  ['touchstart', 'pointerdown', 'scroll', 'keydown'].forEach(function (ev) { window.addEventListener(ev, retryPlay, { passive: true }); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) retryPlay(); });
  if (vids.length && 'IntersectionObserver' in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { visible.add(v); playVid(v); }
        else { visible.delete(v); v.pause(); }
      });
    }, { rootMargin: '0px', threshold: 0.01 });
    var near = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { warm(e.target); near.unobserve(e.target); } });
    }, { rootMargin: (small ? '80%' : '100%') + ' 100%' });
    vids.forEach(function (v) { vio.observe(v); near.observe(v); });
  } else vids.forEach(warm);

  /* 6. Horizontal scroll: pin .hs__sticky and move .hs__track right to left (desktop, motion allowed) */
  var hs = document.querySelector('.hs');
  if (hs && !reduce) {
    var track = hs.querySelector('.hs__track'), sticky = hs.querySelector('.hs__sticky');
    var spinEl = hs.querySelector('[data-hs-spin]'), countEl = hs.querySelector('[data-hs-count]'), barEl = hs.querySelector('[data-hs-progress]');
    var panels = [].slice.call(hs.querySelectorAll('.hs__panel'));
    var wide = { matches: false };   // v37: business units stack vertically on every screen (no sideways scroll)
    var dist = 0;
    var layout = function () {
      if (wide.matches) {
        document.documentElement.classList.add('hs-on');
        dist = Math.max(0, track.scrollWidth - window.innerWidth);
        hs.style.height = (dist + window.innerHeight) + 'px';
      } else {
        document.documentElement.classList.remove('hs-on');
        hs.style.height = ''; track.style.transform = ''; dist = 0;
      }
      move();
    };
    var move = function () {
      if (!dist) return;
      var p = Math.min(1, Math.max(0, -hs.getBoundingClientRect().top / dist));
      var x = p * dist;
      track.style.transform = 'translate3d(' + (-x).toFixed(1) + 'px,0,0)';
      if (spinEl) spinEl.style.transform = 'rotate(' + (p * 540).toFixed(1) + 'deg) scale(' + (1 + Math.sin(p * Math.PI) * .35).toFixed(3) + ')';
      if (barEl) barEl.style.transform = 'scaleX(' + p.toFixed(3) + ')';
      if (countEl) {
        var mid = x + window.innerWidth / 2, n = 1;
        panels.forEach(function (el, i) { if (el.offsetLeft <= mid) n = i + 1; });
        countEl.textContent = (n < 10 ? '0' : '') + n;
        // the spinning globe only sits over the intro + Team APAC panels, so text over video stays readable
        if (spinEl) { var cp = panels[n - 1]; spinEl.parentNode.style.opacity = (cp && /--(intro|team)/.test(cp.className)) ? '' : '0'; }
      }
      // a little parallax for each panel's media
      panels.forEach(function (el) {
        var m = el.querySelector('.chem__media > *, .hs__img img');
        if (!m) return;
        var off = (el.offsetLeft - x) / window.innerWidth;           // 1 → 0 → -1 as it passes
        if (off > 1.5 || off < -1.5) return;
        m.style.transform = 'translate3d(' + (off * -8).toFixed(2) + '%,0,0) scale(1.18)';
      });
      var word = hs.querySelector('.region__word:not(.region__stage .region__word)');
      if (word) { var r = word.closest('.hs__panel'); var o = (r.offsetLeft - x) / window.innerWidth; word.style.backgroundPosition = (50 + o * 30).toFixed(1) + '% 50%'; }
    };
    window.addEventListener('scroll', function () { requestAnimationFrame(move); }, { passive: true });
    window.addEventListener('resize', layout);
    window.addEventListener('load', layout);
    layout();
  }

  /* 7. Scroll-driven spin: data-spin="0.25" (degrees per px scrolled) */
  var spins = [].slice.call(document.querySelectorAll('[data-spin]'));
  if (spins.length && !reduce) {
    var spin = function () { var y = window.scrollY; spins.forEach(function (el) { el.style.transform = 'rotate(' + (y * (parseFloat(el.dataset.spin) || .2)).toFixed(1) + 'deg)'; }); };
    window.addEventListener('scroll', function () { requestAnimationFrame(spin); }, { passive: true });
    spin();
  }

  /* 8. Cursor: inverting disc over [data-cursor=invert], label pill over [data-cursor=label]; fine pointers only */
  var cur = null;   // v43: all cursor effects removed (was: custom cursor disc / label / ring)
  if (cur && window.matchMedia('(pointer: fine)').matches && !reduce) {
    var dot = cur.firstElementChild, cx = -100, cy = -100, tx = -100, ty = -100, mode = '';
    var setMode = function (m, label) {
      if (m === mode && dot.dataset.label === (label || '')) return;
      root.classList.remove('cursor-on', 'cursor-invert', 'cursor-label', 'cursor-ring');
      mode = m; dot.dataset.label = label || '';
      if (m) root.classList.add('cursor-on', 'cursor-' + m);
    };
    document.addEventListener('mousemove', function (e) {
      tx = e.clientX; ty = e.clientY;
      var zone = e.target.closest && e.target.closest('[data-cursor]');
      var overLink = e.target.closest && e.target.closest('a, button');
      if (!zone) setMode('');
      else if (zone.dataset.cursor === 'label' && overLink) setMode('');
      else setMode(zone.dataset.cursor, zone.dataset.cursorLabel);
    }, { passive: true });
    document.addEventListener('mouseleave', function () { setMode(''); });
    (function loop() { cx += (tx - cx) * .2; cy += (ty - cy) * .2; cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)'; requestAnimationFrame(loop); })();
  }

  /* 9. Jump links (hero business strip): scroll to a panel inside the pinned horizontal track */
  document.querySelectorAll('a[data-jump]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      var h = a.getAttribute('href');
      if (h.charAt(0) !== '#') return;   // sub pages link back to the home page
      var t = document.querySelector(h);
      if (!t) return;
      e.preventDefault();
      var hsEl = t.closest('.hs');
      var y;
      if (hsEl && root.classList.contains('hs-on')) y = hsEl.offsetTop + t.offsetLeft;
      else if (hsEl && t.classList.contains('hs__panel') && window.hsGo) { window.hsGo(t); return; }   // phones: stacked sections
      else y = t.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    });
  });

  /* 11. Academy: eye loupe + pointer lines + tags that follow the face in the video.
         Face points are keyframed in video coordinates (0..1) at t=0 and t=end (slow push-in). */
  var fx = document.querySelector('.ac-fx');
  var av = document.querySelector('.academy__media video');
  if (fx && av) {
    var panel = fx.closest('.hs__panel');
    var loupe = fx.querySelector('.ac-fx__loupe'), lc = loupe.querySelector('canvas'), lctx = lc.getContext('2d');
    var tag1 = fx.querySelector('.ac-fx__tag--1'), tag2 = fx.querySelector('.ac-fx__tag--2');
    var L = fx.querySelectorAll('line'), D = fx.querySelectorAll('circle');
    var K = { eye: [[.56, .23], [.665, .245]], hair: [[.6, .07], [.72, .1]], mouth: [[.6, .33], [.70, .375]] };
    var at = function (k, p) { var a = K[k][0], b = K[k][1]; return [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p]; };
    var map = function (pt) {                       // video coords -> panel px (object-fit: cover, object-position 70% 30%)
      var eW = panel.clientWidth, eH = panel.clientHeight, vw = av.videoWidth || 1280, vh = av.videoHeight || 720;
      var sc = Math.max(eW / vw, eH / vh), rw = vw * sc, rh = vh * sc;
      return [(eW - rw) * .7 + pt[0] * rw, (eH - rh) * .3 + pt[1] * rh];
    };
    var set = function (ln, a, b) { ln.setAttribute('x1', a[0]); ln.setAttribute('y1', a[1]); ln.setAttribute('x2', b[0]); ln.setAttribute('y2', b[1]); };
    var setDot = function (d, a) { d.setAttribute('cx', a[0]); d.setAttribute('cy', a[1]); };
    var tick = function () {
      var p = av.duration ? Math.min(1, av.currentTime / av.duration) : 0;
      var eye = map(at('eye', p)), hair = map(at('hair', p)), mouth = map(at('mouth', p));
      var bob = motionPaused ? 0 : Math.sin(performance.now() / 900) * 4;
      // loupe sits up-left of the eye, tags to the right
      var lw = loupe.offsetWidth, lh = loupe.offsetHeight;
      var lx = eye[0] - lw - panel.clientWidth * .09, ly = eye[1] - lh * .5 + bob;
      loupe.style.transform = 'translate3d(' + lx.toFixed(1) + 'px,' + ly.toFixed(1) + 'px,0)';
      var t1 = [hair[0] + panel.clientWidth * .1, hair[1] + 10 - bob], t2 = [mouth[0] + panel.clientWidth * .12, mouth[1] + 30 + bob];
      tag1.style.transform = 'translate3d(' + t1[0].toFixed(1) + 'px,' + t1[1].toFixed(1) + 'px,0)';
      tag2.style.transform = 'translate3d(' + t2[0].toFixed(1) + 'px,' + t2[1].toFixed(1) + 'px,0)';
      set(L[0], [lx + lw, ly + lh / 2], eye); set(L[1], [t1[0], t1[1] + 12], hair); set(L[2], [t2[0], t2[1] + 12], mouth);
      setDot(D[0], eye); setDot(D[1], hair); setDot(D[2], mouth);
      // loupe image: a zoomed crop around the eye, straight from the playing video
      if (av.readyState >= 2) {
        var vw = av.videoWidth, vh = av.videoHeight, e = at('eye', p), cw = vw * .12, ch = cw * lc.height / lc.width;
        try { lctx.drawImage(av, e[0] * vw - cw / 2, e[1] * vh - ch / 2, cw, ch, 0, 0, lc.width, lc.height); } catch (err) {}
      }
      if (fx.classList.contains('is-live')) requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { if (!fx.classList.contains('is-live')) { fx.classList.add('is-live'); requestAnimationFrame(tick); } }
        else fx.classList.remove('is-live');
      }, { threshold: .25 }).observe(panel);
    }
  }

  /* 11b. BU2: show the "Mr. Buchner / Founder TUNAP Group" title only while he is on screen (first 4.7 s of the loop) */
  var chemP = document.querySelector('.hs__panel--chem'), chemV = chemP && chemP.querySelector('.chem__media video');
  if (chemP && chemV && chemP.querySelector('.chem__name')) {
    var chemT = function () { var t = chemV.currentTime; chemP.classList.toggle('is-speaker', !chemV.paused && t > .2 && t < 4.5); };
    ['timeupdate', 'play', 'pause', 'seeked'].forEach(function (e) { chemV.addEventListener(e, chemT); });
  }

  /* 12. People: portraits slide across the screen over the "Excellence by experts" headline (desktop) */
  var crew = document.querySelector('[data-crew]'), ctrack = crew && crew.querySelector('[data-crew-track]');
  if (crew && ctrack && !reduce) {
    var cwide = { matches: false }, cdist = 0;   // v49: no sideways pan; all five people sit in one row under the headline
    var clay = function () {
      if (cwide.matches) {
        document.documentElement.classList.add('crew-on');
        cdist = ctrack.scrollWidth;
        crew.style.height = (cdist + window.innerHeight * .2) + 'px';
      } else { document.documentElement.classList.remove('crew-on'); crew.style.height = ''; ctrack.style.transform = ''; cdist = 0; }
      cmove();
    };
    var cmove = function () {
      if (!cdist) return;
      var stage = crew.querySelector('.crew__stage');
      var span = crew.offsetHeight - window.innerHeight;
      var p = Math.min(1, Math.max(0, -crew.getBoundingClientRect().top / Math.max(1, span)));
      ctrack.style.transform = 'translate3d(' + (-p * cdist).toFixed(1) + 'px,0,0)';
    };
    window.addEventListener('scroll', function () { requestAnimationFrame(cmove); }, { passive: true });
    window.addEventListener('resize', clay); window.addEventListener('load', clay); clay();
  }

  /* 13. Sticky header: always on screen; turns into a slim dark bar once the page scrolls */
  var hdr = document.querySelector('.site-header');
  if (hdr) {
    var hdrTick = function () { root.classList.toggle('hdr-solid', window.scrollY > 40); };
    window.addEventListener('scroll', hdrTick, { passive: true });
    hdrTick();
  }

  /* 14. Motion toggle: one button pauses every video, the wave field and CSS animations (WCAG 2.2.2) */
  var mbtn = document.querySelector('[data-motion]');
  if (mbtn) {
    var mtxt = mbtn.querySelector('.motion-btn__txt');
    var mset = function () {
      root.classList.toggle('motion-paused', motionPaused);
      mbtn.setAttribute('aria-pressed', motionPaused ? 'true' : 'false');
      mtxt.textContent = motionPaused ? mbtn.dataset.play : mbtn.dataset.pause;
    };
    mbtn.addEventListener('click', function () {
      motionPaused = !motionPaused;
      store.set('motion', motionPaused ? 'off' : 'on');
      document.querySelectorAll('video').forEach(function (v) {
        if (motionPaused) v.pause();
        else if (!v.dataset.src || visible.has(v)) { if (v.dataset.src) playVid(v); else v.play().catch(function () {}); }
      });
      mset();
    });
    mset();
  } else root.classList.toggle('motion-paused', motionPaused);

  /* 15. Phones: the four businesses stack vertically, one screen each; the sticky tab bar jumps
         to a section and highlights the one in view */
  var hsC = document.querySelector('.hs'), tabs = document.querySelector('.hs__tabs');
  var phoneOffset = function () {
    var tb = document.querySelector('.hs__tabs');
    if (!tb || !tb.offsetHeight) return 0;
    return (parseFloat(getComputedStyle(tb).top) || 0) + tb.offsetHeight;   // sticky top + bar height
  };
  if (hsC && tabs) {
    var slides = [].slice.call(hsC.querySelectorAll('.hs__panel:not(.hs__panel--intro)'));
    var tbtns = [].slice.call(tabs.querySelectorAll('button'));
    var phone = window.matchMedia('(max-width: 900px)');
    window.hsGo = function (panel) {
      var y = panel.getBoundingClientRect().top + window.scrollY - phoneOffset() + 1;
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    };
    tbtns.forEach(function (b, j) { b.addEventListener('click', function () { window.hsGo(slides[j]); }); });
    var mark = function () {
      if (!phone.matches) return;
      var line = phoneOffset() + window.innerHeight * .25, i = 0;
      slides.forEach(function (el, j) { if (el.getBoundingClientRect().top <= line) i = j; });
      tbtns.forEach(function (b, j) { b.setAttribute('aria-selected', j === i ? 'true' : 'false'); });
      var act = tbtns[i]; if (act && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = act.offsetLeft - 16;
    };
    window.addEventListener('scroll', function () { requestAnimationFrame(mark); }, { passive: true });
    mark();
  }
  /* 17. Back to top: smooth unless motion is paused, then move focus to the page start */
  var topBtn = document.querySelector('[data-top]');
  if (topBtn) topBtn.addEventListener('click', function (ev) {
    ev.preventDefault();
    window.scrollTo({ top: 0, behavior: root.classList.contains('motion-paused') ? 'auto' : 'smooth' });
    var first = document.querySelector('.site-header a, a, button'); if (first) first.focus({ preventScroll: true });
  });
  /* 19. Cleanhale: sparkles (blue, white, pink) follow the pointer, and the product in the video
         dissolves into particles around the pointer and reassembles. One small canvas over the panel,
         2D only, runs only while the pointer is on the panel or particles are still moving.
         Off when motion is paused. Phones: a tap gives a short burst. */
  var cpan = null;   // v43: all cursor effects removed (was: Cleanhale pointer particles)
  if (cpan) (function () {
    var cmedia = cpan.querySelector('.clean__media'), cvid = cmedia && cmedia.querySelector('video');
    var cv = document.createElement('canvas'); cv.className = 'clean__fx'; cv.setAttribute('aria-hidden', 'true');
    cpan.appendChild(cv);
    var ctx = cv.getContext('2d'), snap = document.createElement('canvas'), sx = snap.getContext('2d', { willReadFrequently: true });
    var blur = document.createElement('canvas'), bx = blur.getContext('2d', { willReadFrequently: true });
    var COLS = ['#8fd0ff', '#ffffff', '#ff9fcf', '#bfe3ff', '#ffc4e0'];
    var W = 0, H = 0, sc = 1, ox = 0, oy = 0, parts = null, spark = [], px = -1e4, py = -1e4, inside = false, raf = 0, wasPlaying = false, burstT = 0;
    var BOX = { x0: .35, x1: .67, y0: .02, y1: .93 };   // where the can + tool sit in the video frame
    var paused = function () { return root.classList.contains('motion-paused'); };
    var size = function () {
      var b = cpan.getBoundingClientRect();
      sc = Math.min(1, Math.sqrt(1200000 / Math.max(1, b.width * b.height)));
      W = cv.width = Math.max(1, Math.round(b.width * sc)); H = cv.height = Math.max(1, Math.round(b.height * sc));
      parts = null;
    };
    // build the particles from the current frame: only pixels that differ from the blurred fog = the product
    var build = function () {
      var src = cvid && cvid.readyState >= 2 && cvid.videoWidth ? cvid : null;
      var img = !src && cmedia.querySelector('img');
      var el = src || img, vw = src ? cvid.videoWidth : el && el.naturalWidth, vh = src ? cvid.videoHeight : el && el.naturalHeight;
      if (!el || !vw) { parts = []; return; }
      var pb = cpan.getBoundingClientRect(), mb = cmedia.getBoundingClientRect();
      var mw = mb.width * sc, mh = mb.height * sc; ox = (mb.left - pb.left) * sc; oy = (mb.top - pb.top) * sc;
      var k = Math.max(mw / vw, mh / vh), dw = vw * k, dh = vh * k;
      var pos = getComputedStyle(src || el).objectPosition.split(' ');
      var fx = (parseFloat(pos[0]) || 50) / 100, fy = (parseFloat(pos[1]) || 50) / 100;
      var dx = ox + (mw - dw) * fx, dy = oy + (mh - dh) * fy;
      snap.width = W; snap.height = H; sx.clearRect(0, 0, W, H); sx.drawImage(el, dx, dy, dw, dh);
      blur.width = Math.max(1, W >> 5); blur.height = Math.max(1, H >> 5);
      bx.fillStyle = getComputedStyle(cpan).backgroundColor; bx.fillRect(0, 0, blur.width, blur.height); bx.drawImage(snap, 0, 0, blur.width, blur.height);
      var x0 = Math.max(0, Math.round(dx + dw * BOX.x0)), x1 = Math.min(W, Math.round(dx + dw * BOX.x1));
      var y0 = Math.max(Math.ceil(oy), Math.round(dy + dh * BOX.y0)), y1 = Math.min(Math.floor(oy + mh), H, Math.round(dy + dh * BOX.y1));
      parts = []; if (x1 <= x0 || y1 <= y0) return;
      var st = W > 900 ? 5 : 4, bw = x1 - x0, d, bd;
      try { d = sx.getImageData(x0, y0, bw, y1 - y0).data; bd = bx.getImageData(0, 0, blur.width, blur.height).data; } catch (e) { return; }   // media from another origin: sparkles only
      var bW = blur.width, kx = blur.width / W, ky = blur.height / H;
      for (var y = 0; y < y1 - y0; y += st) for (var x = 0; x < bw; x += st) {
        var i = (y * bw + x) * 4, X = x + x0, Y = y + y0;
        var j = (Math.min(blur.height - 1, Math.floor(Y * ky)) * bW + Math.min(bW - 1, Math.floor(X * kx))) * 4;
        var diff = Math.abs(d[i] - bd[j]) + Math.abs(d[i + 1] - bd[j + 1]) + Math.abs(d[i + 2] - bd[j + 2]);
        if (diff < 46 || d[i + 3] < 250) continue;
        parts.push({ hx: X, hy: Y, x: X, y: Y, vx: 0, vy: 0, c: 'rgb(' + d[i] + ',' + d[i + 1] + ',' + d[i + 2] + ')', b: 'rgb(' + bd[j] + ',' + bd[j + 1] + ',' + bd[j + 2] + ')', s: st });
      }
    };
    var star = function (x, y, r, rot) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
      for (var i = 0; i < 4; i++) { ctx.lineTo(0, -r); ctx.quadraticCurveTo(0, 0, r * Math.sin(1.5708), -r * Math.cos(1.5708)); ctx.rotate(1.5708); }
      ctx.fill(); ctx.restore();
    };
    var addSpark = function (x, y, n) {
      for (var i = 0; i < n && spark.length < 90; i++) {
        var a = Math.random() * 6.283, v = .4 + Math.random() * 1.8;
        spark.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .4, r: 2 + Math.random() * 5, life: 1, rot: Math.random() * 3, c: COLS[(Math.random() * COLS.length) | 0] });
      }
    };
    var loop = function () {
      raf = 0; ctx.clearRect(0, 0, W, H);
      var moving = false, R = Math.max(70, W * .07) , R2 = R * R, force = inside || burstT > 0;
      if (burstT > 0) burstT--;
      if (parts && parts.length) {
        var disp = [];
        for (var i = 0; i < parts.length; i++) {
          var q = parts[i], ex = q.x - px, ey = q.y - py, dd = ex * ex + ey * ey;
          if (force && dd < R2) { var f = (1 - dd / R2) * 2.6 / Math.sqrt(dd + 1); q.vx += ex * f + (Math.random() - .5) * .8; q.vy += ey * f + (Math.random() - .5) * .8 - .3; }
          var hx = q.hx - q.x, hy = q.hy - q.y;
          if (q.vx || q.vy || hx || hy) {
            q.vx = (q.vx + hx * .045) * .86; q.vy = (q.vy + hy * .045) * .86; q.x += q.vx; q.y += q.vy;
            if (Math.abs(hx) + Math.abs(hy) < .4 && Math.abs(q.vx) + Math.abs(q.vy) < .1) { q.x = q.hx; q.y = q.hy; q.vx = q.vy = 0; }
            else { disp.push(q); moving = true; }
          }
        }
        // holes first (the fog colour), then the flying pieces
        for (var h = 0; h < disp.length; h++) { ctx.fillStyle = disp[h].b; ctx.fillRect(disp[h].hx, disp[h].hy, disp[h].s, disp[h].s); }
        for (var g = 0; g < disp.length; g++) { var o = disp[g]; ctx.fillStyle = o.c; ctx.fillRect(o.x, o.y, o.s - 1, o.s - 1); }
      }
      for (var n = spark.length - 1; n >= 0; n--) {
        var sp = spark[n]; sp.x += sp.vx; sp.y += sp.vy; sp.vy += .02; sp.life -= .022; sp.rot += .05;
        if (sp.life <= 0) { spark.splice(n, 1); continue; }
        ctx.globalAlpha = sp.life; ctx.fillStyle = sp.c; star(sp.x, sp.y, sp.r * sc * (0.5 + sp.life * .5), sp.rot);
      }
      ctx.globalAlpha = 1;
      if (spark.length) moving = true;
      if (moving || inside) raf = requestAnimationFrame(loop);
      else if (cvid && wasPlaying && !paused()) { wasPlaying = false; cvid.play().catch(function () {}); }
    };
    var kick = function () { if (!raf) raf = requestAnimationFrame(loop); };
    var pt = function (ev) { var b = cpan.getBoundingClientRect(); px = (ev.clientX - b.left) * sc; py = (ev.clientY - b.top) * sc; };
    var freeze = function () {
      if (!W) size();
      if (cvid && !cvid.paused) { cvid.pause(); wasPlaying = true; }
      if (!parts || !parts.length || !parts.some(function (q) { return q.x !== q.hx || q.y !== q.hy; })) build();
    };
    cpan.addEventListener('pointerenter', function (ev) { if (ev.pointerType !== 'mouse' || paused()) return; inside = true; pt(ev); freeze(); kick(); });
    cpan.addEventListener('pointermove', function (ev) {
      if (ev.pointerType !== 'mouse' || paused()) return;
      if (!inside) { inside = true; freeze(); }
      var lx = px, ly = py; pt(ev);
      if (Math.abs(px - lx) + Math.abs(py - ly) > 3) addSpark(px, py, 2);
      kick();
    }, { passive: true });
    cpan.addEventListener('pointerleave', function () { inside = false; px = py = -1e4; kick(); });
    cpan.addEventListener('pointerdown', function (ev) {
      if (ev.pointerType === 'mouse' || paused()) return;
      pt(ev); freeze(); burstT = 14; addSpark(px, py, 18); kick();
      setTimeout(function () { px = py = -1e4; }, 260);
    }, { passive: true });
    var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(size, 150); });
    size();
  })();

  /* 20. Phones: the bizdev video pans from the jungle (left) to the lab (right) in step with the clip */
  (function () {
    var bv = document.querySelector('.bd__media video');
    if (!bv) return;
    var mq = window.matchMedia('(max-width: 900px)'), raf = 0;
    var tick = function () {
      raf = 0;
      if (!mq.matches) { bv.style.objectPosition = ''; return; }
      var d = bv.duration || 9, p = (bv.currentTime % d) / d;
      var e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;   // ease in-out
      bv.style.objectPosition = (8 + e * 64).toFixed(2) + '% 50%';
      if (!bv.paused) raf = requestAnimationFrame(tick);
    };
    bv.addEventListener('play', function () { if (!raf) raf = requestAnimationFrame(tick); });
    bv.addEventListener('seeked', tick);
    mq.addEventListener ? mq.addEventListener('change', tick) : mq.addListener(tick);
    tick();
  })();
  /* 21. Founder: hover reveals the real portrait around the cursor (touch screens show it permanently via CSS) */
  (function () {
    var st = null, pp = null;   // v43: all cursor effects removed (was: founder hover light)
    if (!st || !pp) return;
    if (window.matchMedia('(pointer: fine)').matches) {
      st.addEventListener('mousemove', function (e) {
        var r = st.getBoundingClientRect(), q = pp.getBoundingClientRect();
        st.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        st.style.setProperty('--my', (e.clientY - r.top) + 'px');
        pp.style.setProperty('--px', ((e.clientX - q.left) / q.width * 100).toFixed(1) + '%');
        pp.style.setProperty('--py', ((e.clientY - q.top) / q.height * 100).toFixed(1) + '%');
        st.classList.add('is-lit');
      }, { passive: true });
      st.addEventListener('mouseleave', function () { st.classList.remove('is-lit'); });
    }
  })();
})();
