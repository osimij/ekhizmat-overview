#!/bin/bash
# quick look, one Blender process: W=640 SPP=32 COLS=4 ./t.sh open@.2,.9 Q@1.05,1.9  -> one contact sheet
SP=/private/tmp/claude-501/s/840110731876/scratchpad/t; cd "$(dirname "$0")"; N=${NAME:-look}; rm -f $SP/$N.jpg; spec=$(IFS=+; echo "$*"); for a in "$@"; do rm -f $SP/${a%%@*}/*.exr; done
/Applications/Blender.app/Contents/MacOS/Blender -b -P blender/run.py -- "$spec" --w ${W:-640} --spp ${SPP:-32} --out $SP --force 2>&1 | grep -E "Error|error:|  File" | head -8
L=(); for a in "$@"; do L+=($SP/${a%%@*}/*.exr); done; uv run -q --with openexr --with pillow --with numpy tonemap.py $SP/$N.jpg ${COLS:-4} "${L[@]}" && echo $SP/$N.jpg
