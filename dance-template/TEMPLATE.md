# 7EightMade — DANCE TEMPLATE

Codified Dec 25, 2026. Design source: the Nike "NY vs NY" typographic
drum (recent.design item h3bg51x, by Raoul Gottschling) — Dom's saved
reference.

**Scope (Dom, Dec 25, 2026):** this template is the design of the
**Studios page** (`/studios/` — 7EightMade Studios, Roselle) only.
"Just this new page so all of our main landing pages have different
home pages." The family rollout is off: the consultation landing,
`/studio/` and `/flighthouse/` keep their own distinct looks and do
not load these files. The Studios page still carries `.familynav`
cross-links to them; the link band is part of this page's design,
not a shared skin. The three template files (`dance.css`,
`motion.css`, `motion.js`) are loaded by the Studios page unchanged;
its content differs only in markup.

## Files

- `dance.css` — tokens + all components below.
- `motion.css` — the animation set (see Motion).
- `motion.js` — wheel builder (video primary, canvas fallback), marquee duplication, scroll
  reveal, intro overlay.
- `shared/` — Anton-Regular.ttf, logo-horizontal.svg, mark.svg,
  favicon.svg, and `wheel-strip.webp` — the wheel's wrap texture,
  pre-rendered from the page's authored `.drum-panel` clusters by
  `../build-wheel-strip.py` (re-run it after any drum markup change;
  it also writes `../wheel-strip-source.html` and the 2x master
  `../wheel-strip-master.png`).

## Tokens

- Field: `--black #0A0A0A` (near-black; sections may use `--black-2 #101010`, `--panel #141414`)
- Type: `--ink #FFFFFF`, soft `--ink-soft #D9D9D9`, greys `--grey #9B9B9B`, `--grey-2 #666666`
- Accent: `--gold #C2A878` — ONE muted tan-gold. Reserve it for one or two
  hero words per view, kickers, and small marks. Never a background wash.
- Hairlines: `--line rgba(255,255,255,.16)`
- Display face: **Anton** (self-hosted, `@font-face` from `shared/`), uppercase
  only, line-height ~0.84, stacked tight and interlocked, edge-to-edge.
- Body face: Inter / system sans.

## Components (class names in dance.css)

- `.display` + `--xl/--lg/--md/--sm` — giant stacked display type. `.gold`,
  `.outline` (hollow stroke), `.indent-1/2` for the asymmetric offsets.
  Leading: `--xl/--lg` keep the tight 0.84 interlock — they are
  single-word stacks whose lines never wrap. `--md/--sm` run at 0.97:
  phrase headings at those sizes wrap inside a line, and 0.84 made
  wrapped lines collide (fixed Dec 25, 2026).
- `.rev` — reversed block: black type on a solid white rectangle. The
  label/sticker device (short words, numbers, captions, the current-page
  marker). `.rev--gold` for the rare gold block.
- `.badge-line` — the tiny repeated lockup line (11px, wide tracking,
  gold separators). The family's connective tissue.
- `.marquee` — badge line as a full-width strip; drifts via Wrap Drift.
- `.drum` / `.drum-panel` — the authored clusters of the wheel of
  words (see Motion §1). Panels are authored in HTML and pre-rendered
  into the wheel's strip texture; with JS off (or if the texture
  fails) they render as the CSS 3D drum fallback. Panel vocabulary:
  `.w1` (largest words), `.w2` (second line), `.badge-line`,
  `.drum-panel--photo` (full-bleed greyscale photo panel), `img.ph`
  (greyscale photo window inside a type panel).
- `.drum-video-frame` / `.drum-video` — the wheel's primary
  renderer: the pre-rendered revolution loop, centre-cropped to the
  drum box (see Motion §1). `.drum-canvas` — the fallback canvas
  (same sizing, `--drum-h`), used only if the video cannot play.
- `.collage` — greyscale high-contrast photo band with a giant word laid
  over it (`.collage__word`, difference blend) and a reversed caption block
  (`.collage__cap`). Photos are layered INTO the type, never a clean hero.
- `.floor-strip` — the one color exception: the real parquet floor image,
  light treatment only (contrast/saturate), reversed label. The parquet
  must always read as the real floor.
