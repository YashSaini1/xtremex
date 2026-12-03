# XTREMEX · XMR-001 — Website build instructions for Claude Code

You are building the marketing website for **XtremeX Mining Technology** and its first rig, the **XMR-001**: a hybrid AC-electric coiled-tubing exploration drilling rig working in Arizona. The site has one job: make miners, investors and engineers feel that this machine finds metals faster, deeper and with less footprint than anything else, and get them to enquire.

The hero is the main event: a **scroll-driven cinematic film** of the XMR-001. Everything after it must feel like the same film continuing: dynamic, interactive and never like a template.

Read this whole file before writing code. When something here conflicts with your own defaults, this file wins.

---

## 0. Ground rules

1. **Plan first.** Before coding, write `PLAN.md`: the section list, hero chapter timing (§4), the asset manifest status (§9), and anything you intend to do differently from this file and why. Then build in the order of §13.
2. **Never copy a reference layout wholesale.** `reference/x19` (cinematic, dark, editorial) and `reference/x83` (engineering-document, ruled grid, data-rich) are inspiration. Recombine their ideas into something distinctive.
3. **Every number on the site comes from §8.** Never invent statistics, partners, people or quotes.
4. **No stock imagery, no AI faces.** Imagery comes from the hero film, the real photos in `reference/*/assets`, or assets generated with Higgsfield (§10).
5. **Performance and accessibility are features.** §12 sets hard budgets. Check them before you call anything done.
6. Commit after each milestone with a clear message. Ask the user before spending any paid credits.

---

## 1. Files provided to you

```
/CLAUDE.md                         ← this file
/reference/x19/x19/index.html      ← reference site A (cinematic, GSAP + Lenis)
/reference/x19/x19/assets/…        ← 37 shared assets (img / video / logo)
/reference/x83/x83/index.html      ← reference site B (engineering grid, data-rich)
/reference/x83/x83/assets/…        ← same 37 assets
/assets-src/hero.mp4               ← APPROVED hero film: 50 s, 1280×720, 24 fps, one continuous take
/assets-src/hero-keyframes/        ← (if provided) top-view.png, hero-bluehour.png: 2752×1536 stills the film was built from
/assets-src/brand/                 ← (if provided) logo SVG/PNG, any brand guide
/assets-src/3d/                    ← (if provided) rig CAD/3D files, or xmr-scene-starter.html (procedural Three.js rig)
```

If `/assets-src/hero.mp4` is missing, download it from:
`https://d2ol7oe51mr4n9.cloudfront.net/user_3GASA1ZKH3SaSXdRfhzYwgfJmQm/b2211c1b-a2b1-461f-bad2-6509703b4495.mp4`

Anything else missing: stop and ask the user. Do not substitute stock assets.

---

## 2. Tech stack and dependencies

### 2.1 Core

| Package | Version | What it does here | Where it is used |
|---|---|---|---|
| `vite` | latest 5.x/6.x | Dev server and build | whole project |
| `typescript` | latest 5.x | Type safety | all `src/**/*.ts` |
| `gsap` | ^3.13 (all plugins are free since 3.13) | Animation engine | every animation |
| `gsap/ScrollTrigger` | bundled | Pinning, scrubbing, scroll-triggered reveals | hero pin + frame scrub, horizontal section pin, all reveals, counters, progress rail |
| `gsap/SplitText` | bundled | Splits headings into lines/words/chars for masked reveals | every display heading, manifesto word-lighting |
| `gsap/Flip` | bundled | Layout transitions | archive filter re-layout, lightbox open/close |
| `gsap/Observer` | bundled | Wheel/touch/drag intent | horizontal section drag, lightbox swipe |
| `gsap/CustomEase` | bundled | Signature eases (§6.1) | global |
| `gsap/DrawSVGPlugin` | bundled | Drawing leader lines and rails | hero callouts, timeline rail, race chart axes |
| `lenis` | ^1.1 | Smooth scrolling synced to GSAP's ticker | global (desktop wheel only) |
| `three` | latest r16x+ | WebGL for the interactive 3D sections | §5.4 "Explore the machine", §5.3 core sample, background shader |
| `@fontsource-variable/archivo` | latest | Display font with width axis | global |
| `@fontsource-variable/inter-tight` | latest | Body font | global |
| `@fontsource/ibm-plex-mono` | latest (400, 500) | Instrument readouts | gauges, labels, telemetry |
| `@fontsource/instrument-serif` | latest (400 italic) | Editorial accent | founder quote, pull-quotes |

### 2.2 Build-time tools (devDependencies or system)

| Tool | Purpose |
|---|---|
| `ffmpeg` (system) | Extract hero frames; encode loops; make posters |
| `sharp` | Image pipeline: AVIF + WebP + JPEG, responsive widths |
| `vite-imagetools` | `?w=640;1280;1920&format=avif;webp` imports for responsive `<picture>` |
| `@gltf-transform/cli` | Compress GLB models: Draco/Meshopt geometry, KTX2/WebP textures |
| `vite-plugin-glsl` | Import shader files for the background shader |
| `lil-gui` (dev only) | Tune 3D/camera/ease values; strip it from production |

### 2.3 Libraries you must NOT add
jQuery, Bootstrap, Tailwind, UI kits, Locomotive Scroll, AOS, Swiper/Slick (use native `scroll-snap`), React (not needed for this site). If you think something else is needed, justify it in `PLAN.md` first.

