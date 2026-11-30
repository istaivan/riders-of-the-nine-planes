#!/usr/bin/env python3
"""
package_zips.py — itch / FULL / ARCHIVE_FULL for Rider of the Nine Planes.

Three designations. The third exists only when it must.

  *-itch.zip            lean playable. Source-denuded. Kind=HTML.
  *_FULL.zip            same playable at zip root + authored source.
                        Kind=HTML. Hard cap ITCH_HTML_FILE_CAP (~1000).
  *_ARCHIVE_FULL.zip    the full blossoming of the tree — playable +
                        authored source + compiler dumps. NOT bound by
                        the ~1000-file itch HTML cap. Not Kind=HTML.
                        Only emitted when that complete tree has MORE
                        files than FULL *and* would exceed the cap.
                        If FULL already *is* the complete blossoming
                        (nothing extra, or extras still fit under the
                        cap), do not bother with the third designation.

WHY NOT Compress-Archive / right-click-zip:
itch.io unpacks on Linux. PowerShell's Compress-Archive writes BACKSLASH path
separators into the zip's central directory, and the unpacker then treats
"src\\game.js" as a single filename in the root rather than a file in a folder.
The result is the classic "every CSS and JS 404s" itch failure. This script
writes forward-slash entries explicitly.

  python tools/package_zips.py
  python tools/package_zips.py --no-full     # itch zip only
  python tools/package_zips.py --force       # overwrite THIS version's zips

*** PACKAGING IS ADDITIVE. IT NEVER DELETES A PRIOR VERSION. ***
"""


# ---------------------------------------------------------------------------
# 2026-08-13 — STDOUT MUST SURVIVE BEING PIPED.
#
# This script prints '≤' (and other non-cp1252 marks) in its verdicts. When
# stdout is a Windows console Python picks utf-8, but the moment the output is
# PIPED or REDIRECTED it falls back to cp1252 and the print RAISES — which
# killed the run *after* the itch zip was written and *before* FULL and
# ARCHIVE_FULL were, leaving a version half-packaged with no error until the
# traceback. Reconfigure once, at the top, so a pipe can never truncate a build.
# ---------------------------------------------------------------------------
import io
import sys as _sys
for _s in ('stdout', 'stderr'):
    _st = getattr(_sys, _s, None)
    try:
        if _st is not None and hasattr(_st, 'reconfigure'):
            _st.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

import os
import re
import sys
import json
import argparse
import zlib
import zipfile
import posixpath

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
LIVE = os.path.join(ROOT, 'live')

ITCH_HTML_FILE_CAP = 1000

# Never ship these into any zip.
SKIP_DIRS = {'.git', '__pycache__', 'node_modules', 'Intermediate', 'Saved',
             'Binaries', 'DerivedDataCache', '.vs', '.cargo', 'dist-desktop',
             'output', 'win-unpacked'}
# Extra skip for the HTML FULL: compiler dumps. Do NOT apply to live/ —
# live/polyitch/pkg-csharp/wwwroot is the grafted playable.
DUMP_DIRS = {'target', 'bin', 'obj', 'wwwroot'}
SOURCE_SKIP_DIRS = SKIP_DIRS | DUMP_DIRS
SKIP_FILES = {'.DS_Store', 'Thumbs.db'}

# v4.70 - COMPILED INTERMEDIATES ARE NOT SOURCE.
#
# The FULL zip is "the source, under the itch HTML cap", and it had been
# quietly shipping OBJECT FILES as source: `d/*.o`, `d/*.obj`, `grain/*.gro`,
# and the loose `.wasm` outputs sitting beside each language's sources. That is
# both wrong in principle and, at v4.70, the reason the zip crossed 1000 files
# and stopped being emitted at all.
#
# The prebuilt `.wasm` modules are NOT lost: polyitch copies the ones it adopts
# into `live/polyitch/pkg-*`, which is the PLAYABLE half of the zip, so every
# language still ships a working module. What stops shipping twice is the copy
# nothing loads.
SOURCE_SKIP_EXTS = ('.o', '.obj', '.gro', '.wasm', '.pdb', '.ilk', '.exp',
                    '.lib', '.a', '.rlib', '.d')

FULL_SOURCE_ROOTS = (
    'ue5', 'tools', 'docs', '_playbooks', 'desktop', 'steam',
    # Every grafted language ships its SOURCE in the FULL zip. A language added
    # to the game but not added here is a language that silently does not ship
    # -- v2.11 added Odin and the FULL zip stayed at exactly 729 files, which is
    # how the omission was caught. When a language is grafted, it goes here.
    'rust', 'zig', 'go', 'assembly', 'cpp', 'csharp', 'webpy', 'odin', 'd', 'grain', 'c',
    'malbolge',
    # v10.94 — polyitch 0.1.27's lean switch moves what no page fetches out of live/
    # into polyitch_ballast/. FULL and ARCHIVE catch everything, so it rides here.
    'polyitch_ballast',
)
FULL_ROOT_FILES = (
    'ROADMAP.md', 'MUSE.md', 'Cargo.toml', 'Cargo.lock', 'polyitch.toml', 'asconfig.json',   # v8.74 — Muse Code's project instructions
    'package.json',
)


