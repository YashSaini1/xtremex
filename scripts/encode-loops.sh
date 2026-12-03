#!/usr/bin/env bash
# Web-ready loops: H.264 high, CRF 23, no audio, faststart, native size (no upscaling) + AVIF poster
set -e
IN=~/kit/rawvid; OUT=~/kit/out/public/media/video
enc(){ src=$1; name=$2
  ffmpeg -y -loglevel error -i "$IN/$src" -an -c:v libx264 -profile:v high -crf 23 -preset slow -pix_fmt yuv420p -movflags +faststart "$OUT/$name.mp4"
  ffmpeg -y -loglevel error -i "$IN/$src" -frames:v 1 "$OUT/$name-poster.png" && convert "$OUT/$name-poster.png" -strip -quality 55 "$OUT/$name-poster.avif" && convert "$OUT/$name-poster.png" -strip -quality 78 "$OUT/$name-poster.webp" && rm "$OUT/$name-poster.png"; }
enc vid-01-coil-injector.mp4 vid-01-coil-injector-720p
enc vid-02-rotary-mast.mp4 vid-02-rotary-mast-720p
enc vid-03-core-turntable.mp4 vid-03-core-turntable-720p
enc vid-04-cabin-night.mp4 vid-04-cabin-night-720p
enc vid-06-programs-card.mp4 vid-06-programs-card-720p
ls -la $OUT | awk '{print $5, $9}'