### 2.4 Folder layout
```
/public/hero/d/          desktop frames  hero-0001.avif … (+ .webp fallback)
/public/hero/m/          mobile frames
/public/media/img/       optimised images (see naming §9.1)
/public/media/video/     loops + posters
/public/media/3d/        glb + ktx2 textures + hdr
/src/styles/             tokens.css, base.css, type.css, one css per section
/src/sections/           one module per section: init(), destroy()
/src/lib/                smooth.ts, framePlayer.ts, reveal.ts, cursor.ts, magnetic.ts, counter.ts, three/
/scripts/                extract-frames.sh, encode-loops.sh, optimise-images.mjs, compress-glb.sh
```

---

## 3. Visual identity

### 3.1 Mood
Night-black cinema meets an engineering drawing office. Dark, quiet and precise, with one confident accent. The machine is always the hero.

### 3.2 Colour tokens (`tokens.css`)
| Token | Value | Use |
|---|---|---|
| `--ink-0` | `#07080A` | page background, hero letterbox |
| `--ink-1` | `#0F1214` | raised dark panels |
| `--bone` | `#ECEAE4` | light "document" sections, text on dark |
| `--bone-2` | `#DAD6CC` | rules and borders on bone |
| `--teal` | `#16B9CC` | brand accent: active states, key numbers, drill glow |
| `--teal-deep` | `#0B6E7F` | accent on bone (contrast-safe) |
| `--signal` | `#FF6A1A` | safety orange: live/alert markers only |
| `--mute-d` | `rgba(236,234,228,.66)` | secondary text on dark |
| `--mute-l` | `#4E5559` | secondary text on bone |

Use one accent per view. Orange only signals something live or urgent. All text must pass WCAG AA.

### 3.3 Typography
- **Display:** `Archivo` variable, using the **width axis as the identity**. Headlines are expanded (`font-stretch:125%`, 800, uppercase, leading 0.92). Giant numbers are condensed (`font-stretch:62%`, 700).
- **Text:** `Inter Tight` 400/500, 17–18 px, line-height 1.55, max 68 characters per line.
- **Instrument:** `IBM Plex Mono` 500 for readouts, coordinates, timecodes and figure numbers. Never for paragraphs.
- **Editorial accent:** `Instrument Serif` italic, only for the founder quote and at most two pull-quotes.
- **Fluid scale:** display XL `clamp(64px,11vw,168px)` · display L `clamp(40px,6.4vw,96px)` · H3 24–34 · body 17–18 · label 12–13 (mono, tracked 0.08em).
- **Variable-font micro-motion:** headings animate `font-stretch` from 100 % → 125 % as they reveal (GSAP tween on a CSS variable). This is the site's signature typographic move.

### 3.4 Layout language
- A visible **12-column engineering grid** with hairline rules (from x83) that alternates with full-bleed cinema (from x19). That alternation is the site's rhythm.
- Asymmetry: type hanging off the grid, numbers breaking out of their cells, deliberate crops.
- **Depth gauge:** a fixed, thin rail on the left edge (≥1024 px) reading 0 → 4,975 ft for the whole page. It is tied to the film in the hero and becomes the page progress rail afterwards.

---

## 4. The hero: scroll-scrubbed film

### 4.1 Technique (required)
Do **not** scrub an HTML `<video>` with `currentTime`: it stutters. Use an **image sequence on `<canvas>`**:

1. `scripts/extract-frames.sh` (ffmpeg):
   - Desktop: 24 fps → 1,200 frames, 1280 px wide, **AVIF q≈55** plus **WebP q≈72** fallback, named `/public/hero/d/hero-0001.avif` …
   - Mobile: every 2nd frame (600 frames), 720 px wide, same formats, `/public/hero/m/hero-0001.avif` …
   - Poster frames: one per chapter, `/public/hero/poster-01.avif` … `poster-07.avif` (also used as the reduced-motion fallback).
   - Never upscale beyond the 1280×720 source.
2. `src/lib/framePlayer.ts`
   - Canvas sized to the viewport × `devicePixelRatio` (max 2), cover-fit.
   - **Progressive loading:** frames 1, 25, 50, … first (a skeleton), then fill the gaps nearest the current position.
   - Decode with `createImageBitmap`. Bounded cache (~250 bitmaps) with distance-based eviction.
   - Display frame = `lerp(current, target, 0.18)` each tick, so movement feels like a fluid head, never jumpy.
3. **ScrollTrigger:** `pin: '#hero'`, `scrub: true`, `end: '+=700%'` desktop / `'+=500%'` mobile, `anticipatePin: 1`. Drive the target frame and every chapter overlay from one master `gsap.timeline({ scrollTrigger })` so all of it stays in sync.
4. **Fallbacks:** with `prefers-reduced-motion` or `navigator.connection.saveData`, show the 7 chapter posters, cross-fading on scroll, with no scrub.
5. **Loader:** a depth-readout counter ("SURFACE · 000 FT" → 100 %) while the first ~60 frames load. Reveal in ≤ 1.5 s at most; never block the page on the full sequence.