def read_version():
    src = open(os.path.join(LIVE, 'src', 'screens.js'), encoding='utf-8').read()
    m = re.search(r"VERSION\s*=\s*'([^']+)'", src)
    if not m:
        raise SystemExit('could not read VERSION from live/src/screens.js')
    return m.group(1)


def walk(base, skip_dirs=None):
    skip = SKIP_DIRS if skip_dirs is None else skip_dirs
    for dirpath, dirnames, filenames in os.walk(base):
        dirnames[:] = [d for d in dirnames if d not in skip]
        for fn in sorted(filenames):
            if fn in SKIP_FILES:
                continue
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, base).replace(os.sep, '/')
            yield full, rel


def is_intermediate(rel):
    """A build output masquerading as source. See SOURCE_SKIP_EXTS."""
    low = rel.lower()
    # `.d` is BOTH the D language's source extension and a make-dependency
    # file, so it is decided by what sits beside it rather than by the suffix.
    if low.endswith('.d'):
        return not low.startswith('d/')
    # v7.80 — the soundtrack app's `content/` is tools/build_soundtrack.py's
    # OUTPUT: every mp3 in it is a re-tagged copy of live/assets/music (disc 1)
    # or live/steam-extra/beds (disc 2), both of which the tree already
    # carries. Disc 2 pushed FULL to 997 files and 691 MB in one pass. The
    # soundtrack zip and ARCHIVE_FULL carry the content; FULL carries the
    # album.json, liner notes and tracklist that MAKE it.
    if low.startswith('steam/soundtrack/content/'):
        return True
    # v8.71 — THE BUDGET SWEEP. `ue5/Content/.../ImportStaging/Polyasset/` is
    # `polyasset bridge` OUTPUT: 64 PNG/WAV twins staged for the UE5 import,
    # every one a render or a byte copy of an asset live/ already ships (the
    # .webp stills, the polyasset ornaments). v8.70's FULL stood at 960 of
    # 1,000 files. The Bridge manifest that names them stays; the staged
    # copies ride ARCHIVE_FULL, same rule as the soundtrack's content/.
    if low.startswith('ue5/content/ridernineplanes/importstaging/polyasset/'):
        return True
    # v10.81 — locked plates are a blend, not a second icon.
    # steam_capsules.py achievements() saves <ident>_ACHIEVED.png, then
    # grayscales that same plate and blends it toward black as
    # <ident>_UNACHIEVED.png. Steam's importer attaches those two names.
    # The color plate stays in FULL. The locked twin is output and rides
    # ARCHIVE_FULL, the same rule as steam/soundtrack/content/.
    # _gray.png is the retired local suffix; skip a leftover if one remains.
    if low.startswith('steam/achievements/') and (
            low.endswith('_unachieved.png') or low.endswith('_gray.png')):
        return True
    # v10.92 moved the ten capsules directly in steam/assets/ and the stall
    # dump tools/stall_last.rtl out of FULL to make room. v10.94 — SUPERSEDED.
    # Douglas, 2026-10-17: "the philosophy of full and archive is to catch all
    # the things so the LLM doesnt fail to give them to the user ... retain all
    # the Stuff just in fewer Filespecs". steam/ now rides FULL as one bundle
    # (polyitch.toml [budget] full_bundle), capsules and all; the stall dump
    # rides loose again. Only exact byte-copies of files FULL already carries
    # (is_byte_copy) stay out.
    return low.endswith(SOURCE_SKIP_EXTS)


def is_byte_copy(rel):
    """
    v10.94 — a file that is a byte-for-byte copy of something FULL already
    carries elsewhere. The one kind of file a FULL bundle may leave out: the
    soundtrack's content/ (re-tagged copies of live/assets/music and the beds)
    and the UE5 import staging (PNG/WAV twins of live/'s own assets).
    """
    low = rel.lower()
    return (low.startswith('steam/soundtrack/content/')
            or low.startswith('ue5/content/ridernineplanes/importstaging/polyasset/'))


