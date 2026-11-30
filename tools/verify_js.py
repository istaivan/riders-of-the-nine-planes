#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""VERIFY THE CLIENT'S JAVASCRIPT — as MODULES, which is what it is.

WHY THIS EXISTS, and it is worth the paragraph because it shipped two broken
builds:

    for f in live/src/*.js; do node --check "$f"; done

...was the verification used for many versions, and it is BLIND to a whole
class of error. `node --check` on a file ending `.js` does not parse it as an
ES module, so a malformed `import` statement passes cleanly. A stray double
comma in an import list —

    loadScores, insertScore, qualifiesRank,, resetScores

— sailed through that loop and shipped in v2.28 AND v2.29, breaking the client
on load with `Unexpected token ','` at the import. The exact same file, copied
to `.mjs`, fails immediately with that error.

So: this checks every module the way the browser will actually read it. It is
the difference between "the file is syntactically plausible" and "this will
load".

THE LESSON, recorded because it generalises: **a check that has never failed
is not evidence that the code is good — it may be evidence that the check is
not looking.** Before trusting a verifier, break something on purpose and
confirm it complains. This script does that to itself with --self-test.

    python tools/verify_js.py              check live/src/*.js as modules
    python tools/verify_js.py --self-test  prove the check actually catches
"""
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "live", "src")
# V1150_BASELINE — the inherited unused imports, recorded; only a NEW one fails the run
BASELINE = os.path.join(ROOT, "tools", "verify_baseline.json")

def load_baseline():
    import json
    try:
        with open(BASELINE, encoding="utf-8") as fh:
            return {f: set(v) for f, v in json.load(fh).get("unused", {}).items()}
    except (OSError, ValueError):
        return {}


def check_module(path):
    """Parse one file as an ES module. Returns None when clean, else the error."""
    with open(path, "r", encoding="utf-8") as fh:
        text = fh.read()
    # A temporary .mjs copy is the reliable way to force module parsing across
    # node versions; --input-type=module via stdin loses the filename in the
    # diagnostic, which is exactly what you want to see when it fails.
    tmp = tempfile.NamedTemporaryFile(suffix=".mjs", delete=False, mode="w",
                                      encoding="utf-8")
    try:
        tmp.write(text)
        tmp.close()
        out = subprocess.run(["node", "--check", tmp.name],
                             capture_output=True, text=True)
        if out.returncode == 0:
            return None
        # Rewrite the temp path back to the real one so the message is useful.
        return (out.stderr or out.stdout).replace(tmp.name, path)
    finally:
        try:
            os.unlink(tmp.name)
        except OSError:
            pass


# ---------------------------------------------------------------------------
# THE SECOND CHECK: does every `this.x()` a class calls actually EXIST?
#
# WHY: v2.34 deleted `warnWard()` by accident — a splice that rewrote a
# neighbouring method ran straight through it — and the CALL SITE survived.
# Every module still parsed perfectly, because a missing method is not a syntax
# error. The game threw "this.warnWard is not a function" mid-ride, after the
# step and the momentum had been applied but before endPlayerTurn(), so the
# rider appeared frozen while visibly still gathering speed.
#
# A parse check cannot see this. This can, and it is nearly free.
#
# It is deliberately CONSERVATIVE: it only reports a name when the file defines
# a class, the name is called as `this.name(...)`, and no method, field, or
# assignment of that name appears anywhere in the file. Anything dynamic, or
# inherited from outside, is left alone — a false alarm here would train
# somebody to ignore the output, which is worse than not checking.
# ---------------------------------------------------------------------------

METHOD_CALL = re.compile(r"this\.([A-Za-z_$][\w$]*)\s*\(")
METHOD_DEF = re.compile(r"^\s{2,}(?:static\s+|async\s+|\*\s*|get\s+|set\s+)*([A-Za-z_$][\w$]*)\s*\(", re.M)
FIELD_DEF = re.compile(r"this\.([A-Za-z_$][\w$]*)\s*=")


BLOCK_COMMENT = re.compile(r"/\*.*?\*/", re.S)
LINE_COMMENT = re.compile(r"//[^\n]*")


def strip_comments(text):
    """Comments are prose and must not be scanned for code.

    Found the hard way: the first run of this check flagged `this.x()` — from
    the sentence in game.js explaining what this check does.
    """
    return LINE_COMMENT.sub("", BLOCK_COMMENT.sub("", text))


