#!/bin/bash
# Bazinga: every color texture in Deadlock becomes BAZINGA!. Output: out/pak01_dir.vpk (about 1.6 MB:
# all ~3600 texture paths point at one shared blob). Panorama (UI) textures are left alone so menus stay usable.
set -e; cd "$(dirname "$0")/.."; mkdir -p work out
S=../../tools/s2v/Source2Viewer-CLI; G="$HOME/.local/share/Steam/steamapps/common/Deadlock/game/citadel/pak01_dir.vpk"
"$S" -i "$G" -l -e vtex_c 2>/dev/null | awk '{print $1}' | grep -v ^panorama \
  | grep -iE 'g_tcolor|_color|albedo|diffuse|transmissivecolor' > work/paths.txt
python3 tools/make_image.py work/bazinga.rgba work/bazinga.png
node tools/encode.mjs work/bazinga.rgba 512 512 work/bazinga.vtex_c
python3 tools/make_vpk.py work/bazinga.vtex_c work/paths.txt out/pak01_dir.vpk