# ---------------------------------------------------------------------------
# v10.94 — FULL BUNDLES: every file kept, in fewer filespecs.
#
# polyitch.toml `[budget] full_bundle = [...]` (polyitch 0.1.27 records the
# switch; this packager honours it) names SOURCE folders that ride the FULL zip
# as one inner zip each, `<folder>.bundle.zip`, instead of one entry per file.
# Inside: every file under the folder (compiler dumps and derived renders
# included — FULL is meant to catch everything), minus only the byte-copies
# above, plus BUNDLE_MANIFEST.txt naming each file, its size and its SHA-256.
# After FULL is written each bundle is opened and checked against the disk;
# a missing or altered file fails the ship. tools/unbundle.py puts the folders
# back. ARCHIVE_FULL still carries every file loose.
# ---------------------------------------------------------------------------

def read_full_bundles():
    path = os.path.join(ROOT, 'polyitch.toml')
    try:
        import tomllib
        with open(path, 'rb') as fh:
            data = tomllib.load(fh)
    except Exception:
        return []
    budget = data.get('budget') or {}
    out = []
    for d in budget.get('full_bundle') or []:
        d = str(d).strip().strip('/').replace('\\', '/')
        if d and os.path.isdir(os.path.join(ROOT, d)):
            out.append(d)
    return out


def bundle_members(folder):
    """Every file under ROOT/folder that a bundle carries: (full, rel-to-ROOT)."""
    out = []
    for full, rel in walk(os.path.join(ROOT, folder), SKIP_DIRS):
        entry = f'{folder}/{rel}'
        if is_byte_copy(entry):
            continue
        out.append((full, entry))
    return out


