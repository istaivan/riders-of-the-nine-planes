"""seal_v1212.py - 12.12's seal (Claude Opus 5.5, Aura's shape), in 12.07's exact shape: copies the portable exe to the root name, zips dist-desktop/win-unpacked,
sha256s all six deliverables, testzip()s every zip, writes _out/release-v12_12.sha256, appends the receipt to the breadcrumb.
Refuses to overwrite an existing receipt or a root EXE (keep-forever)."""
import hashlib, os, sys, zipfile
R = r'D:\DPS Phaser Projects\Rider Of The Nine Planes'
V = '12_12'
os.chdir(R)
src_exe = os.path.join('dist-desktop', 'RidersOfTheNinePlanes-v12.12.0-win64.exe')
root_exe = f'riders-of-the-nine-planes-v{V}-win64.exe'
unpacked_zip = f'rider-of-the-nine-planes-v{V}-win-unpacked.zip'
receipt = os.path.join('_out', f'release-v{V}.sha256')
if os.path.exists(receipt): raise SystemExit(f'{receipt} exists - 12.12 already sealed, refusing')
if not os.path.exists(src_exe): raise SystemExit('no portable exe yet')
if not os.path.isdir(os.path.join('dist-desktop', 'win-unpacked')): raise SystemExit('no win-unpacked yet')

if not os.path.exists(root_exe):
    with open(src_exe, 'rb') as a, open(root_exe, 'wb') as b:
        while True:
            c = a.read(1 << 24)
            if not c: break
            b.write(c)
    print('copied', root_exe)

if not os.path.exists(unpacked_zip):
    base = os.path.join('dist-desktop', 'win-unpacked')
    n = 0
    with zipfile.ZipFile(unpacked_zip, 'w', zipfile.ZIP_DEFLATED, allowZip64=True) as z:
        for d, _, fs in os.walk(base):
            for f in fs:
                p = os.path.join(d, f)
                z.write(p, 'win-unpacked/' + os.path.relpath(p, base).replace('\\', '/')); n += 1
    print('zipped win-unpacked', n, 'files')

def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for c in iter(lambda: f.read(1 << 24), b''): h.update(c)
    return h.hexdigest()

def nfiles(p):
    with zipfile.ZipFile(p) as z:
        bad = z.testzip()
        if bad: raise SystemExit(f'{p}: corrupt member {bad}')
        return len(z.namelist())

items = [f'rider-of-the-nine-planes-v{V}-itch.zip', unpacked_zip, f'rider-of-the-nine-planes-v{V}_ARCHIVE_FULL.zip',
         f'rider-of-the-nine-planes-v{V}_FULL.zip', root_exe, src_exe.replace('\\', '/')]
for p in items:
    if not os.path.exists(p): raise SystemExit(f'missing deliverable: {p}')
lines = []
for p in items:
    mb = os.path.getsize(p) / 1e6
    extra = f'  {nfiles(p)} files' if p.endswith('.zip') else ''
    lines.append(f'{sha(p)}  {p}  ({mb:.1f} MB){extra}')
    print(lines[-1])
open(receipt, 'w', encoding='utf-8', newline='\n').write('\n'.join(lines) + '\n')
bc = os.path.join('docs', f'CLAUDE_BREADCRUMB_v{V}.md')   # 12.12 is Claude's breadcrumb
s = open(bc, encoding='utf-8').read()
if 'appended below at seal time.' in s:
    s = s.replace('appended below at seal time.', 'sealed 2026-11-13:\n```\n' + '\n'.join(lines) + '\n```')
    open(bc, 'w', encoding='utf-8', newline='\n').write(s)
print('receipt written:', receipt)
