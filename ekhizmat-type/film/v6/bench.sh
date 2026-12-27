#!/bin/bash
# the workbench on the RTX: one job that renders whatever is put in its queue.
# ./bench.sh up                     start it (once)          ./bench.sh stop   finish: pack the final frames for a checked download
# ./bench.sh look NAME WIDTH SPP "shot@t,t+shot@t" [COLS]     test stills -> contact sheet
# ./bench.sh draft NAME WIDTH SPP "shot+shot"                 every frame -> build/NAME/shot/*.exr
cd "$(dirname "$0")"; set -e; GPU=~/.agents/skills/navtech-gpu/scripts/gpu; H=navtech-gpu; SP=/private/tmp/claude-501/s/840110731876/scratchpad/t; [ -f build/bench.job ] && J=$(cat build/bench.job) && R=workspace/navtech-osimij/$J/input
push() { rsync -a --delete --exclude __pycache__ blender/ $H:$R/blender/; rsync -a --exclude 'm1' --exclude 'm2' --exclude '.*' --exclude dutor data/ $H:$R/data/; }
put() { printf '%s\n' "$2" | ssh -o BatchMode=yes $H "cat > $R/queue/.$1 && ${3:+touch -d 2001-01-01 $R/queue/.$1 &&} mv $R/queue/.$1 $R/queue/$1.txt"; }
wait_() { for i in $(seq ${2:-1500}); do ssh -o BatchMode=yes $H "for i in \$(seq 25); do [ -e $R/done/$1.txt ] && exit 0; sleep 1; done; exit 1" && return 0; done; return 1; }
case $1 in
up) S=build/stage/bench; rm -rf $S; mkdir -p $S; rsync -a --exclude __pycache__ blender $S/; rsync -a --exclude m1 --exclude m2 --exclude '.*' --exclude dutor data $S/; cat > $S/run.sh <<'Q'
set -euo pipefail
B=/home/navtech/blender-5.3.0-linux-x64/blender; mkdir -p queue done logs frames; idle=0
CAP="systemd-run --user --scope --quiet -p MemoryMax=12G -p MemorySwapMax=0"; $CAP true 2>/dev/null || { CAP=""; echo "no memory cap available"; }
while [ ! -e STOP ] && [ $idle -lt 21600 ]; do
  f=$(ls -tr queue/*.txt 2>/dev/null | head -1 || true); [ -n "$f" ] || { sleep 1; idle=$((idle+1)); continue; }
  idle=0; n=$(basename "$f" .txt); read -r line < "$f"; free=$(df --output=avail -BG . | tail -1 | tr -dc 0-9); [ "$free" -gt 50 ] || { echo "less than 50 GB free, stopping"; exit 3; }
  echo "START $n $(date +%T)"; $CAP nice -n 5 "$B" -b -P blender/run.py -- $line --dev OPTIX > "logs/$n.log" 2>&1 || true; echo "END $n $(date +%T)"; mv "$f" done/
done
if [ -d frames/final ]; then for d in frames/final/*/; do n=$(basename "$d"); tar -cf "$OUTPUT_DIR/$n.tar" -C frames/final "$n"; done; fi; ls -la "$OUTPUT_DIR"
Q
 $GPU preview $S | tail -5; $GPU start $S | tee build/bench.start; grep -o 'nt-[0-9a-z-]*' build/bench.start | head -1 > build/bench.job; cat build/bench.job;;
look) push; N=$2_$(date +%s); put $N "$5 --w $3 --spp $4 --out frames/$N --force" first; wait_ $N 40 || { echo timeout; exit 1; }; ssh -o BatchMode=yes $H "grep -E 'Error|error|  File|BUILT|Out of' $R/logs/$N.log | head -${ERR:-14}; tail -2 $R/logs/$N.log | cut -c1-150"; mkdir -p $SP/$N; rsync -a $H:$R/frames/$N/ $SP/$N/; F=(); IFS=+; for a in $5; do F+=($SP/$N/${a%%@*}/*.exr); done; unset IFS; uv run -q --with openexr --with pillow --with numpy tonemap.py $SP/$2.jpg ${6:-4} "${F[@]}" && echo $SP/$2.jpg;;
draft) push; N=$2_$(date +%s); put $N "$5 --w $3 --spp $4 --out frames/$2 ${FORCE:+--force} ${LEAN:+--lean}" $FIRST; echo $N;;
get) mkdir -p build/$2; rsync -a $H:$R/frames/$2/ build/$2/; for d in build/$2/*; do echo "$(basename $d) $(ls $d | wc -l | tr -d ' ')"; done;;
log) ssh -o BatchMode=yes $H "cd $R; ls queue; tail -3 ../job.log; tail -${2:-3} \$(ls -t logs/* | head -1) | cut -c1-160";;
wait) wait_ $2 ${3:-20} && echo done || echo waiting;;
stop) ssh -o BatchMode=yes $H "touch $R/STOP";;
esac