### 4.2 Chapters (film time → scroll progress → overlay)
| # | Film | Scroll | Camera | Overlay and animation |
|---|---|---|---|---|
| 1 | 0–4 s | 0–8 % | Top-down aerial | Mono label `XMR-001 · ARIZONA · ACTIVE`; display headline **"Built to reach what conventional rigs can't."** SplitText lines rise from a mask with stretch 100→125 %, then drift up and out |
| 2 | 4–10 s | 8–20 % | Arc to left side | *"One electric platform. Coil and rotary in a single rig."* + chip `500–2,000 m TARGET DEPTH` sliding in from the left |
| 3 | 10–16 s | 20–32 % | Sweep to right side | Three SVG leader lines draw on (DrawSVG) with labels `15 m MAST` · `AC-ELECTRIC TOP DRIVE` · `COIL REEL`, then retract |
| 4 | 16–21 s | 32–42 % | Zoom into injector/top drive | Giant condensed `6` counting from 18 down to 6, with label `CREW ON PAD · VS 18 CONVENTIONAL` |
| 5 | 21–30 s | 42–60 % | Pull back, reveal, drilling starts | Centred `DEEPER · FASTER · GREENER · SAFER`, word by word; letterbox bars ease out |
| 6 | 30–41 s | 60–82 % | Down the drill string through the surface | Depth gauge counts `0 → 2,000 FT`; tags `01 · COIL PRE-COLLAR` → `02 · ROTARY` swap with a vertical slot-machine roll |
| 7 | 41–50 s | 82–100 % | Through rock to the teal ore | Gauge → `4,975 FT · TD` and turns teal; final line **"Then, the answer."**; last 6 %: the canvas dims to `--ink-0` while the next section clip-path-reveals over it |

Hero extras:
- **Film-grain overlay** (CSS noise at about 4 %) and a soft vignette, so the 720p source reads as cinema on large screens.
- A **scroll hint**: a mono "SCROLL TO DRILL" line with a 1 px line that grows and pulses. It fades out after 2 % scroll.
- **Ambient audio** is *off* by default. A small toggle (bottom-right) can turn on a low wind/motor bed, `/public/media/audio/ambience.mp3`, ≤ 400 KB, extracted from the film's own audio.
- Header is transparent over the hero, becomes a solid `--ink-0` bar after it, and hides on scroll-down and reappears on scroll-up.

---

## 5. Sections after the hero: layout + interaction catalogue

Each section lists its **layout**, **scroll animation**, **hover/micro-interactions** and **assets**. Make each layout clearly different from its neighbours.

### 5.1 Statement: "Why it matters" (dark)
- **Layout:** a full-width expanded manifesto: *"The world needs the metals. Discovery takes decades. We built the fastest way to find them."* Below it, a 4-cell ruled strip of context stats with sources in mono.
- **Scroll:** pinned for about 150 vh; SplitText words scrub from 18 % to 100 % opacity; "Discovery" and "find them." turn teal. The stat cells rise with 60 ms stagger after unpin.
- **Micro:** hovering a stat cell draws a hairline teal underline and reveals its source in full.
- **Assets:** background `IMG-03 strata-band` with slow vertical parallax (≤ 8 %).

### 5.2 Field results: "Measured against conventional rigs" (bone, document style)
- **Layout:** a technical-journal spread. Left: the headline and a methodology note. Right: four oversized condensed numbers that break out of their grid cells (400 ft/day · 3.3–3.7× · 4,975 ft · ~50 %). Below: a **race chart** of pre-collar days.
- **Scroll:** numbers count up once (ScrollTrigger `once`); race bars grow on enter with labels sliding along them; chart axes draw with DrawSVG.
- **Micro:** hovering a bar dims the others and shows a tooltip with ft/day; keyboard focus does the same.
- **Disclaimer** visible under the chart in `--mute-l`.

### 5.3 "Two ways to drill. One machine." (dark, horizontal)
- **Layout:** a pinned **horizontal scroll** of 4 full-height panels: Coil → Rotary → Core → Intelligence. Each pairs a video loop with a paragraph and two specs.
- **Scroll:** vertical scroll translates the track (`xPercent`), and a mode index (`01 COIL` … `04 INTELLIGENCE`) moves its underline. Each panel's media parallaxes −6 % against its text. The Core panel contains a **live Three.js core sample** (§11.2) that rotates with scroll.
- **Micro:** drag to scroll (Observer) with a "Drag" cursor; each panel's spec numbers tick when the panel centres.
- **Mobile:** a native swipe carousel with `scroll-snap-type:x mandatory`.
- **Assets:** `VID-01`–`VID-04` loops with posters; `TEX-01` core texture.

### 5.4 "Explore the machine" (dark, interactive 3D) ★
- **Layout:** a full-viewport WebGL stage with the XMR-001 model (§11.1). A side list of 6 parts: Mast · Top drive · Injector head · Gooseneck · Coil reel · Cabin.
- **Scroll (pinned ~250 vh):** the camera orbits, then the model **explodes** into parts, then reassembles. Hotspot dots appear on the parts.
- **Interactions:** hover or click a part (in the list or on a hotspot) and the camera flies to it, the part highlights with a teal fresnel rim, and a card shows 1–2 approved facts. Drag rotates the model within limits; inertia on release.
- **Fallback:** if WebGL is unavailable, the device is low-end, or reduced motion is on, show `VID-05 exploded-turntable.mp4` (pre-rendered) with clickable hotspots placed over it.

### 5.5 "Every second, read." — drilling intelligence (dark)
- **Layout:** a telemetry **console** (mono, 60 % width) beside three capability cards (1 sec · Hourly · Rig + office).
- **Scroll:** console lines start streaming when it enters view and pause when it leaves.
- **Micro:** an illustrative feed of depth, ROP, WOB and pressure with a live clock; every ~9 lines a `--signal` orange flag line; cards tilt ≤ 3° toward the cursor (perspective 900 px) with a moving specular highlight. Labelled "Illustrative feed".
- **Assets:** `IMG-04 cabin-night` as a dim background behind the console (blur 0, opacity 0.25).

