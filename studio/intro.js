/* 7EightMade Studio intro cinematic — AUTOPLAY, SOUND ON FIRST TOUCH.
   Browsers block autoplay with sound, so the intro autoplays muted; the
   song switches on at the visitor's first interaction anywhere on the page
   (tap, click, key, or scroll) without restarting the video, or when they
   hit the player's own Sound button. Once per session
   (78-studio-intro-seen); CSS cinematic as fallback. */
(function () {
  var intro = document.getElementById('intro');
  var skipBtn = document.getElementById('introSkip');
  var soundBtn = document.getElementById('introSound');
  if (!intro) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false;
  try { seen = sessionStorage.getItem('78-studio-intro-seen') === '1'; } catch (e) {}

  var finished = false;
  var vid = null;
  var videoMode = false;

  function finishIntro() {
    if (finished) return;
    finished = true;
    removeTouchListeners();
    document.body.classList.remove('intro-active');
    intro.classList.remove('is-playing', 'is-wiping');
    intro.classList.add('is-done');
    intro.setAttribute('aria-hidden', 'true');
    intro.setAttribute('hidden', '');
    intro.setAttribute('inert', '');
    try { sessionStorage.setItem('78-studio-intro-seen', '1'); } catch (e) {}
  }

  function startWipe() {
    if (finished || intro.classList.contains('is-wiping')) return;
    intro.classList.add('is-wiping');
    var onEnd = function (e) {
      if (e.target !== intro) return;
      intro.removeEventListener('animationend', onEnd);
      finishIntro();
    };
    intro.addEventListener('animationend', onEnd);
    setTimeout(finishIntro, 800);
  }

  /* Sound on first touch — unmute in place, keep the playback position. */
  var touchArmed = false;
  function unmute() {
    if (!videoMode || !vid || finished) return;
    if (vid.muted) {
      vid.muted = false;
      try { if (vid.volume < 1) vid.volume = 1; } catch (e) {}
    }
    intro.classList.add('sound-on');
    removeTouchListeners();
  }
  function onFirstTouch() { unmute(); }
  var TOUCH_EVENTS = ['pointerdown', 'touchstart', 'keydown', 'wheel'];
  function armTouchListeners() {
    if (touchArmed) return;
    touchArmed = true;
    TOUCH_EVENTS.forEach(function (t) {
      window.addEventListener(t, onFirstTouch, { passive: true });
    });
  }
  function removeTouchListeners() {
    if (!touchArmed) return;
    touchArmed = false;
    TOUCH_EVENTS.forEach(function (t) {
      window.removeEventListener(t, onFirstTouch);
    });
  }

  function playIntro() {
    intro.removeAttribute('hidden');
    intro.removeAttribute('aria-hidden');
    document.body.classList.add('intro-active');
    void intro.offsetWidth;
    intro.classList.add('is-playing');

    vid = document.getElementById('introVideo');
    var wipeTimer = null;
    var hardTimer = setTimeout(finishIntro, 9000);
    var fellBack = false;

    function armCssIntro() {
      /* Video unavailable — run the CSS cinematic fallback */
      if (fellBack) return;
      fellBack = true;
      intro.classList.remove('has-video');
      removeTouchListeners();
      clearTimeout(hardTimer);
      wipeTimer = setTimeout(startWipe, 1400);
      hardTimer = setTimeout(finishIntro, 2200);
    }

    if (soundBtn) soundBtn.addEventListener('click', unmute);

    if (vid && vid.dataset.src) {
      var loadWatchdog = setTimeout(armCssIntro, 2800);
      vid.addEventListener('loadedmetadata', function () {
        if (isFinite(vid.duration) && vid.duration > 0) {
          clearTimeout(hardTimer);
          hardTimer = setTimeout(finishIntro, Math.ceil(vid.duration * 1000) + 3000);
        }
      }, { once: true });
      vid.addEventListener('canplay', function () {
        clearTimeout(loadWatchdog);
        if (fellBack) return;
        videoMode = true;
        intro.classList.add('has-video');
        vid.muted = true; /* autoplay must start muted; first touch unmutes */
        armTouchListeners();
        var p = vid.play();
        if (p && p.catch) p.catch(armCssIntro);
      }, { once: true });
      vid.addEventListener('ended', function () {
        clearTimeout(hardTimer);
        hardTimer = setTimeout(finishIntro, 1600);
        startWipe();
      });
      vid.addEventListener('error', armCssIntro);
      vid.src = vid.dataset.src;
      vid.load();
    } else {
      armCssIntro();
    }

    function skip() {
      clearTimeout(wipeTimer);
      clearTimeout(hardTimer);
      if (vid && videoMode) { try { vid.pause(); } catch (e) {} }
      hardTimer = setTimeout(finishIntro, 1600);
      startWipe();
    }
    skipBtn.addEventListener('click', skip, { once: true });
  }

  if (reduce || seen) {
    finishIntro();
  } else {
    playIntro();
  }
})();
