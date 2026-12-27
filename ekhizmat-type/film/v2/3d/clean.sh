#!/bin/sh
# take the last sampling noise out of the path-traced frames
cd "$(dirname "$0")/.."; for n in ${*:-paper lamp plaster thread metal wood cloth phone seal fold type}; do rm -rf build/clean/$n; mkdir -p build/clean/$n; ffmpeg -v error -y -framerate 30 -i build/3d/$n/%04d.png -vf "nlmeans=s=2.4:p=5:r=9" -start_number 0 build/clean/$n/%04d.png & done; wait