### 5.6 "Same program. A third of the pad." — footprint (bone)
- **Layout:** a pictogram infographic. Conventional vs XtremeX rows: rigs 3→1, water trucks 18→2, fuel trucks 6→1, people 18→6. Then three outcome percentages.
- **Scroll:** the conventional pictograms appear, then the surplus ones dim and shrink with stagger as the XtremeX row draws in.
- **Micro:** hovering a row highlights its two counts and draws a connecting line between them.
- **Assets:** a custom inline SVG icon set (rig, water truck, fuel truck, person), 1.5 px strokes on a 24 px grid. Build them in code; do not use an icon library.

### 5.7 Field archive (dark)
- **Layout:** an asymmetric masonry of real photos with filter chips (All · Rig · Pad · Night · Crew), styled as contact sheets with frame numbers like `A.07`.
- **Scroll:** images clip-reveal (`inset(100% 0 0 0)` → 0) with 80 ms stagger.
- **Micro:** hovering zooms the image to 1.04 and slides up the caption; filters re-layout with **Flip**; the lightbox opens with Flip from the thumbnail and supports arrow keys, swipe and Esc.
- **Assets:** the real photos `p02…p26` from `reference/x83/x83/assets/img/`, optimised (§9.1). They are not regenerated.

### 5.8 Pedigree: "We've built this before." (bone → dark)
- **Layout:** a horizontal **timeline rail** 1997 · 2005 · 2007–13 · Today · 2030, with the founder quote in Instrument Serif italic at large size.
- **Scroll:** the rail draws (DrawSVG) as you scroll; years tick over like an odometer; the background cross-fades bone → ink by the end.
- **Micro:** hovering a year enlarges its node and shows its line of copy.
- **Assets:** `IMG-08 autonomous-2030` for the 2030 node (a muted, future-vision render).

### 5.9 Partner with us (dark)
- **Layout:** three tall cards (Drilling programs · Investor relations · Careers), each with its own background image or loop, plus a backer marquee in outline type.
- **Micro:** **magnetic buttons** (pull ≤ 12 px); a card hover lifts it 6 px, scales its image to 1.06 and shows a teal edge glow; the arrow slides; the marquee pauses on hover.
- **Assets:** `IMG-05/06/07` card visuals; optional `VID-06` loop for the programs card.

### 5.10 Footer (ink)
- **Layout:** addresses, contact and the legal text (§8), with a full-width solid **XTREMEX** wordmark that is exactly centred.
- **Scroll:** the wordmark slides up from behind a mask and its `font-stretch` animates 62 → 125 % as the footer enters.
- **Assets:** `VID-07 night-outro` loop behind the wordmark, at about 30 % opacity.

### 5.11 Global section transitions (use each at most twice)
- **Clip-path wipe:** `inset(0 0 100% 0)` → `inset(0)` as a section enters.
- **Ink ↔ bone colour morph:** the body background tweens as a section crosses the viewport centre.
- **Masked line reveal** for every H2 (SplitText lines, `yPercent:110 → 0`, 0.9 s, 0.08 s stagger).
- **Image scale-down reveal:** media from scale 1.15 → 1 with `inset` reveal.

---

## 6. Motion system

### 6.1 Eases and durations
- `CustomEase.create('xtx', '0.22, 1, 0.36, 1')` for entrances; `expo.inOut` for section transitions; `none` for scrubbed values.
- Micro-interactions 150–250 ms · reveals 600–900 ms · nothing over 1.2 s unless scrubbed.

### 6.2 Lenis + GSAP wiring (`src/lib/smooth.ts`)
```ts
const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, syncTouch: false });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
```
Turn Lenis off when `prefers-reduced-motion` is set. Use `lenis.scrollTo()` for anchor links, with an offset for the header.

### 6.3 Global micro-interactions
- **Custom cursor** (desktop, fine pointer only): an 8 px dot plus a 36 px ring with lerp lag. The ring grows over links and media, and shows "Drag", "View" or "Explore" labels in context.
- **Magnetic buttons** on every primary CTA.
- **Link underline:** a 1 px line that draws left→right on hover and retracts right→left.
- **Button states:** hover fill sweep (teal from bottom), press scale 0.97, a focus ring of 2 px teal with a 3 px offset.
- **Number hover:** big numbers subtly shift `font-stretch` on hover.
- **Section index** in the header: shows the current section name with a vertical text roll as you scroll.

### 6.4 Accessibility of motion
`prefers-reduced-motion`: no scrub-scale, parallax, marquee, cursor or tilt; the hero uses posters; content simply fades in. Everything works with the keyboard alone.

---

## 7. Content voice
Confident, plain, technical, in short sentences. No hype words. Numbers persuade. Sentence-case labels; uppercase for mono labels only. Every chart has a one-line source or caveat.

---

## 8. Approved facts (use exactly; invent nothing)

**Company:** XtremeX Mining Technology, Inc. · 6575 West Loop South, Suite 500, Bellaire, TX 77401 · PO Box 68075, Calgary RPO Crowfoot, AB T3G 3N8 · info@xtremexmining.com · Tagline: Deeper · Faster · Greener · Safer.

