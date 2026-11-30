#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""IS EVERY NAME THE CODE CALLS ACTUALLY IN SCOPE?

The third check in the `verify_js` family, and the one that would have caught
the defect that shipped in v3.26.

WHAT HAPPENED. `tickVassals()` called `companionRank(who)` and game.js never
imported it. Every module parsed as an ES module. Every `this.x()` resolved to
a definition. The name was simply not there, so the call threw

    ReferenceError: companionRank is not defined

and it threw from inside `enterMarch()` — which sits on the ONLY path off a
plane by the sanctioned stairs. The moongate and the ley-rift call
`buildPlane()` directly and never touch it, so they kept working. What came
back was "the > stairs are broken but the portals are fine," which sounds like
a design problem and is not one. The boot path wrapped its call in try/catch,
so the plane still built and nothing looked wrong until you tried to leave.

WHY THE EXISTING CHECKS COULD NOT SEE IT. A free identifier is not a syntax
error — it is a perfectly legal reference to something the runtime is expected
to supply. `node --check` will never complain. `check_methods` only looks at
`this.name(...)`. This is the gap between them, and it is the gap a one-word
omission in an import list falls straight through.

HOW THIS ONE STAYS TRUSTWORTHY. It is deliberately CONSERVATIVE and does not
model scope at all — the declaration scan over-approximates on purpose, so the
check can MISS a shadowing bug but will not INVENT one. A false alarm trains
people to ignore the output, which is worse than not checking. Concretely, a
name is reported only when all of these hold:

  * it appears as `name(` where the character before is not `.` or `?.`
  * it is not the head of a function, method, or class definition
  * it appears NOWHERE in the file as an import, declaration, destructuring
    target, parameter, catch binding, or method name
  * it is not a standard global

Run it on its own to see what it thinks, or through `verify_js.py` with the
other two:

    python tools/scope_check.py            report free identifiers
    python tools/scope_check.py --self-test  prove it catches the v3.26 bug
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "live", "src")

JS_GLOBALS = set("""
Array ArrayBuffer Atomics BigInt BigInt64Array BigUint64Array Boolean DataView
Date Error EvalError Float32Array Float64Array Function Infinity Int8Array
Int16Array Int32Array Intl JSON Map Math NaN Number Object Promise Proxy
RangeError ReferenceError Reflect RegExp Set String Symbol SyntaxError TypeError
URIError Uint8Array Uint8ClampedArray Uint16Array Uint32Array WeakMap WeakRef
WeakSet decodeURI decodeURIComponent encodeURI encodeURIComponent escape eval
globalThis isFinite isNaN parseFloat parseInt structuredClone unescape undefined
console window document navigator location history localStorage sessionStorage
performance fetch alert confirm prompt
setTimeout clearTimeout setInterval clearInterval queueMicrotask
requestAnimationFrame cancelAnimationFrame requestIdleCallback
Image Audio AudioContext webkitAudioContext OffscreenCanvas ImageData Path2D
Blob File FileReader FormData Headers Request Response URL URLSearchParams
TextEncoder TextDecoder AbortController Event CustomEvent MutationObserver
DecompressionStream CompressionStream ReadableStream WritableStream
TransformStream crypto createImageBitmap
ResizeObserver IntersectionObserver DOMParser XMLHttpRequest WebSocket Worker
HTMLCanvasElement HTMLImageElement CanvasRenderingContext2D
if else for while do switch case break continue return function class const let
var new delete typeof instanceof void in of try catch finally throw yield await
async static get set extends super this arguments import export default from as
""".split())

BLOCK_COMMENT = re.compile(r"/\*.*?\*/", re.S)
LINE_COMMENT = re.compile(r"//[^\n]*")

STR_SINGLE = re.compile(r"'(?:\\.|[^'\\\n])*'")
STR_DOUBLE = re.compile(r'"(?:\\.|[^"\\\n])*"')
STR_TICK = re.compile(r"`(?:\\.|[^`\\])*`", re.S)
HOLE = re.compile(r"\$\{[^{}]*\}")

# A regex literal can hold anything, including a `(` that looks like a call.
# Only the unambiguous cases are blanked: after `=`, `(`, `,`, `:` or `return`.
REGEX_LIT = re.compile(r"(?<=[=(,:])\s*/(?![/*])(?:\\.|\[[^\]]*\]|[^/\\\n])+/[gimsuy]*")

