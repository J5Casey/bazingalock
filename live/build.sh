#!/bin/bash
# BazingaLock Live (personal handicap): compile src/panorama with CS2's resourcecompiler (headless) and pack
# out/pak01_dir.vpk with the bazinga card (../texture.png) and the clip on the unused test-tone sound.
# The host layout is Valve's citadel_hud_modifier_message plus one <scripts> include; recheck after Deadlock patches.
set -e; cd "$(dirname "$0")"
C="$HOME/.local/share/Steam/steamapps/common/Counter-Strike Global Offensive"
A="$C/content/csgo_addons/remnyc"; G="$C/game/csgo_addons/remnyc"; RC=../../rem-nyc/tools/rc.sh
S=../../../tools/s2v/Source2Viewer-CLI
while pgrep -f '^[A-Za-z]:.*[\\/]deadlock\.exe' >/dev/null; do sleep 30; done   # the compiler uses the GPU
rm -rf "$A/panorama" "$G/panorama"; mkdir -p "$A"; cp -r src/panorama "$A/"
for f in $(cd src && find panorama -type f); do   # (src/true_card.png sits outside panorama/: encoded below)
  "$RC" -i "Z:$(echo "$A/$f" | tr / '\\')" | grep -E "compiled|ERROR" | sed "s|^|$f: |"
done
rm -rf work out; mkdir -p work/mod/panorama/images/bz work/mod/sounds/test out; cp -r "$G/panorama" work/mod/
python3 -c "from PIL import Image; open('work/card.rgba','wb').write(Image.open('../texture.png').convert('RGBA').resize((512,512),Image.LANCZOS).tobytes())"
node ../tools/encode.mjs work/card.rgba 512 512 work/mod/panorama/images/bz/card_png.vtex_c
python3 -c "from PIL import Image; open('work/true.rgba','wb').write(Image.open('src/true_card.png').convert('RGBA').tobytes())"
node ../tools/encode.mjs work/true.rgba 512 512 work/mod/panorama/images/bz/true_png.vtex_c
cp ../work/snd/vo4.vsnd_c work/mod/sounds/test/1khz_sine_100ms_minus6_44khz.vsnd_c   # unpitched clip
"$S" -i work/mod --vpk_create out/pak01_dir.vpk -q
