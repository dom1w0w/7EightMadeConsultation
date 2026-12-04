/* 7EightMade Studio intro cinematic — TAP TO PLAY, sound from the start.
   No autoplay: the intro waits on its poster with a Play button; a tap plays
   the video from the beginning, unmuted. Skip is always available.
   Once per session (78-studio-intro-seen); CSS cinematic as fallback. */
(function () {
  var intro = document.getElementById('intro');
  var skipBtn = document.getElementById('introSkip');
  var playBtn = document.getElementById('introPlay');
  if (!intro) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var seen = false;
  try { seen = sessionStorage.getItem('78-studio-intro-seen') === '1'; } catch (e) {}

  var finished = false;
  function finishIntro() {
    if (finished) return;
    finished = true;
    document.body.classList.remove('intro-active');
    intro.classList.remove('is-playing', 'is-waiting', 'is-wiping');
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

  function showIntro() {
    intro.removeAttribute('hidden');
    intro.removeAttribute('aria-hidden');
    document.body.classList.add('intro-active');
    void intro.offsetWidth;
    intro.classList.add('is-playing', 'is-waiting');

    var vid = document.getElementById('introVideo');
    var wipeTimer = null;
    var hardTimer = null;
    var videoMode = false;
    var fellBack = false;

    function armCssIntro() {
      /* Video unavailable — run the CSS cinematic fallback */
      if (fellBack || finished) return;
      fellBack = true;
      intro.classList.remove('has-video', 'is-waiting');
      clearTimeout(hardTimer);
      wipeTimer = setTimeout(startWipe, 1400);
      hardTimer = setTimeout(finishIntro, 2200);
    }

    function skip() {
      clearTimeout(wipeTimer);
      clearTimeout(hardTimer);
      if (vid && videoMode) { try { vid.pause(); } catch (e) {} }
      hardTimer = setTimeout(finishIntro, 1600);
      startWipe();
    }
    skipBtn.addEventListener('click', skip);

    if (!playBtn) { armCssIntro(); return; }

    playBtn.addEventListener('click', function () {
      intro.classList.remove('is-waiting');
      if (!vid || !vid.dataset.src) { armCssIntro(); return; }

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
        vid.muted = false;
        try { vid.currentTime = 0; } catch (e) {}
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
    }, { once: true });
  }

  if (reduce || seen) {
    finishIntro();
  } else {
    showIntro();
  }
})();