FREE_CALL = re.compile(r"(?<![\w$.?])([A-Za-z_$][\w$]*)\s*\(")

DECL_KEYWORD = re.compile(r"\b(?:const|let|var)\s+([A-Za-z_$][\w$]*)")
# v4.77 — THE SECOND DECLARATOR ONWARD, and STATIC CLASS FIELDS.
#
# `DECL_KEYWORD` reads `const NAME` and stops, so in
#
#     export const HOSTILE = -2, WARY = -1, NEUTRAL = 0, WARM = 1, DEVOTED = 2;
#
# only HOSTILE was ever in scope as far as this file was concerned. Four
# perfectly ordinary constants were invisible, and so was every function
# written as `const a = () => …, b = () => …`. The call check has been able to
# false-alarm on that shape since it was written; nothing had triggered it
# because the tree happened not to call one. Found by dry-running the
# constant-read check before shipping it: seven "unresolved" names, and every
# single one was this bug or the static-field one below. The new check's first
# act was to condemn the old check.
#
# Both patterns OVER-APPROXIMATE, which is the file's rule — a name added
# wrongly can only cause a MISS, never an invented finding.
DECL_MORE = re.compile(r",\s*([A-Za-z_$][\w$]*)\s*=(?!=)")
DECL_STATIC = re.compile(r"\bstatic\s+([A-Za-z_$][\w$]*)\s*=(?!=)")
DECL_FUNC = re.compile(r"\bfunction\s*\*?\s*([A-Za-z_$][\w$]*)")
DECL_CLASS = re.compile(r"\bclass\s+([A-Za-z_$][\w$]*)")
DECL_CATCH = re.compile(r"\bcatch\s*\(\s*([A-Za-z_$][\w$]*)")
DECL_PATTERN = re.compile(r"\b(?:const|let|var)\s*[\{\[]([^=]*?)[\}\]]\s*=", re.S)
IMPORT_BLOCK = re.compile(r"\bimport\s+([^;]*?)\s+from\s", re.S)
# Method heads at the start of a line: `  name(a, b) {`.
METHOD_HEAD = re.compile(
    r"^\s{2,}(?:static\s+|async\s+|\*\s*|get\s+|set\s+)*([A-Za-z_$][\w$]*)\s*\(", re.M)
# The same thing written INLINE inside an object literal:
#   `{ key: mk, preventDefault() {}, ctrlKey: false }`
# — a definition, not a call, and the only false alarm left on a clean tree
# once the scanner was right.
OBJ_METHOD = re.compile(r"[{,]\s*(?:async\s+|\*\s*|get\s+|set\s+)*"
                        r"([A-Za-z_$][\w$]*)\s*\([^()]*\)\s*\{")
# Anything shaped like a parameter list. Over-approximated on purpose.
PARAM_LIST = re.compile(r"\(([^()]*)\)\s*(?:=>|\{)")
ARROW_ONE = re.compile(r"(?:^|[^\w$.])([A-Za-z_$][\w$]*)\s*=>")
IDENT = re.compile(r"[A-Za-z_$][\w$]*")

# A definition head is not a call: `function f(`, `class C {`, `  method(`.
DEF_HEAD = re.compile(
    r"(?:\bfunction\s*\*?\s*[A-Za-z_$][\w$]*\s*\()"
    r"|(?:^\s{2,}(?:static\s+|async\s+|\*\s*|get\s+|set\s+)*[A-Za-z_$][\w$]*\s*\()",
    re.M)


