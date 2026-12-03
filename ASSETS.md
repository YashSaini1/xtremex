# XtremeX — Generated Asset Log

> **For Claude Code:** the Higgsfield generation pass in CLAUDE.md §10 is **already done**.
> Do NOT call Higgsfield or regenerate anything. Use these files as-is; they already follow the names, formats and widths in CLAUDE.md §9.

All video is **native 720p** (never upscaled). No generated visual contains text, logos or watermarks; all copy is added in code.

## 1. Hero film (scroll-scrubbed canvas)

| ID | Files | Notes |
|---|---|---|
| HERO | `public/hero/d/hero-0001…1200.avif/.webp` | Desktop, 1200 frames, 1280×720. AVIF ≈ 46 MB total. |
| HERO-M | `public/hero/m/hero-0001…0600.avif/.webp` | Mobile, 600 frames (every 2nd), AVIF ≈ 13 MB. |
| Posters | `public/hero/poster-01…07.avif/.webp` | One per chapter at 2/7/13/18/25/35/47 s. LCP image + chapter fallbacks. |
| Source | `assets-src/hero.mp4` | Approved 50 s master (top → left → right → zoom in → zoom out → reveal → drilling). Do not ship. |
| Keyframes | `assets-src/hero-keyframes/*.png` | Reference stills. |

Frame player: desktop vs mobile set via `matchMedia('(min-width: 768px)')`; AVIF with WebP fallback; frame n = `Math.round(progress*(count-1))+1`, zero-padded to 4.

## 2. Images (`public/media/img/`), named `{id}-{slug}@{width}.{avif|webp}`

| ID | Slug / widths | Section | Content | Verdict |
|---|---|---|---|---|
| IMG-01 | modes-coil-injector @640/1280/1920/2560 | Modes card 1 | Coiled-tubing injector macro | ✅ |
| IMG-02 | modes-rotary-mast @640…2560 | Modes card 2 | Rotary mast, low angle | ✅ rig slightly stylised; mood shot only |
| IMG-03 | statement-strata-band @1280/1920/2560 (21:9) | Statement band | Rock strata macro | ✅ AVIF @1920 173 KB, @2560 204 KB (2560 only for DPR≥2 wide) |
| IMG-04 | intel-cabin-night @640…2560 | Intelligence | Operator cabin at night | ✅ |
| IMG-05 | partner-programs @600/900/1200 (3:4) | Partner cards | Field crew at rig | ✅ |
| IMG-06 | partner-investors @600…1200 (3:4) | Partner cards | Aerial rig site | ✅ |
| IMG-07 | partner-careers @600…1200 (3:4) | Partner cards | Engineer at XMR-001 control (v2) | ✅ Old version kept at `assets-src/gen/img/img-07-partner-careers-alt-derrick.png`; don't use. |
| IMG-08 | pedigree-autonomous-2030 @640…2560 | Pedigree end | Autonomous rig pre-dawn | ✅ |
| IMG-09 | modes-core-studio @640…2560 | Modes card 3 | Core sample on plinth | ✅ |
| IMG-10 | `og-image.jpg` 1200×630 | `og:image` meta | Rig 3/4 at dusk | ⚠️ rig reads a bit truck-like; OG only, not on-page |
| TEX-01 | `public/media/3d/tex-01-core-strata-*.webp` (2048×512, 512×2048) | Three.js strata / core | Seamless strata texture | ✅ |

Models: nano_banana_pro 2k (IMG), seedream_v5_pro (TEX). Job IDs: IMG-01 88015b5a · IMG-02 c3b8cb6c · IMG-03 b45e2f1d · IMG-04 bd61edbc · IMG-05 b8b8d013 · IMG-06 0e655046 · IMG-07 d67ba96a (alt 0f353486) · IMG-08 d0abba22 · IMG-09 d2552787 · IMG-10 b216fb39 · TEX-01 61c14850.

## 3. Loop videos (`public/media/video/`)

H.264 High, CRF 23, yuv420p, no audio, +faststart; each has `-poster.avif` + `-poster.webp`. Use `<video muted playsinline loop preload="none" poster>`; play only in view (IntersectionObserver); `prefers-reduced-motion` → poster only.

| ID | File | Size | Section |
|---|---|---|---|
| VID-01 | vid-01-coil-injector-720p.mp4 | 0.41 MB | Modes card 1 |
| VID-02 | vid-02-rotary-mast-720p.mp4 | 0.56 MB | Modes card 2 |
| VID-03 | vid-03-core-turntable-720p.mp4 | 0.72 MB | Modes card 3 / core |
| VID-04 | vid-04-cabin-night-720p.mp4 | 0.41 MB | Intelligence bg |
| VID-05 | **not generated** | — | Exploded turntable: build in Three.js from `assets-src/3d/xmr-scene-starter.html` (§11) |
| VID-06 | vid-06-programs-card-720p.mp4 (834×1112) | 0.40 MB | Partner "Programs" hover |
| VID-07 | vid-07-night-outro-720p.mp4 (1470×630, 21:9) | 0.67 MB | Footer/outro band; 6.5 s seamless (1.5 s crossfade seam) |

VID-01…04 and 06 are seedance 2.5 loops (start frame = end frame). Raw originals: `assets-src/gen/img/`, `assets-src/gen/vid/`.

## 4. 3D

- 3D-01 XMR-001 GLB: **not generated.** Use the procedural rig in `assets-src/3d/xmr-scene-starter.html` (in the starter zip). Keep it procedural or export with gltf-transform (§11).
- 3D-02 / 3D-03: built in code (§11); use TEX-01.

## 5. Scripts (optional)

`scripts/` contains the exact bash used (ImageMagick `convert` + ffmpeg), needed only if a source file is replaced: `optimise-images.sh`, `encode-loops.sh`, `extract-frames.sh`.
