#!/bin/sh
cd "$(dirname "$0")"; uv run -q --with numpy --with scipy --with soundfile python score.py || exit 1
I=$(ffmpeg -hide_banner -nostats -i build/raw.wav -af ebur128 -f null - 2>&1 | tail -14 | awk '$1=="I:"{print $2; exit}'); G=$(python3 -c "print(-14.5-($I))")
ffmpeg -v error -y -i build/raw.wav -af "volume=${G}dB,aresample=192000,alimiter=limit=0.84:attack=3:release=90:level=false,aresample=48000" -c:a pcm_s24le build/score.wav
ffmpeg -hide_banner -nostats -i build/score.wav -af ebur128=peak=true -f null - 2>&1 | tail -14 | awk '$1=="I:"||$1=="LRA:"||$1=="Peak:"'
