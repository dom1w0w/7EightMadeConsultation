/* ============================================================
   DANCE TEMPLATE — MOTION SET (identical on every family page)
   1. Builds every .drum as a WHEEL OF WORDS. Primary renderer:
      a pre-rendered VIDEO of one full revolution
      (dance-template/shared/wheel-loop.mp4 — rendered offline
      from the same cylindrical projection as the canvas route,
      60 fps, 26 s, frame 0 = the park angle). Viewports up to
      1000 px get a mobile-weight centre crop of the same loop
      (shared/wheel-loop-mobile.mp4). The video sits in
      a centre-crop frame at the wheel's natural geometry, so the
      look is identical at every viewport size, and playback is
      hardware-decoded: zero per-frame JS. While the page is
      being scrolled, the wheel (and the marquee, via CSS) pause
      so animated layers never compete with the scroll gesture.
      The canvas segment
      renderer below is kept as the fallback if the video cannot
      play; the authored .drum remains the no-JS / all-failed
      fallback (CSS spin in motion.css).
      Test hook: ?wheel=NN parks the wheel at NN degrees.
   2. Duplicates .marquee__track content once for the seamless
      wrap-drift loop.
   3. Scroll reveal: adds .on to .rv elements as they enter.
   4. Intro overlay (.dt-intro): plays the page intro video,
      skip / sound / end handling, replay via [data-intro-replay],
      plus a fail-safe that lifts the gate if the video stalls —
      the overlay covers the page and locks scroll, so it must
      never be able to strand the page on a frozen screen.
   No per-page variations — pages differ only in markup content.
   ============================================================ */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scriptSrc = (document.currentScript && document.currentScript.src) || '';
  var STRIP_URL = scriptSrc
    ? new URL('shared/wheel-strip.webp', scriptSrc).href
    : 'dance-template/shared/wheel-strip.webp';
  var VIDEO_URL = scriptSrc
    ? new URL('shared/wheel-loop.mp4', scriptSrc).href
    : 'dance-template/shared/wheel-loop.mp4';
  var POSTER_URL = scriptSrc
    ? new URL('shared/wheel-poster.jpg', scriptSrc).href
    : 'dance-template/shared/wheel-poster.jpg';
  /* Mobile-weight loop: a centre crop of the same revolution
     (shared/wheel-loop-mobile.mp4, 2000×840 = the stage's centre
     1000×420 CSS px at the same 2× scale), served to viewports up
     to 1000 px wide. Every such viewport's visible window fits
     inside the crop (width ≤ 1000 CSS px; --drum-h there is
     42vw ≤ 420 px), so phones see pixel-identical framing while
     decoding 46% fewer pixels per frame and compositing a layer
     1000×420 CSS px instead of 1560×500. Wider viewports keep
     the full-stage file. */
  var MOBILE_VIDEO_URL = scriptSrc
    ? new URL('shared/wheel-loop-mobile.mp4', scriptSrc).href
    : 'dance-template/shared/wheel-loop-mobile.mp4';
  var MOBILE_POSTER_URL = scriptSrc
    ? new URL('shared/wheel-poster-mobile.jpg', scriptSrc).href
    : 'dance-template/shared/wheel-poster-mobile.jpg';
  var MOBILE_WHEEL = window.matchMedia('(max-width: 1000px)').matches;
  var PARK = -24 * Math.PI / 180; /* the composed park angle, as the old drum's CSS park */
  var PARK_DEG = -24;
  var PERIOD = 26000;             /* one full turn, constant velocity (motion.css) */
  var WHEEL_LABEL = '7EightMade — a rotating wheel of words: less busywork, more signal, ship smarter';

  /* Scroll state: while the page is actively scrolling, the
     animated renderers pause — the wheel video, the canvas
     fallback's draw loop, and (via the .is-scrolling class on
     <html>, see motion.css) the marquee and the CSS drum — so
     the compositor is not asked to update large animated layers
     mid-gesture. That competition was the wheel section's scroll
     chop on phones: measured during scroll on a phone profile,
     pausing the wheel took the wheel-section scroll from ~28 fps
     with long tasks to ~45 fps with none. Playback resumes
     ~200 ms after the last scroll event. */
  var pageScrolling = false;
  var scrollEndTimer = 0;
  var scrollWatchers = [];
  function setScrolling(on) {
    if (pageScrolling === on) return;
    pageScrolling = on;
    document.documentElement.classList.toggle('is-scrolling', on);
    for (var i = 0; i < scrollWatchers.length; i++) {
      try { scrollWatchers[i](); } catch (e) {}
    }
  }
  window.addEventListener('scroll', function () {
    setScrolling(true);
    window.clearTimeout(scrollEndTimer);
    scrollEndTimer = window.setTimeout(function () { setScrolling(false); }, 200);
  }, { passive: true });

  /* 1 — Wheel of words.
     The projection is centre-anchored at a fixed radius (the
     strip's circumference / 2π), so what any viewport shows is a
     centred crop of one canonical frame: the full hemisphere at
     1560×500 CSS px. Narrow screens see a narrower angular window
     at identical scale; boxes shorter than 500 px centre-crop the
     strip vertically instead of squashing it. The video frame
     (.drum-video-frame, motion.css) reproduces exactly that crop
     in pure CSS, so the pre-rendered loop reads identically to
     the canvas draw at every size — while replacing ~49 drawImage
     calls per frame against a 9800×1000 texture (measured on a
     phone profile — 390×844, DPR 3, 6× CPU throttle: 46 fps
     average, 29.5% of frames over 25 ms) with hardware video
     decode and no per-frame JS at all. */

  /* Park angle (radians) shared by both render routes: the
     ?wheel=NN test hook wins; reduced motion parks at PARK. */
  function parkAngle() {
    var q = /[?&]wheel=(-?[\d.]+)/.exec(window.location.search || '');
    if (q) return parseFloat(q[1]) * Math.PI / 180;
    if (reduce) return PARK;
    return null;
  }

  /* Video time (s) whose frame shows the wheel at deg degrees.
     Frame 0 of the loop is the PARK frame; the loop turns at the
     same constant velocity as the canvas route. */
  function angleToTime(deg) {
    var d = (deg - PARK_DEG) % 360;
    if (d < 0) d += 360;
    return d / 360 * (PERIOD / 1000);
  }

  function buildWheel(drum) {
    buildVideoWheel(drum, parkAngle());
  }

  function buildVideoWheel(drum, parked) {
    var scene = drum.closest('.drum-scene') || drum.parentNode;
    var frame = document.createElement('div');
    frame.className = 'drum-video-frame';
    frame.style.display = 'none';
    var video = document.createElement('video');
    video.className = 'drum-video';
    if (MOBILE_WHEEL) video.classList.add('drum-video--crop');
    video.setAttribute('role', 'img');
    video.setAttribute('aria-label', WHEEL_LABEL);
    video.muted = true;
    video.setAttribute('muted', '');
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.poster = MOBILE_WHEEL ? MOBILE_POSTER_URL : POSTER_URL;
    /* A ?wheel= park seeks into the file, so stream it in full
       right away; a reduced-motion park sits on frame 0 (the
       poster frame), where metadata alone is enough. */
    var viaQuery = /[?&]wheel=(-?[\d.]+)/.test(window.location.search || '');
    video.preload = (parked !== null && !viaQuery) ? 'metadata' : 'auto';
    video.src = MOBILE_WHEEL ? MOBILE_VIDEO_URL : VIDEO_URL;
    frame.appendChild(video);
    drum.parentNode.insertBefore(frame, drum);

    var revealed = false, fellBack = false;
    function reveal() {
      if (revealed || fellBack) return;
      revealed = true;
      drum.style.display = 'none';
      frame.style.display = 'block';
    }
    function fallback() {
      if (fellBack || revealed) return;
      fellBack = true;
      if (frame.parentNode) frame.parentNode.removeChild(frame);
      buildCanvasWheel(drum, parked);
    }
    video.addEventListener('error', fallback);

    if (parked !== null) {
      /* Parked: never play. Seek to the angle's frame, then swap
         the fallback drum for the video. The poster is the PARK
         frame, so the PARK park (incl. reduced motion) can swap
         immediately — what shows is identical either way. */
      var target = angleToTime(parked * 180 / Math.PI);
      if (target <= 0.05) { reveal(); return; }
      var onMeta = function () {
        video.addEventListener('seeked', reveal);
        try { video.currentTime = target; } catch (e) {}
        window.setTimeout(reveal, 4000); /* safety: never sit on the fallback */
      };
      if (video.readyState >= 1) onMeta();
      else video.addEventListener('loadedmetadata', onMeta);
      window.setTimeout(function () {
        if (!revealed && video.readyState === 0) fallback();
      }, 5000);
      return;
    }

    /* Animated: swap in as soon as the loop can play, then run it
       whenever it is on screen, the page is not being scrolled,
       and the tab is visible — and pause it otherwise, so a
       playing video never competes with a scroll gesture. */
    var inView = false;
    function updatePlay() {
      if (!revealed || fellBack) return;
      if (inView && !pageScrolling && !document.hidden) {
        var p = video.play();
        if (p && p.catch) p.catch(function () { /* stay on the poster frame */ });
      } else {
        video.pause();
      }
    }
    scrollWatchers.push(updatePlay);
    document.addEventListener('visibilitychange', updatePlay);
    video.addEventListener('canplay', function () {
      reveal();
      updatePlay();
    });
    window.setTimeout(function () {
      if (!revealed && video.readyState < 2) fallback();
    }, 6000);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          inView = e.isIntersecting;
          updatePlay();
        });
      }, { threshold: 0.02 }).observe(scene);
    } else {
      inView = true;
    }
  }

  /* Canvas fallback: the previous segment renderer, unchanged.
     Orthographic cylindrical projection: a surface point at angle
     phi sits at x = cx + R*sin(phi) and a strip slice there is
     squeezed by cos(phi), so clusters swell at centre and crush
     to nothing at the rim. Only the front hemisphere is ever
     sampled — there is no back face to cull, no facet seams.
     The surface is drawn as ~48 angular segments whose endpoints
     sit exactly on the projection; segment source offsets are
     precomputed once per size, each frame just shifts them by
     the rotation. */
  function buildCanvasWheel(drum, parked) {
    var scene = drum.closest('.drum-scene') || drum.parentNode;
    var canvas = document.createElement('canvas');
    canvas.className = 'drum-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', WHEEL_LABEL);
    canvas.style.display = 'none';
    drum.parentNode.insertBefore(canvas, drum);

    var img = new Image();
    img.onload = function () { startWheel(scene, drum, canvas, img, parked); };
    /* On texture failure the authored .drum fallback stays. */
    img.src = STRIP_URL;
  }

  function startWheel(scene, drum, canvas, img, parked) {
    var texScale = img.naturalHeight / 500;        /* texture px per CSS px of strip height */
    var stripW = img.naturalWidth / texScale;      /* strip width in CSS px = the circumference */
    var drumH = drum.offsetHeight || 500;          /* read before the drum is hidden */
    var R = stripW / (2 * Math.PI);                /* cylinder radius in CSS px */
    var ctx = canvas.getContext('2d');
    var bg = '#0A0A0A';
    try {
      var v = window.getComputedStyle(document.documentElement).getPropertyValue('--black');
      if (v && v.trim()) bg = v.trim();
    } catch (e) {}

    /* Draw source: an ImageBitmap (or offscreen canvas) copy of the
       strip. Drawing from a bitmap/canvas avoids the per-slice
       image-element decode/scale path that made the old renderer
       issue ~700 tiny drawImage calls per frame. */
    var texSrc = img;
    function adoptSource(src) { if (src) texSrc = src; }
    if (window.createImageBitmap) {
      try {
        window.createImageBitmap(img).then(adoptSource, function () {});
      } catch (e) {}
    } else {
      try {
        var oc = document.createElement('canvas');
        oc.width = img.naturalWidth; oc.height = img.naturalHeight;
        oc.getContext('2d').drawImage(img, 0, 0);
        texSrc = oc;
      } catch (e) {}
    }

    /* Segment projection: the front hemisphere is drawn as ~48
       angular segments instead of per-2px columns. Each segment's
       endpoints sit exactly on the same cylindrical projection
       (x = cx + R*sin(phi), source = phi*R); drawImage's affine
       scale interpolates between them. The interpolation error
       over a ~2.25deg step is under 0.1 CSS px, so the curved
       read is identical, at roughly 1/9 the draw calls. */
    var W = 0, H = 0, segs = [];
    function resize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth || scene.clientWidth || 0;
      H = drumH;
      if (!W) return;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      segs = [];
      var cx = W / 2;
      var half = Math.min(Math.PI / 2, Math.asin(Math.min(1, (W / 2) / R)));
      var step = (half * 2) / 48;
      for (var phi = -half; phi < half - 1e-9; phi += step) {
        var p1 = Math.min(phi + step, half);
        segs.push({
          dx: cx + R * Math.sin(phi),
          dw: R * (Math.sin(p1) - Math.sin(phi)),
          src: phi * R,                 /* CSS px along the strip */
          sw: (p1 - phi) * R
        });
      }
    }

    function draw(theta) {
      if (!W) return;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      /* Vertical: when the drum box is shorter than the strip
         (mobile --drum-h), centre-crop the strip instead of
         squashing it, so type keeps its proportions. */
      var sy = Math.max(0, (500 - H) / 2) * texScale;
      var sh = Math.min(500, H) * texScale;
      var texW = img.naturalWidth;
      var off = theta * R; /* strip px the surface has travelled */
      for (var i = 0; i < segs.length; i++) {
        var c = segs[i];
        var s = (c.src - off) % stripW;
        if (s < 0) s += stripW;
        var sx = s * texScale, sw = c.sw * texScale;
        if (sx + sw <= texW) {
          ctx.drawImage(texSrc, sx, sy, sw, sh, c.dx, 0, c.dw, H);
        } else {
          /* Segment straddles the wrap seam: draw it in two parts. */
          var first = texW - sx;
          var wFirst = c.dw * (first / sw);
          ctx.drawImage(texSrc, sx, sy, first, sh, c.dx, 0, wFirst, H);
          ctx.drawImage(texSrc, 0, sy, sw - first, sh, c.dx + wFirst, 0, c.dw - wFirst, H);
        }
      }
    }

    drum.style.display = 'none';
    canvas.style.display = 'block';
    resize();
    draw(parked !== null ? parked : PARK);

    if (parked !== null) {
      window.addEventListener('resize', function () { resize(); draw(parked); });
      return;
    }
    var running = true, raf = 0, lastT = performance.now();
    var angle = parked !== null ? parked : PARK;
    function frame(now) {
      if (running && !pageScrolling) {
        angle += ((now - lastT) / PERIOD) * Math.PI * 2;
        draw(angle);
      }
      lastT = now;
      raf = window.requestAnimationFrame(frame);
    }
    raf = window.requestAnimationFrame(frame);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { running = e.isIntersecting; });
      }, { threshold: 0.02 }).observe(scene);
    }
    var rzT = 0;
    window.addEventListener('resize', function () {
      window.clearTimeout(rzT);
      rzT = window.setTimeout(function () { resize(); }, 150);
    });
  }

  document.querySelectorAll('.drum').forEach(buildWheel);

  /* 2 — Marquee duplication */
  document.querySelectorAll('.marquee__track').forEach(function (track) {
    var clone = track.innerHTML;
    var span = document.createElement('span');
    span.setAttribute('aria-hidden', 'true');
    span.innerHTML = clone;
    span.style.display = 'inline-flex';
    track.appendChild(span);
  });

  /* 3 — Scroll reveal */
  var rvEls = document.querySelectorAll('.rv');
  if (reduce || !('IntersectionObserver' in window)) {
    rvEls.forEach(function (el) { el.classList.add('on'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    rvEls.forEach(function (el) { io.observe(el); });
  }

  /* 4 — Intro overlay */
  var intro = document.querySelector('.dt-intro');
  if (intro && reduce) {
    /* Reduced motion: never play the intro — the wheel and marquees
       already hold still for this setting; the intro honors it too. */
    intro.style.display = 'none';
    intro = null;
  }
  if (intro) {
    var video = intro.querySelector('video');
    var skip = intro.querySelector('.dt-intro__skip');
    var sound = intro.querySelector('.dt-intro__sound');
    var playBtn = intro.querySelector('.dt-intro__play');
    var dismissed = false;

    /* Fail-safe timers. The happy path never reaches them — the
       video ends (~6 s) and dismiss() runs first. They exist for
       the one failure 'ended'/'error' cannot see: a video that
       stalls (stream held open, playback wedged, browser holding
       the file) leaves the opaque overlay up and scroll locked
       forever, and the whole page reads as frozen. A hard cap
       lifts the gate 15 s after the intro starts; a stall check
       lifts it after 6 s with no playback progress. */
    var capTimer = 0, stallTimer = 0;
    function armCap() {
      window.clearTimeout(capTimer);
      capTimer = window.setTimeout(dismiss, 15000);
    }
    function armStall() {
      if (dismissed) return;
      window.clearTimeout(stallTimer);
      stallTimer = window.setTimeout(dismiss, 6000);
    }
    function disarmStall() { window.clearTimeout(stallTimer); }

    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      window.clearTimeout(capTimer);
      disarmStall();
      intro.classList.add('done');
      document.documentElement.classList.remove('dt-intro-on');
      if (video) { try { video.pause(); } catch (e) {} }
      setTimeout(function () { intro.style.display = 'none'; }, 700);
    }
    function startIntro() {
      dismissed = false;
      armCap();
      intro.style.display = 'flex';
      intro.classList.remove('done', 'blocked');
      document.documentElement.classList.add('dt-intro-on');
      if (video) {
        video.currentTime = 0;
        var p = video.play();
        if (p && p.catch) p.catch(function () { intro.classList.add('blocked'); });
      }
    }
    document.documentElement.classList.add('dt-intro-on');
    armCap();
    if (video) {
      if (video.dataset.src && !video.getAttribute('src')) video.src = video.dataset.src;
      var p = video.play();
      if (p && p.catch) p.catch(function () { intro.classList.add('blocked'); });
      video.addEventListener('ended', dismiss);
      video.addEventListener('error', dismiss);
      video.addEventListener('stalled', armStall);
      video.addEventListener('waiting', armStall);
      video.addEventListener('playing', disarmStall);
      video.addEventListener('timeupdate', disarmStall);
    }
    if (skip) skip.addEventListener('click', dismiss);
    if (playBtn) playBtn.addEventListener('click', function () {
      intro.classList.remove('blocked');
      if (video) { video.muted = false; video.play(); }
    });
    if (sound && video) sound.addEventListener('click', function () {
      video.muted = !video.muted;
      sound.textContent = video.muted ? 'Sound on' : 'Sound off';
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') dismiss(); });
    document.querySelectorAll('[data-intro-replay]').forEach(function (btn) {
      btn.addEventListener('click', function (e) { e.preventDefault(); startIntro(); });
    });
  }
})();