def check_methods(path):
    """Report `this.foo()` calls with no visible definition. [] when clean."""
    with open(path, "r", encoding="utf-8") as fh:
        raw = fh.read()
    if "class " not in raw:
        return []
    text = strip_comments(raw)
    defined = set(METHOD_DEF.findall(text))
    defined |= set(FIELD_DEF.findall(text))
    # Anything destructured or imported may also be attached at runtime.
    called = set(METHOD_CALL.findall(text))
    missing = sorted(n for n in called - defined if not n.startswith("_"))
    out = []
    for name in missing:
        idx = raw.find("this.%s(" % name)
        line = raw[:idx].count(chr(10)) + 1 if idx >= 0 else 0
        out.append((name, line))
    return out



# ---------------------------------------------------------------------------
# THE THIRD CHECK lives in its own module: tools/scope_check.py
#
# "Is every NAME the code calls actually in scope?" — the check that would
# have caught the v3.26 defect, where `companionRank` was called in
# `tickVassals()` and never imported. That threw a ReferenceError out of
# `enterMarch()`, the only path off a plane by the sanctioned > stairs, while
# the moongate and the ley-rift (which call `buildPlane()` directly) kept
# working. The report that came back was "the stairs are broken but the
# portals are fine" — which sounds like a design problem and was not one.
#
# It is a separate file because it needs a real character scanner rather than
# regexes — template nesting, apostrophes inside template prose, and regex
# literals all have to be understood before a free identifier can be believed.
# Read the docstring there; it records what each wrong version got wrong.
# ---------------------------------------------------------------------------

# ---------------------------------------------------------------------------
# THE FOURTH CHECK: A GLYPH THAT IS NOT A GLYPH.
#
# v4.00. `drawLatticeMap` drew the rider's own position on the Planar Reach as
# the six-character string
#
#     \\u2726
#
# ...instead of the star it meant, and the same for towns, descents, ascents
# and both legend lines. So the ONE map a player consults to work out where
# they are had garbage in every cell — in a build whose headline feature is
# "the world is a lattice you navigate".
#
# The cause is mechanical and will happen again: a file written through a bash
# heredoc doubles a backslash, `'✦'` becomes `'\\u2726'`, and it is STILL
# VALID JAVASCRIPT — a string containing a backslash. Nothing in the parse
# check, the method check or the scope check can see it, because there is
# nothing wrong with the code. It is only wrong on the screen.
#
# So: any doubled `\\uXXXX` in a source file is reported. There is no
# legitimate use of one in this codebase — if a literal backslash-u is ever
# genuinely wanted, build it with String.fromCharCode and the exception is
# visible in the diff instead of invisible on the canvas.
# ---------------------------------------------------------------------------

DOUBLED_ESCAPE = re.compile(r"\\\\u[0-9a-fA-F]{4}")


def check_escapes(path):
    """Report doubled unicode escapes. [] when clean."""
    with open(path, "r", encoding="utf-8") as fh:
        raw = fh.read()
    out = []
    for m in DOUBLED_ESCAPE.finditer(raw):
        line = raw[:m.start()].count(chr(10)) + 1
        out.append((m.group(0), line))
    return out


sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scope_check import (check_scope, free_constants, unused_imports,  # noqa: E402
                         self_test as scope_self_test)

