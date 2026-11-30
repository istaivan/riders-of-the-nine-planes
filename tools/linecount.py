#!/usr/bin/env python3
"""
linecount.py — the standing line-count block for ROADMAP.md.

House convention: every version ships with a fresh breakdown by language at the
TOP of the roadmap, in the same place, so the shape of the codebase is visible
at a glance and its growth is on the record.

This script computes it and rewrites the block between the two markers:

    <!-- LINECOUNT:START -->   ... generated ...   <!-- LINECOUNT:END -->

so it lands in exactly the same spot every time and can never drift from the
tree. Run it as the LAST step before packaging a version.

    python tools/linecount.py            # rewrite the block in ROADMAP.md
    python tools/linecount.py --print    # print it, change nothing

WHAT IS AND IS NOT COUNTED
  counted   : everything authored for this game, in every language
  separate  : generated source (the art manifest) — real, but not hand-written
  separate  : documentation
  EXCLUDED  : live/vendor/ (rot.js, three.js — third-party, vendored verbatim)
  EXCLUDED  : _playbooks/ (carried copies of the shared DPS playbooks)
  noted     : the C kernel is ONE file compiled twice (wasm + UE5), so its
              synced copy under ue5/ is not double-counted.
"""

import os
import re
import sys
import argparse

# ---------------------------------------------------------------------------
# STDOUT MUST SURVIVE BEING PIPED.
#
# This is the SECOND tool in this repo to hit it (package_zips.py was first).
# The report contains non-cp1252 marks; on a console Python picks utf-8, but
# the moment output is piped it falls back to cp1252 and the print RAISES.
# The fix was applied to one tool and not to the class, so it recurred here.
# ---------------------------------------------------------------------------
for _s in ('stdout', 'stderr'):
    _st = getattr(sys, _s, None)
    try:
        if _st is not None and hasattr(_st, 'reconfigure'):
            _st.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


# ---------------------------------------------------------------------------
# PATH OVERRIDES — where the file extension is not the honest answer.
#
# `malbolge/vm.c` is C source, and counting it under C99 is what the extension
# says. It is also the wrong answer to the question anybody is actually asking.
# That file exists for one reason and has one subject: it IS the Malbolge
# machine — the 59,049-cell memory, the crazy operator, the xlat tables, the
# self-encrypting instruction cycle. None of it is reusable as C; all of it is
# Malbolge, expressed in the only way a browser can run it.
#
# So it is counted under Malbolge, and — this is the part that matters —
# SUBTRACTED FROM C99 rather than added to both. A grand total that counts the
# same 430 lines twice is a grand total that is lying, and the whole point of
# this script is that the numbers in the roadmap can be trusted.
#
# The rule: a path listed here belongs to the named language regardless of its
# extension, and to exactly one language.
PATH_OVERRIDES = {
    'malbolge/vm.c': 'Malbolge',
}

EXCLUDE_DIRS = {'vendor', '_playbooks', 'node_modules', '__pycache__', '.git',
                'Intermediate', 'Saved', 'Binaries', 'DerivedDataCache', '.vs',
                'assets', 'target', 'polyitch', 'pkg-rust', 'pkg-zig', 'pkg-go',
                'pkg-as', 'pkg-cpp', 'pkg-clang', 'pkg-python', 'pkg-csharp'}
# Files that are generated rather than authored — counted, but reported apart.
GENERATED = {'src/gen-art-manifest.js'}
# The UE5 copy of the C kernel is byte-identical to the canonical one.
SYNCED_COPIES = {'ue5/Source/RiderNinePlanes/Private/rider_kernel.c'}

