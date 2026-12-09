"""Bazinga sound variants. Every game sound path maps to a variant by what it is; each variant is bazinga.wav run
through sox (pitch in cents, tempo) and wrapped as a vsnd_c. Writes <work>/snd/<variant>.vsnd_c and prints
"path<TAB>blob" lines for make_vpk.py.   python3 make_sounds.py <work> <vsnd list>"""
import sys, os, subprocess, zlib
W, lst = sys.argv[1], sys.argv[2]
T = os.path.dirname(os.path.abspath(__file__))
h = lambda s, n: zlib.crc32(s.encode()) % n

def variant(p):
    parts = p.split("/")
    top, sub = parts[1] if len(parts) > 1 else "", parts[2] if len(parts) > 2 else ""
    name = parts[-1]
    if top == "vo":  # each hero (folder) gets its own voice: 13 pitches from -6 to +12 semitones
        k = h(sub, 13); return f"vo{k}", (-600 + 150 * k, 1.0)
    if "foot" in p or "step" in name: return "step", (1200, 2.6)
    if top == "weapons":
        k = h(sub, 4); return f"wpn{k}", (700 + 200 * k, 1.8 + 0.3 * k)
    if top == "abilities":
        k = h(name, 5); return f"abil{k}", (-400 + 300 * k, 1.0 + 0.2 * k)
    if top == "npc": return "npc", (-800, 0.8)
    if top == "music": return "music", (-1200, 0.5)
    if top in ("ambience", "ambient"): return "amb", (-900, 0.6)
    if top in ("ui", "hit_indicators"): return "ui", (500, 1.5)
    k = h(name, 4); return f"misc{k}", (-300 + 300 * k, 0.9 + 0.25 * k)

os.makedirs(f"{W}/snd", exist_ok=True)
made = {}
for p in (l.strip() for l in open(lst) if l.strip()):
    key, (cents, tempo) = variant(p)
    if key not in made:
        wav, mp3, out = f"{W}/snd/{key}.wav", f"{W}/snd/{key}.mp3", f"{W}/snd/{key}.vsnd_c"
        subprocess.run(["sox", f"{W}/bazinga.wav", "-r", "44100", "-c", "1", wav, "pitch", str(cents), "tempo", "-s", str(tempo), "norm", "-3"], check=True)
        n = int(subprocess.run(["soxi", "-s", wav], capture_output=True, text=True).stdout)
        subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", wav, "-c:a", "libmp3lame", "-q:a", "4", mp3], check=True)
        subprocess.run(["node", f"{T}/encode_vsnd.mjs", f"{W}/template.vsnd_c", f"{W}/template_ctrl.kv3", mp3, str(n), "44100", out], check=True)
        made[key] = out
    print(f"{p}\t{made[key]}")
print(f"SOUNDS {len(made)} variants", file=sys.stderr)
