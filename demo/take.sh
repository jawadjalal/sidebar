#!/bin/sh
# Records the film and encodes it. Runs detached on the render box.
FF=/home/node/w/node_modules/ffmpeg-static/ffmpeg
cd /home/node/sb && rm -rf f out && mkdir -p out
node film-rec.mjs https://captain-sidebar.vercel.app/film.html f 42 30 > film.log 2>&1
$FF -loglevel error -y -framerate 30 -i f/%05d.jpg -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -r 30 -movflags +faststart out/captain-sidebar-16x9.mp4
$FF -loglevel error -y -i out/captain-sidebar-16x9.mp4 -vf "fps=2,scale=320:-1,tile=8x10" -frames:v 1 -q:v 4 out/sheet.jpg
echo TAKE_DONE >> film.log