def scrub(text):
    """Blank everything that is PROSE, keeping everything that is CODE.

    Written as a character scanner rather than a pile of regexes, and the first
    draft was the pile — it produced five false alarms on a clean tree, every
    one of them from a construct a regex cannot see:

      * `[/horse|mare(?!-)|colt/, 'horse']` — a regex literal in an array, so
        `mare(` looked like a call;
      * ``  `${a} ${b ? `draw(s) left` : 'Dry.'}` `` — a NESTED template, so the
        inner backtick closed the outer one and its prose leaked out as code;
      * a multi-line comment, which shifted every line number after it.

    Five wrong answers is enough to make somebody stop reading the output, so
    the scanner does the job properly: it tracks template nesting depth, tells
    a regex literal from a division by what preceded it, and REPLACES EVERY
    BLANKED CHARACTER WITH A SPACE so offsets — and therefore reported line
    numbers — stay exactly where they were in the original file.

    `${...}` holes inside a template are kept, because they are real code and a
    great deal of this codebase lives inside log lines.
    """
    n = len(text)
    out = []
    i = 0
    # An explicit MODE STACK, not a brace counter. The counter version drifted:
    # every `{` in ordinary code moved the same number the template prose was
    # comparing against, so one unbalanced brace anywhere flipped prose and
    # code for the whole rest of the file.
    #
    #   ["tmpl"]            — inside a template's prose
    #   ["tmpl", 0]         — inside that template's ${...}, at brace depth 0
    #
    # Prose is whatever sits under a bare "tmpl" on top. An integer on top is a
    # hole, and its value is how deep the braces go inside it.
    stack = []
    prev_sig = ""      # last significant character, for the regex/division call

    def keep(c):
        out.append(c)

    def blank(c):
        out.append("\n" if c == "\n" else " ")

    while i < n:
        c = text[i]
        nxt = text[i + 1] if i + 1 < n else ""

        # ---- comments -------------------------------------------------------
        if c == "/" and nxt == "/":
            while i < n and text[i] != "\n":
                blank(text[i]); i += 1
            continue
        if c == "/" and nxt == "*":
            end = text.find("*/", i + 2)
            end = n if end < 0 else end + 2
            while i < end:
                blank(text[i]); i += 1
            continue

        # ---- template literals, with nesting --------------------------------
        # PROSE MODE IS TESTED FIRST, and that ordering is the whole trick: a
        # backtick met while inside a template's prose CLOSES it. Checking the
        # open-a-template branch first read every closing backtick as another
        # opening one, so the stack only ever grew and the entire rest of the
        # file was treated as prose — which is exactly how a clean tree came
        # back with twenty-six imaginary findings.
        if stack and stack[-1] == "tmpl":
            # Inside a template's PROSE (not inside one of its ${...} holes).
            if c == "\\":
                blank(c); i += 1
                if i < n: blank(text[i]); i += 1
                continue
            if c == "`":
                keep(c); i += 1
                stack.pop()
                prev_sig = "`"
                continue
            if c == "$" and nxt == "{":
                keep(c); keep(nxt); i += 2
                stack.append(0)          # a hole, at brace depth 0
                prev_sig = "{"
                continue
            blank(c); i += 1
            continue
        if c == "`":
            keep(c); i += 1
            stack.append("tmpl")
            prev_sig = "`"
            continue

        # ---- quoted strings -------------------------------------------------
        # BELOW the template branches, and that ordering is load-bearing: an
        # apostrophe is ordinary punctuation inside template prose. Checking
        # this first meant `` `the painter's arms` `` opened a "string" at the
        # apostrophe which then ran straight past the closing backtick, and
        # every line after it in the file was read as prose.
        if c == "'" or c == '"':
            q = c
            keep(c); i += 1
            while i < n:
                if text[i] == "\\":
                    blank(text[i]); i += 1
                    if i < n: blank(text[i]); i += 1
                    continue
                if text[i] == q or text[i] == "\n":
                    break
                blank(text[i]); i += 1
            if i < n and text[i] == q:
                keep(q); i += 1
            prev_sig = q
            continue

        # ---- a regex literal, or a division? --------------------------------
        # `/` starts a literal only where a VALUE cannot already have ended.
        if c == "/" and prev_sig not in (")", "]", "}", "") and not (
                prev_sig.isalnum() or prev_sig in "_$"):
            j = i + 1
            in_class = False
            closed = False
            while j < n:
                d = text[j]
                if d == "\\":
                    j += 2; continue
                if d == "\n":
                    break
                if d == "[":
                    in_class = True
                elif d == "]":
                    in_class = False
                elif d == "/" and not in_class:
                    closed = True
                    break
                j += 1
            if closed:
                j += 1
                while j < n and text[j] in "gimsuyvd":
                    j += 1
                keep("/")
                for k in range(i + 1, j):
                    blank(text[k])
                i = j
                prev_sig = "/"
                continue

        # ---- ordinary code --------------------------------------------------
        # Braces are only counted INSIDE a template hole, because that is the
        # only place the count decides anything: the `}` that closes the hole
        # and hands the scanner back to prose. Outside a hole nobody is asking.
        if stack:
            if c == "{":
                stack[-1] += 1
            elif c == "}":
                if stack[-1] == 0:
                    stack.pop()          # this `}` closed the ${...} hole
                    keep(c)
                    prev_sig = c
                    i += 1
                    continue
                stack[-1] -= 1
        keep(c)
        if not c.isspace():
            prev_sig = c
        i += 1

    return "".join(out)