# EVERY authored source extension in the tree must appear here. If one does
# not, `unclaimed_extensions()` below reports it and the table says so out
# loud — because three whole grafts (D, Grain and Odin, ~7,800 lines) were
# INVISIBLE in this table for two versions purely because nobody added a row.
# A total that silently omits a language is worse than no total.
LANGS = [
    ('JavaScript',  ('.js', '.mjs'),  'the shipping client, the music system, the build tools'),
    ('C99',         ('.c',),          'the wire format, fixed-point maths, the codec, the muster (the Malbolge VM is counted under Malbolge)'),
    ('C++',         ('.cpp', '.h'),   'the UE5 runtime module, subsystems and data tables'),
    ('C#',          ('.cs',),         'UnrealBuildTool rules and the browser catalog'),
    ('Rust',        ('.rs',),         'the Assay Office, THE LISTS (a duel that cannot be fought out of order) and the retinue (wasm)'),
    ('Zig',         ('.zig',),        'THE GROUND: 16-bit packed tiles, comptime passability, seams, SIMD survey, no-alloc Dijkstra (wasm)'),
    ('D',           ('.d',),          'the Almanac of Precedent, the Roll of Arms, the Blazon and the Assize — all built by the compiler (wasm)'),
    ('Grain',       ('.gr',),         "the Cavalier's Code, the Lists' rules, the Reckoning, testimony and the herald (wasm)"),
    ('Odin',        ('.odin',),       'the Chancery, the pitched battle, the Cadastre and the campaign season (wasm)'),
    ('Malbolge',    ('.mb',),         'the machine (malbolge/vm.c, counted HERE not under C99) and 623 GENERATED programs carrying the 81 stanchion passages — text that exists nowhere in this tree as characters — and, since v11.71, the programs of the burning script for six more jobs (127 fort plans, the papers of 96 horses, the omens of the augurs, the manifestos of the pretenders, the ordo of the Assize, the tariff of the Bureau: tools/gen_burning.py)'),   # V1171_BURNING_SCRIPT; V1171_LINECOUNT_FIX; V1171_LINECOUNT_FIX2
    # v4.95 - WAT was in NOT_A_LANGUAGE until this version, on the assumption
    # that every .wat in the tree was compiler output. `wat/mix.wat` is not:
    # it is hand-written, and it is the REFERENCE the other five languages'
    # wrapping arithmetic is checked against. A language the table refuses to
    # count is a language the grand total is quietly wrong about.
    ('WAT',         ('.wat',),        'THE MIX, hand-written: the canonical wrapping hash, where i32.mul IS wrapping multiply and there is no other kind'),
    ('Go',          ('.go',),         'the Great Game, the world of NPCs and the lords in their abodes (TinyGo wasm)'),
    ('AssemblyScript', ('.ts',),      'the rival roster, steering, encounters, banners and their chronicles (wasm)'),
    ('GLSL',        ('.glsl',),       'the palette clock on the GPU: colour cycling as a texture lookup, compiled by the driver'),
    ('Python',      ('.py',),         'the art pipeline, packager, and Library glosses'),
    ('PowerShell',  ('.ps1',),        'the wasm build'),
    ('HTML',        ('.html',),       'the shell'),
    ('CSS',         ('.css',),        'the music HUD and page reset'),
]

# Source-ish extensions that are deliberately NOT counted as a language.
NOT_A_LANGUAGE = {'.md', '.json', '.ini', '.csv', '.uproject', '.toml', '.txt',
                  '.yml', '.yaml', '.lock', '.map', '.wasm', '.bat',
                  '.sh', '.cfg', '.xml', '.svg', '.gitignore', '.editorconfig',
                  '.gz', '.br', '.zip', '.png', '.webp', '.mp3', '.ogg', '.opus',  # V1166_PLAYED_AUDIO
                  # Binaries and build leavings. The audit is for SOURCE we
                  # forgot to count, not for everything that has a dot in it —
                  # a warning that cries wolf is a warning nobody reads.
                  '.dll', '.exe', '.lib', '.pdb', '.obj', '.o', '.a', '.wav',
                  '.flac', '.ttf', '.otf', '.ico', '.jpg', '.jpeg', '.gif',
                  '.pax', '.doi', '.doa', '.tld', '.gld', '.ndc', '.qoi', '.sld',
                  '.cache', '.tmp', '.log', '.bin', '.dat', '.pyc',
                  # Build artifacts and project files, not authored source.
                  # `.gro` is Grain's compiled object output; `.mod` is go.mod;
                  # `.csproj` is an MSBuild project.
                  '.gro', '.mod', '.csproj', '.sln', '.uplugin'}
DOC_EXT = ('.md',)
DATA_EXT = ('.json', '.ini', '.csv', '.uproject', '.toml')


def claimed_extensions():
    out = set()
    for _name, exts, _desc in LANGS:
        for e in exts:
            out.add(e)
    return out


def unclaimed_extensions():
    """Source extensions present in the tree that no LANGS row claims.

    This exists because D, Grain and Odin were each grafted, compiled, shipped
    and celebrated while contributing ZERO to this table — the hand-written
    total was wrong by ~7,800 lines and nothing said so. A table that can
    silently omit a language is a table nobody should trust, so it now audits
    itself and prints what it found.
    """
    claimed = claimed_extensions()
    found = {}
    for full, rel in walk():
        ext = os.path.splitext(rel)[1].lower()
        if rel in PATH_OVERRIDES:
            continue
        if not ext or ext in claimed or ext in NOT_A_LANGUAGE:
            continue
        found[ext] = found.get(ext, 0) + 1
    return found


