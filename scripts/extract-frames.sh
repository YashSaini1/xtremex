#!/usr/bin/env bash
# Extract the hero image sequence + chapter posters from assets-src/hero.mp4.
# Usage: bash scripts/extract-frames.sh   (uses ffmpeg on PATH, else ffmpeg-static)
set -euo pipefail
cd "$(dirname "$0")/.."
FF=$(command -v ffmpeg || node -e "process.stdout.write(require('ffmpeg-static'))")
SRC=assets-src/hero.mp4
rm -f public/hero/d/*.webp public/hero/m/*.webp
# Desktop: all 1200 frames, 1280w (never upscale)
"$FF" -hide_banner -loglevel error -i "$SRC" -vf "scale='min(1280,iw)':-2:flags=lanczos" -c:v libwebp -quality 72 -compression_level 4 -start_number 1 public/hero/d/hero-%04d.webp
# Mobile: every 2nd frame, a centre square at the film's full 720 px height.
# A portrait phone only ever shows the centre of the frame; scaling the whole film down to
# 720x405 left that centre strip ~190 px wide and stretched ~4x, which looked blurry.
"$FF" -hide_banner -loglevel error -i "$SRC" -vf "select='not(mod(n\,2))',crop='min(iw,ih)':'min(iw,ih)'" -fps_mode vfr -c:v libwebp -quality 76 -compression_level 4 -start_number 1 public/hero/m/hero-%04d.webp
# Chapter posters (mid-chapter times)
i=1
for t in 2 7 13 18.5 25.5 35.5 47; do
  "$FF" -hide_banner -loglevel error -y -ss $t -i "$SRC" -frames:v 1 -vf "scale=1280:-2" -q:v 3 public/hero/poster-0$i.jpg
  i=$((i+1))
done
# Ambience bed: 30 s mono 96k from the film's own audio
"$FF" -hide_banner -loglevel error -y -ss 10 -t 30 -i "$SRC" -vn -ac 1 -b:a 96k -af "afade=t=in:d=1,afade=t=out:st=29:d=1" public/media/audio/ambience.mp3
echo "frames: $(ls public/hero/d | wc -l) desktop, $(ls public/hero/m | wc -l) mobile"
