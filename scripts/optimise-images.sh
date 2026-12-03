#!/usr/bin/env bash
# Makes AVIF + WebP at responsive widths from /raw. Never upscales.
set -e
RAW=~/kit/raw; OUT=~/kit/out/public/media/img
mk(){ src=$1; base=$2; shift 2; sw=$(identify -format %w "$RAW/$src")
  for w in "$@"; do [ "$w" -gt "$sw" ] && continue
    convert "$RAW/$src" -resize ${w}x -strip -quality 55 "$OUT/${base}@${w}.avif"
    convert "$RAW/$src" -resize ${w}x -strip -quality 78 "$OUT/${base}@${w}.webp"; done; }
mk img-01-modes-coil-injector.png img-01-modes-coil-injector 640 1280 1920 2560
mk img-02-modes-rotary-mast.png img-02-modes-rotary-mast 640 1280 1920 2560
mk img-03-statement-strata-band.png img-03-statement-strata-band 1280 1920 2560
mk img-04-intel-cabin-night.png img-04-intel-cabin-night 640 1280 1920
mk img-05-partner-programs.png img-05-partner-programs 600 900 1200
mk img-06-partner-investors.png img-06-partner-investors 600 900 1200
mk img-07-partner-careers.png img-07-partner-careers 600 900 1200
mk img-08-pedigree-autonomous-2030.png img-08-pedigree-autonomous-2030 640 1280 1920
mk img-09-modes-core-studio.png img-09-modes-core-studio 640 1280 1920
mk img-10-meta-og-image.png img-10-meta-og-image 1280 1920
convert $RAW/img-10-meta-og-image.png -resize 1200x672^ -gravity center -extent 1200x630 -strip -quality 84 $OUT/img-10-meta-og-image-1200x630.jpg
# core texture: 4:1 horizontal + vertical (bands top->bottom) power-of-two
convert $RAW/tex-01-core-strata-raw.png -gravity center -crop 3168x792+0+0 +repage -resize 2048x512! -strip -quality 84 ~/kit/out/public/media/3d/tex-01-core-strata-2048x512.webp
convert $RAW/tex-01-core-strata-raw.png -gravity center -crop 3168x792+0+0 +repage -resize 2048x512! -rotate 90 -strip -quality 84 ~/kit/out/public/media/3d/tex-01-core-strata-512x2048-vertical.webp
echo DONE