def declared_names(text):
    """Every name that could plausibly be in scope. Over-approximates."""
    names = set()
    for m in IMPORT_BLOCK.finditer(text):
        spec = m.group(1).replace("*", " ")
        # `a as b` binds b; plain `a` binds a. Taking both is the safe side.
        names.update(IDENT.findall(spec))
    for rx in (DECL_KEYWORD, DECL_MORE, DECL_STATIC, DECL_FUNC, DECL_CLASS,
               DECL_CATCH, ARROW_ONE, METHOD_HEAD, OBJ_METHOD):
        names.update(rx.findall(text))
    for m in DECL_PATTERN.finditer(text):
        names.update(IDENT.findall(m.group(1)))
    for m in PARAM_LIST.finditer(text):
        names.update(IDENT.findall(m.group(1)))
    names.discard("as")
    names.discard("from")
    return names


def free_identifiers(source):
    """Names called in `source` that nothing in `source` provides.

    Returns a sorted list of (name, line). Takes the TEXT rather than a path so
    the self-test can hand it a deliberately broken copy.
    """
    text = scrub(source)
    known = declared_names(text) | JS_GLOBALS
    # Where every definition head sits, so a `name(` at that spot is skipped.
    heads = set()
    for m in DEF_HEAD.finditer(text):
        heads.add(m.end())
    out = []
    seen = set()
    for m in FREE_CALL.finditer(text):
        name = m.group(1)
        if name in known or name in seen or m.end() in heads:
            continue
        seen.add(name)
        line = text[:m.start()].count("\n") + 1
        out.append((name, line))
    return sorted(out, key=lambda t: t[1])


CONST_READ = re.compile(r"(?<![\w$.?])([A-Z][A-Z0-9_]*)(?![\w$])")


def free_constants(source):
    """
    SCREAMING_SNAKE names READ anywhere — not only in call position.

    v4.77, and it closes the blind spot recorded at v4.50. `TRADITIONS_BY_SCHOOL`
    was used and never imported, and all three existing checks passed it clean:
    the module parses (an undefined identifier is legal JavaScript),
    `check_methods` only looks at `this.x()`, and `free_identifiers` only looks
    at `name(`. The use was a MEMBER ACCESS — `TRADITIONS_BY_SCHOOL[o.school]`
    — so it sat in the one position nothing was watching. The harness caught it
    on the first run of a new fixture, which is the system working; but a check
    that looks in one position is looking in one position.

    THE FULL FIX IS A SCOPE ANALYSER and was deferred twice for good reason:
    every local binding, parameter, destructure, catch clause and loop variable
    would have to be tracked, and half a scope analyser produces false alarms,
    which this file's docstring calls worse than no check at all.

    THIS IS THE NARROW ONE, and it is narrow on purpose. Constants are the case
    that actually bites; they are trivially distinguishable by shape; and a
    local is almost never SCREAMING_SNAKE. A name is reported only when it is
    read outside member position, resolves to no import or declaration, and is
    not immediately followed by `:` — which would make it a property key or a
    label rather than a read.

    On a clean tree this reports NOTHING, and getting there found a real defect
    in the scanner it was built on: `DECL_KEYWORD` stopped at the first
    declarator, so four of the five constants in
    `const HOSTILE = -2, WARY = -1, …` had never been in scope. See DECL_MORE.
    """
    text = scrub(source)
    # V1150_REEXPORT — `export { A, B } from '...'` binds and reads nothing here: blank it, as imports are
    text = EXPORT_FROM.sub(lambda m: re.sub(r'[^\n]', ' ', m.group(0)), text)
    known = declared_names(text) | JS_GLOBALS
    out = []
    seen = set()
    for m in CONST_READ.finditer(text):
        name = m.group(1)
        if len(name) < 2 or name in known or name in seen:
            continue
        if text[m.end():m.end() + 1] == ":":     # a property key, or a label
            continue
        seen.add(name)
        out.append((name, text[:m.start()].count("\n") + 1))
    return sorted(out, key=lambda t: t[1])


EXPORT_FROM = re.compile(r"\bexport\s*\{[^}]*\}\s*from\s*['\"][^'\"]+['\"]\s*;?", re.S)   # V1150_REEXPORT
IMPORT_STMT = re.compile(r"\bimport\s+[^;]*?\s+from\s+['\"][^'\"]+['\"]\s*;?", re.S)


