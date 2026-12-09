#!/bin/bash
# The three releases from one build: full (textures + projectiles + sounds), visuals (textures + projectiles),
# audio (sounds only). Needs work/textures.tsv + work/sounds.tsv (build.sh) and work/proj/pak01_dir.vpk
# (bazinga projectiles built by the TRUEjectiles site from work/proj/bazinga.truejectiles.json).
set -e; cd "$(dirname "$0")/.."
S=../../tools/s2v/Source2Viewer-CLI
rm -rf work/proj/files; "$S" -i work/proj/pak01_dir.vpk -o work/proj/files >/dev/null
(cd work/proj/files && find . -type f | sed 's|^\./||' | while read -r f; do printf '%s\twork/proj/files/%s\n' "$f" "$f"; done) > work/projectiles.tsv
awk '{print $0"\twork/bazinga.vtex_c"}' work/paths.txt > work/textures.tsv
mkdir -p out/full out/visuals out/audio
cat work/textures.tsv work/projectiles.tsv work/sounds.tsv > work/full.tsv
cat work/textures.tsv work/projectiles.tsv > work/visuals.tsv
python3 tools/make_vpk.py work/full.tsv out/full/pak01_dir.vpk
python3 tools/make_vpk.py work/visuals.tsv out/visuals/pak01_dir.vpk
python3 tools/make_vpk.py work/sounds.tsv out/audio/pak01_dir.vpk
