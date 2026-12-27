#!/bin/sh
# wide + macro still of each craft -> build/test/sheet.jpg
cd "$(dirname "$0")/.."; L=""; for s in ${*:-paper lamp plaster thread metal wood}; do case $s in paper) a=1.5;b=2.9;; metal|wood) a=0.5;b=1.6;; *) a=0.7;b=1.9;; esac; node 3d/render.mjs $s --t $a --spp 40 --w 1280 --out build/test/$s-m.png | grep -E "ERR|stall|blank"; node 3d/render.mjs $s --t $b --spp 40 --w 1280 --out build/test/$s-w.png | grep -E "ERR|stall|blank"; done
set --; for s in paper lamp plaster thread metal wood; do set -- "$@" -i build/test/$s-m.png -i build/test/$s-w.png; done; ffmpeg -v error -y "$@" -filter_complex "[0][1]hstack[a];[2][3]hstack[b];[4][5]hstack[c];[6][7]hstack[d];[8][9]hstack[e];[10][11]hstack[f];[a][b][c][d][e][f]vstack=6,scale=1600:-1" build/test/sheet.jpg
