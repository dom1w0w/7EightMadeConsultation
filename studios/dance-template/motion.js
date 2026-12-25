/* ============================================================
   DANCE TEMPLATE — MOTION SET (identical on every family page)
   1. Builds every .drum as a WHEEL OF WORDS: motion.js draws the
      drum's wrap — pre-rendered as one continuous strip texture
      (dance-template/shared/wheel-strip.webp, built from the
      authored .drum-panel clusters by build-wheel-strip.py) —
      onto a canvas with a true cylindrical projection. The words
      live on one curved surface: they bend continuously, expand
      at centre, compress to the rim and travel left -> right at
      constant speed, exactly the reference's motion. No flat
      panels, no seams. The authored .drum stays in the markup as
      the no-JS / texture-failed fallback (CSS spin in motion.css)
      and is hidden once the wheel's first frame is drawn.
      Test hook: ?wheel=NN parks the wheel at NN degrees.
   2. Duplicates .marquee__track content once for the seamless
      wrap-drift loop.
   3. Scroll reveal: adds .on to .rv elements as they enter.
   4. Intro overlay (.dt-intro): plays the page intro video,
      skip / sound / end handling, replay via [data-intro-replay].
   No per-page variations — pages differ only in markup content.
   ============================================================ */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scriptSrc = (document.currentScript && document.currentScript.src) || '';
  var STRIP_URL = scriptSrc
    ? new URL('shared/wheel-strip.webp', scriptSrc).href
    : 'dance-template/shared/wheel-strip.webp';
  var PARK = -24 * Math.PI / 180; /* the composed park angle, as the old drum's CSS park */
  var PERIOD = 26000;             /* one full turn, constant velocity (motion.css) */

  /* 1 — Wheel of words (canvas cylinder).
     Orthographic cylindrical projection, the same projection the
     CSS drum effectively rendered with: a surface point at angle
     phi sits at x = cx + R*sin(phi) and a strip slice there is
     squeezed by cos(phi), so clusters swell at centre and crush
     to nothing at the rim. Only the front hemisphere is ever
     sampled — there is no back face to cull, no facet seams.
     The surface is drawn as ~48 angular segments whose endpoints
     sit exactly on the projection; segment source offsets are
     precomputed once per size, each frame just shifts them by
     the rotation. (Smoothness pass, Dec 25 2026: the original
     per-2px-column slicing issued ~700 drawImage calls a frame
     and ran choppy; segments + an ImageBitmap texture source
     cut that to ~49 calls with an identical curved read.) */
  function buildWheel(drum) {
    var scene = drum.closest('.drum-scene') || drum.parentNode;
    var canvas = document.createElement('canvas');
    canvas.className = 'drum-canvas';
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', 'The Dance Studio — a rotating wheel of words: dance school, Roselle, Illinois, opening 2027');
    canvas.style.display = 'none';
    drum.parentNode.insertBefore(canvas, drum);

    var img = new Image();
    img.onload = function () { startWheel(scene, drum, canvas, img); };
    /* On texture failure the authored .drum fallback stays. */
    img.src = STRIP_URL;
  }

  function startWheel(scene, drum, canvas, img) {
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

    var parked = null;
    var q = /[?&]wheel=(-?[\d.]+)/.exec(window.location.search || '');
    if (q) parked = parseFloat(q[1]) * Math.PI / 180;
    if (reduce && parked === null) parked = PARK;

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
    var running = true, raf = 0, t0 = performance.now();
    function frame(now) {
      if (running) {
        draw(PARK + ((now - t0) / PERIOD) * Math.PI * 2);
      }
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
  if (intro) {
    var video = intro.querySelector('video');
    var skip = intro.querySelector('.dt-intro__skip');
    var sound = intro.querySelector('.dt-intro__sound');
    var playBtn = intro.querySelector('.dt-intro__play');
    var dismissed = false;

    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      intro.classList.add('done');
      document.documentElement.classList.remove('dt-intro-on');
      if (video) { try { video.pause(); } catch (e) {} }
      setTimeout(function () { intro.style.display = 'none'; }, 700);
    }
    function startIntro() {
      dismissed = false;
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
    if (video) {
      if (video.dataset.src && !video.getAttribute('src')) video.src = video.dataset.src;
      var p = video.play();
      if (p && p.catch) p.catch(function () { intro.classList.add('blocked'); });
      video.addEventListener('ended', dismiss);
      video.addEventListener('error', dismiss);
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