def walk():
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in EXCLUDE_DIRS]
        for fn in filenames:
            full = os.path.join(dirpath, fn)
            rel = os.path.relpath(full, ROOT).replace(os.sep, '/')
            # skip the frozen original export and any packaged output
            if rel.startswith('RiderOfTheNinePlanes') or rel.endswith('.zip'):
                continue
            yield full, rel


def count(path):
    try:
        with open(path, 'rb') as fh:
            return fh.read().count(b'\n') + 1
    except Exception:
        return 0


def gather():
    by_lang = {name: [0, 0] for name, _, _ in LANGS}   # [lines, files]
    generated = [0, 0]
    docs = [0, 0]
    data = [0, 0]
    skipped_copies = [0, 0]

    ext_to_lang = {}
    for name, exts, _ in LANGS:
        for e in exts:
            ext_to_lang[e] = name

    for full, rel in walk():
        ext = os.path.splitext(rel)[1].lower()
        # v8.60 — ASK BEFORE YOU READ. count() used to open every file in the
        # tree in full and only THEN look at the extension, so the fourteen
        # keep-forever Electron .exe files in the root (7.0 GB), 650 MB of mp3
        # and 700 .wasm bundles were read end to end, twice, to count 17 MB of
        # source. Twelve minutes a release. A file no row will claim is skipped
        # before it is opened.
        relevant = (rel in SYNCED_COPIES or rel in GENERATED
                    or rel.replace('live/', '') in GENERATED or rel in PATH_OVERRIDES
                    or ext in ext_to_lang or ext in DOC_EXT or ext in DATA_EXT)
        if not relevant:
            continue
        n = count(full)
        if rel in SYNCED_COPIES:
            skipped_copies[0] += n; skipped_copies[1] += 1
            continue
        if rel in GENERATED or rel.replace('live/', '') in GENERATED:
            generated[0] += n; generated[1] += 1
            continue
        # A path override wins over the extension. See PATH_OVERRIDES above for
        # why the Malbolge machine is not C.
        if rel in PATH_OVERRIDES:
            b = by_lang[PATH_OVERRIDES[rel]]
            b[0] += n; b[1] += 1
            continue
        if ext in ext_to_lang:
            b = by_lang[ext_to_lang[ext]]
            b[0] += n; b[1] += 1
        elif ext in DOC_EXT:
            docs[0] += n; docs[1] += 1
        elif ext in DATA_EXT:
            data[0] += n; data[1] += 1
    return by_lang, generated, docs, data, skipped_copies


def read_version():
    src = open(os.path.join(ROOT, 'live', 'src', 'screens.js'), encoding='utf-8').read()
    m = re.search(r"VERSION\s*=\s*'([^']+)'", src)
    return m.group(1) if m else '?'


def render():
    by_lang, generated, docs, data, copies = gather()
    ver = read_version()

    code_lines = sum(v[0] for v in by_lang.values())
    code_files = sum(v[1] for v in by_lang.values())

    out = []
    out.append('<!-- LINECOUNT:START -->')
    out.append('')
    out.append(f'## Line count — v{ver}')
    out.append('')
    out.append('*Regenerated every version by `tools/linecount.py`, in this spot.*')
    out.append('')
    out.append('| Language | Lines | Files | What it is |')
    out.append('|---|---:|---:|---|')
    for name, _exts, what in LANGS:
        lines, files = by_lang[name]
        if not lines:
            continue
        out.append(f'| **{name}** | {lines:,} | {files} | {what} |')
    out.append(f'| | | | |')
    out.append(f'| **HAND-WRITTEN CODE** | **{code_lines:,}** | **{code_files}** | every language above |')
    out.append('')
    out.append('| Also in the tree | Lines | Files | |')
    out.append('|---|---:|---:|---|')
    out.append(f'| Generated source | {generated[0]:,} | {generated[1]} | the art manifest, written by the Pillow pipeline |')
    out.append(f'| Documentation | {docs[0]:,} | {docs[1]} | this roadmap, AGENTS, jam compliance, direction notes |')
    out.append(f'| Data & config | {data[0]:,} | {data[1]} | UE5 bridge CSVs, .uproject, .ini |')
    out.append('')
    grand = code_lines + generated[0] + docs[0] + data[0]
    out.append(f'**GRAND TOTAL: {grand:,} lines** across {code_files + generated[1] + docs[1] + data[1]} files.')
    out.append('')
    out.append('Not counted: `live/vendor/` (rot.js and three.js, vendored verbatim — '
               f'{3898:,} lines of third-party code) and `_playbooks/` (carried copies of the '
               'shared DPS playbooks). The C99 kernel is counted **once**, though it is '
               f'compiled twice — its synced copy under `ue5/` ({copies[0]:,} lines) is not '
               'double-counted.')
    out.append('')
    # THE SELF-AUDIT. Any source extension nobody claims is named here rather
    # than silently dropped, so a graft can never again be invisible in its own
    # line count.
    stray = unclaimed_extensions()
    if stray:
        out.append('')
        out.append('> ⚠ **UNCOUNTED SOURCE IN THE TREE.** These extensions are '
                   'present but no language row claims them, so their lines are '
                   'missing from the total above. Add a row to `LANGS` in '
                   '`tools/linecount.py`:')
        out.append('>')
        for ext, n in sorted(stray.items(), key=lambda kv: -kv[1]):
            out.append('> - `%s` — %d file%s' % (ext, n, '' if n == 1 else 's'))
        out.append('')
    out.append('<!-- LINECOUNT:END -->')
    return '\n'.join(out)


