#!/bin/sh
# 3d/chunks.sh plaster 78 6 — a heavy scene in short batches, each in a fresh browser, until every frame exists
cd "$(dirname "$0")/.."; n=$1; z=$2; c=${3:-6}; t=0; while [ $t -lt 6 ]; do t=$((t+1)); i=0; left=0; while [ $i -lt $z ]; do
if [ ! -f build/3d/$n/$(printf %04d $i).png ]; then e=$((i+c)); [ $e -gt $z ] && e=$z; node 3d/render.mjs $n --frames $i,$e --w 1920 --spp ${SPP:-56} | grep -E "blank|ERR|stalled"; [ -f build/3d/$n/$(printf %04d $i).png ] || left=1; i=$e; else i=$((i+1)); fi; done
[ $(ls build/3d/$n | wc -l) -ge $z ] && break; done; echo $n $(ls build/3d/$n | wc -l) of $z $(date +%T)