**XMR-001:** hybrid AC-electric coiled-tubing + rotary rig · target depth 500–2,000 m · crew 6 on pad (vs 18) · coil-only pre-collar ~520 ft/day, 2.6× vs conventional · one bit re-run 1,359 ft · wireline coring from the same rig.

**Field results (XMT-Hole 1, Arizona, maiden hole):** 400 ft/day average (4,775 ft in 12.0 days) · 3.3–3.7× faster than conventional (offsets 107–119 ft/day) · 4,975 ft total depth, 33 % deeper than offsets · ~50 % lower cost/ft all-in to ~3,700 ft · 0 hole problems. Pre-collar 200→2,000 ft elapsed days: Offset hole 1 (tricone) 9.5 · XMT-Hole 2 (directional) 6.4 · XMT-Hole 1 (coil only) 3.6.
**Required disclaimer:** "Results come from a small number of holes, are XtremeX's own, and have not been independently verified. Offset holes differ in hole size, equipment and conditions."

**Intelligence:** 1-second data resolution · hourly full-hole re-analysis · alerts to rig and office by phone and email. The agent supports the driller; it does not replace them.

**Footprint (same program):** rigs 3→1 · water trucks 18→2 · fuel trucks 6→1 · personnel 18→6 · >55 % less diesel CO₂e · 67 % less human exposure, 94 % fewer touch points · 99 % less water CO₂e.

**Why it matters:** discovery→production 16–29 years, with 10–12 of them in exploration (S&P Global Market Intelligence, 2023–24) · copper short 30 % by 2035, lithium 40 % (IEA Critical Minerals Outlook 2025) · $2.1 T investment needed by 2050, about $250 B for copper (BloombergNEF 2024, BHP 2025).

**Pedigree:** 1997 hybrid coiled-tubing drilling introduced in oil & gas · 2005 move to AC variable-frequency drive · 2007–13 Newmont joint-venture pilot by predecessor Xtreme Coil & Drilling · today XMR-001 maiden hole to 4,975 ft · 2030 vision: an autonomous rig that drills, cores and reads the rock. The founders built 150+ rigs before.
Quote: "The mining sector can move forward by adopting technologies proven in other industries." — Tom Wood, Chairman & Co-founder.

**Backers / partners:** Baker Hughes, Precision Drilling, Ivanhoe Electric, Colorado School of Mines, GoGreen Partners.

**Legal footer:** "© 2026 XtremeX Mining Technology, Inc. Field results are from a small number of holes and have not been independently verified. Renderings are illustrative. Forward-looking statements are subject to risks and uncertainties. This is not an offer of securities."

---

## 9. Asset specification

### 9.1 Naming conventions
- Lowercase kebab-case, ASCII only.
- Images: `{id}-{section}-{subject}@{width}.{ext}` → `img-04-intel-cabin-night@1920.avif`
- Videos: `{id}-{subject}-{height}p.{ext}` → `vid-01-coil-injector-720p.mp4`; poster `vid-01-coil-injector-poster.avif`
- 3D: `xmr-001.glb`, `xmr-001-draco.glb`; textures `tex-01-core-strata-4096x1024.webp`
- Hero frames: `hero-0001.avif` (4-digit, 1-based)
- Raw generations go to `/assets-src/gen/` (never shipped); optimised outputs go to `/public/media/`.

### 9.2 Formats and sizes
| Type | Delivery format | Sizes | Budget |
|---|---|---|---|
| Photos / generated stills | AVIF (q 50–60) + WebP fallback via `<picture>` | widths 640 / 1280 / 1920 (2560 only for full-bleed) | ≤ 220 KB at 1920 w |
| Card images (3:4) | AVIF + WebP | 600 / 900 / 1200 w | ≤ 140 KB |
| Video loops | MP4 H.264, high profile, CRF 23, `-movflags +faststart`, **no audio**, 24 fps; optional WebM VP9 | 1280×720 (never upscale) | ≤ 2.5 MB per 6–8 s loop |
| Video posters | AVIF | the loop's first frame | ≤ 60 KB |
| Hero frames | AVIF + WebP | 1280 w desktop / 720 w mobile | ≤ 45 MB / ≤ 18 MB total |
| 3D model | GLB, Draco or Meshopt geometry, KTX2 (or WebP) textures | ≤ 60k triangles | ≤ 3 MB |
| Environment map | `.hdr` → PMREM at runtime, or RoomEnvironment | 1k | ≤ 1.5 MB |
| Textures | WebP/KTX2, power-of-two | 2048 or 4096 wide | ≤ 600 KB |
| Audio (optional) | MP3 128 kbps mono | ≤ 30 s loop | ≤ 400 KB |
| Icons | inline SVG, 24 px grid, 1.5 px stroke | — | — |
| OG image | JPEG | 1200×630 | ≤ 250 KB |

Every video loop: `muted playsinline loop preload="none"`, a poster, started and paused by IntersectionObserver.

