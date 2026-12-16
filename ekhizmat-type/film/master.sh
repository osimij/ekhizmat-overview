#!/bin/sh
# Compose, then set loudness with one fixed gain so the quiet opening stays quiet.
cd "$(dirname "$0")" && python3 score.py || exit 1
I=$(ffmpeg -hide_banner -nostats -i build/raw.wav -af ebur128 -f null - 2>&1 | awk '/I:/{v=$2} END{print v}')
G=$(python3 -c "print(-14.5-($I))")
ffmpeg -v error -y -i build/raw.wav -af "volume=${G}dB,aresample=192000,alimiter=limit=0.86:attack=2:release=60:level=false,aresample=48000" -c:a pcm_s24le build/score.wav
ffmpeg -hide_banner -nostats -i build/score.wav -af ebur128=peak=true -f null - 2>&1 | tail -14 | grep -E 'I:|LRA:|Peak:'
