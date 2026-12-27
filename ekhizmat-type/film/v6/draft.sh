#!/bin/bash
# motion draft: ./draft.sh shot shot ...  (skips frames already there; FORCE=1 redoes)
cd "$(dirname "$0")"; D=build/draft; mkdir -p $D; for s in "$@"; do [ -n "$FORCE" ] && rm -f $D/$s/*.exr; done; spec=$(IFS=+; echo "$*")
/Applications/Blender.app/Contents/MacOS/Blender -b -P blender/run.py -- "$spec" --w ${W:-640} --spp ${SPP:-20} --out $D 2>&1 | grep -E "BUILT|Error|error:" ; echo DRAFT DONE "$spec"
