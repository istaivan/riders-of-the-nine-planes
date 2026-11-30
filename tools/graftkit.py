# GRAFTKIT — exact-match, idempotent, ALL-OR-NOTHING grafts (v9.44, Claude).
#
# Usage, inside an `_out/graft_<topic>_v<ver>.py`:
#
#   import sys, pathlib; sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'tools'))
#   from graftkit import Graft
#   g = Graft(__file__)
#   g.file("live/src/game.js", "MY MARKER", [(old, new), (old, new)])
#   g.file("live/src/screens.js", "OTHER MARKER", [(old, new)])
#   g.run()          # `python _out/graft_x.py --check` counts only, writes nothing
#
# Why it exists: the v9.44 error+F10 graft first failed on ONE anchor and
# stopped; the anchor was fixed and the run re-queued behind a 33-minute
# approval - but six more anchors in the same script did not exist in the
# tree either, and each would have cost another round. Graftkit checks EVERY
# anchor in EVERY file first and reports them all at once; only when all are
# exactly 1 does it write, so a failed graft never leaves half the files
# patched. Already-grafted files (marker present) are skipped.
import pathlib, sys


class Graft:
    def __init__(self, script_path):
        self.root = pathlib.Path(script_path).resolve().parent.parent
        self.jobs = []

    def file(self, rel, marker, pairs):
        self.jobs.append((rel, marker, pairs))

    def run(self, check=None):
        check = ('--check' in sys.argv) if check is None else check
        staged, bad = [], 0
        for rel, marker, pairs in self.jobs:
            p = self.root / rel
            if not p.exists():
                print(f"MISSING  {rel}")
                bad += 1
                continue
            text = p.read_text(encoding="utf-8")
            if marker in text:
                print(f"SKIP     {rel} (marker present: {marker!r})")
                continue
            new_text = text
            for i, (old, new) in enumerate(pairs):
                # counted in the text AS PATCHED SO FAR: pairs apply in order,
                # and an earlier pair may add or consume a later one's anchor
                n = new_text.count(old)
                tag = "ok      " if n == 1 else "ANCHOR  "
                first = old.strip().splitlines()[0][:72] if old.strip() else "(empty)"
                print(f"{tag} {rel} #{i}: count {n} :: {first!r}")
                if n != 1:
                    bad += 1
                else:
                    new_text = new_text.replace(old, new)
            if marker not in new_text:
                print(f"MARKER   {rel}: {marker!r} would not be written")
                bad += 1
            staged.append((p, rel, new_text))
        if bad:
            print(f"GRAFT REFUSED: {bad} problem(s); nothing was written")
            sys.exit(1)
        if check:
            print(f"CHECK OK: {len(staged)} file(s) would be patched; nothing written (--check)")
            return
        originals = {}
        for p, rel, new_text in staged:
            originals[p] = p.read_text(encoding="utf-8")
            p.write_text(new_text, encoding="utf-8", newline="\n")
            print(f"PATCHED  {rel}")
        # v9.62 - IMPORT, don't just --check. `node --check` passed a game.js
        # whose call had been swallowed by a `//` comment; only importing the
        # module as ESM threw. Every patched module under live/src is imported;
        # if one will not load, every file this graft wrote is restored.
        bad_import = self._import_check([p for p, _, _ in staged])
        if bad_import:
            for p, text in originals.items():
                p.write_text(text, encoding="utf-8", newline="\n")
            print(f"GRAFT ROLLED BACK: {bad_import}")
            sys.exit(1)
        print(f"GRAFT DONE: {len(staged)} file(s)")

    def _import_check(self, paths):
        import subprocess
        # v10.90 - live/main.js is the BROWSER ENTRY: it builds the page on load
        # (document.body.appendChild at line 24), so it can never import under
        # node. A graft to it is proved in Electron (tools/plate_shots.mjs).
        # main.js builds the page on load. rider-wasm.js is a classic script
        # (window/document, no export) and cannot be imported under node either.
        mods = [p for p in paths if p.suffix in ('.js', '.mjs') and 'live' in p.parts
                and not (p.name == 'main.js' and p.parent.name == 'live')
                and p.name != 'rider-wasm.js']
        if not mods:
            return None
        hooks = self.root / 'tools' / 'register_hooks.mjs'
        dom = self.root / 'tools' / 'domstub.mjs'   # game.js needs Audio/canvas, as every harness provides
        for p in mods:
            url = p.resolve().as_uri()
            args = ['node']
            if hooks.exists():
                args += ['--import', hooks.resolve().as_uri()]
            pre = (f"import({dom.resolve().as_uri()!r}).then((d)=>{{if(d.installDom)d.installDom()}}).then(()=>" if dom.exists() else "Promise.resolve().then(()=>")
            args += ['-e', pre + f"import({url!r})).then(()=>process.exit(0),(e)=>{{console.error(String(e&&e.stack||e).split('\\n').slice(0,3).join(' | '));process.exit(1)}})"]
            r = subprocess.run(args, cwd=str(self.root), capture_output=True, text=True, encoding='utf-8', errors='replace')
            if r.returncode != 0:
                err = [l for l in (r.stderr or '').splitlines() if 'Warning' not in l and 'Reparsing' not in l and 'trace-warnings' not in l]
                return f"{p.name} will not import: {' '.join(err)[:400]}"
            print(f"IMPORTS  {p.name}")
        return None
