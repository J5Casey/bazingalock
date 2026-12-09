"""VPK v2 where every listed path points at the SAME data blob, so thousands of replaced textures cost one.
python3 make_vpk.py <blob> <paths.txt> <out_dir.vpk>"""
import sys, struct, zlib, hashlib, os
blob = open(sys.argv[1], "rb").read()
paths = [l.strip() for l in open(sys.argv[2]) if l.strip()]
crc = zlib.crc32(blob) & 0xFFFFFFFF
tree = {}
for p in paths:
    d, f = os.path.split(p); n, e = f.rsplit(".", 1)
    tree.setdefault(e, {}).setdefault(d or " ", []).append(n)
t = bytearray()
for e, dirs in sorted(tree.items()):
    t += e.encode() + b"\0"
    for d, names in sorted(dirs.items()):
        t += d.encode() + b"\0"
        for n in sorted(set(names)):
            t += n.encode() + b"\0" + struct.pack("<IHHIIH", crc, 0, 0x7FFF, 0, len(blob), 0xFFFF)
        t += b"\0"
    t += b"\0"
t += b"\0"
head = lambda other: struct.pack("<7I", 0x55AA1234, 2, len(t), len(blob), 0, other, 0)
tree_md5 = hashlib.md5(t).digest(); arch_md5 = hashlib.md5(b"").digest()
whole = hashlib.md5(head(48) + t + blob + tree_md5 + arch_md5).digest()
open(sys.argv[3], "wb").write(head(48) + t + blob + tree_md5 + arch_md5 + whole)
print("VPK", len(paths), "paths ->", os.path.getsize(sys.argv[3]) // 1024, "KiB")
