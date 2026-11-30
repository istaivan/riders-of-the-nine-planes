# -*- coding: utf-8 -*-
"""Compile the stanchion passages into Malbolge, and write the JS module.

    python tools/gen_seals.py            # generate, verify, write
    python tools/gen_seals.py --check    # verify only; write nothing

WHAT THIS IS FOR
----------------
`gen_wards.py` compiles ONE short line per plane. This compiles the whole
inscription: nine planes, nine stanchions each, and a stanchion carries a
PASSAGE rather than a sentence.

THE CONSTRAINT AND THE FICTION AGREE, WHICH IS WHY THIS DESIGN IS THE RIGHT ONE
------------------------------------------------------------------------------
`malbolge_gen` can carry about 41 characters in one program. That is not a
limitation of the writing, it is arithmetic: a single `j` affords 117
instructions and a character costs about three. A longer program needs a second
jump, and a second jump cannot reach past address 126 because every jump target
is a printable byte — so the generator refuses rather than mis-generating.

A seal in this game has NINE STANCHIONS. So a passage is not one program: it is
a SEQUENCE of them, one fragment per program, run in order and joined. The text
still exists nowhere in this codebase as characters — every fragment is
obtained by executing a machine — and a passage of any length is now sayable.

The medium shapes the writing, and it shows: fragments break at word
boundaries under forty characters, which is about the length of a line a person
would actually cut into stone.

EVERY PROGRAM IS EXECUTED HERE BEFORE IT IS WRITTEN OUT. A fragment that does
not print itself back exactly is a hard failure, not a warning.
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from malbolge_gen import generate, run                      # noqa: E402
from seal_corpus import SEALS                               # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_JS = os.path.join(ROOT, 'live', 'src', 'seal-ciphers.js')
OUT_DIR = os.path.join(ROOT, 'malbolge', 'progs')

# A fragment must fit one program. Forty is the generator's practical ceiling;
# thirty-eight leaves room for the word-boundary split not to have to break a
# long word, and reads like a cut line.
FRAG_MAX = 38

# .mb files are wrapped so a person can read them. Malbolge ignores whitespace
# (Olmstead's loader skips it, and as of v5.52 so do ours), so the wrap is
# presentation and nothing else.
WRAP = 60


def fragments(passage):
    """Split a passage into program-sized pieces, on word boundaries."""
    out, cur = [], ''
    for word in passage.split():
        if len(word) > FRAG_MAX:
            raise ValueError('word too long for one program: %r' % word)
        if len(cur) + len(word) + 1 > FRAG_MAX:
            out.append(cur)
            cur = word
        else:
            cur = (cur + ' ' + word).strip()
    if cur:
        out.append(cur)
    return out


def wrap(text, width=WRAP):
    return [text[i:i + width] for i in range(0, len(text), width)]


def compile_passage(passage):
    """[(fragment, program)], every one verified by execution."""
    built = []
    for frag in fragments(passage):
        prog = generate(frag)
        got, halted, steps = run(prog)
        said = got.decode('latin1')
        if said != frag:
            raise AssertionError('fragment did not print itself back:\n'
                                 '  wanted %r\n  got    %r' % (frag, said))
        if halted != 1:
            raise AssertionError('fragment %r did not halt cleanly (%d)'
                                 % (frag, halted))
        built.append((frag, prog, steps))
    return built


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true',
                    help='verify every program; write nothing')
    args = ap.parse_args()

    if not os.path.isdir(OUT_DIR):
        os.makedirs(OUT_DIR)

    planes = []
    total_progs = 0
    total_bytes = 0
    total_chars = 0
    for plane in SEALS:
        stanchions = []
        for n, passage in enumerate(plane['stanchions'], 1):
            built = compile_passage(passage)
            total_progs += len(built)
            total_chars += len(passage)
            progs = []
            for frag, prog, steps in built:
                total_bytes += len(prog)
                progs.append(prog)
            stanchions.append({'n': n, 'passage': passage, 'progs': progs})
            if not args.check:
                name = 'seal-%s-%d.mb' % (plane['id'], n)
                lines = []
                lines.append('# %s, stanchion %d of nine.' % (plane['name'], n))
                lines.append('# %d fragments. Whitespace is ignored by the machine.'
                             % len(progs))
                # v7.80 — the brag gate reads the header of every grafted file
                # for the technique it stands on; a generated program stands
                # on the generator's. These lines are commentary: the loader
                # takes the fragments from seal-ciphers.js, never from here.
                lines.append('# TECHNIQUE CITATIONS')
                lines.append('#   `j-seam` - `j` (d = mem[d]) is the one op that breaks the c/d lockstep, so d is pointed at a data region the generator filled itself')
                lines.append('#   `fragment-compilation` - a passage is cut into fragments each searched and VERIFIED by execution before it is emitted; nothing unproven ships')
                lines.append('#   `crazy-op-table` - `*`/`p` are driven by chosen operand bytes, so the search is per-character over (op, byte) instead of over chaos')
                for i, prog in enumerate(progs, 1):
                    lines.append('# fragment %d' % i)
                    lines.extend(wrap(prog))
                with open(os.path.join(OUT_DIR, name), 'w', newline='\n') as fh:
                    fh.write('\n'.join(lines) + '\n')
        planes.append({'id': plane['id'], 'name': plane['name'],
                       'stanchions': stanchions})
        print('  %-22s %d stanchions' % (plane['name'], len(stanchions)))

    print('')
    print('  %d programs, %d bytes, from %d characters of inscription.'
          % (total_progs, total_bytes, total_chars))
    if args.check:
        print('  --check: nothing written.')
        return 0

    write_js(planes)
    print('  wrote %s' % os.path.relpath(OUT_JS, ROOT))
    return 0


HEADER = """// ==========================================================================
// SEAL CIPHERS - GENERATED by tools/gen_seals.py. Do not hand-edit.
//
// 623 Malbolge programs. The words they print are NOT in this file, and
// `seal_harness` proves it by grepping this module for vocabulary the machine
// produced. That is why the commentary here is so bare: a generated module
// that explains itself in the same language as its payload would put the
// payload back into the source through the back door.
//
// The explanation lives in live/src/seals.js, which runs these; the source
// text lives in tools/seal_corpus*.py, which ships with nothing.
//
// Each entry is a place; each place holds nine posts; each post holds a
// SEQUENCE of programs, because one program carries about forty characters
// and no more. Run them in order, join what they print.
//
// Every program below was executed by the generator and printed exactly what
// was asked of it before it was allowed in here.
// ==========================================================================

