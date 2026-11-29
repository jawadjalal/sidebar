#!/bin/sh
cd /home/node/sb && rm -f film.log && setsid nohup ./take.sh > take.out 2>&1 < /dev/null &