def run(verbose=True):
    files = sorted(f for f in os.listdir(SRC) if f.endswith(".js"))
    bad = []
    ghosts = []
    strays = []
    mangled = []
    consts = []
    stale = []
    for f in files:
        p = os.path.join(SRC, f)
        err = check_module(p)
        if err:
            bad.append((f, err))
        for name, line in check_methods(p):
            ghosts.append((f, name, line))
        for name, line in check_scope(p):
            strays.append((f, name, line))
        for text, line in check_escapes(p):
            mangled.append((f, text, line))
        src = open(p, encoding="utf-8").read()
        for name, line in free_constants(src):
            consts.append((f, name, line))
        for name, line in unused_imports(src):
            stale.append((f, name, line))
    if verbose:
        print("checked %d modules in live/src" % len(files))
        for f, err in bad:
            print("\n  BROKEN: %s" % f)
            for line in err.strip().splitlines()[:6]:
                print("    " + line)
        if not bad:
            print("  all modules parse as ES modules")
        for f, name, line in ghosts:
            print("  NO SUCH METHOD: %s:%d calls this.%s() which is never defined"
                  % (f, line, name))
        if not ghosts:
            print("  every this.x() call resolves to a definition")
        for f, name, line in strays:
            print("  NOT IN SCOPE: %s:%d calls %s() which is neither declared "
                  "nor imported" % (f, line, name))
        if not strays:
            print("  every called name resolves to an import or a declaration")
        for fn, text, line in mangled:
            print("  DRAWS AS TEXT: %s:%d has %s, which renders literally "
                  "rather than as the character it names" % (fn, line, text))
        if not mangled:
            print("  no doubled unicode escapes — every glyph is a glyph")
        for f, name, line in consts:
            print("  NOT IN SCOPE: %s:%d READS %s, which is neither declared "
                  "nor imported" % (f, line, name))
        if not consts:
            print("  every constant READ resolves too, not only every call")
    base = load_baseline()   # V1150_BASELINE
    known = [(f, n, l) for f, n, l in stale if n in base.get(f, set())]
    fresh = [(f, n, l) for f, n, l in stale if n not in base.get(f, set())]
    if verbose:
        for f, name, line in fresh:
            print("  IMPORTED AND NEVER USED: %s:%d brings in %s and never "
                  "mentions it again" % (f, line, name))
        if not fresh:
            print("  no NEW import is brought in and left unused (%d known, in tools/verify_baseline.json)" % len(known))
    return (bad
            + [(f, "missing method %s" % n) for f, n, _l in ghosts]
            + [(f, "name not in scope: %s" % n) for f, n, _l in strays]
            + [(f, "doubled escape: %s" % t) for f, t, _l in mangled]
            + [(f, "constant not in scope: %s" % n) for f, n, _l in consts]
            + [(f, "unused import: %s" % n) for f, n, _l in fresh])   # V1150_BASELINE — only the new ones


def self_test():
    """Break something on purpose and confirm the check complains.

    A verifier nobody has watched fail is a verifier nobody should trust.
    """
    target = os.path.join(SRC, "game.js")
    with open(target, "r", encoding="utf-8") as fh:
        good = fh.read()

    # Two deliberate breakages, both of the kind that actually shipped.
    cases = [
        ("double comma in an import", "qualifiesRank, resetScores,",
         "qualifiesRank,, resetScores"),
        ("unclosed brace", "export class Game", "export class Game {{{"),
    ]
    ok = True
    for name, find, replace in cases:
        if find not in good:
            print("  SKIP %s (anchor not present)" % name)
            continue
        tmp = tempfile.NamedTemporaryFile(suffix=".mjs", delete=False, mode="w",
                                          encoding="utf-8")
        try:
            tmp.write(good.replace(find, replace, 1))
            tmp.close()
            out = subprocess.run(["node", "--check", tmp.name],
                                 capture_output=True, text=True)
            if out.returncode == 0:
                print("  FAIL  %s was NOT caught — the check is blind" % name)
                ok = False
            else:
                print("  ok    %s is caught" % name)
        finally:
            try:
                os.unlink(tmp.name)
            except OSError:
                pass
    return ok


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        print("self-test: breaking things on purpose")
        good = self_test()
        print("self-test: dropping an import on purpose")
        good = scope_self_test() and good
        sys.exit(0 if good else 1)
    if "--write-baseline" in sys.argv:   # V1150_BASELINE
        import json
        stale = {}
        for f in sorted(x for x in os.listdir(SRC) if x.endswith(".js")):
            names = sorted(n for n, _l in unused_imports(open(os.path.join(SRC, f), encoding="utf-8").read()))
            if names:
                stale[f] = names
        with open(BASELINE, "w", encoding="utf-8") as fh:
            json.dump({"note": "Unused imports inherited as of v11.50; verify_js fails only on new ones. Re-record with --write-baseline after a cleanup.", "unused": stale}, fh, indent=1)
        print("baseline: %d modules, %d unused imports recorded" % (len(stale), sum(len(v) for v in stale.values())))
        sys.exit(0)
    problems = run()
    sys.exit(1 if problems else 0)