- `.rows` / `.trow` — typographic index rows: reversed number, giant Anton
  name, small description; even rows indent for the asymmetry.
  Row names run at 0.98 leading so wrapped names never collide.
  At ≤620px the row stacks (`justify-items: start`) and the number
  chip sits at natural width on its own line above the name — it
  never stretches into a bar or overlaps the title (fixed Dec 25, 2026).
- `.dcard` / `.dcard--white` — sharp-cornered dark cards (packages, facts);
  white variant is the reversed-block treatment at card scale.
- `.quote` — gold-ruled quote block.
- `.facts` — key/value fact list (visit/contact).
- `.feat-grid` / `.feat` — featured-works tiles: greyscale image, Anton
  number + name bar.
- `.irow` — index rows with a greyscale thumb, kicker, Anton name, and
  block link chips.
- `.slogan` — the giant stacked slogan block (FALL DOWN 7 — STAND UP 8).
- `.familynav` — THE FAMILY CROSS-LINK: a band under the top bar on every
  family page, identical markup, carrying the four family pages as giant
  Anton links (Consulting / Studio / Studios / Flighthouse) separated by
  gold dots; the current page is a reversed block (`.here`).
- `.topbar` — logo, small caps links, reversed CTA block.
- `.lt-panel` — Lina's links panel shell in the family system. Content,
  hrefs and codes inside are page-owned and never change with the template.
- `.dt-intro` — full-screen intro overlay (video, skip, sound toggle,
  watch-again replay via `[data-intro-replay]`), behavior in motion.js.
- `.footer-drum` — family footer.

## Motion — the set (motion.css + motion.js, identical on every page)

Reference motion, AS OBSERVED from the source video file itself
(cdn.recent.design/items/h3bg51x/0/1066x720.mp4, 26.43 s, 60 fps,
frame-sampled at 2 fps and measured):

