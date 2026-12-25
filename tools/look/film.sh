#!/bin/bash
# joins the frames of a "film" group (tools/look/shots.js): film_<who>.mp4 at 30 a second and one contact strip, a picture every 0.2 s
set -e; cd "$1"
command -v ffmpeg >/dev/null || { apt-get update -qq; apt-get install -y -qq ffmpeg >/dev/null; }
n=0
for f in film_*_0001.jpg; do [ -e "$f" ] || continue; w=${f%_0001.jpg}; c=$(ls ${w}_[0-9][0-9][0-9][0-9].jpg | wc -l); r=30; case $w in *_5fps) r=5;; esac
  ffmpeg -v error -y -framerate $r -i ${w}_%04d.jpg -c:v libx264 -crf 20 -pix_fmt yuv420p -vf 'pad=ceil(iw/2)*2:ceil(ih/2)*2' -movflags +faststart $w.mp4
  s=$((r / 5)); t=$(( (c + s - 1) / s )); ffmpeg -v error -y -framerate $r -i ${w}_%04d.jpg -vf "select='not(mod(n,$s))',scale=234:-2,tile=8x$(( (t + 7) / 8 ))" -vsync vfr -frames:v 1 -q:v 3 ${w}_strip.jpg
  echo "$w $c frames"; rm ${w}_[0-9][0-9][0-9][0-9].jpg; n=$((n + 1)); done
[ $n -gt 0 ] || { echo 'no film was made'; exit 1; }