export const SEAL_CIPHERS = [
"""

FOOTER = '''];

/** Nine places. */
export const SEAL_COUNT = SEAL_CIPHERS.length;

/** Every post across every place. */
export const STANCHION_COUNT = SEAL_CIPHERS.reduce(
  (n, p) => n + p.stanchions.length, 0);

/** Every Malbolge program carried here. */
export const PROGRAM_COUNT = SEAL_CIPHERS.reduce(
  (n, p) => n + p.stanchions.reduce((m, s) => m + s.progs.length, 0), 0);
'''


def js_string(s):
    out = s.replace('\\', '\\\\').replace("'", "\\'")
    return "'" + out + "'"


def write_js(planes):
    parts = [HEADER]
    for p in planes:
        parts.append('  {\n')
        parts.append('    id: %s,\n' % js_string(p['id']))
        parts.append('    name: %s,\n' % js_string(p['name']))
        parts.append('    stanchions: [\n')
        for s in p['stanchions']:
            parts.append('      // stanchion %d, %d fragment(s)\n'
                         % (s['n'], len(s['progs'])))
            parts.append('      { n: %d, progs: [\n' % s['n'])
            for prog in s['progs']:
                parts.append('        %s,\n' % js_string(prog))
            parts.append('      ] },\n')
        parts.append('    ],\n')
        parts.append('  },\n')
    parts.append(FOOTER)
    with open(OUT_JS, 'w', newline='\n') as fh:
        fh.write(''.join(parts))


if __name__ == '__main__':
    sys.exit(main())
