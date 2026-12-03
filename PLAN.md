# PLAN — XtremeX XMR-001 site

## Run
`npm install` then `npm run dev` → http://localhost:5173

## Sections (built)
Hero (§4, 7 chapters, pinned +700 % / +500 % mobile) · 5.1 Why · 5.2 Field results + race chart · 5.3 Two ways to drill (horizontal pin, 3D core) · 5.4 Explore the machine (Three.js rig, explode, hotspots, fact card) · 5.5 Telemetry console · 5.6 Footprint pictograms · 5.7 Field archive (Flip filters + lightbox) · 5.8 Pedigree rail · 5.9 Partner cards + marquee · 5.10 Footer wordmark.

## Hero chapter timing
1: 0–8 % · 2: 8–20 % · 3: 20–32 % · 4: 32–42 % · 5: 42–60 % · 6: 60–82 % · 7: 82–100 % (dim 94–100 %). Playhead starts at frame 16 (desktop) to skip the film's fade from black.

## Asset manifest status
| ID | Status |
|---|---|
| HERO | done — 1,200 desktop / 600 mobile frames, AVIF (WebP fallback), 7 posters — from the asset pack |
| PHOTO | done — real photos optimised to AVIF+WebP 640/1280/1920 |
| 3D-01 | done — procedural model ported from `xmr-scene-starter.html` (option 2) |
| 3D-02 | done — procedural core using generated TEX-01 (vertical strip) |
| 3D-03 | done — strata fbm shader |
| IMG-01…10, TEX-01, VID-01…04/06/07 | done — generated pack, wired in (see ASSETS.md). VID-05 not generated: 3D fallback shows a real photo with hotspots |

## Deviations (and why)
- Section CSS is grouped into `hero.css` + `sections.css` rather than one file per section.
- No bloom pass in §5.4 yet; VID-05 fallback not rendered — the fallback is a real photo with hotspots.
- Results tooltip ft/day = 1,800 ft ÷ elapsed days (derived from §8 figures, stated under the chart).