def unused_imports(source):
    """
    Names pulled in from another module and then never mentioned.

    The other half of the v4.50 deferral's cheap fix, and the mirror of the
    check above: `free_constants` finds a name USED and not imported, this
    finds one IMPORTED and not used. Both are import-list rot; they just point
    opposite ways.

    It is not a style complaint. A stale import is a load-bearing signal that a
    graft was reverted, renamed, or half-finished — the same family as *a
    promise the source made and the artefact did not keep* — and it is the only
    mechanical trace such a change leaves behind.
    """
    text = scrub(source)
    spans = [(m.start(), m.end()) for m in IMPORT_STMT.finditer(text)]
    body = list(text)
    for a, b in spans:
        for k in range(a, b):
            if body[k] != "\n":
                body[k] = " "
    body = "".join(body)

    out = []
    for m in IMPORT_BLOCK.finditer(text):
        spec = m.group(1)
        # `a as b` binds b, not a. Take the RIGHT-hand name only, or the plain
        # one — the opposite of `declared_names`, which takes both because
        # there over-approximating is the safe side and here it is not.
        bound = []
        for part in re.split(r"[,{}]", spec.replace("*", " ")):
            part = part.strip()
            if not part:
                continue
            words = IDENT.findall(part)
            if not words:
                continue
            if len(words) >= 3 and words[-2] == "as":
                bound.append(words[-1])
            else:
                bound.append(words[0])
        line = text[:m.start()].count("\n") + 1
        for name in bound:
            if name in ("as", "from", "type"):
                continue
            if not re.search(r"(?<![\w$])" + re.escape(name) + r"(?![\w$])", body):
                out.append((name, line))
    return sorted(out, key=lambda t: t[1])


def check_scope(path):
    with open(path, "r", encoding="utf-8") as fh:
        return free_identifiers(fh.read())


def run(verbose=True):
    files = sorted(f for f in os.listdir(SRC) if f.endswith(".js"))
    found = []
    for f in files:
        for name, line in check_scope(os.path.join(SRC, f)):
            found.append((f, name, line))
    if verbose:
        for f, name, line in found:
            print("  NOT IN SCOPE: %s:%d calls %s() which is neither declared "
                  "nor imported" % (f, line, name))
        if not found:
            print("  every called name resolves to an import or a declaration")
    return found


def self_test():
    """Break something on purpose and confirm the check complains.

    The case is the real one: a name used but left out of the import list.
    """
    good = """
import { alpha, beta } from './x.js';

export function useThem(n) {
  return alpha(n) + beta(n);
}
"""
    bad = good.replace("import { alpha, beta }", "import { alpha }")
    ok = True
    if free_identifiers(good):
        print("  FAIL  clean source was flagged: %s" % free_identifiers(good))
        ok = False
    else:
        print("  ok    clean source is quiet")
    names = [n for n, _l in free_identifiers(bad)]
    if "beta" not in names:
        print("  FAIL  a dropped import was NOT caught — the check is blind")
        ok = False
    else:
        print("  ok    a dropped import is caught")

    # THE REAL CASE, on the real file. A toy fixture proves the regexes work;
    # only this proves the check would have caught what actually shipped.
    real = os.path.join(SRC, "game.js")
    if not os.path.exists(real):
        print("  SKIP  game.js not present")
        return ok
    with open(real, "r", encoding="utf-8") as fh:
        src = fh.read()
    if "companionRank" not in src:
        print("  SKIP  companionRank no longer referenced in game.js")
        return ok
    if free_identifiers(src):
        print("  FAIL  game.js as it stands is NOT clean: %s"
              % free_identifiers(src)[:4])
        ok = False
    else:
        print("  ok    game.js as it stands is clean")
    # Put v3.26 back, in memory only, by dropping the one word from the import.
    broke = src.replace("         companionRank, rankName,", "         rankName,", 1)
    if broke == src:
        print("  SKIP  could not re-create the v3.26 import list")
        return ok
    if "companionRank" not in [n for n, _l in free_identifiers(broke)]:
        print("  FAIL  the v3.26 stairs bug would still slip through")
        ok = False
    else:
        print("  ok    the v3.26 stairs bug is caught at the import list")
    return ok


if __name__ == "__main__":
    if "--self-test" in sys.argv:
        print("self-test: dropping an import on purpose")
        sys.exit(0 if self_test() else 1)
    sys.exit(1 if run() else 0)