1. **Drum Spin** — a typographic cylinder turning at CONSTANT angular
   velocity: no easing, no pauses, no beats, for the whole clip.
   Direction: surface content travels LEFT → RIGHT across the front face.
   Clusters enter strongly compressed at the left edge, expand to full
   width at center, compress again and exit at the right — pure
   cylindrical projection (apparent speed is slowest at the edges,
   fastest at center, because the angular speed is constant). Lines near
   the top arc along the drum's curved rim; the drum reads as a band on
   black with shallow elliptical rims. Small greyscale photo windows are
   embedded in the wrap and travel/compress with the type. The wrap is
   one long unique slogan surface — inside the 26.43 s clip the front
   face never repeats an arrangement, so one full revolution runs longer
   than the clip.
   Implementation — **the wheel of words** (Dom's correction, Dec 25,
   2026: "it's like a wheel of words — this isn't quite that," of the
   first build): the words must wrap ONE continuous rotating surface.
   The first build (14 flat panels in CSS `preserve-3d`) read as a
   ring of flat billboards, and DOM-3D slicing fixes all failed in
   Chromium's compositor — windowed facets mis-clip in stepped arcs
   and flipped back faces show through, under every culling variant
   tried. So motion.js draws the wheel on a **canvas with a true
   cylindrical projection**: the authored panels are pre-rendered
   into one wrap texture (`shared/wheel-strip.webp`, built by
   `build-wheel-strip.py`), and each frame maps it column-by-column
   (x = cx + R·sin φ, slices squeezed by cos φ) — words bend
   continuously across the whole surface, swell at center, crush to
   the rim, travel left → right at constant angular velocity, one
   turn in 26 s, linear, seamless. Only the front hemisphere is ever
   sampled: no back face, no seams, identical in every engine. The
   slight `rotateX(5deg)` tilt (`.drum-tilt`) still gives the shallow
   elliptical rims. The authored `.drum` remains as the no-JS /
   texture-failed fallback, driven by the CSS spin below. On short
   viewports (mobile `--drum-h`) the canvas centre-crops the strip
   vertically instead of squashing it. `?wheel=NN` parks the wheel
   at NN degrees (verification hook). The wheel pauses off-screen.
   Renderer update (Dec 25, 2026, after Dom's iPhone verdict "still
   kind of choppy" on the canvas build): the canvas's ~49 drawImage
   calls a frame against the 9800×1000 texture measured only ~8
   presented wheel frames/s under a phone profile (390×844, DPR 3,
   6× CPU throttle), so the PRIMARY renderer is now a pre-rendered
   VIDEO of one full revolution (`shared/wheel-loop.mp4`, H.264,
   3120×1000, 60 fps, 26 s, frame 0 = the −24° park frame; poster
   `shared/wheel-poster.jpg`), rendered offline from this same
   projection at the wheel's natural 1560×500 geometry. Because
   the projection is centre-anchored at a fixed radius, the
   `.drum-video-frame` centre-crop (motion.css §1b) reproduces the
   canvas mapping at every viewport size, and playback is
   hardware-decoded — zero per-frame JS. `?wheel=NN` seeks + pauses;
   reduced motion never plays (poster/park frame shows). The
   canvas renderer remains in motion.js as the fallback if the
   video cannot play. If the strip is ever rebuilt, the loop video
   must be re-rendered from the new strip.
   Scroll-chop update (Dec 25, 2026, after Dom's second verdict —
   "that scrolling section still kind of choppy," measured DURING
   scroll on the phone profile this time): the wheel video itself
   was the wheel-section cost (pausing it took wheel-section
   scroll from ~28 fps with long tasks to ~45 fps with none), and
   the rest of the page's scroll long tasks were the combined
   paint cost of the live photo filters, the blend-mode collage
   word, the always-running marquee, and reveal transitions.
   Shipped fixes, look unchanged: (a) motion.js pauses the wheel
   video, the canvas fallback, and (via an .is-scrolling class on
   <html>) the marquee and CSS drum WHILE the page is scrolling,
   resuming ~200 ms after the gesture ends; (b) viewports up to
   1000 px get a mobile-weight loop — a centre crop of the same
   revolution at the same scale (`shared/wheel-loop-mobile.mp4`,
   2000×840, element geometry 1000×420 CSS px, poster
   `shared/wheel-poster-mobile.jpg`) — 46% fewer decoded pixels
   and a ~half-size composited layer; (c) the collage and
   floor-strip photos carry their CSS filter treatments BAKED
   into the served files (`assets/room-back-display.jpg`,
   `assets/room-front-display.jpg`), and the two filter rules are
   gone from dance.css. If the strip is rebuilt, re-render BOTH
   loops (the mobile file is a centre crop of the desktop loop:
   crop 2000×840 at 560,80 from the 3120×1000 master).
2. **Wrap Drift** — the badge line as a flattened drum surface: constant
   linear travel, seamless −50% loop (content duplicated once by JS),
   30 s cycle. Same constant-speed law as the drum, no easing.
3. **Scroll Reveal** — one consistent settle for sections: fade + 26px
   rise over .8s, fired once when a section enters (`.rv` → `.on`).

`prefers-reduced-motion`: all three freeze — drum parked at a composed
−24° angle, drift stopped, reveals shown. No bouncing, no flashing,
nothing sub-second anywhere in the set.

## Rules for reusing the template

1. The Studios page links `dance.css` + `motion.css` and loads
   `motion.js` last. Never fork or page-edit these files; extend the
   template here instead. Other pages do not take the template
   (see Scope) without Dom's word.
2. Content is page-owned; design is template-owned. Facts, links and
   page copy carry over exactly from the page being rebuilt — the
   template never rewrites copy.
3. Gold discipline: at most one or two gold hero words per view.
4. Photos: real photos only, greyscale in collage/drum treatments; the
   parquet floor strip is the standing color exception.
5. The Studios page carries `.familynav` with all four family links and
   its own page marked `.here`.
6. No rounded cards, no serif display type, no second accent color,
   no off-platform links, nothing Muse.

## The wheel question — resolved

Dom's trailed-off "and that wheel" (Dec 25, 2026) was answered the
same day: the reference is **a wheel of words**, and the drum is now
built as one (see Motion §1). Nothing further is owed on it.