### 9.3 Master asset manifest
| ID | Asset | Section | Source | Aspect / size |
|---|---|---|---|---|
| HERO | hero frame sequence + 7 posters | §4 | extracted from `hero.mp4` | 16:9, 1280 / 720 w |
| IMG-01 | coil-injector still | §5.3 | Higgsfield image | 16:9, 2k |
| IMG-02 | rotary-mast still | §5.3 | Higgsfield image | 16:9, 2k |
| IMG-03 | strata-band | §5.1, dividers | Higgsfield image | 21:9, 2k |
| IMG-04 | cabin-night | §5.3 panel 4, §5.5 bg | Higgsfield image | 16:9, 2k |
| IMG-05 | card-programs | §5.9 | Higgsfield image | 3:4, 2k |
| IMG-06 | card-investors | §5.9 | Higgsfield image | 3:4, 2k |
| IMG-07 | card-careers | §5.9 | Higgsfield image | 3:4, 2k |
| IMG-08 | autonomous-2030 | §5.8 | Higgsfield image | 16:9, 2k |
| IMG-09 | core-studio still | §5.3 poster / 3D fallback | Higgsfield image | 16:9, 2k |
| IMG-10 | og-image | meta | Higgsfield image → crop 1200×630 | 1.91:1 |
| TEX-01 | core strata texture (seamless) | §5.3 3D core | Higgsfield image | 4:1 (4096×1024 crop) |
| VID-01 | coil-injector loop | §5.3 | Higgsfield video from IMG-01 | 16:9, 720p, 8 s |
| VID-02 | rotary-mast loop | §5.3 | Higgsfield video from IMG-02 | 16:9, 720p, 8 s |
| VID-03 | core-turntable loop | §5.3 | Higgsfield video from IMG-09 | 16:9, 720p, 8 s |
| VID-04 | cabin-night loop | §5.3, §5.5 | Higgsfield video from IMG-04 | 16:9, 720p, 8 s |
| VID-05 | exploded-turntable | §5.4 fallback | rendered from the 3D scene (Three.js/Blender), or Higgsfield | 16:9, 1280×720, 10 s |
| VID-06 | programs-card loop (optional) | §5.9 | Higgsfield video from IMG-05 | 3:4, 720p, 6 s |
| VID-07 | night-outro loop | §5.10 | Higgsfield video | 21:9, 720p, 8 s |
| 3D-01 | `xmr-001.glb` | §5.4 | see §11.1 | ≤ 3 MB |
| 3D-02 | core sample (procedural cylinder + TEX-01) | §5.3 | Three.js in code | — |
| 3D-03 | background shader (strata noise) | §5.1 / §5.5 | GLSL in code | — |
| PHOTO | real photos p02…p26, logos | §5.7, header | `reference/x83/x83/assets/` | optimise only |

---

## 10. Generating assets with Higgsfield

### 10.1 Account rules (check every session)
1. Call `balance` first. The account is on **Ultra with free-trial unlimited generations until 6 Dec 2026**, and its credit balance may be **0**.
2. **Free with `use_unlim: true`:** images on `nano_banana_pro` (1k/2k) or `seedream_v5_pro`; video on `seedance_2_5` at **720p**, up to 30 s.
3. **Anything else costs credits** (1080p/4K video, `generate_3d`, other models). Quote it with `estimate_*_cost` and ask the user before running.
4. **One job at a time:** submit, `jobs_wait`, then submit the next.
5. References: `media_import_url` on `https://xtremex.netlify.app/x83/assets/img/{p12|p18|p19|p16|p26}.jpg` (or use the media IDs if already imported), passed as `image_references`. Use 1–2 references at most. Too many references make the model copy them.
6. For video loops: `mode: "omni_reference"`, the still as **both `start_image` and `end_image`** → a seamless loop. Set `generate_audio: false`, `bitrate_mode: "high"`.
7. Download every result into `/assets-src/gen/`, **look at it**, and regenerate if the rig design drifts, text appears, or it looks synthetic. Log the prompt, model, job ID and verdict in `ASSETS.md`.

### 10.2 Shared prompt blocks
**RIG LOCK** (paste into any prompt that shows the rig):
> The XMR-001 exploration drilling rig: a long white truck-trailer deck with safety-yellow grating walkways and white handrails; a tall white lattice steel mast with work lights at the top; a teal-blue electric top drive on the mast; a teal injector head low on the mast gripping a polished steel coiled tube; a curved teal gooseneck arch carrying the tube from a large teal-and-white coil reel at the rear; a compact white operator cabin with warm-lit windows. Use the reference only to understand the machine's design; do not copy its composition, vehicles or clutter.

