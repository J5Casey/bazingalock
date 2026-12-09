"""The bazinga texture (plus face.png if present): 512x512, tiles cleanly. python3 make_image.py <out.rgba> <out.png>"""
import sys
from PIL import Image, ImageDraw, ImageFont
S = 512
img = Image.new("RGB", (S, S), (255, 214, 0)); d = ImageDraw.Draw(img)
f = ImageFont.truetype("/usr/share/fonts/noto/NotoSans-Black.ttf", 92)
for i, (y, col) in enumerate(((S * 0.25, (225, 20, 30)), (S * 0.75, (20, 20, 160)))):
    x = S * (0.5 if i == 0 else 0.0)  # offset rows like bricks; the second row wraps across the edge
    for dx in (-S, 0, S):
        d.text((x + dx, y), "BAZINGA!", font=f, fill=col, anchor="mm", stroke_width=5, stroke_fill=(255, 255, 255))
# optional picture (face.png next to tools/, your own file): one per row gap, offset like the text
import os
face = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "face.png")
if os.path.exists(face):
    fi = Image.open(face).convert("RGBA"); fi.thumbnail((150, 150))
    for cx, cy in ((S * 0.25, S * 0.5), (S * 0.75, S * 0.0), (S * 0.75, S * 1.0)):  # top/bottom halves wrap
        img.paste(fi, (int(cx - fi.width / 2), int(cy - fi.height / 2)), fi)
img.save(sys.argv[2]); open(sys.argv[1], "wb").write(img.convert("RGBA").tobytes())
