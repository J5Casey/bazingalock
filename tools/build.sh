#!/bin/bash
# Bazinga: every color texture becomes BAZINGA! (or your own texture.png, used whole) and every sound says "bazinga",
# pitched and sped per kind of sound (each hero's voice lines get their own pitch). Output: out/pak01_dir.vpk.
# Paths share a few dozen data blobs, so the pak stays a few MB. Panorama (UI) textures are left alone.
# Needs: .venv with piper-tts, voice/en_US-ryan-high.onnx, sox, ffmpeg, node.
set -e; cd "$(dirname "$0")/.."; mkdir -p work out
S=../../tools/s2v/Source2Viewer-CLI; G="$HOME/.local/share/Steam/steamapps/common/Deadlock/game/citadel/pak01_dir.vpk"
"$S" -i "$G" -l -e vtex_c 2>/dev/null | awk '{print $1}' | grep -v ^panorama \
  | grep -iE 'g_tcolor|_color|albedo|diffuse|transmissivecolor' > work/paths.txt
python3 tools/make_image.py work/bazinga.rgba work/bazinga.png
node tools/encode.mjs work/bazinga.rgba 512 512 work/bazinga.vtex_c
# sounds: a template sound for its settings, the synthesized voice, then the variants
"$S" -i "$G" -l -e vsnd_c 2>/dev/null | awk '{print $1}' > work/sound_paths.txt
T=sounds/vo/wraith/wraith_use_power4_10.vsnd_c; rm -rf work/tpl; "$S" -i "$G" -f "$T" -o work/tpl >/dev/null
cp "work/tpl/$T" work/template.vsnd_c; "$S" -i work/template.vsnd_c -b CTRL 2>/dev/null | sed -n '/^<!--/,$p' > work/template_ctrl.kv3
# your own clip (clip.* in the mod folder, any format ffmpeg reads) beats the synthesized voice
CLIP=$(ls clip.* 2>/dev/null | head -1)
if [ -n "$CLIP" ]; then ffmpeg -hide_banner -loglevel error -y -i "$CLIP" -vn -ac 1 -ar 44100 work/bazinga_raw.wav
else echo "Bazinga!" | .venv/bin/piper -m voice/en_US-ryan-high.onnx --length_scale 0.9 -f work/bazinga_raw.wav 2>/dev/null; fi
ffmpeg -hide_banner -loglevel error -y -i work/bazinga_raw.wav -af "silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=1:stop_threshold=-45dB:stop_silence=0.05" work/bazinga.wav
rm -rf work/snd; python3 tools/make_sounds.py work work/sound_paths.txt > work/sounds.tsv
awk '{print $0"\twork/bazinga.vtex_c"}' work/paths.txt | cat - work/sounds.tsv > work/all.tsv
python3 tools/make_vpk.py work/all.tsv out/pak01_dir.vpk
