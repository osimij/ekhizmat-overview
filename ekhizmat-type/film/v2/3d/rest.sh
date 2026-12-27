#!/bin/sh
# everything after the paper scene
cd "$(dirname "$0")/.."; while [ $(ls build/3d/paper | wc -l) -lt 108 ] && pgrep -f "3d/all.sh" >/dev/null; do sleep 5; done
rm -rf build/3d/cloth; export SPP=56 MIN=300000; JOBS="type:90 paper:108 plaster:78 thread:78 metal:63 wood:63 lamp:78 seal:137 cloth:78 fold:47 phone:61" 3d/all.sh
