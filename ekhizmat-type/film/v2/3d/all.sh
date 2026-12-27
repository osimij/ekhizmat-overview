#!/bin/sh
# Fresh browser every few frames: the path tracer's textures are never freed within one page.
cd "$(dirname "$0")/.."; for j in ${JOBS:-cloth:73 plate:43 book:43 phone:61}; do n=${j%:*}; z=${j#*:}; echo "$n $(date +%T)"
for try in 1 2 3; do f=0; while [ $f -lt $z ]; do e=$((f+30)); [ $e -gt $z ] && e=$z; miss=0; i=$f; while [ $i -lt $e ]; do [ -f build/3d/$n/$(printf %04d $i).png ] || miss=1; i=$((i+1)); done; [ $miss = 1 ] && node 3d/render.mjs $n --frames $f,$e --w 1920 --spp ${SPP:-110} | grep -E "blank|ERR"; f=$e; done; done; ls build/3d/$n | wc -l; done; echo all $(date +%T)
