# The release receipt: every artefact of ONE version, its size and SHA-256.
#
#   python tools/release_receipt.py 9.44
#
# Generalises the per-version `_out/release_v9xx.py` scripts (v8.75 -> v9.38),
# which differed only in the version string. Writes _out/release-v9_44.sha256.
# Read-only on the artefacts; it never moves or deletes anything.
import os, sys, hashlib, zipfile

if len(sys.argv) != 2 or not all(p.isdigit() for p in sys.argv[1].split('.')):
    sys.exit('usage: python tools/release_receipt.py <major.minor>, e.g. 9.44')
V = sys.argv[1]
U = V.replace('.', '_')
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 22), b''):
            h.update(chunk)
    return h.hexdigest()


names = sorted(f for f in os.listdir(ROOT)
               if f'v{U}' in f and f.endswith(('.zip', '.exe')) and 'partial' not in f.lower())
lines = []
for n in names:
    p = os.path.join(ROOT, n)
    extra = ''
    if n.endswith('.zip'):
        with zipfile.ZipFile(p) as z:
            extra = f'  {len(z.namelist())} files'
    lines.append(f'{sha(p)}  {n}  ({os.path.getsize(p) / 1048576:.1f} MB){extra}')
    print(lines[-1])
# v11.02 -- xx.xx names: the house name is 11.02, electron-builder's semver
# is 11.2.0 (no leading zero allowed), so the dist exe is named by the latter.
PV = f"{V.split('.')[0]}.{int(V.split('.')[1])}.0"
exe = os.path.join(ROOT, 'dist-desktop', f'RidersOfTheNinePlanes-v{PV}-win64.exe')
if os.path.exists(exe):
    lines.append(f'{sha(exe)}  dist-desktop/RidersOfTheNinePlanes-v{PV}-win64.exe  ({os.path.getsize(exe) / 1048576:.1f} MB)')
    print(lines[-1])
if not lines:
    sys.exit(f'no v{U} artefacts found')
out = os.path.join(ROOT, '_out', f'release-v{U}.sha256')
open(out, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
print('->', out)
