#!/bin/bash
# build a server stage: ./stage.sh NAME "<run.py specs>" WIDTH SPP   -> build/stage/NAME
set -e; cd "$(dirname "$0")"; S=build/stage/$1; rm -rf $S; mkdir -p $S/blender $S/data; cp blender/{lib,shots,run,crafts,shots6}.py $S/blender/; [ -f blender/device.py ] && cp blender/device.py $S/blender/; cp data/glyphs.json data/sdf.json data/sdf.png data/cloth_whip.pc2 data/navtech.svg $S/data/; [ -d data/screens ] && [ -n "$SCREENS" ] && cp -R data/screens $S/data/; cp -R data/crafts $S/data/
cat > $S/run.sh <<R
set -euo pipefail
B=/home/navtech/blender-5.3.0-linux-x64/blender; W=\$PWD/frames; mkdir -p "\$W"
free=\$(df --output=avail -BG . | tail -1 | tr -dc 0-9); [ "\$free" -gt 50 ] || { echo "less than 50 GB free, stopping"; exit 3; }
nvidia-smi --query-gpu=memory.used,memory.free,utilization.gpu --format=csv,noheader
CAP="systemd-run --user --scope --quiet -p MemoryMax=12G -p MemorySwapMax=0"; \$CAP true 2>/dev/null || { CAP=""; echo "no memory cap available"; }
for s in $2; do \$CAP nice -n 5 "\$B" -b -P blender/run.py -- "\$s" --w $3 --spp $4 --out "\$W" --dev OPTIX 2>&1 | grep -E "BUILT|FRAME|Error|error" || true; done
for d in "\$W"/*/; do n=\$(basename "\$d"); tar -cf "\$OUTPUT_DIR/\$n.tar" -C "\$W" "\$n"; done
nvidia-smi --query-gpu=memory.used,memory.free --format=csv,noheader; ls -la "\$OUTPUT_DIR"
R
du -sh $S
