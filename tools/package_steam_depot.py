#!/usr/bin/env python3
"""
package_steam_depot.py -- the fourth zip for Riders of the Nine Planes.

CONFORMING_TO_VALVE_PLAYBOOK §The fourth zip (standing rule, every DPS game):
every Windows EXE build also zips dist-desktop/win-unpacked/ into the game
root, archive root folder `win-unpacked/`, so the Steam depot is one clean
upload. Run AFTER `npm run dist` finishes, alone.

Copied (v8.70) from Penguin Game BU-GD's reference tool; SLUG, the exe name
and the version source are this game's. Also copies the portable exe to the
root under the house name (electron-builder writes 8.70.0, the house writes
v8_70). KEEP-FOREVER: refuses to overwrite an existing zip or exe.

Verifies: the game exe and resources/app.asar are present, the asar's
package.json version matches live/src/screens.js VERSION, the zip tests clean.

  python tools/package_steam_depot.py
"""
import os, re, sys, json, shutil, zipfile, struct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SLUG = 'rider-of-the-nine-planes'
EXE_ROOT_NAME = 'riders-of-the-nine-planes'
UNPACKED = os.path.join(ROOT, 'dist-desktop', 'win-unpacked')


def version():
    txt = open(os.path.join(ROOT, 'live', 'src', 'screens.js'), encoding='utf-8', errors='replace').read()
    m = re.search(r"VERSION\s*=\s*'(\d+)\.(\d+)'", txt)
    if not m:
        sys.exit('FATAL: no VERSION in live/src/screens.js')
    # v11.02 -- xx.xx names: restored as shipped through v10.99. The minor is
    # an int here so the asar's semver (11.2.0) compares, and `:02d` below
    # writes the house name (v11_02). v11.1's sitting had dropped both.
    return int(m.group(1)), int(m.group(2))


def asar_package_version(asar_path):
    with open(asar_path, 'rb') as f:
        f.read(4)
        header_size = struct.unpack('<I', f.read(4))[0]
        f.read(4)
        json_len = struct.unpack('<I', f.read(4))[0]
        header = json.loads(f.read(json_len).decode('utf-8'))
        base = 8 + header_size
        ent = header.get('files', {}).get('package.json')
        if not ent or 'offset' not in ent:
            return None
        f.seek(base + int(ent['offset']))
        return json.loads(f.read(int(ent['size'])).decode('utf-8')).get('version')


def main():
    maj, mnr = version()
    vus, vdot = f'{maj}_{mnr:02d}', f'{maj}.{mnr:02d}'
    if not os.path.isdir(UNPACKED):
        sys.exit(f'FATAL: {UNPACKED} missing — run `npm run dist` first')
    exes = [f for f in os.listdir(UNPACKED) if f.lower().endswith('.exe') and 'elevate' not in f.lower()]
    asar = os.path.join(UNPACKED, 'resources', 'app.asar')
    if not exes:
        sys.exit('FATAL: no game exe in win-unpacked')
    if not os.path.isfile(asar):
        sys.exit('FATAL: resources/app.asar missing')
    av = asar_package_version(asar)
    want = f'{maj}.{mnr}.0'                    # package.json carries 8.70.0
    print(f'VERSION {vdot} · asar package.json {av} · exe {exes[0]}')
    if av != want:
        sys.exit(f'FATAL: asar version {av} does not match VERSION {vdot} ({want}) — stale build')

    out = os.path.join(ROOT, f'{SLUG}-v{vus}-win-unpacked.zip')
    if os.path.exists(out):
        sys.exit(f'FATAL: {out} exists — KEEP-FOREVER, not overwriting')
    n = 0
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for d, _, fs in os.walk(UNPACKED):
            for fn in fs:
                p = os.path.join(d, fn)
                z.write(p, os.path.join('win-unpacked', os.path.relpath(p, UNPACKED)).replace(os.sep, '/'))
                n += 1
    with zipfile.ZipFile(out) as z:
        names = z.namelist()
        assert any(x.startswith('win-unpacked/') and x.endswith('.exe') for x in names), 'exe missing in zip'
        assert 'win-unpacked/resources/app.asar' in names, 'app.asar missing in zip'
        bad = z.testzip()
        assert bad is None, f'corrupt member {bad}'
    print(f'DEPOT {n} files -> {out} ({os.path.getsize(out) // 1048576} MB)')

    # the portable exe to the root, under the house name
    names = os.listdir(os.path.join(ROOT, 'dist-desktop'))
    port = [f for f in names if f.lower().endswith('-win64.exe') and f'-v{maj}.{mnr}.0-' in f]
    if port:
        src = os.path.join(ROOT, 'dist-desktop', sorted(port)[-1])
        dst = os.path.join(ROOT, f'{EXE_ROOT_NAME}-v{vus}-win64.exe')
        # v8.72 — A PORTABLE EXE IS NEVER SMALLER THAN ITS OWN PAYLOAD. The first
        # v8.72 build died inside the portable step and left a 448 MB exe beside
        # a 530 MB payload; `npm run dist | tail -2 && …` hid the failure (a
        # pipe's status is tail's), and this script copied the cut-off file
        # under the release name. Refuse it, loudly. tools/check_portable.py.
        from check_portable import check as _check_portable
        okp, why = _check_portable(src)
        if not okp:
            sys.exit(f'FATAL: {src} is not a whole portable build — {why}. Rebuild (npm run dist, full log to a file) before shipping.')
        print(f'PORTABLE CHECK: {why}')
        if os.path.exists(dst):
            print(f'KEEP: {dst} already exists — not overwritten')
        else:
            shutil.copy2(src, dst)
            print(f'PORTABLE -> {dst} ({os.path.getsize(dst) // 1048576} MB)')
    else:
        print('WARN: no matching portable exe in dist-desktop')


if __name__ == '__main__':
    main()
