#!/bin/bash
# ./film.sh FRAMES NAME [crf]   grade, encode, lay the score under it -> build/NAME.mp4
cd "$(dirname "$0")"; set -e; J=${J:-8} uv run -q --with openexr --with numpy --with opencv-python-headless grade.py "$1" "build/png_$2" $FORCE
ffmpeg -loglevel error -y -framerate 24 -i "build/png_$2/%05d.png" -i build/score.wav -map 0:v -map 1:a -vf "scale=out_color_matrix=bt709:out_range=tv,format=${PF:-yuv420p}" -c:v libx264 -preset slow -crf ${3:-14} -profile:v high -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 320k -shortest -movflags +faststart "build/$2.mp4"
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of compact=p=0 "build/$2.mp4"; ls -lh "build/$2.mp4" | awk '{print $5}'
