# Zbalí priečinok do zipu s unixovými právami (na Windows nie je príkaz zip a Mac potrebuje spustiteľné súbory).
# Použitie: python tools/zipdir.py <koreň> <názov-priečinka> <výstup.zip>
import os, sys, zipfile
root, name, out = sys.argv[1:4]
EXEC = ('start.command', '/node')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for d, _, files in os.walk(os.path.join(root, name)):
        for f in sorted(files):
            p = os.path.join(d, f)
            arc = os.path.relpath(p, root).replace(os.sep, '/')
            i = zipfile.ZipInfo.from_file(p, arc)
            mode = 0o755 if arc.endswith(EXEC) else 0o644
            i.external_attr = (0o100000 | mode) << 16
            i.create_system = 3  # unix, aby macOS prečítal práva
            i.compress_type = zipfile.ZIP_DEFLATED
            with open(p, 'rb') as fh: z.writestr(i, fh.read())
