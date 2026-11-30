#!/usr/bin/env python3
"""Tree half of CONFORMING_TO_VALVE_PLAYBOOK. Partner-site half is human."""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def ok(cond: bool, msg: str, problems: list[str]) -> None:
    if not cond:
        problems.append(msg)


def main() -> int:
    problems: list[str] = []
    # V1188_CONSUMMATE — steam_appid.txt must not ride in the depot (Valve warning)
    try:
        _vdf = (ROOT / 'steam' / 'depot_build.vdf').read_text(encoding='utf-8')
        if 'steam_appid.txt' not in _vdf: problems.append('depot_build.vdf does not exclude steam_appid.txt')
    except Exception: pass
    desk = ROOT / "desktop"
    ok((desk / "main.js").is_file(), "missing desktop/main.js", problems)
    ok((desk / "preload.js").is_file(), "missing desktop/preload.js", problems)
    pkg = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
    ok(pkg.get("build", {}).get("productName") == "Riders of the Nine Planes",
       "productName must be Riders of the Nine Planes", problems)
    ok("asInvoker" in json.dumps(pkg), "win.requestedExecutionLevel asInvoker missing", problems)
    ok("dist:steam" in pkg.get("scripts", {}), "npm run dist:steam missing", problems)
    live = (ROOT / "desktop" / "main.js").read_text(encoding="utf-8")
    ok("rnp://" in live or "SCHEME = 'rnp'" in live, "custom scheme rnp missing", problems)
    ok("480" not in live, "desktop/main.js must not mention SpaceWar 480", problems)
    ok("Hidden Warmth" not in live, "desktop wrap leaked another title", problems)
    screens = (ROOT / "live" / "src" / "screens.js").read_text(encoding="utf-8")
    # V1184_VALVE_CHECK — this line demanded VERSION 7.50 and so had failed on every
    # version since. The version is package.json's; the house name keeps two minor digits.
    maj, minor = pkg["version"].split(".")[:2]
    house = "%s.%02d" % (maj, int(minor))
    ok(("VERSION = '%s'" % house) in screens, "screens VERSION is not %s (package.json %s)" % (house, pkg["version"]), problems)
    # the depot: the AppID in one place, never 480, and the launch name Steam was given
    appid = (ROOT / "steam" / "APPID").read_text(encoding="utf-8").strip()
    ok(appid.isdigit() and appid != "480" and appid != "0", "steam/APPID is not a real AppID", problems)
    app_vdf = (ROOT / "steam" / "app_build.vdf").read_text(encoding="utf-8")
    depot_vdf = (ROOT / "steam" / "depot_build.vdf").read_text(encoding="utf-8")
    ok('"appid" "%s"' % appid in app_vdf, "app_build.vdf appid is not steam/APPID", problems)
    ok("v%s " % house in app_vdf, "app_build.vdf desc does not name v%s" % house, problems)
    ok("win-unpacked" in app_vdf and "win-unpacked" in depot_vdf, "the depot is not win-unpacked", problems)
    ok('"setlive" ""' in app_vdf, "app_build.vdf sets a branch live; Douglas sets the default in App Admin", problems)
    extra = json.dumps(pkg.get("build", {}).get("extraFiles", []))
    ok("steam_api64.dll" in extra, "steam_api64.dll is not beside the exe", problems)
    ok("steam/input" in extra, "steam/input is not carried into the depot", problems)
    ok(pkg.get("dependencies", {}).get("steamworks.js"), "steamworks.js is not a dependency", problems)
    ok("toggleDevTools" not in live or "!app.isPackaged" in live, "DevTools can open in a packaged build", problems)
    ok("requestSingleInstanceLock" in live, "no single-instance lock", problems)
    # the honours: the code, the definitions, the localization and both icons agree, id for id
    import re
    ach_src = (ROOT / "live" / "src" / "steamach.js").read_text(encoding="utf-8")
    code_ids = re.findall(r"\{ id: '([A-Z0-9_]+)'", ach_src)
    adir = ROOT / "steam" / "achievements"
    def col0(name):
        rows = (adir / name).read_text(encoding="utf-8-sig").strip().splitlines()[1:]
        return [r.split(",")[0] for r in rows if r.strip()]
    defs = col0("%s-achievements-definitions.csv" % appid)
    locs = set(col0("%s-achievements-localization.csv" % appid))
    ok(len(code_ids) == len(set(code_ids)), "an honour id is declared twice in steamach.js", problems)
    ok(set(code_ids) == set(defs), "honours differ between steamach.js and the definitions csv: %s" % sorted(set(code_ids) ^ set(defs))[:6], problems)
    ok(set(defs) == locs, "honours differ between the definitions and localization csv", problems)
    for i in defs:
        ok((adir / (i + "_ACHIEVED.png")).is_file() and (adir / (i + "_UNACHIEVED.png")).is_file(), "honour %s lacks an icon" % i, problems)
        ok(len(re.findall("'%s'" % i, ach_src)) >= 2, "honour %s is declared and never fired" % i, problems)
    ok((ROOT / "steam" / "UPLOAD_ROADMAP.md").is_file(), "missing steam/UPLOAD_ROADMAP.md", problems)
    ok((ROOT / "steam" / "STORE_COPY.md").is_file(), "missing STORE_COPY.md", problems)
    ok((ROOT / "steam" / "CONTENT_SURVEY.md").is_file(), "missing CONTENT_SURVEY.md", problems)
    ok((ROOT / "steam" / "input" / "actions.vdf").is_file(), "missing actions.vdf", problems)
    ok((ROOT / "steam" / "soundtrack" / "album.json").is_file(), "missing soundtrack album.json", problems)
    album = json.loads((ROOT / "steam" / "soundtrack" / "album.json").read_text(encoding="utf-8"))
    ok(album.get("parent_game") == "Riders of the Nine Planes", "soundtrack parent_game wrong", problems)
    ok("Hidden Warmth" not in album.get("album", ""), "soundtrack album leaked another title", problems)
    ach = (ROOT / "live" / "src" / "steamach.js").read_text(encoding="utf-8")
    ok("FIRST_CHARGE" in ach, "steamach missing FIRST_CHARGE", problems)
    saves = (ROOT / "live" / "src" / "savesystem.js").read_text(encoding="utf-8")
    ok("MAX_SLOTS = 8" in saves, "MAX_SLOTS is not 8", problems)
    # V1194_VALVE_CHECK — documentation and deck font floor assertions
    ach_md = (ROOT / "steam" / "ACHIEVEMENTS.md").read_text(encoding="utf-8")
    ok("Fifty-six" in ach_md or "56" in ach_md, "ACHIEVEMENTS.md still claims 24 honours", problems)
    for i in defs:
        ok(("| " + i + " |") in ach_md, f"ACHIEVEMENTS.md missing honour {i}", problems)
    roadmap = (ROOT / "steam" / "UPLOAD_ROADMAP.md").read_text(encoding="utf-8")
    ok("riders-of-the-nine-planes/saves" in roadmap, "UPLOAD_ROADMAP.md missing correct cloud save path", problems)
    ok("Riders of the Nine Planes/saves" not in roadmap, "UPLOAD_ROADMAP.md contains old incorrect cloud path", problems)
    store_copy = (ROOT / "steam" / "STORE_COPY.md").read_text(encoding="utf-8")
    ok("twenty-four saddles" not in store_copy, "STORE_COPY.md still says twenty-four saddles", problems)
    ok("forty-eight for a long entry" not in store_copy, "STORE_COPY.md still says forty-eight for a long entry", problems)
    game_js = (ROOT / "live" / "src" / "game.js").read_text(encoding="utf-8")
    sub9 = re.findall(r"ctx\.font\s*=\s*['\"][^'\"]*\b([1-8])px\b", game_js)
    ok(len(sub9) == 0, f"live/src/game.js contains {len(sub9)} font declarations under 9px: {sub9}", problems)
    # V1251_OFFLINE_LOCKDOWN — zero external CDN, remote font, or unguarded network paths
    py_loader = (ROOT / "live" / "polyitch" / "pkg-python" / "pyodide_loader.js").read_text(encoding="utf-8")
    ok("cdn.jsdelivr.net" not in py_loader and "https://" not in py_loader and "http://" not in py_loader,
       "live/polyitch/pkg-python/pyodide_loader.js must not reference external CDN/HTTP URLs", problems)
    ok("V1251_LOCAL_PYTHON_RUNTIME" in py_loader, "pyodide_loader.js missing local offline runtime marker", problems)
    idx_html = (ROOT / "live" / "index.html").read_text(encoding="utf-8")
    ok("Content-Security-Policy" in idx_html and "connect-src 'self'" in idx_html,
       "live/index.html missing strict offline Content-Security-Policy", problems)
    ok(not re.search(r"fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg\.com|cdnjs\.cloudflare|esm\.sh", idx_html, re.I),
       "live/index.html references an external CDN or remote font host", problems)
    ok("disable-background-networking" in live, "desktop/main.js missing disable-background-networking switch", problems)
    ok("onBeforeRequest" in live and "cancel: true" in live, "desktop/main.js missing session webRequest outbound firewall", problems)
    ok("Content-Security-Policy" in live, "desktop/main.js missing CSP response header", problems)
    pkg_files = pkg.get("build", {}).get("files", [])
    for excl in ("!live/export-metadata.json", "!live/JAM_COMPLIANCE.md", "!live/AGENTS.md", "!live/tools/**"):
        ok(excl in pkg_files, f"package.json build.files missing app.asar exclusion {excl}", problems)
    if problems:
        print("valve_check FAIL")
        for p in problems:
            print(" -", p)
        return 1
    print("valve_check OK — tree half. Partner-site half is human (UPLOAD_ROADMAP.md).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