def write_js():
    """Emit live/src/linecount.js so a SPLASH can show the tally.

    The roadmap table and the splash must never disagree, so they are built
    from the same gather() in the same run. Regenerating the line count
    regenerates the screen — there is nothing to remember to update, which is
    the only way a number on a splash stays true across releases.
    """
    by_lang, generated, docs, data, _copies = gather()
    ver = read_version()
    code_lines = sum(v[0] for v in by_lang.values())
    code_files = sum(v[1] for v in by_lang.values())
    grand = code_lines + generated[0] + docs[0] + data[0]

    rows = []
    for name, _exts, what in LANGS:
        lines, files = by_lang[name]
        if not lines:
            continue
        rows.append((name, lines, files, what))

    def js(t):
        # Backslash first, then the quote — the other order double-escapes.
        return t.replace("\\", "\\\\").replace("'", "\\'")

    out = []
    out.append('// ' + '=' * 74)
    out.append('// THE TALLY — GENERATED by tools/linecount.py. Do not hand-edit.')
    out.append('//')
    out.append('// Written in the same pass that refreshes the roadmap table, from the same')
    out.append('// gather(), so the splash and the document cannot drift apart.')
    out.append('// ' + '=' * 74)
    out.append('')
    out.append("export const TALLY_VERSION = '%s';" % js(ver))
    out.append('export const TALLY_ROWS = [')
    for name, lines, files, what in rows:
        out.append("  { lang: '%s', lines: %d, files: %d, what: '%s' },"
                   % (js(name), lines, files, js(what)))
    out.append('];')
    out.append('')
    out.append('export const TALLY_TOTALS = {')
    out.append('  codeLines: %d, codeFiles: %d,' % (code_lines, code_files))
    out.append('  generated: %d, docs: %d, data: %d,' % (generated[0], docs[0], data[0]))
    out.append('  grand: %d,' % grand)
    out.append('  grandFiles: %d,' % (code_files + generated[1] + docs[1] + data[1]))
    out.append('};')
    out.append('')

    dest = os.path.join(ROOT, 'live', 'src', 'linecount.js')
    with open(dest, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('\n'.join(out))
    print('  tally written to live/src/linecount.js (%d languages)' % len(rows))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--print', dest='just_print', action='store_true')
    args = ap.parse_args()

    block = render()
    if args.just_print:
        print(block)
        return 0
    write_js()

    p = os.path.join(ROOT, 'ROADMAP.md')
    s = open(p, encoding='utf-8').read()
    if '<!-- LINECOUNT:START -->' in s:
        s = re.sub(r'<!-- LINECOUNT:START -->.*?<!-- LINECOUNT:END -->',
                   lambda _m: block, s, flags=re.S)
    else:
        # first run: insert immediately after the H1 title
        lines = s.split('\n')
        at = 0
        for i, ln in enumerate(lines[:20]):
            if ln.startswith('# '):
                at = i + 1
                break
        # keep the blockquote preamble above the table if there is one
        while at < len(lines) and (lines[at].startswith('>') or not lines[at].strip()):
            at += 1
        lines.insert(at, '\n---\n\n' + block + '\n')
        s = '\n'.join(lines)
    open(p, 'w', encoding='utf-8', newline='\n').write(s)
    print(block)
    print('\n-> written into ROADMAP.md')
    return 0


if __name__ == '__main__':
    sys.exit(main())
