/* 7EightMade Studio — the Board.
   Tiles open as panels that grow from the tile (FLIP-lite: one rect read
   at click time, then transform/opacity only). Featured works open a
   full-bleed viewer. No per-frame layout reads, no layout animation. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var wrap = document.getElementById("boardwrap");
  var board = document.getElementById("board");
  if (!wrap || !board) return;

  /* ---------------- Featured works data (mirrors the panel list) ---------------- */
  var WORKS = [
    { name: "Pulse", tag: "Your camera is the sensor", img: "img/feat-pulse.webp", href: "../pulse/",
      kick: "Studio demo · Your camera is the sensor",
      desc: "Finger, flashlight, heartbeat — live. Heart rate, pulse waveform, and honest estimates, right from your phone camera. The Pulse idea has been sold — the demo stays up as a portfolio piece, so you can still try it." },
    { name: "Till", tag: "Tap to pay, rehearsed", img: "img/feat-till.webp", href: "../till/",
      kick: "Business tools · Tap to pay, rehearsed",
      desc: "Key a sale, add a tip, see the 1.99% fee before anyone taps. A rehearsal, so nothing is charged." },
    { name: "Vortex Breath", tag: "One free minute", img: "img/feat-vortex-breath.webp", href: "../vortex-breath/",
      kick: "Wellness · One free minute",
      desc: "Breathe in and out with a golden spiral, 13 seconds down to 1, for exactly one minute." },
    { name: "Atlas", tag: "Philippines map", img: "img/feat-atlas.webp", href: "../archipelago/",
      kick: "Maps & data · Philippines map",
      desc: "Seventeen regions, five readings. Switch the metric and the whole map recolors. Tap any region." },
    { name: "Glassbox", tag: "Every app has secrets", img: "img/feat-glassbox.webp", href: "glassbox/",
      kick: "Investigations · We reverse engineer any software",
      desc: "Every app has secrets. Hand it any software and see everything it's really doing." },
    { name: "Art", tag: "Memento Mori", img: "art/drawing-03.webp", href: "art/",
      kick: "Art · Ink on paper · 2026",
      desc: "Dom's own drawings, a series in black and white. The whole wall is on the Art page." },
    { name: "Bootstrap Paradox", tag: "Who made the watch?", img: "img/feat-bootstrap-paradox.webp", href: "../bootstrap-paradox/",
      kick: "Paradoxes · A paradox you can play",
      desc: "A watch with no maker, passed hand to hand forever. Step into the loop and find where it came from." },
    { name: "Grandfather Paradox", tag: "Go back. Stop him.", img: "img/feat-grandfather-paradox.webp", href: "../grandfather-paradox/",
      kick: "Paradoxes · A paradox you can play",
      desc: "Go back to a 1950s Philippine town, meet your young Lolo face to face, and stop him — then watch the family photo erase itself." },
    { name: "vMessages", tag: "We do flash", img: "img/feat-vmessages.webp", href: "../vmessages/",
      kick: "Studio beta · Your flashlight, in Morse",
      desc: "Type a message and your phone blinks it out in Morse — the real torch where your browser allows it, a full-screen flash everywhere else. Tap out your own code on the key, and point your camera at a flashing light to read one back." },
    { name: "Depth of Field Simulator", tag: "See blur before you shoot", img: "img/feat-depth-of-field.webp", href: "../depth-of-field/",
      kick: "Studio tool · See blur before you shoot",
      desc: "Why do pro photos melt the background while yours stays busy? Drag the sliders — focal length, aperture, distance, sensor size — and watch the blur change in real time. The camera lesson you can play with." },
    { name: "Flighthouse Media", tag: "In partnership with Flighthouse Media", img: "img/feat-flighthouse.webp", href: "../flighthouse/",
      kick: "Client work · Their OpenClaw bot, their stack",
      desc: "A social-first media house runs an OpenClaw bot on their own stack — we don't touch it — and it automates their email and handles their website." },
    { name: "The Board", tag: "Build it yourself", img: "img/feat-the-board.webp", href: "../the-board/",
      kick: "How things work · Hardware, first principles",
      desc: "Build a real rig with your own hands — seat the CPU, pair the RAM in the right slots, wire the power, press the button and get graded by the POST. Then trace the power from the wall to the chip, and zoom down to one working transistor you flip yourself." }
  ];

  /* ---------------- Panels ---------------- */
  var openState = null; // { panel, face }
  // Page chrome that must not stay reachable while a modal panel/viewer is
  // open (the board itself is inerted in openPanel; the header, banner and
  // footer were not — keyboard focus escaped the dialog into them).
  var pageChrome = [].slice.call(document.querySelectorAll("a.skip, header.snav, #vmessages-banner, footer.sfoot"));

  function dialogFocusables(root) {
    return [].slice.call(root.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), .panel__scroll')).filter(function (el) {
      return el.getClientRects().length > 0;
    });
  }
  function trapTab(e, root) {
    var items = dialogFocusables(root);
    if (!items.length) return;
    var first = items[0], last = items[items.length - 1];
    var active = document.activeElement;
    if (!root.contains(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  }

  function tileRectFor(panel) {
    var face = board.querySelector('[data-panel="' + panel.id + '"]');
    return face ? face.closest(".tile").getBoundingClientRect() : null;
  }

  function openPanel(panel, face) {
    if (openState) closePanel(true);
    panel.hidden = false;
    var start = "";
    if (!reduce) {
      var t = tileRectFor(panel);
      if (t) {
        var p = panel.getBoundingClientRect();
        var sx = Math.max(t.width / p.width, 0.05);
        var sy = Math.max(t.height / p.height, 0.05);
        start = "translate(" + (t.left - p.left) + "px," + (t.top - p.top) + "px) scale(" + sx + "," + sy + ")";
        panel.style.transformOrigin = "top left";
        panel.style.transform = start;
      }
    }
    // Force reflow so the transition runs from the tile rect.
    void panel.offsetWidth;
    panel.classList.add("open");
    panel.style.transform = "";
    board.setAttribute("inert", "");
    pageChrome.forEach(function (el) { el.setAttribute("inert", ""); });
    if (face) face.setAttribute("aria-expanded", "true");
    openState = { panel: panel, face: face || board.querySelector('[data-panel="' + panel.id + '"]') };
    var closeBtn = panel.querySelector("[data-close]");
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function closePanel(instant) {
    if (!openState) return;
    var panel = openState.panel, face = openState.face;
    openState = null;
    board.removeAttribute("inert");
    pageChrome.forEach(function (el) { el.removeAttribute("inert"); });
    if (face) {
      face.setAttribute("aria-expanded", "false");
      face.focus({ preventScroll: true });
    }
    if (instant || reduce) {
      panel.classList.remove("open");
      panel.style.transform = "";
      panel.hidden = true;
      return;
    }
    var t = tileRectFor(panel);
    if (t) {
      var p = panel.getBoundingClientRect();
      var sx = Math.max(t.width / p.width, 0.05);
      var sy = Math.max(t.height / p.height, 0.05);
      panel.style.transformOrigin = "top left";
      panel.style.transform = "translate(" + (t.left - p.left) + "px," + (t.top - p.top) + "px) scale(" + sx + "," + sy + ")";
    }
    panel.classList.remove("open");
    setTimeout(function () {
      panel.style.transform = "";
      panel.hidden = true;
    }, 580);
  }

  board.addEventListener("click", function (e) {
    var face = e.target.closest("[data-panel]");
    if (!face) return;
    var panel = document.getElementById(face.getAttribute("data-panel"));
    if (panel) openPanel(panel, face);
  });

  document.querySelectorAll(".panel [data-close]").forEach(function (btn) {
    btn.addEventListener("click", function () { closePanel(false); });
  });
  document.querySelectorAll("[data-open-panel]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var panel = document.getElementById(btn.getAttribute("data-open-panel"));
      if (panel) openPanel(panel, null);
    });
  });

  /* In-page anchors open their tile instead of jumping. */
  var HASH_PANELS = { "#works": "panel-featured", "#apps": "panel-index", "#about": "panel-story", "#contact": "panel-contact", "#rise": "panel-finale" };
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    var id = HASH_PANELS[a.getAttribute("href")];
    if (!id) return;
    a.addEventListener("click", function (e) {
      var panel = document.getElementById(id);
      if (!panel) return;
      e.preventDefault();
      openPanel(panel, null);
    });
  });
  if (HASH_PANELS[location.hash]) {
    var startPanel = document.getElementById(HASH_PANELS[location.hash]);
    if (startPanel) openPanel(startPanel, null);
  }

  /* ---------------- Work viewer ---------------- */
  var viewer = document.getElementById("viewer");
  var vImg = document.getElementById("viewerImg");
  var vTitle = document.getElementById("viewerTitle");
  var vTag = document.getElementById("viewerTag");
  var vMeta = document.getElementById("viewerMeta");
  var vCount = document.getElementById("viewerCount");
  var vOpen = document.getElementById("viewerOpen");
  var current = 0, viewerOpen = false, lastRow = null, viewerHost = null;

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function showWork(i) {
    current = (i + WORKS.length) % WORKS.length;
    var w = WORKS[current];
    vImg.src = w.img;
    vImg.alt = w.name;
    vTitle.textContent = w.name;
    vTag.textContent = w.tag;
    vMeta.innerHTML = "";
    var kick = document.createElement("span");
    kick.className = "viewer__kick";
    kick.textContent = w.kick;
    vMeta.appendChild(kick);
    vMeta.appendChild(document.createTextNode(w.desc));
    vCount.textContent = pad(current + 1) + " / " + WORKS.length;
    vOpen.href = w.href;
  }
  function openViewer(i, row) {
    lastRow = row || null;
    showWork(i);
    viewer.hidden = false;
    void viewer.offsetWidth;
    viewer.classList.add("open");
    viewerOpen = true;
    viewerHost = document.querySelector(".panel.open");
    if (viewerHost) viewerHost.setAttribute("inert", "");
    document.getElementById("viewerClose").focus({ preventScroll: true });
  }
  function closeViewer() {
    viewer.classList.remove("open");
    viewerOpen = false;
    if (viewerHost) { viewerHost.removeAttribute("inert"); viewerHost = null; }
    setTimeout(function () { viewer.hidden = true; }, reduce ? 0 : 280);
    if (lastRow) lastRow.focus({ preventScroll: true });
  }
  document.querySelectorAll("[data-view]").forEach(function (row) {
    row.addEventListener("click", function () { openViewer(parseInt(row.getAttribute("data-view"), 10), row); });
  });
  document.getElementById("viewerPrev").addEventListener("click", function () { showWork(current - 1); });
  document.getElementById("viewerNext").addEventListener("click", function () { showWork(current + 1); });
  document.getElementById("viewerClose").addEventListener("click", closeViewer);

  document.addEventListener("keydown", function (e) {
    if (e.key === "Tab") {
      if (viewerOpen) trapTab(e, viewer);
      else if (openState) trapTab(e, openState.panel);
      return;
    }
    if (viewerOpen) {
      if (e.key === "Escape") closeViewer();
      else if (e.key === "ArrowLeft") showWork(current - 1);
      else if (e.key === "ArrowRight") showWork(current + 1);
    } else if (openState && e.key === "Escape") {
      closePanel(false);
    }
  });

  /* ---------------- Contact form: opens a pre-written email (same behavior as the previous Studio page) ---------------- */
  var form = document.getElementById("letter");
  if (form) form.addEventListener("submit", function (e) {
    e.preventDefault();
    var data = new FormData(form);
    var who = String(data.get("name") || "").trim() || "A visitor";
    var about = String(data.get("about") || "Studio");
    var note = String(data.get("note") || "").trim();
    var body = who + " wrote from 7EightMade Studio about " + about + ".\n\n" + note + "\n";
    window.location.href = "mailto:nuguidd@icloud.com?cc=nuguiddom@gmail.com&subject=" + encodeURIComponent("Studio: " + about) + "&body=" + encodeURIComponent(body);
  });
})();