def write_bundle(folder, dest_dir):
    """Write one inner zip; return (path, arcname, members)."""
    import hashlib
    members = bundle_members(folder)
    os.makedirs(dest_dir, exist_ok=True)
    path = os.path.join(dest_dir, folder.replace('/', '__') + '.bundle.zip')
    lines = [f'BUNDLE {folder}  ({len(members)} files) — written by tools/package_zips.py v10.94',
             'Every file of this folder, minus byte-copies of files the FULL zip carries elsewhere.',
             'Unpack with: python tools/unbundle.py <unpacked FULL folder>   (or any unzip)', '']
    with zipfile.ZipFile(path, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for full, entry in members:
            data = open(full, 'rb').read()
            z.writestr(entry, data)
            lines.append(f'{len(data):>12}  {hashlib.sha256(data).hexdigest()}  {entry}')
        z.writestr('BUNDLE_MANIFEST.txt', '\n'.join(lines) + '\n')
    return path, f'{folder}.bundle.zip', members


def verify_bundles(zip_path, bundles):
    """Open each inner bundle inside the written FULL zip and check it against the disk."""
    import hashlib, io
    problems = []
    with zipfile.ZipFile(zip_path) as outer:
        names = set(outer.namelist())
        for _, arc, members in bundles:
            if arc not in names:
                problems.append(f'{arc} is not in the FULL zip')
                continue
            inner = zipfile.ZipFile(io.BytesIO(outer.read(arc)))
            held = set(inner.namelist())
            for full, entry in members:
                if entry not in held:
                    problems.append(f'{arc} lacks {entry}')
                    continue
                if hashlib.sha256(inner.read(entry)).digest() != hashlib.sha256(open(full, 'rb').read()).digest():
                    problems.append(f'{arc} holds an altered {entry}')
    return problems


def collect_sidecar(include_dumps):
    """Authored source (and, if include_dumps, compiler dumps) beside live/."""
    skip = SKIP_DIRS if include_dumps else SOURCE_SKIP_DIRS
    out = []
    for name in FULL_SOURCE_ROOTS:
        root_path = os.path.join(ROOT, name)
        if not os.path.isdir(root_path):
            continue
        for full, rel in walk(root_path, skip):
            entry = f'{name}/{rel}'
            # The FULL zip is SOURCE under the itch cap. A build output is not
            # source, and shipping one twice is what pushed v4.70 past 1000.
            if not include_dumps and is_intermediate(entry):
                continue
            out.append((full, entry))
    for fn in FULL_ROOT_FILES:
        full = os.path.join(ROOT, fn)
        if os.path.isfile(full):
            out.append((full, fn))
    return out


def banked_gen_names():
    """Filenames the Sprite Ledger already holds. Itch zip omits those PNGs."""
    path = os.path.join(LIVE, 'polyasset', 'gen', 'bank.json')
    if not os.path.isfile(path):
        return set()
    try:
        data = json.load(open(path, encoding='utf-8'))
    except (OSError, json.JSONDecodeError):
        return set()
    return set(data.get('members') or [])


# ---------------------------------------------------------------------------
# POLYITCH BALLAST — the other half of "condense without surrendering
# anything", and the half that is about a toolchain rather than about art.
#
# `dotnet publish` writes every asset THREE times: the file, `file.gz` and
# `file.br`. That is right for a server configured to serve pre-compressed
# bodies by content negotiation, and it is exactly wrong for itch, which
# serves the bytes it is given. Measured at v4.75:
#
#     pkg-csharp        14 real files, 4.3 MB
#                       18 sidecars,   3.0 MB   <- never fetched by anything
#
# Eighteen files and three megabytes in every zip we have ever shipped, for a
# server that is not there. Alongside them, two files that only an ASP.NET
# host reads: `web.config` (IIS) and `*.staticwebassets.endpoints.json` (the
# routing table that TELLS such a host about the sidecars).
#
# ── AND IT IS PROVED, NOT ASSUMED ─────────────────────────────────────────
# A sidecar is dropped only when NOTHING THAT SHIPS NAMES IT. The order
# matters and is deliberate: the endpoints table is the one file in the tree
# that lists all eighteen, so it is classified as host metadata FIRST, and the
# reference sweep then runs over what is actually left. If a future toolchain
# emits a loader that really does ask for `dotnet.native.wasm.br`, the sweep
# finds the string and every sidecar stays.
#
# Nothing is deleted. All of it remains on disk and in ARCHIVE_FULL, which is
# the full blossoming and is not bound by the cap.
# ---------------------------------------------------------------------------

#: Files only a .NET/IIS host reads. A browser never fetches them.
HOST_METADATA = ('web.config', '.staticwebassets.endpoints.json')

#: Pre-compressed twins a static host cannot negotiate.
SIDECAR_EXTS = ('.gz', '.br')


def is_host_metadata(rel):
    base = rel.replace('\\', '/').rsplit('/', 1)[-1]
    return base == 'web.config' or base.endswith('.staticwebassets.endpoints.json')


def polyitch_ballast():
    """
    Relative paths under live/polyitch that are provably dead weight here.

    Returns a set. Membership requires BOTH:
      * the file is a `.gz`/`.br` twin of a file that also ships, and
      * its name appears in no shipping text file outside the host metadata.
    """
    root = os.path.join(LIVE, 'polyitch')
    if not os.path.isdir(root):
        return set()

    present = {}
    text_blobs = []
    for full, rel in walk(LIVE):
        present[rel] = full
    for rel, full in present.items():
        if is_host_metadata(rel):
            continue                       # classified first, then not consulted
        if rel.lower().endswith(('.js', '.json', '.html', '.mjs', '.css')):
            try:
                text_blobs.append(open(full, encoding='utf-8', errors='replace').read())
            except OSError:
                pass
    haystack = '\n'.join(text_blobs)

    ballast = set()
    for rel in present:
        if not rel.startswith('polyitch/'):
            continue
        if is_host_metadata(rel):
            ballast.add(rel)
            continue
        if not rel.endswith(SIDECAR_EXTS):
            continue
        stem = rel[: -len('.gz')] if rel.endswith('.gz') else rel[: -len('.br')]
        if stem not in present:
            continue                       # not a twin; it is the only copy
        base = rel.rsplit('/', 1)[-1]
        if base in haystack:
            continue                       # something really does ask for it
        ballast.add(rel)
    return ballast

def vaulted_gen_names():
    """
    Filenames the ATELIER VAULT actually holds — asked of the ARTEFACT.

    This reads `assets/gen.pax` itself and inflates its directory, exactly as
    `live/src/vault.js` does in the browser. It deliberately does NOT trust a
    sidecar manifest, because the whole family of defects this project keeps
    finding is *a promise the source made and the artefact did not keep*, and
    omitting a loose file on the strength of a manifest that no longer matches
    the container is precisely that defect with a player on the receiving end.

    A name is returned only if its slice lies wholly inside the payload and is
    not empty. Anything the vault cannot prove it holds keeps its loose file.
    """
    path = os.path.join(LIVE, 'assets', 'gen.pax')
    if not os.path.isfile(path):
        return set()
    try:
        raw = open(path, 'rb').read()
        if len(raw) < 14 or raw[:4] != b'ATL1':
            return set()
        dir_len = int.from_bytes(raw[6:10], 'big')
        count = int.from_bytes(raw[10:14], 'big')
        directory = json.loads(zlib.decompress(raw[14:14 + dir_len]))
        payload = len(raw) - 14 - dir_len
    except (OSError, ValueError, zlib.error, json.JSONDecodeError):
        return set()
    if len(directory) != count:
        return set()
    held = set()
    for name, entry in directory.items():
        off, length = entry[0], entry[1]
        if length > 0 and 0 <= off and off + length <= payload:
            held.add(name)
    return held


def paxed_house_files():
    """
    v10.94 — loose polyasset house files a collection's `bundle.pax` provably
    holds, asked of the ARTEFACT like the vault: the pax (a plain zip) must
    carry `house/<name>` and its bytes must equal the loose file's. The glue
    reads them back with paxMember (packedStill / packedSound), so the itch
    and FULL zips may leave the loose copy out; ARCHIVE_FULL keeps it.
    Anything the pax cannot prove keeps its loose file.
    """
    root = os.path.join(LIVE, 'polyasset')
    held = set()
    if not os.path.isdir(root):
        return held
    for col in sorted(os.listdir(root)):
        d = os.path.join(root, col)
        pax = os.path.join(d, 'bundle.pax')
        if not os.path.isfile(pax):
            continue
        try:
            with zipfile.ZipFile(pax) as z:
                names = set(z.namelist())
                for fn in os.listdir(d):
                    arc = 'house/' + fn
                    full = os.path.join(d, fn)
                    if arc in names and os.path.isfile(full):
                        with open(full, 'rb') as fh:
                            if fh.read() == z.read(arc):
                                held.add('polyasset/' + col + '/' + fn)
        except (OSError, zipfile.BadZipFile):
            continue
    return held


# V1166_PLAYED_AUDIO — itch and FULL ship the vorbis ogg. Opus is not an itch file.
# ARCHIVE keeps the master. A master with no ogg twin still ships.
_PLAYED_MASTER = {'.mp3', '.wav', '.flac', '.aiff', '.aif'}
_PLAYED_BED = ('/assets/music/', '/assets/audio/', '/assets/sfx/',
               '/steam-extra/', '/polyasset/ornaments/')

def skip_played_master(full, rel, omit_masters):
    low = rel.replace('\\', '/').lower()
    if low.endswith('.opus'):
        return bool(omit_masters)
    if not omit_masters:
        return False
    ext = os.path.splitext(low)[1]
    if ext not in _PLAYED_MASTER:
        return False
    marked = '/' + low
    if not any(b in marked for b in _PLAYED_BED):
        return False
    ogg = os.path.splitext(full)[0] + '.ogg'
    return os.path.isfile(ogg) and os.path.getsize(ogg) > 0

def collect_playable(omit_banked=False, omit_heavy=True, omit_paxed=True, omit_masters=True):
    """
    Everything the browser loads.

    Two omissions, and both are conditional on PROOF that the bytes survive
    somewhere else in the same zip:

      * the Sprite Ledger's members (itch zip only — the FULL zip keeps the
        loose PNGs so the source drop stays browsable), and
      * the Atelier Vault's members, in BOTH zips, because the vault is the
        answer to the file-count ceiling and the FULL zip is the one that hit
        it. 441 files become 1 at 101.1% of the bytes.
    """
    skip = banked_gen_names() if omit_banked else set()
    vaulted = vaulted_gen_names()
    ballast = polyitch_ballast()
    paxed = paxed_house_files() if omit_paxed else set()   # v10.94
    out = []
    for full, rel in walk(LIVE):
        if rel in paxed:
            continue
        if omit_heavy and (rel == 'steam-extra' or rel.startswith('steam-extra/')):
            continue
        if skip_played_master(full, rel, omit_masters):
            continue
        name = rel[len('assets/gen/'):] if rel.startswith('assets/gen/') else None
        if name is not None and (name in vaulted or (skip and name in skip)):
            continue
        if rel in ballast:
            continue
        # A build artefact of the vault packer that nothing fetches. Kept on
        # disk (nothing here is ever deleted); simply not carried to a player.
        if rel == 'assets/gen-vault.json':
            continue
        out.append((full, rel))
    return out


def write_zip(zip_path, entries):
    seen = set()
    n, total = 0, 0
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for full, arc in entries:
            assert '\\' not in arc, f'backslash leaked into zip entry: {arc!r}'
            if arc in seen:
                continue
            seen.add(arc)
            z.write(full, arc)
            n += 1
            total += os.path.getsize(full)
    return n, total, os.path.getsize(zip_path)


def verify_html_zip(zip_path, enforce_cap=True):
    problems = []
    with zipfile.ZipFile(zip_path) as z:
        names = z.namelist()
        html = z.read('index.html').decode('utf-8') if 'index.html' in names else ''
    if 'index.html' not in names:
        problems.append('index.html is NOT at the zip root — itch will not find it')
    if any(n.startswith('live/') for n in names) and 'index.html' not in names:
        problems.append('playable is nested under live/ — Kind=HTML will 404')
    for n in names:
        if '\\' in n:
            problems.append(f'backslash in entry: {n}')
    nameset = set(names)
    if html:
        for ref in re.findall(r'(?:src|href)="\./([^"]+)"', html):
            if ref not in nameset:
                problems.append(f'index.html references missing entry: {ref}')
    # v8.51 -- EVERY STATIC IMPORT INSIDE THE ZIP RESOLVES INSIDE THE ZIP.
    #
    # v8.50 shipped src/game.js with `import ... from './spine.js'` and no
    # src/spine.js beside it: the module was written while the walk was
    # already done, index.html's refs all checked out, and the browser hit a
    # 404 on the very first load. The Electron wrap was unaffected because it
    # reads live/ off disk. The question is asked of the SHIPPED bytes.
    with zipfile.ZipFile(zip_path) as z:
        for n in names:
            if not n.startswith('src/') or not n.endswith('.js'):
                continue
            text = z.read(n).decode('utf-8', 'replace')
            for ref in re.findall(r"""(?:import|export)[^;'"]*?from\s*['"](\.{1,2}/[^'"]+)['"]""", text):
                tgt = posixpath.normpath(posixpath.join(posixpath.dirname(n), ref))
                if tgt not in nameset:
                    problems.append(f'{n} imports {ref} but {tgt} is not in the zip')
    if enforce_cap and len(names) > ITCH_HTML_FILE_CAP:
        problems.append(
            f'{len(names)} files — itch HTML playables choke past ~{ITCH_HTML_FILE_CAP}. '
            f'Stage dumps as ARCHIVE_FULL; do not put them in itch or FULL.'
        )

    # v4.75 — EVERY GENERATED ASSET IS REACHABLE FROM INSIDE THIS ZIP.
    #
    # The vault lets the packager omit 446 loose files, which is the saving and
    # is also the only way this zip can now be silently wrong: drop a file the
    # container does not actually hold and the game paints a gap. So the
    # question is asked of the SHIPPED ARTEFACT rather than of the tree — the
    # manifest is read out of the zip, the vault is opened out of the zip, and
    # every name must be in one or the other. Nothing here consults the working
    # directory, because the working directory is not what the player downloads.
    problems += verify_gen_reachable(zip_path)
    return problems


def verify_gen_reachable(zip_path):
    """Every path in the zip's own GEN_ART is loose in the zip or in its vault."""
    out = []
    with zipfile.ZipFile(zip_path) as z:
        names = set(z.namelist())
        if 'src/gen-art-manifest.js' not in names:
            return ['src/gen-art-manifest.js is not in the zip — nothing knows what art exists']
        manifest = z.read('src/gen-art-manifest.js').decode('utf-8')
        wanted = re.findall(r"'assets/gen/([^']+)'", manifest)

        held = set()
        if 'assets/gen.pax' in names:
            raw = z.read('assets/gen.pax')
            try:
                if len(raw) >= 14 and raw[:4] == b'ATL1':
                    dir_len = int.from_bytes(raw[6:10], 'big')
                    directory = json.loads(zlib.decompress(raw[14:14 + dir_len]))
                    payload = len(raw) - 14 - dir_len
                    for nm, e in directory.items():
                        if e[1] > 0 and 0 <= e[0] and e[0] + e[1] <= payload:
                            held.add(nm)
                else:
                    out.append('assets/gen.pax is in the zip and is not an ATL1 container')
            except (ValueError, zlib.error, json.JSONDecodeError) as exc:
                out.append(f'assets/gen.pax will not open: {exc}')

        gone = [w for w in wanted
                if w not in held and f'assets/gen/{w}' not in names]
    if gone:
        out.append(f'{len(gone)} generated asset(s) are in neither the vault nor the '
                   f'zip — the game would draw a gap: {", ".join(gone[:3])}…')
    return out


def existing_versions():
    out = []
    for f in sorted(os.listdir(ROOT)):
        if f.startswith('rider-of-the-nine-planes-v') and f.endswith('.zip'):
            out.append((f, os.path.getsize(os.path.join(ROOT, f))))
    return out


def report_html(label, path, n, raw, packed):
    print(f'  {label:16}: {n} files, {raw/1048576:.1f} MB raw -> {packed/1048576:.1f} MB packed')
    problems = verify_html_zip(path, enforce_cap=True)
    if problems:
        print(f'\nFAIL — the {label} would not work as Kind=HTML:')
        for p in problems:
            print('   ' + p)
        return False
    print(f'  {label} verified: index.html at root, forward slashes, '
          f'{n} files (≤{ITCH_HTML_FILE_CAP}), all refs present')
    # v4.70 - WARN BEFORE IT BREAKS.
    #
    # v4.70 added 21 assets and the FULL zip crossed 1000 files, so the release
    # emitted ONE zip instead of three and the failure arrived as a surprise at
    # the end of a session. The cap is real and cannot move; what can move is
    # how much notice you get. Under fifty files of headroom is a warning now.
    headroom = ITCH_HTML_FILE_CAP - n
    if headroom < 50:
        print(f'  WARNING: only {headroom} files of headroom in the {label} zip. '
              f'The next content pass will break it. Trim the sidecar, or move '
              f'something to ARCHIVE_FULL, BEFORE adding more.')
    return True


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--no-full', action='store_true',
                    help='itch zip only (skip FULL and ARCHIVE_FULL)')
    ap.add_argument('--force', action='store_true',
                    help="overwrite THIS version's zips (never touches other versions)")
    ap.add_argument('--plan', action='store_true',
                    help='v10.94: count what each zip would carry, write no release zip')
    args = ap.parse_args()

    ver = read_version()
    slug = f'rider-of-the-nine-planes-v{ver.replace(".", "_")}'
    itch = os.path.join(ROOT, f'{slug}-itch.zip')
    full = os.path.join(ROOT, f'{slug}_FULL.zip')
    archive = os.path.join(ROOT, f'{slug}_ARCHIVE_FULL.zip')

    playable = collect_playable(omit_banked=True, omit_heavy=True)
    playable_full = collect_playable(omit_banked=False, omit_heavy=True)
    playable_archive = collect_playable(omit_banked=False, omit_heavy=False,
                                        omit_paxed=False, omit_masters=False)   # v10.94: ARCHIVE keeps them loose
    sidecar_html = collect_sidecar(include_dumps=False)
    sidecar_all = collect_sidecar(include_dumps=True)
    full_entries = playable_full + sidecar_html
    archive_entries = playable_archive + sidecar_all
    need_archive = len(archive_entries) > len(full_entries)
    # FULL is Kind=HTML. steam-extra/ is the Steam blossom — it must not
    # ride into FULL even if the file count would still fit. ARCHIVE_FULL
    # carries the extra beds, portraits, and lists plates.
    if not need_archive:
        full_entries = playable_full + sidecar_all

    # v10.94 — FULL BUNDLES: the listed source folders ride as one inner zip each.
    bundle_dirs = read_full_bundles()
    bundles = []
    if bundle_dirs and not args.no_full:
        under = lambda arc: any(arc == d or arc.startswith(d + '/') for d in bundle_dirs)
        full_entries = [(f, a) for (f, a) in full_entries if not under(a)]
        dest = os.path.join(ROOT, '_out', f'bundles-v{ver.replace(".", "_")}')
        for d in bundle_dirs:
            path, arc, members = write_bundle(d, dest)
            bundles.append((path, arc, members))
            full_entries.append((path, arc))
            print(f'  bundle         : {d:<24} {len(members):>4} files -> {arc}')
        # V1208_TOOLS_BUNDLE - the FULL zip must stay self-unpacking: when tools/ is
        # bundled, tools/unbundle.py rides loose beside the bundles as well (1 filespec).
        _unb = os.path.join(ROOT, 'tools', 'unbundle.py')
        if under('tools/unbundle.py') and os.path.isfile(_unb) \
                and not any(a == 'tools/unbundle.py' for _, a in full_entries):
            full_entries.append((_unb, 'tools/unbundle.py'))
            print('  loose          : tools/unbundle.py           (V1208_TOOLS_BUNDLE - stays beside the bundles)')

    if args.plan:
        seen = set()
        full_n = len([a for (_, a) in full_entries if not (a in seen or seen.add(a))])
        print(f'PLAN v{ver}: itch {len(playable)} files · FULL {full_n} files'
              f' ({len(bundles)} bundle(s) holding {sum(len(m) for _, _, m in bundles)}) · ARCHIVE {len(archive_entries)} files')
        return 0

    planned = [itch]
    if not args.no_full:
        planned.append(full)
        if need_archive:
            planned.append(archive)

    prior = existing_versions()
    if prior:
        print('kept builds already on disk (these are never deleted):')
        for f, sz in prior:
            print(f'    {f}  ({sz/1048576:.1f} MB)')
    for path in planned:
        if os.path.exists(path) and not args.force:
            print(f'\nREFUSING to overwrite {os.path.basename(path)}.')
            print('Bump VERSION in live/src/screens.js, or pass --force if you')
            print('really mean to replace this exact version.')
            return 1

    try:
        import subprocess
        subprocess.run([sys.executable, os.path.join(HERE, 'linecount.py')],
                       check=True, capture_output=True)
        print('  line count refreshed in ROADMAP.md')
    except Exception as e:
        print(f'  WARNING: could not refresh the line count ({e})')

    # The polyasset brag-board sits directly under the line-count table and is
    # regenerated the same way: never hand-edited. Guarded — a game that has
    # never had polyasset run on it (or a machine without the tool) simply
    # skips this and packages exactly as before.
    try:
        import subprocess
        pa = r'D:\DPS Polyasset UE5 Tool'
        if os.path.isdir(pa):
            env = dict(os.environ, PYTHONPATH=pa)
            r = subprocess.run(
                [sys.executable, '-X', 'utf8', '-m', 'polyasset',
                 'inventory', '--path', ROOT, '--write'],
                check=False, capture_output=True, text=True, env=env, cwd=pa)
            if r.returncode == 0:
                print('  polyasset inventory refreshed in ROADMAP.md')
    except Exception as e:
        print(f'  note: polyasset inventory not refreshed ({e})')

    # ------------------------------------------------------------------
    # THE POLYITCH GATE. v5.48.
    #
    # A module can be compiled, committed, proved by its own harness, and put
    # in NO PACKAGE, and nothing anywhere notices. That is not a hypothetical:
    #
    #   * `c/c_module.wasm` -- 242 exports across five subsystems -- was in no
    #     package at all, for years, while a bridge was written against a
    #     module key that had never existed in the loader's table.
    #   * FOUR of the five Grain programs were in no package.
    #   * `wat/mix.wasm`, the one module written directly in WebAssembly text,
    #     was in no package.
    #   * And `pkg-grain/grain_module.wasm`, which WAS in the package, could
    #     not instantiate for want of a WASI import -- so it was downloaded by
    #     every player and never once ran.
    #
    # The packager is the last place any of that could have been caught, and it
    # was not looking. It looks now, and it REFUSES TO BUILD rather than
    # shipping another one. A warning here would be a warning nobody reads at
    # the end of a two-minute zip.
    # ------------------------------------------------------------------
    try:
        import subprocess
        r = subprocess.run(['node', os.path.join(HERE, 'unship_audit.mjs')],
                           check=False, capture_output=True, text=True, cwd=ROOT)
        if r.returncode != 0:
            print('  UNSHIP AUDIT FAILED -- refusing to package.')
            for line in (r.stdout or '').splitlines():
                if 'FAIL' in line:
                    print('   ' + line.strip())
            print('  Something was compiled and left out of the bundle, or shipped')
            print('  and cannot instantiate. Fix it or name it with a reason.')
            return 1
        print('  unship audit: everything compiled is shipped or explained')
    except FileNotFoundError:
        print('  note: node not found -- unship audit skipped')
    except Exception as e:
        print(f'  note: unship audit not run ({e})')

    print(f'version {ver}')
    n, raw, packed = write_zip(itch, playable)
    if not report_html('itch zip', itch, n, raw, packed):
        return 1

    if not args.no_full:
        n2, raw2, packed2 = write_zip(full, full_entries)
        # v10.94 — every bundled file is in its bundle, unaltered, or the FULL zip is not shipped.
        bprob = verify_bundles(full, bundles) if bundles else []
        if bprob:
            print('\nFAIL — a FULL bundle does not hold its folder:')
            for p in bprob[:20]:
                print('   ' + p)
            try:
                os.remove(full)
                print('  removed this version\'s unverified FULL zip')
            except OSError:
                pass
            return 1
        if bundles:
            print(f'  FULL bundles verified: {sum(len(m) for _, _, m in bundles)} files in {len(bundles)} bundle(s), every one present and unaltered')
        if not report_html('FULL zip', full, n2, raw2, packed2):
            try:
                os.remove(full)
                print('  removed this version\'s unverified FULL zip')
            except OSError:
                pass
            return 1
        if need_archive:
            n3, raw3, packed3 = write_zip(archive, archive_entries)
            print(f'  ARCHIVE_FULL   : {n3} files, {raw3/1048576:.1f} MB raw -> {packed3/1048576:.1f} MB packed')
            problems = verify_html_zip(archive, enforce_cap=False)
            slash = [p for p in problems if 'backslash' in p]
            if slash:
                print('\nFAIL — ARCHIVE_FULL has backslash entries:')
                for p in slash:
                    print('   ' + p)
                try:
                    os.remove(archive)
                except OSError:
                    pass
                return 1
            print('  ARCHIVE_FULL is the full blossoming (not bound by the 1000-file cap).')
            print('  Do NOT upload it as Kind=HTML — itch chokes past ~1000 files.')
            print('  Keep it as the archive / optional download.')
        else:
            print('  FULL already satisfies ARCHIVE_FULL (complete tree ≤ '
                  f'{ITCH_HTML_FILE_CAP} files). Not emitting a third zip.')

    print('\nKind=HTML uploads: -itch.zip (lean) and _FULL.zip (source, ≤1000).')
    if not args.no_full and need_archive:
        print('  _ARCHIVE_FULL.zip = full blossoming. Not an itch HTML upload.')
    print(f'{len(existing_versions())} build(s) now on disk. None were removed.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
