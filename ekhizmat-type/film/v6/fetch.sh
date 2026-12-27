#!/bin/bash
# ./fetch.sh JOB DEST [shots…]   bring the finished frames home (the helper checks SHA-256) and unpack them
cd "$(dirname "$0")"; GPU=~/.agents/skills/navtech-gpu/scripts/gpu; J=$1; D=$2; shift 2; S=${*:-$(awk '!/^#/ && NF{print $1}' cut.txt)}; mkdir -p "$D" "build/tars/$J"
for s in $S; do T=build/tars/$J/$s.tar; [ -f "$T" ] || "$GPU" fetch "$J" "$s.tar" "$T" >/dev/null || { echo "MISSING $s"; continue; }; rm -rf "$D/$s"; tar -xmf "$T" -C "$D" && echo "$s $(ls "$D/$s" | wc -l | tr -d ' ')"; done