**STYLE TAIL** (end every prompt with this):
> Ultra-photorealistic, shot on ARRI Alexa 65 with an anamorphic lens, premium industrial product photography, physically accurate light and shadows, rich contrast, subtle film grain, filmic colour grade of night black, warm desert amber and teal (#16B9CC) accents. Uncluttered composition, the machine is the clear subject. No text, no letters, no logos, no signage, no watermark.

### 10.3 Image prompts
**IMG-01 coil-injector** · `nano_banana_pro`, 2k, 16:9, ref `p23` (optional)
> Extreme close-up of a teal-blue injector head mounted on a white steel drilling mast at golden hour. Steel gripper blocks clamp a polished steel coiled tube that runs vertically through the frame; hydraulic hoses, bolts and machined teal steel catch warm rim light; shallow depth of field with the gooseneck arch soft in the background against a warm sky. [STYLE TAIL]

**IMG-02 rotary-mast** · 2k, 16:9, ref `p08`
> Low-angle shot looking up a tall white lattice drilling mast at blue hour, a teal electric top drive mid-mast, bright work lights blooming softly against a deep violet sky, a polished drill pipe running down the centre, fine dust in the air. [RIG LOCK] [STYLE TAIL]

**IMG-03 strata-band** · 2k, 21:9, no ref
> High-altitude aerial abstract of the Arizona desert at golden hour: layered sedimentary strata, dry washes and ridgelines forming flowing horizontal bands of ochre, rust, sand and slate, long raking shadows, minimal and graphic, no roads, no buildings, no vehicles. [STYLE TAIL]

**IMG-04 cabin-night** · 2k, 16:9, ref `p06` (layout only)
> At night, inside a modern drilling-rig operator cabin, looking out through a large window at the brightly lit white mast and teal machinery; the console glows with soft teal and amber screen light, with no readable interface or text; a reflective dark interior and a cinematic, quiet mood. No people. [STYLE TAIL]

**IMG-05 card-programs** · 2k, 3:4, ref `p12`
> At dawn, the drilling rig stands small on a remote desert ridge, mist lying in the valley below, layered blue mountain ranges fading into the distance, first warm light catching the white mast. Vast scale, the machine alone in the landscape. [RIG LOCK] [STYLE TAIL]

**IMG-06 card-investors** · 2k, 3:4, no ref
> Macro photograph of a split rock core section on black slate: veins of native copper and teal-green malachite and chrysocolla crystals glittering under a single raking light, a shallow focus plane, dark luxurious negative space at the top. [STYLE TAIL]

**IMG-07 card-careers** · 2k, 3:4, ref `p10`
> At dusk, two drilling crew members in high-visibility orange workwear and white hard hats stand silhouetted from behind, facing the brightly lit white drilling mast; their faces are not visible; warm work-light haze and a violet sky. [STYLE TAIL]

**IMG-08 autonomous-2030** · 2k, 16:9, ref `p12`
> Future vision: a sleeker, fully autonomous version of the white-and-teal drilling rig operating alone at blue hour on a desert pad, no cabin windows lit, subtle teal sensor lights along the mast, a faint survey drone hovering nearby, calm and minimal, slightly desaturated with a cool tone. [STYLE TAIL]

**IMG-09 core-studio** · 2k, 16:9, no ref
> A one-metre cylindrical geological drill core standing upright on a dark polished stone plinth in a black studio void. Horizontal bands of tan sand, grey conglomerate, dark volcanic rock and a base glittering with teal-green mineralisation. A soft top key light, a thin teal rim light, a faint teal ring of light on the plinth, subtle haze, generous negative space. [STYLE TAIL]

**IMG-10 og-image** · 2k, 16:9 (crop to 1200×630), ref `p18`
> The drilling rig at blue hour on a clean desert pad, positioned in the right third of the frame, a soft gradient sky in the left two-thirds left empty for a title, distant mountain silhouettes, work lights glowing. [RIG LOCK] [STYLE TAIL]

**TEX-01 core strata texture** · 2k, 21:9 (crop to 4:1, make seamless horizontally in code or with ImageMagick)
> Flat, evenly lit orthographic texture scan of a drill core surface unrolled into a long strip: horizontal geological bands from left to right of tan sandstone, grey conglomerate with pebbles, dark basalt, altered green-grey host rock and a final band of teal-green mineral veins with metallic flecks. No shadows, no perspective, no background, tileable edges, scientific texture reference. No text.

### 10.4 Video prompts (`seedance_2_5`, 720p, `use_unlim: true`, `generate_audio: false`, start = end image → seamless loop)
**VID-01 coil-injector** · 8 s · start/end `IMG-01`
> Locked-off macro shot. The steel gripper blocks of the teal injector head cycle smoothly as the polished coiled tube slides steadily downward through the frame; hydraulic hoses flex slightly; a warm highlight travels along the moving steel; dust particles drift in the light. The camera does not move. Seamless loop: the last frame matches the first. No text.

**VID-02 rotary-mast** · 8 s · start/end `IMG-02`
> A very slow upward crane drift along the white mast. The teal top drive rotates the drill pipe; work lights flicker gently; thin clouds slide across the violet sky; dust drifts. Smooth and stabilised. Seamless loop: the last frame matches the first. No text.

**VID-03 core-turntable** · 8 s · start/end `IMG-09`
> The drill core rotates slowly one full turn on its plinth while the camera stays locked; the teal rim light glides across the mineral veins and crystals glint; the haze drifts. Seamless loop. No text.

**VID-04 cabin-night** · 8 s · start/end `IMG-04`
> Locked-off interior shot. Outside the window the mast lights glow and moths circle them; the console screen light breathes softly in teal; the reflections on the glass shift subtly. Calm, nocturnal, seamless loop. No text.

**VID-06 programs-card** (optional) · 6 s, 3:4 · start/end `IMG-05`
> Valley mist drifts slowly below the ridge, and the dawn light warms gradually on the white mast; the camera holds still. Seamless loop. No text.

**VID-07 night-outro** · 8 s, 21:9 · `t2v` or start `IMG-10`
> High aerial night view slowly circling a single floodlit drilling rig on a desert pad: white light pooling on sand with tyre tracks, the mast glowing against a black sky, faint distant town lights on the horizon, vast dark desert around one island of light. Smooth, slow, seamless loop. No text.

**VID-05 exploded-turntable** (3D fallback): render it from the Three.js scene (§11) with a headless capture (Playwright + ffmpeg) for a perfect match. Only if that is not possible, use Higgsfield:
> A studio product turntable of a white-and-teal coiled-tubing drilling rig on a black reflective floor; the camera orbits 90°; the rig's components separate vertically into an exploded view and then reassemble. Clean studio lighting with a teal rim light. No text.

### 10.5 Encoding after generation (`scripts/encode-loops.sh`)
```
ffmpeg -i in.mp4 -an -vf "scale=1280:-2:flags=lanczos" -c:v libx264 -profile:v high -crf 23 -preset slow -pix_fmt yuv420p -movflags +faststart vid-01-coil-injector-720p.mp4
ffmpeg -i in.mp4 -frames:v 1 -c:v libaom-av1 -still-picture 1 vid-01-coil-injector-poster.avif   # or via sharp
```
Never set a width above the source width. Check the loop seam by playing it twice in a row.

---

## 11. 3D assets

### 11.1 3D-01 · XMR-001 interactive model (`xmr-001.glb`), used in §5.4
Choose the first option that is available, and record the choice in `PLAN.md`:
1. **Manufacturer CAD/3D files** (best). If the user supplies STEP/FBX/OBJ in `/assets-src/3d/`: import into Blender, decimate to ≤ 60k triangles, keep **separate named nodes** `mast`, `top_drive`, `injector`, `gooseneck`, `coil_reel`, `cabin`, `trailer`, apply PBR materials (white paint roughness 0.35 + clearcoat; teal `#0F8797` metallic 0.4; steel metallic 1 roughness 0.25), and export GLB.
2. **Procedural starter** (`/assets-src/3d/xmr-scene-starter.html`, if provided): a Three.js scene that already builds the rig from primitives, with named groups, an exploded view and a cutaway earth diorama. Port it into `src/lib/three/xmrModel.ts` and refine its detail and materials.
3. **Higgsfield image-to-3D** (costs credits; quote it and ask the user first): load `get_preset_instructions({ preset: "/photo-to-3d-model" })`, then `generate_3d` from a clean side-profile still (generate one with `nano_banana_pro`: the rig on a pure white seamless background, side profile, RIG LOCK). Expect a single mesh; split the parts in Blender before export.
4. **Hand-model in Blender** from `p12`, `p08`, `p23` and `f-r-mast.jpg` as blueprints.

Pipeline: `gltf-transform optimize xmr-001.glb xmr-001-draco.glb --compress draco --texture-compress webp` → ≤ 3 MB. Load with `GLTFLoader` + `DRACOLoader` (decoder from `/public/draco/`), only when §5.4 is within 1 viewport of the screen.

Runtime: `WebGLRenderer({ antialias:true, powerPreference:'high-performance' })`, pixel ratio ≤ 1.75, ACES tone mapping, `RoomEnvironment` PMREM, one soft shadow light, the bloom pass only if FPS > 50 (adaptive). Pause rendering when off-screen. Fallback: `VID-05`.

### 11.2 3D-02 · Core sample (procedural)
`CylinderGeometry(1, 1, 8, 128)` with `TEX-01` on the side, `MeshPhysicalMaterial` (roughness 0.55, clearcoat 0.2), a teal rim from a back light, rotation tied to scroll progress inside the §5.3 Core panel. Fallback: `VID-03`.

### 11.3 3D-03 · Strata background shader
A full-screen fragment shader: slow-moving layered fbm noise in ink tones with thin teal contour lines like a seismic section. Use it behind §5.1 and §5.5 at about 35 % opacity. Under 1 ms per frame, paused off-screen, replaced by `IMG-03` on low-end devices.

---

## 12. Performance, responsiveness and quality budgets
- Lighthouse mobile: Performance ≥ 85, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95.
- LCP ≤ 2.5 s on 4G: hero poster-01 (AVIF ≤ 120 KB) preloaded. CLS ≤ 0.05 (fallback font metrics matched).
- First-load JS ≤ 120 KB gzip; `three` and every section module are dynamically imported near the viewport.
- Total page weight on first view ≤ 1.5 MB; hero frames streamed; videos `preload="none"`.
- 60 fps scroll on a mid-range laptop; no long tasks over 50 ms while scrubbing (verify in the Performance panel).
- Device tiers: detect `hardwareConcurrency ≤ 4` or `deviceMemory ≤ 4` → no bloom, no shader, 3D replaced by video.
- Breakpoints: ≥1280 full experience · 768–1279 the gauge becomes a top hairline · <768 mobile frames, overlays move to the bottom with a scrim, horizontal sections become swipe carousels, masonry becomes 2 columns, and nothing scrolls sideways at 360 px.
- Test at 360, 390, 768, 1024, 1440 and 1920 widths, in Chrome, Safari (iOS) and Firefox.

---

## 13. Build order and definition of done
1. Setup, tokens, fonts, Lenis + GSAP wiring, section skeletons, header and footer.
2. `extract-frames.sh`, frame player and the pinned hero with all 7 chapters, the gauge and the loader. **Record a GIF/MP4 and show the user before continuing.**
3. Sections 5.1–5.3 (using placeholder media until §10 is done).
4. Higgsfield asset pass (§10): generate → review → optimise → log in `ASSETS.md`.
5. 3D (§11) and sections 5.4–5.10.
6. Motion polish, global micro-interactions, reduced-motion and keyboard pass.
7. Performance and responsive pass against §12.
8. Final QA: every number checked against §8, no console errors, links work, disclaimer present, README explains how to swap in a 1080p hero film (replace `hero.mp4`, re-run `extract-frames.sh`).

**Done means:** the hero scrubs smoothly in both directions with no blank frames; every section has its own layout, scroll animation and micro-interactions; all assets in §9.3 exist and are logged; the §12 budgets pass; and the user has approved the hero.
