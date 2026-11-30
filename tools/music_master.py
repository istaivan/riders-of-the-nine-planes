#!/usr/bin/env python3
"""THE MASTER MUSIC FILE — every DPS track, every service URL, one table.

v7.98 (2026-09-19). Douglas: "get every DPS music track's URLs and entire
applicable related metadata for Music Databases that I have ever compiled
… compile them into a single massive text file with consistent columns …
then populate the music database with any appropriate missing URLs for each
streaming service (most important) and the release numbers and albums."

SOURCES, in the order they are trusted (later sources never overwrite an
earlier verified value; they fill blanks):

  LOCAL   D:\\SoundCloud tracks\\320 for COBY (recursive) — the catalogue:
          NNNN[S]_Doug Stoothoff_<title>.mp3, with ID3 TALB (album), TYER,
          TRCK. And Desktop\\OST-JAM (same filespec). This is the spine:
          catalogue serial ↔ title ↔ album.
  LOCAL   D:\\SoundCloud tracks\\Enlarged for Bandcamp — `NN - <hint>.jpg`,
          the RELEASE NUMBER leading the art filename.
  TEXT    Desktop\\MysticAdventure Texts — every *.txt: the MUSIC SCHEME
          blocks (song title / spotify / soundcloud / tidal / amazon / apple /
          release number / album), the Instagram post texts
          ("NNN : Title  released Month D, YYYY" + labelled links), the
          bgmNN: title / bgmNN: url lists, and a generic nearest-title
          harvest for anything else.
  TEXT    D:\\DPS Phaser Projects\\*\\MusicManager.js (and siblings) — the
          databases already shipped in the games.
  NET     hearthis.at API (api-v2.hearthis.at/doug-stoothoff) — 498 tracks:
          release number, title, date, and each track's description with the
          Tidal id and the Amazon ASIN intact (hearthis truncates the middle
          of long URLs; a Spotify id is recovered when head+tail = 22 chars).
  NET     SoundCloud by the front door: the official API with YOUR OAuth
          token (SOUNDCLOUD_OAUTH_TOKEN) if set, else oEmbed per held URL.
          No borrowed client id, no private endpoints (Instagram, MuseScore
          are not asked) — the job is Douglas's own metadata, and every
          route here is public or his own credential.
  NET     iTunes Lookup — the artist's albums and every song on them: Apple
          URL, album, release date, ISRC, track number. Also lookup by ISRC.
  NET     feature.fm — Douglas's own public smart-link pages: each button's
          `cd=` payload names the destination on every service at once.
  NET     oEmbed (Spotify / SoundCloud / TIDAL) — a title for an orphan id.

MERGE: rows are keyed by a normalised title; ISRC joins SoundCloud to
Apple where the title drifted. A catalogue serial that names the same
title binds the row to the local file.

OUTPUT: DPS_MUSIC_MASTER.txt (tab-separated, one header, consistent
columns) written to the project root, D:\\DPS Phaser Projects\\ and
_out/; a JSON twin beside it; `_out/music_master_report.txt` with the
counts and what could not be resolved. `sc_genre` and `sc_tags` are the
last two columns. They are carried forward from the prior master. This
harvest does not invent them.

    python -X utf8 tools/music_master.py               # build + write
    python -X utf8 tools/music_master.py --offline     # no network
    python -X utf8 tools/music_master.py --apply       # also fill live/MusicManager.js
    python -X utf8 tools/music_master.py --limit-net 200

Network is cached in _out/music_net_cache.json so re-runs are cheap and
polite. Nothing here invents a URL: every link either came from a file
Douglas wrote or from the service's own catalogue answering for the id.
"""
from __future__ import annotations

import argparse
import glob
import json
import os
import re
import struct
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "_out"
OUT.mkdir(exist_ok=True)
CACHE_PATH = OUT / "music_net_cache.json"

COBY = Path(r"D:\SoundCloud tracks\320 for COBY")
OSTJAM = Path(r"C:\Users\exede\OneDrive\Desktop\OST-JAM")
BANDCAMP_ART = Path(r"D:\SoundCloud tracks\Enlarged for Bandcamp")
TEXTS = Path(r"C:\Users\exede\OneDrive\Desktop\MysticAdventure Texts")
GAMES = Path(r"D:\DPS Phaser Projects")

HEARTHIS_USER = "doug-stoothoff"
APPLE_ARTIST_ID = 1687430940

SERVICES = ["spotify", "soundcloud", "tidal", "amazon", "apple", "youtube", "bandcamp", "featurefm", "hearthis", "musescore"]
COLUMNS = ["release_no", "catalogue", "suffix", "title", "album", "release_date", "isrc",
           "spotify", "soundcloud", "tidal", "amazon", "apple", "youtube", "bandcamp", "featurefm", "hearthis", "musescore",
           "sources", "sc_genre", "sc_tags"]

UA = "Mozilla/5.0 (DPS music-master; +https://exedexes1.itch.io)"

# Release numbers GIVEN by Douglas in conversation — the strongest lookup there
# is. Title (any spelling the row carries) -> DPS release number.
GIVEN_RELEASES = {
    "she's got a great face for philosophy": 305,   # CCCV, 2026-09-19
    "kick rocks": 304,                              # CCCIV, 2026-09-19
}

# ---------------------------------------------------------------------------
# small helpers
# ---------------------------------------------------------------------------
def norm(title: str) -> str:
    """The merge key: casefolded, accents stripped, punctuation squeezed."""
    t = unicodedata.normalize("NFKD", str(title or ""))
    t = "".join(c for c in t if not unicodedata.combining(c))
    t = t.casefold()
    t = t.replace("&", " and ")
    t = re.sub(r"[’'`]", "", t)
    t = re.sub(r"[^a-z0-9]+", " ", t)
    return re.sub(r"\s+", " ", t).strip()


GIVEN_RELEASES = {norm(k): v for k, v in GIVEN_RELEASES.items()}


def service_of(url: str) -> str | None:
    u = url.lower()
    if "open.spotify.com/track" in u: return "spotify"
    if "soundcloud.com/" in u and "/sets/" not in u and not u.rstrip("/").endswith("doug-stoothoff") and "/tracks" not in u: return "soundcloud"
    if "tidal.com/" in u and "/track/" in u: return "tidal"
    if ("amazon.com/dp/" in u) or ("music.amazon.com/albums" in u and "trackasin" in u) or ("music.amazon.com/tracks" in u): return "amazon"
    if "music.apple.com/" in u and "?i=" in u: return "apple"
    if "youtube.com/watch" in u or "youtu.be/" in u: return "youtube"
    if "bandcamp.com/track/" in u: return "bandcamp"
    if "ffm.to/" in u: return "featurefm"
    if "hearthis.at/" in u and "/doug-stoothoff/" in u: return "hearthis"
    if "musescore.com/" in u and ("/scores/" in u or "/user/" in u): return "musescore"
    return None


def canon(url: str, service: str) -> str:
    """One spelling per service, so two sources agree on the same link."""
    u = url.strip().rstrip(".,;)")
    if service == "spotify":
        m = re.search(r"open\.spotify\.com/track/([A-Za-z0-9]{22})", u)
        return f"https://open.spotify.com/track/{m.group(1)}" if m else u
    if service == "tidal":
        m = re.search(r"tidal\.com/(?:browse/)?track/(\d+)", u)
        return f"http://www.tidal.com/track/{m.group(1)}" if m else u
    if service == "amazon":
        m = re.search(r"amazon\.com/dp/([A-Z0-9]{10})", u)
        if m: return f"https://www.amazon.com/dp/{m.group(1)}?linkCode=osi&th=1&psc=1"
        return u
    if service == "apple":
        m = re.search(r"music\.apple\.com/us/album/([^?\s]+)\?i=(\d+)", u)
        return f"https://geo.music.apple.com/us/album/{m.group(1)}?i={m.group(2)}&app=music&ls=1" if m else u
    if service == "soundcloud":
        m = re.search(r"soundcloud\.com/doug-stoothoff/([A-Za-z0-9\-_]+)", u)
        return f"https://soundcloud.com/doug-stoothoff/{m.group(1)}" if m else u
    return u


URL_RX = re.compile(r"https?://[^\s\"'<>)\]]+")


class Row:
    __slots__ = ("key", "title", "titles", "catalogue", "suffix", "album", "release_no", "release_date", "isrc", "urls", "sources", "sc_genre", "sc_tags")

    def __init__(self, title):
        self.key = norm(title)
        self.title = title
        self.titles = {title}
        self.catalogue = None
        self.suffix = ""
        self.album = ""
        self.release_no = None
        self.release_date = ""
        self.isrc = ""
        self.urls = {}
        self.sources = set()
        self.sc_genre = ""
        self.sc_tags = ""

    def take(self, field, value, source):
        if value in (None, "", "—"):
            return
        cur = getattr(self, field)
        if cur in (None, "", "—"):
            setattr(self, field, value)
            self.sources.add(source)

    def link(self, service, url, source):
        if not url:
            return
        if service not in self.urls:
            self.urls[service] = canon(url, service)
            self.sources.add(source)


class Master:
    def __init__(self):
        self.rows: dict[str, Row] = {}
        self.by_isrc: dict[str, Row] = {}
        self.by_url: dict[str, Row] = {}
        self.notes: list[str] = []

    def row(self, title, source=None) -> Row | None:
        k = norm(title)
        if not k or len(k) < 2:
            return None
        r = self.rows.get(k)
        if not r:
            r = Row(str(title).strip())
            self.rows[k] = r
        else:
            r.titles.add(str(title).strip())
        if source:
            r.sources.add(source)
        return r

    def bind_url(self, r: Row, service, url, source):
        r.link(service, url, source)
        self.by_url[r.urls[service]] = r

    def merge(self, a: Row, b: Row):
        """Fold b into a (same track under two title spellings)."""
        if a is b:
            return a
        for f in ("catalogue", "suffix", "album", "release_no", "release_date", "isrc", "sc_genre", "sc_tags"):
            a.take(f, getattr(b, f), "merge")
        for s, u in b.urls.items():
            if s not in a.urls:
                a.urls[s] = u
            self.by_url[u] = a
        a.titles |= b.titles
        a.sources |= b.sources
        if b.key in self.rows and self.rows[b.key] is b:
            self.rows[b.key] = a
        return a


# ---------------------------------------------------------------------------
# LOCAL — the catalogue
# ---------------------------------------------------------------------------
def id3(path: Path) -> dict:
    out = {}
    try:
        with open(path, "rb") as fh:
            d = fh.read(262144)
    except OSError:
        return out
    if d[:3] != b"ID3":
        return out
    ver = d[3]
    size = ((d[6] & 0x7F) << 21) | ((d[7] & 0x7F) << 14) | ((d[8] & 0x7F) << 7) | (d[9] & 0x7F)
    i = 10
    while i + 10 <= min(len(d), size + 10):
        fid = d[i:i + 4]
        if not fid.strip(b"\0"):
            break
        if ver == 4:
            ln = ((d[i + 4] & 0x7F) << 21) | ((d[i + 5] & 0x7F) << 14) | ((d[i + 6] & 0x7F) << 7) | (d[i + 7] & 0x7F)
        else:
            ln = struct.unpack(">I", d[i + 4:i + 8])[0]
        body = d[i + 10:i + 10 + ln]
        if fid in (b"TIT2", b"TALB", b"TYER", b"TDRC", b"TRCK", b"TSRC") and body:
            enc = body[0]
            txt = body[1:]
            try:
                t = txt.decode("utf-16" if enc in (1, 2) else ("utf-8" if enc == 3 else "latin-1")).strip("\0").strip()
            except Exception:
                t = ""
            out[fid.decode()] = t
        i += 10 + ln
    return out


CAT_RX = re.compile(r"^(\d{4})([A-Ca-c]?)_Doug Stoothoff_(.+)\.mp3$", re.I)


def harvest_prior_master(M: Master, report):
    """Everything an earlier run already established is a source for this
    one — the master is additive across sittings, so a route that is no
    longer walked (or a site that is down today) never loses what it gave."""
    n = 0
    for path in (ROOT / "DPS_MUSIC_MASTER.txt", GAMES / "DPS_MUSIC_MASTER.txt"):
        if not path.is_file():
            continue
        try:
            lines = path.read_text(encoding="utf-8").splitlines()
        except OSError:
            continue
        if not lines or not lines[0].startswith("release_no\t"):
            continue
        cols = lines[0].split("\t")
        for ln in lines[1:]:
            cells = ln.split("\t")
            if len(cells) < len(cols):
                continue
            rec = dict(zip(cols, cells))
            r = M.row(rec.get("title", ""), "prior-master")
            if not r:
                continue
            n += 1
            if rec.get("catalogue", "").isdigit():
                r.take("catalogue", int(rec["catalogue"]), "prior-master")
            if rec.get("suffix"):
                r.take("suffix", rec["suffix"], "prior-master")
            r.take("album", rec.get("album", ""), "prior-master")
            r.take("release_date", rec.get("release_date", ""), "prior-master")
            if rec.get("isrc"):
                r.take("isrc", rec["isrc"], "prior-master")
                M.by_isrc[rec["isrc"]] = r
            if rec.get("release_no", "").isdigit() and "interpolated" not in rec.get("sources", ""):
                r.take("release_no", int(rec["release_no"]), "prior-master")
            for sv in SERVICES:
                if rec.get(sv):
                    M.bind_url(r, sv, rec[sv], "prior-master")
            r.take("sc_genre", rec.get("sc_genre", ""), "prior-master")
            r.take("sc_tags", rec.get("sc_tags", ""), "prior-master")
        break
    report.append(f"prior master: {n} rows carried forward")


def harvest_catalogue(M: Master, report):
    n = 0
    for base in (COBY, OSTJAM):
        if not base.is_dir():
            report.append(f"catalogue folder missing: {base}")
            continue
        for p in base.rglob("*.mp3"):
            m = CAT_RX.match(p.name)
            if not m:
                continue
            serial, suffix, title = int(m.group(1)), m.group(2).upper(), m.group(3).strip()
            tags = id3(p)
            t_title = (tags.get("TIT2") or "").strip()
            row = M.row(title, "catalogue")
            if not row:
                continue
            if t_title and norm(t_title) != row.key:
                other = M.row(t_title, "id3")
                if other:
                    row = M.merge(row, other)
            row.take("catalogue", serial, "catalogue")
            if suffix:
                row.take("suffix", suffix, "catalogue")
            row.take("album", tags.get("TALB", ""), "id3")
            y = tags.get("TDRC") or tags.get("TYER") or ""
            if y:
                row.take("release_date", y[:10], "id3")
            if tags.get("TSRC"):
                row.take("isrc", tags["TSRC"], "id3")
                M.by_isrc[tags["TSRC"]] = row
            n += 1
    report.append(f"catalogue: {n} Doug Stoothoff files read")


def harvest_bandcamp_art(M: Master, report):
    if not BANDCAMP_ART.is_dir():
        report.append("bandcamp art folder missing")
        return
    hints = []
    for p in BANDCAMP_ART.iterdir():
        m = re.match(r"^(\d{1,4})\s*-\s*(.+?)(?:\s+JPG)?\.(?:jpg|jpeg|png)$", p.name, re.I)
        if m:
            hints.append((int(m.group(1)), m.group(2).strip()))
    matched = 0
    keys = list(M.rows.keys())
    for no, hint in hints:
        hk = norm(hint)
        if not hk:
            continue
        # the hint is a shortened title: the row whose key starts with it, or contains it whole
        cands = [k for k in keys if k.startswith(hk)] or [k for k in keys if (" " + hk + " ") in (" " + k + " ")]
        if len(cands) == 1:
            r = M.rows[cands[0]]
            if r.release_no is None:
                r.release_no = no
                r.sources.add("bandcamp-art")
                matched += 1
    report.append(f"bandcamp art: {len(hints)} numbered sleeves, {matched} matched to a title")


# ---------------------------------------------------------------------------
# TEXT — MysticAdventure Texts
# ---------------------------------------------------------------------------
LABEL_RX = re.compile(r"^\s*(spotify|soundcloud|tidal|amazon|apple|youtube|bandcamp|feature\.?fm|hearthis)\b[^:]*:\s*(.*)$", re.I)
SCHEME_TITLE_RX = re.compile(r"^\s*song title\s*:\s*(.+)$", re.I)
SCHEME_REL_RX = re.compile(r"^\s*release number\s*:\s*(\d+)", re.I)
SCHEME_ALB_RX = re.compile(r"^\s*album\s*:\s*(.+)$", re.I)
INSTA_RX = re.compile(r"^\s*(\d{1,4})\s*:\s*(.+?)\s+released\s+([A-Z][a-z]+ \d{1,2}, \d{4})", re.I)
KEYED_RX = re.compile(r"^\s*([A-Za-z]{2,12}[\d_-]*[A-Za-z0-9_-]*)\s*[:=]\s*(.+)$")


def harvest_texts(M: Master, report):
    if not TEXTS.is_dir():
        report.append("texts folder missing")
        return
    files = sorted(TEXTS.glob("*.txt"))
    n_urls = 0
    n_blocks = 0
    for f in files:
        try:
            text = f.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        if not URL_RX.search(text) and "release number" not in text.lower():
            continue
        src = f"text:{f.name}"
        lines = text.splitlines()
        # ---- pass 1: SCHEME blocks and Instagram posts (a title, then labelled links)
        cur = None
        keyed_titles = {}
        for ln in lines:
            m = SCHEME_TITLE_RX.match(ln)
            if m:
                cur = M.row(m.group(1).strip(), src); n_blocks += 1; continue
            m = INSTA_RX.match(ln)
            if m:
                cur = M.row(m.group(2).strip(), src)
                if cur:
                    cur.take("release_no", int(m.group(1)), src)
                    cur.take("release_date", m.group(3), src)
                n_blocks += 1
                continue
            m = SCHEME_REL_RX.match(ln)
            if m and cur:
                cur.take("release_no", int(m.group(1)), src); continue
            m = SCHEME_ALB_RX.match(ln)
            if m and cur and not URL_RX.search(ln):
                cur.take("album", m.group(1).strip(), src); continue
            m = LABEL_RX.match(ln)
            if m and cur:
                for u in URL_RX.findall(m.group(2)):
                    s = service_of(u)
                    if s:
                        M.bind_url(cur, s, u, src); n_urls += 1
                continue
            # keyed lists: `bgm03: Title` then later `bgm03: URL` (or `key = ...`)
            m = KEYED_RX.match(ln)
            if m:
                key, val = m.group(1).lower(), m.group(2).strip()
                if URL_RX.search(val):
                    if key in keyed_titles:
                        for u in URL_RX.findall(val):
                            s = service_of(u)
                            if s:
                                M.bind_url(keyed_titles[key], s, u, src); n_urls += 1
                elif re.match(r"^(bgm|title|hiscore|hi-|stratmap|menu|intro|boss|credits|ending|jingle|level|track)", key) and len(val) > 2:
                    r = M.row(val, src)
                    if r:
                        keyed_titles[key] = r
        # ---- pass 2: "file  Title" columns followed by bare URL lists in the same order
        # (PAC WYRM scheme): a block of `xxx.mp3  Title` lines, then `soundcloud` + N URLs
        col_titles = []
        for ln in lines:
            m = re.match(r"^\s*[\w\-]+\.mp3\s+(.+)$", ln)
            if m:
                col_titles.append(M.row(m.group(1).strip(), src))
        if col_titles:
            i = 0
            while i < len(lines):
                ln = lines[i].strip().lower()
                if ln in ("soundcloud", "spotify", "tidal", "amazon", "apple", "youtube", "bandcamp"):
                    urls = []
                    j = i + 1
                    while j < len(lines) and URL_RX.search(lines[j]):
                        urls.append(URL_RX.search(lines[j]).group(0)); j += 1
                    if len(urls) == len(col_titles):
                        for r, u in zip(col_titles, urls):
                            s = service_of(u)
                            if r and s:
                                M.bind_url(r, s, u, src); n_urls += 1
                    i = j
                    continue
                i += 1
    report.append(f"texts: {len(files)} files scanned, {n_blocks} titled blocks, {n_urls} labelled links taken")


# ---------------------------------------------------------------------------
# TEXT — the games' own databases
# ---------------------------------------------------------------------------
def harvest_game_dbs(M: Master, report):
    if not GAMES.is_dir():
        return
    found = 0
    links = 0
    for p in list(GAMES.glob("*/live/MusicManager.js")) + list(GAMES.glob("*/MusicManager.js")) + list(GAMES.glob("*/live/js/MusicManager.js")) + list(GAMES.glob("*/src/MusicManager.js")):
        try:
            text = p.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        found += 1
        src = f"game:{p.parts[len(GAMES.parts)]}"
        # helper spellings: sp('id'), sc('slug'), td('id'), az('ASIN'), ap('slug?i=id')
        helper = {"sp": ("spotify", "https://open.spotify.com/track/{}"), "sc": ("soundcloud", "https://soundcloud.com/doug-stoothoff/{}"),
                  "td": ("tidal", "http://www.tidal.com/track/{}"), "az": ("amazon", "https://www.amazon.com/dp/{}"),
                  "ap": ("apple", "https://geo.music.apple.com/us/album/{}")}
        # entries: t('Title', serial, 'Album', file, { spotify: sp('...'), ... })  or objects with title: '...'
        for m in re.finditer(r"t\(\s*'((?:[^'\\]|\\.)+)'\s*,\s*(\d+)\s*,\s*'((?:[^'\\]|\\.)*)'\s*,[^{;]*?(\{[^}]*\})?\s*\)", text, re.S):
            title, serial, album, urls = m.group(1).replace("\\'", "'"), int(m.group(2)), m.group(3), m.group(4) or ""
            r = M.row(title, src)
            if not r:
                continue
            r.take("catalogue", serial, src)
            if album and album != "—":
                r.take("album", album, src)
            for hm in re.finditer(r"(sp|sc|td|az|ap)\('([^']+)'\)", urls):
                s, tpl = helper[hm.group(1)]
                M.bind_url(r, s, tpl.format(hm.group(2)), src); links += 1
        # generic: title: '...' followed within 600 chars by service URLs
        for m in re.finditer(r"title\s*:\s*['\"]((?:[^'\"\\]|\\.)+)['\"]", text):
            title = m.group(1)
            chunk = text[m.end():m.end() + 700]
            r = M.row(title, src)
            if not r:
                continue
            for u in URL_RX.findall(chunk):
                s = service_of(u)
                if s:
                    M.bind_url(r, s, u, src); links += 1
            rm = re.search(r"release\s*:\s*(\d+)", chunk)
            if rm:
                r.take("release_no", int(rm.group(1)), src)
    report.append(f"game DBs: {found} MusicManager files, {links} links taken")


# ---------------------------------------------------------------------------
# TEXT — every game's INTERNAL CODE, whatever shape it was hand-made in
# ---------------------------------------------------------------------------
CODE_EXT = ('.js', '.mjs', '.ts', '.json', '.html', '.py', '.cs', '.csv', '.md', '.txt')
CODE_SKIP = ('node_modules', 'dist-desktop', 'win-unpacked', '_out', 'polyasset_archive', 'prior versions',
             '.git', 'vendor', 'pkg-', '__pycache__', os.sep + 'dist' + os.sep, os.sep + 'build' + os.sep, 'steam-extra')
CODE_LINK_RX = re.compile(r"open\.spotify\.com/track|tidal\.com/(?:browse/)?track|amazon\.com/dp/|music\.apple\.com/us/album|soundcloud\.com/doug-stoothoff/")
TITLE_KEY_RX = re.compile(r"""(?:\b(?:title|songTitle|song_title|name|song|track|trackTitle|displayTitle)\s*[:=]\s*)(['"`])((?:(?!\1)[^\\\n]|\\.){2,160})\1""")
REL_KEY_RX = re.compile(r"""\b(?:release|releaseNumber|releaseNo|release_no|release_number|dpsRelease)\s*[:=]\s*['"]?(\d{1,4})\b""")
ALB_KEY_RX = re.compile(r"""\balbum\s*[:=]\s*(['"`])((?:(?!\1)[^\\\n]|\\.){1,120})\1""")
SER_KEY_RX = re.compile(r"""\b(?:serial|catalogue|catalog|catalogueSerial|cat)\s*[:=]\s*['"]?(\d{3,4})\b""")


def harvest_game_code(M: Master, report):
    """Douglas: "a single sweep of the INTERNAL CODE of all DPS phaser games …
    if they have hand-made internals that were loaded other ways than the
    MysticAdventure texts." Every file under every game that carries a track
    link, whatever the shape: a `t(...)` table, `{ title, urls: {...} }`
    objects (Vampire Hunter), `spotifyUrl:` keys (the Rosebud mains), a UE5
    `MusicTracks.csv`, a prior hearthis scrape saved as JSON. The title is the
    anchor; the links, release number, album and serial are read from the
    same object (the text up to the next title key)."""
    if not GAMES.is_dir():
        return
    files = 0
    links = 0
    seen_paths = set()
    for game in sorted(os.listdir(GAMES)):
        g = GAMES / game
        if not g.is_dir():
            continue
        for dp, dn, fn in os.walk(g):
            if any(sk in dp + os.sep for sk in CODE_SKIP):
                dn[:] = []
                continue
            for f in fn:
                if not f.lower().endswith(CODE_EXT):
                    continue
                if f in ("DPS_MUSIC_MASTER.txt", "DPS_MUSIC_MASTER.json", "music_master.py", "musicdb.py", "music_net_cache.json"):
                    continue
                pth = Path(dp) / f
                try:
                    if pth.stat().st_size > 4_000_000:
                        continue
                    text = pth.read_text(encoding="utf-8", errors="replace")
                except OSError:
                    continue
                if not CODE_LINK_RX.search(text):
                    continue
                src = f"code:{game}/{pth.relative_to(g).as_posix()}"
                files += 1
                low = f.lower()
                if low.endswith(".csv"):
                    links += _harvest_csv(M, text, src)
                    continue
                if low.endswith(".json") and "hearthis" in low:
                    links += _harvest_hearthis_json(M, text, src)
                    continue
                links += _harvest_objects(M, text, src)
    report.append(f"game code sweep: {files} files with track links, {links} facts taken")


def _harvest_objects(M: Master, text: str, src: str) -> int:
    n = 0
    anchors = [(m.start(), m.end(), m.group(2)) for m in TITLE_KEY_RX.finditer(text)]
    for i, (a0, a1, raw) in enumerate(anchors):
        title = raw.replace("\\'", "'").replace('\\"', '"').strip()
        if len(title) < 3 or "http" in title:
            continue
        end = anchors[i + 1][0] if i + 1 < len(anchors) else min(len(text), a1 + 1600)
        chunk = text[a1:min(end, a1 + 1600)]
        urls = [(service_of(u), u) for u in URL_RX.findall(chunk)]
        urls = [(sv, u) for sv, u in urls if sv]
        rel = REL_KEY_RX.search(chunk)
        alb = ALB_KEY_RX.search(chunk)
        ser = SER_KEY_RX.search(chunk)
        if not urls and not rel and not alb:
            continue
        r = M.row(title, src)
        if not r:
            continue
        for sv, u in urls:
            M.bind_url(r, sv, u, src); n += 1
        if rel:
            v = int(rel.group(1))
            if 0 < v < 2000:
                r.take("release_no", v, src); n += 1
        if alb and alb.group(2).strip() not in ("—", "-", ""):
            r.take("album", alb.group(2).strip(), src); n += 1
        if ser:
            r.take("catalogue", int(ser.group(1)), src)
    return n


def _harvest_csv(M: Master, text: str, src: str) -> int:
    import csv, io
    n = 0
    rd = csv.reader(io.StringIO(text))
    try:
        head = [h.strip().lower() for h in next(rd)]
    except StopIteration:
        return 0
    ti = next((i for i, h in enumerate(head) if h in ("title", "song", "name", "track")), None)
    if ti is None:
        return 0
    cols = {i: service_of("https://" + h + "/x") for i, h in enumerate(head)}
    for row in rd:
        if len(row) <= ti or not row[ti].strip():
            continue
        r = M.row(row[ti].strip(), src)
        if not r:
            continue
        for i, cell in enumerate(row):
            for u in URL_RX.findall(cell):
                sv = service_of(u)
                if sv:
                    M.bind_url(r, sv, u, src); n += 1
        for i, h in enumerate(head):
            if i < len(row) and h in ("album",) and row[i].strip():
                r.take("album", row[i].strip(), src)
            if i < len(row) and h in ("release", "releasenumber", "release_no", "release number") and row[i].strip().isdigit():
                r.take("release_no", int(row[i]), src)
    return n


def _harvest_hearthis_json(M: Master, text: str, src: str) -> int:
    try:
        data = json.loads(text)
    except Exception:
        return 0
    if isinstance(data, dict):
        data = data.get("tracks") or data.get("collection") or list(data.values())
    n = 0
    for t in data or []:
        if not isinstance(t, dict) or not t.get("title"):
            continue
        r = M.row(str(t["title"]).strip(), src)
        if not r:
            continue
        dm = CAT_RX.match(str(t.get("download_filename") or ""))
        if dm:
            r.take("catalogue", int(dm.group(1)), src); n += 1
        desc = str(t.get("description") or "")
        for dl in desc.splitlines():
            m = INSTA_RX.match(dl)
            if m:
                r.take("release_no", int(m.group(1)), src); r.take("release_date", m.group(3), src); n += 1
                break
        for u in URL_RX.findall(desc):
            sv = service_of(u)
            if sv:
                M.bind_url(r, sv, u, src); n += 1
    return n


# ---------------------------------------------------------------------------
# NET — with a cache
# ---------------------------------------------------------------------------
class Net:
    def __init__(self, offline=False, limit=None):
        self.offline = offline
        self.limit = limit
        self.calls = 0
        try:
            self.cache = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
        except Exception:
            self.cache = {}

    def save(self):
        CACHE_PATH.write_text(json.dumps(self.cache, ensure_ascii=False), encoding="utf-8")

    def get(self, url, sleep=0.6, ttl_days=30):
        ent = self.cache.get(url)
        if ent and (time.time() - ent.get("t", 0)) < ttl_days * 86400:
            return ent.get("body")
        if self.offline or (self.limit is not None and self.calls >= self.limit):
            return None
        self.calls += 1
        req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "application/json,text/html;q=0.9,*/*;q=0.8"})
        body = None
        try:
            with urllib.request.urlopen(req, timeout=25) as r:
                body = r.read().decode("utf-8", errors="replace")
        except Exception as e:  # noqa: BLE001
            body = None
            self.cache[url] = {"t": time.time(), "body": None, "err": str(e)[:120]}
        else:
            # a feature.fm landing page is ~150 KB of markup; only the service
            # buttons' payloads are read, so only they are kept (same regex)
            if "ffm.to/" in url and body:
                body = "\n".join(m.group(0) for m in re.finditer(r'service="[a-z]+"[^>]*?href="[^"]*?[?&]cd=[A-Za-z0-9_\-]+', body)) or body[:2000]
            self.cache[url] = {"t": time.time(), "body": body}
        if self.calls % 20 == 0:
            self.save()
        time.sleep(sleep)
        return body

    def json(self, url, **kw):
        b = self.get(url, **kw)
        if not b:
            return None
        try:
            return json.loads(b)
        except Exception:
            return None


def harvest_hearthis(M: Master, net: Net, report):
    n = 0
    page = 1
    while page < 40:
        d = net.json(f"https://api-v2.hearthis.at/{HEARTHIS_USER}/?type=tracks&page={page}&count=50", sleep=0.8)
        if not d or not isinstance(d, list):
            break
        for t in d:
            title = (t.get("title") or "").strip()
            desc = t.get("description") or ""
            src = "hearthis"
            r = M.row(title, src)
            if not r:
                continue
            n += 1
            perm = t.get("permalink")
            if perm:
                M.bind_url(r, "hearthis", f"https://hearthis.at/{HEARTHIS_USER}/{perm}/", src)
            # the upload's own filename is the catalogue filespec: NNNN[S]_Doug Stoothoff_<title>
            dm = CAT_RX.match(str(t.get("download_filename") or ""))
            if dm:
                r.take("catalogue", int(dm.group(1)), src)
                if dm.group(2):
                    r.take("suffix", dm.group(2).upper(), src)
            m = None
            for dl in desc.splitlines():
                m = INSTA_RX.match(dl)
                if m:
                    break
            if m:
                r.take("release_no", int(m.group(1)), src)
                r.take("release_date", m.group(3), src)
                # the post's own title spelling may be the fuller one
                r.titles.add(m.group(2).strip())
            # links survive hearthis's middle-truncation where the id is at the head or the tail
            for line in desc.splitlines():
                l = line.strip()
                tm = re.search(r"tidal\.com/(?:browse/)?track/(\d+)", l)
                if tm:
                    M.bind_url(r, "tidal", f"http://www.tidal.com/track/{tm.group(1)}", src)
                am = re.search(r"amazon\.com/dp/([A-Z0-9]{10})", l)
                if am:
                    M.bind_url(r, "amazon", f"https://www.amazon.com/dp/{am.group(1)}?linkCode=osi&th=1&psc=1", src)
                sm = re.search(r"open\.spotify\.com/track/([A-Za-z0-9]+)\.\.\.([A-Za-z0-9]+)", l)
                if sm and len(sm.group(1)) + len(sm.group(2)) == 22:
                    M.bind_url(r, "spotify", f"https://open.spotify.com/track/{sm.group(1)}{sm.group(2)}", src)
                sm2 = re.search(r"open\.spotify\.com/track/([A-Za-z0-9]{22})\b", l)
                if sm2:
                    M.bind_url(r, "spotify", f"https://open.spotify.com/track/{sm2.group(1)}", src)
                apm = re.search(r"music\.apple\.com/us/album/[^\s]*\?i=(\d+)", l)
                if apm:
                    r.take("_apple_id", None, src) if False else None
                    r.urls.setdefault("_apple_track_id", apm.group(1))
                fm = re.search(r"ffm\.to/([A-Za-z0-9\-_]+)$", l)
                if fm and "..." not in l:
                    M.bind_url(r, "featurefm", f"https://ffm.to/{fm.group(1)}", src)
        if len(d) < 50:
            break
        page += 1
    report.append(f"hearthis: {n} tracks read")


def harvest_soundcloud(M: Master, net: Net, report):
    """SoundCloud, by the front door only.

    v7.98 (the less-dangerous thing, Douglas 2026-09-19): an earlier pass
    read the web player's own client id out of its bundle and listed the
    account through api-v2. That is a borrowed credential, and it is not
    needed for the job — the job is Douglas's own metadata. Two routes stay:

      1. THE OFFICIAL API, with his own token. Set SOUNDCLOUD_OAUTH_TOKEN
         (an OAuth token for the doug-stoothoff account, from a registered
         app) and `api.soundcloud.com/me/tracks` lists every track with its
         description, permalink and publisher metadata (ISRC).
      2. oEmbed, per URL we already hold (from the texts, the games, hearthis):
         `soundcloud.com/oembed?url=…` is public and answers the title, which
         becomes an alias so the row merges. No listing, no key.
    """
    token = os.environ.get("SOUNDCLOUD_OAUTH_TOKEN", "").strip()
    n = 0
    if token:
        url = "https://api.soundcloud.com/me/tracks?limit=200&linked_partitioning=true"
        guard = 0
        while url and guard < 12:
            guard += 1
            req = urllib.request.Request(url, headers={"User-Agent": UA, "Authorization": f"OAuth {token}", "Accept": "application/json"})
            try:
                with urllib.request.urlopen(req, timeout=25) as resp:
                    d = json.loads(resp.read().decode("utf-8", errors="replace"))
            except Exception as e:  # noqa: BLE001
                report.append(f"soundcloud (official API): stopped — {str(e)[:80]}")
                break
            for t in d.get("collection", []):
                title = (t.get("title") or "").strip()
                r = M.row(title, "soundcloud-api")
                if not r:
                    continue
                n += 1
                if t.get("permalink_url"):
                    M.bind_url(r, "soundcloud", t["permalink_url"], "soundcloud-api")
                r.take("sc_genre", (t.get("genre") or "").replace("\t", " ").replace("\n", " "), "soundcloud-api")
                r.take("sc_tags", (t.get("tag_list") or "").replace("\t", " ").replace("\n", " "), "soundcloud-api")
                pm = t.get("publisher_metadata") or {}
                if pm.get("isrc"):
                    r.take("isrc", pm["isrc"], "soundcloud-api")
                    M.by_isrc[pm["isrc"]] = r
                if pm.get("album_title"):
                    r.take("album", pm["album_title"], "soundcloud-api")
                desc = t.get("description") or ""
                for dl in desc.splitlines():
                    m = INSTA_RX.match(dl)
                    if m:
                        r.take("release_no", int(m.group(1)), "soundcloud-api")
                        r.take("release_date", m.group(3), "soundcloud-api")
                        break
                for u in URL_RX.findall(desc):
                    sv = service_of(u)
                    if sv and sv != "soundcloud":
                        M.bind_url(r, sv, u, "soundcloud-api")
            url = d.get("next_href")
            time.sleep(0.8)
        report.append(f"soundcloud (official API, your token): {n} tracks read")
        return
    # oEmbed, per URL already held — public, no key, a title alias each
    named = 0
    for r in list(M.rows.values()):
        u = r.urls.get("soundcloud")
        if not u or "_sc_named" in r.urls:
            continue
        d = net.json("https://soundcloud.com/oembed?format=json&url=" + urllib.parse.quote(u, safe=""), sleep=0.6, ttl_days=180)
        r.urls["_sc_named"] = "1"
        if d and d.get("title"):
            t = re.sub(r"\s+by\s+Doug Stoothoff\s*$", "", str(d["title"])).strip()
            # an alias is only an alias when it resembles what the row already
            # says it is; a service naming a DIFFERENT song is verify_ids's business
            if norm(t) and norm(t) != r.key and any(_titles_agree(t, x) for x in r.titles):
                other = M.rows.get(norm(t))
                if other and other is not r:
                    M.merge(r if r.catalogue is not None else other, other if r.catalogue is not None else r)
                else:
                    r.titles.add(t)
                    M.rows.setdefault(norm(t), r)
                named += 1
    report.append(f"soundcloud (oEmbed, public): {named} held URLs named; no account listing — set SOUNDCLOUD_OAUTH_TOKEN for the official API")


def harvest_featurefm(M: Master, net: Net, report):
    """feature.fm — Douglas's own smart links, read the way a visitor reads
    them. Each public `ffm.to/<slug>` page lists its service buttons, and
    every button's href carries a `cd=` payload (base64url JSON) whose
    `destUrl` is the real destination: the Spotify track, the Apple album
    row, the TIDAL track, the Amazon Music track (its ASIN), YouTube,
    SoundCloud, Bandcamp. Nothing is clicked, nothing is logged in, no
    redirect is followed — the page is fetched once and decoded. It is the
    same class of source as oEmbed (public, GET, no credential), and it is
    the single richest one: one page names every service at once."""
    import base64
    rows = [r for r in {id(x): x for x in M.rows.values()}.values() if r.urls.get("featurefm")]
    pages = 0
    links = 0
    for r in rows:
        if "_ffm_read" in r.urls:
            continue
        html = net.get(r.urls["featurefm"], sleep=1.2, ttl_days=180)
        r.urls["_ffm_read"] = "1"
        if not html:
            continue
        pages += 1
        for m in re.finditer(r'service="([a-z]+)"[^>]*?href="[^"]*?[?&]cd=([A-Za-z0-9_\-]+)', html):
            svc, blob = m.group(1), m.group(2)
            try:
                pad = "=" * (-len(blob) % 4)
                data = json.loads(base64.urlsafe_b64decode(blob + pad).decode("utf-8", errors="replace"))
            except Exception:
                continue
            dest = str(data.get("destUrl") or "")
            if not dest.startswith("http"):
                continue
            # strip the affiliate / tracking tail; keep the identifier
            dest = re.sub(r"[&?](?:ct|at|src|lid|cid|ref|tag)=[^&]*", "", dest)
            if svc == "amazon":
                am = re.search(r"music\.amazon\.com/tracks/([A-Z0-9]{10})", dest) or re.search(r"amazon\.com/dp/([A-Z0-9]{10})", dest)
                if am:
                    M.bind_url(r, "amazon", f"https://www.amazon.com/dp/{am.group(1)}?linkCode=osi&th=1&psc=1", "featurefm"); links += 1
                continue
            if svc == "youtube":
                ym = re.search(r"[?&]v=([A-Za-z0-9_\-]{6,})", dest)
                if ym:
                    M.bind_url(r, "youtube", f"https://www.youtube.com/watch?v={ym.group(1)}", "featurefm"); links += 1
                continue
            sv = service_of(dest)
            if sv:
                M.bind_url(r, sv, dest, "featurefm"); links += 1
    report.append(f"feature.fm: {pages} public smart-link pages read, {links} destination links decoded")


def harvest_apple(M: Master, net: Net, report):
    albums = []
    for offset in range(0, 2000, 200):
        d = net.json(f"https://itunes.apple.com/lookup?id={APPLE_ARTIST_ID}&entity=album&limit=200&offset={offset}", sleep=3.0)
        if not d:
            break
        page = [r for r in d.get("results", []) if r.get("wrapperType") == "collection"]
        seen = {a.get("collectionId") for a in albums}
        fresh = [a for a in page if a.get("collectionId") not in seen]
        albums += fresh
        if len(page) < 200 or not fresh:
            break
    if not albums:
        report.append("apple: artist lookup failed")
        return
    n = 0
    for a in albums:
        cid = a.get("collectionId")
        songs = net.json(f"https://itunes.apple.com/lookup?id={cid}&entity=song&limit=200", sleep=3.0)
        if not songs:
            continue
        for s in songs.get("results", []):
            if s.get("wrapperType") != "track":
                continue
            title = (s.get("trackName") or "").strip()
            r = None
            if s.get("isrc") and s["isrc"] in M.by_isrc:
                r = M.by_isrc[s["isrc"]]
                r.titles.add(title)
            if r is None:
                r = M.row(title, "apple")
            if not r:
                continue
            n += 1
            if s.get("trackViewUrl"):
                M.bind_url(r, "apple", s["trackViewUrl"].replace("https://music.apple.com", "https://geo.music.apple.com").split("&uo=")[0] + "&app=music&ls=1", "apple")
            r.take("album", s.get("collectionName", ""), "apple")
            r.take("release_date", (s.get("releaseDate") or "")[:10], "apple")
            if s.get("isrc"):
                r.take("isrc", s["isrc"], "apple")
                M.by_isrc[s["isrc"]] = r
    report.append(f"apple: {len(albums)} albums, {n} songs read")


def resolve_orphans(M: Master, net: Net, report):
    """Ids that arrived without a usable title get one from the service."""
    n = 0
    for r in list(M.rows.values()):
        # a row whose only title is a slug-ish thing and which has a spotify link
        if "spotify" in r.urls and len(r.key) < 4:
            d = net.json("https://open.spotify.com/oembed?url=" + urllib.parse.quote(r.urls["spotify"], safe=""), sleep=0.5)
            if d and d.get("title"):
                other = M.row(d["title"], "spotify-oembed")
                if other and other is not r:
                    M.merge(other, r); n += 1
    report.append(f"oembed: {n} orphan ids named")


# ---------------------------------------------------------------------------
# THE MODIFIED RE-TRY — what the code sweep taught, pointed back at the sites
# ---------------------------------------------------------------------------
def retry_pass(M: Master, net: Net, report):
    """Second pass over the internet with the strategy the internal-code
    sweep corrected:

      1. TITLES DRIFT, IDS DO NOT. Every Spotify id we hold is asked its own
         title through oEmbed and the answer is added as an alias, so a
         game's display title, a jam-suffixed SoundCloud title and the
         catalogue filespec all land on one row.
      2. ISRC IS THE APPLE KEY. A SoundCloud row with an ISRC and no Apple
         link asks iTunes by ISRC (twenty a call) — the album paging can miss
         a compilation, the ISRC cannot.
      3. Instagram and MuseScore, tried again the polite way (browser UA,
         the www host, one call each) and the answer recorded either way.
    """
    # 1. Spotify oEmbed: title aliases for every id (cached, 0.5 s apart)
    named = 0
    for r in list(M.rows.values()):
        u = r.urls.get("spotify")
        if not u or "_sp_named" in r.urls:
            continue
        d = net.json("https://open.spotify.com/oembed?url=" + urllib.parse.quote(u, safe=""), sleep=0.5, ttl_days=180)
        r.urls["_sp_named"] = "1"
        if d and d.get("title"):
            t = str(d["title"]).strip()
            # an alias is only an alias when it resembles what the row already
            # says it is; a service naming a DIFFERENT song is verify_ids's business
            if norm(t) and norm(t) != r.key and any(_titles_agree(t, x) for x in r.titles):
                other = M.rows.get(norm(t))
                if other and other is not r:
                    M.merge(r if r.catalogue is not None else other, other if r.catalogue is not None else r)
                else:
                    r.titles.add(t)
                    M.rows.setdefault(norm(t), r)
                named += 1
    # 2. iTunes by ISRC for rows that have one and no Apple link
    want = [r for r in {id(x): x for x in M.rows.values()}.values() if r.isrc and "apple" not in r.urls]
    got = 0
    for i in range(0, len(want), 20):
        batch = want[i:i + 20]
        d = net.json("https://itunes.apple.com/lookup?isrc=" + ",".join(r.isrc for r in batch), sleep=3.0, ttl_days=90)
        if not d:
            continue
        for song in d.get("results", []):
            if song.get("wrapperType") != "track" or not song.get("isrc"):
                continue
            r = M.by_isrc.get(song["isrc"]) or next((x for x in batch if x.isrc == song["isrc"]), None)
            if not r:
                continue
            if song.get("trackViewUrl"):
                M.bind_url(r, "apple", song["trackViewUrl"].replace("https://music.apple.com", "https://geo.music.apple.com").split("&uo=")[0] + "&app=music&ls=1", "apple-isrc")
                got += 1
            r.take("album", song.get("collectionName", ""), "apple-isrc")
            r.take("release_date", (song.get("releaseDate") or "")[:10], "apple-isrc")
    # Instagram and MuseScore are NOT asked: the one is a login wall and the
    # other a bot check, and going round either is not the job. The post text
    # Instagram would give is already on hearthis, publicly.
    report.append(f"re-try: {named} Spotify ids named by oEmbed (aliases merged), {got} Apple links found by ISRC; instagram / musescore not asked (walled, by design)")


# ---------------------------------------------------------------------------
# VERIFY — a link is only as good as the service's own word for it
# ---------------------------------------------------------------------------
def _titles_agree(a: str, b: str) -> bool:
    ka, kb = norm(a), norm(b)
    if not ka or not kb:
        return False
    if ka in kb or kb in ka:
        return True
    wa, wb = set(ka.split()), set(kb.split())
    stop = {"the", "a", "of", "and", "for", "in", "on", "to", "an", "alpha", "beta", "remaster", "fix", "loudness", "submission", "itchio", "itch", "io", "hosted", "by"}
    wa -= stop; wb -= stop
    if not wa or not wb:
        return False
    return len(wa & wb) / min(len(wa), len(wb)) >= 0.6


def verify_ids(M: Master, net: Net, report):
    """Found on Faithful or Fickle: Cask of Amontillado's database gave 'The
    Turn Of The Screw' the Spotify AND TIDAL ids of 'Encomium Uxoribus' (a
    copy-paste), every later game copied the row, and the sweep would have
    carried it into three more. Spotify's oEmbed says whose track an id is;
    when it names a different song than the row, the id is DROPPED from the
    row (kept under a `_suspect_` key for the report), and any TIDAL / Amazon
    / Apple link on the row that is byte-identical to the link on the song the
    id really belongs to is dropped with it — that is the copy-paste pattern.
    TIDAL's oEmbed carries no title, so a lone TIDAL id cannot be checked."""
    rows = list({id(x): x for x in M.rows.values()}.values())
    by_sp = {}
    for r in rows:
        if r.urls.get("spotify"):
            by_sp.setdefault(r.urls["spotify"], []).append(r)
    dropped = 0
    for r in rows:
        u = r.urls.get("spotify")
        if not u:
            continue
        d = net.json("https://open.spotify.com/oembed?url=" + urllib.parse.quote(u, safe=""), sleep=0.5, ttl_days=180)
        title = d.get("title") if d else None
        if not title:
            continue
        if any(_titles_agree(title, t) for t in r.titles):
            continue
        # whose is it, then?
        owner = None
        for r2 in by_sp.get(u, []):
            if r2 is not r and any(_titles_agree(title, t) for t in r2.titles):
                owner = r2
                break
        r.urls["_suspect_spotify"] = r.urls.pop("spotify")
        dropped += 1
        note = f"  dropped spotify from '{r.title[:40]}': Spotify says it is '{title[:40]}'"
        if owner:
            for svc in ("tidal", "amazon", "apple"):
                if r.urls.get(svc) and r.urls.get(svc) == owner.urls.get(svc):
                    r.urls[f"_suspect_{svc}"] = r.urls.pop(svc)
                    note += f", and its {svc} link (identical to that song's)"
                    dropped += 1
        report.append(note)
    report.append(f"verify: {dropped} link(s) dropped as another song's (Spotify oEmbed disagreed with the title)")


# ---------------------------------------------------------------------------
# merge passes
# ---------------------------------------------------------------------------
def fold_variants(M: Master, report):
    """Fold the obvious spelling drifts: a title with a jam suffix onto the
    catalogue's plain title when the plain title is a prefix of it and only
    one such row exists; and ISRC twins."""
    folded = 0
    VERSION_WORDS = ("alpha", "beta", "gamma", "remaster", "acoustic", "synth", "draft", "instrumental",
                     "short", "mix", "remix", "cover", "edit", "version", "live", "demo", "rough", "reprise",
                     "timing", "vocalzap", "piano", "horn", "extended", "radio", "single")
    def stem(k):
        for cut in (" submission for ", " submission to ", " for itch", " itch io", " itchio", " hosted by", " for the ", " ost jam", " weekly note"):
            i = k.find(cut)
            if i > 3:
                k = k[:i]
        return k.strip()
    def versioned_tail(longer, shorter):
        tail = longer[len(shorter):].split()
        return any(w in VERSION_WORDS for w in tail)
    by_key = M.rows
    # pass A: same stem, exactly two distinct rows, one carrying the catalogue
    stems = {}
    for k, r in list(by_key.items()):
        stems.setdefault(stem(k), []).append(r)
    for st, rs in stems.items():
        uniq = []
        for r in rs:
            if r not in uniq:
                uniq.append(r)
        with_cat = [r for r in uniq if r.catalogue is not None]
        if len(uniq) >= 2 and len(with_cat) == 1:
            keep = with_cat[0]
            for drop in uniq:
                if drop is keep:
                    continue
                # the stem is the plain title; a tail that names a version is a different track
                if versioned_tail(drop.key, st) or versioned_tail(keep.key, st):
                    continue
                M.merge(keep, drop); folded += 1
    # pass B: a catalogue row's key is a prefix of exactly one longer key without a serial (and no version tail)
    keys = sorted(by_key.keys(), key=len)
    for k in keys:
        r = by_key.get(k)
        if not r or r.catalogue is None:
            continue
        longer = [k2 for k2 in by_key if k2 != k and k2.startswith(k + " ") and by_key[k2].catalogue is None and by_key[k2] is not r and not versioned_tail(k2, k)]
        if len(longer) == 1:
            M.merge(r, by_key[longer[0]]); folded += 1
    # ISRC twins
    seen = {}
    for r in list(M.rows.values()):
        if r.isrc:
            if r.isrc in seen and seen[r.isrc] is not r:
                M.merge(seen[r.isrc], r); folded += 1
            else:
                seen[r.isrc] = r
    # dedupe the map (merges leave aliases)
    uniq = {}
    for k, r in M.rows.items():
        if id(r) not in uniq:
            uniq[id(r)] = r
    M.final = sorted(uniq.values(), key=lambda r: ((r.release_no is None), r.release_no or 0, (r.catalogue or 0), r.title.casefold()))
    report.append(f"merge: {folded} variants folded; {len(M.final)} tracks")


# ---------------------------------------------------------------------------
# THE AGGREGATE INTERPOLATION — release numbers from the shape of the whole
# ---------------------------------------------------------------------------
def interpolate_releases(M: Master, report):
    """Douglas: "get those roman numeral data figured out from the aggregate
    interpolation capability." The release number is the ordinal inside the
    catalogue; MusicManager.js's own doctrine is that a lookup beats a formula,
    and that a candidate bracketed by anchors at the SAME offset on both sides
    is the strongest corroboration short of a sleeve. With five hundred
    anchors instead of twenty, the brackets are tight:

      a serial S with no number is given R = S - gap when the nearest known
      anchor below and the nearest above BOTH sit at that gap, both lie within
      six serials, and every serial between them is accounted for (the
      anchors' release difference equals their serial difference) — i.e. the
      run is consecutive and nothing in it was skipped.

    Marked `interpolated` in `sources` so it can always be told from a read
    number. Nothing else is invented."""
    anchors = sorted((r.catalogue, r.release_no) for r in M.final if r.catalogue and r.release_no)
    if len(anchors) < 20:
        report.append("interpolation: too few anchors")
        return 0
    by_serial = {c: n for c, n in anchors}
    serials = [c for c, _ in anchors]
    import bisect
    done = 0
    for r in M.final:
        c = r.catalogue
        if not c or r.release_no or c in by_serial:
            continue
        i = bisect.bisect_left(serials, c)
        if i == 0 or i >= len(serials):
            continue
        lo_c, hi_c = serials[i - 1], serials[i]
        lo_n, hi_n = by_serial[lo_c], by_serial[hi_c]
        if hi_c - lo_c > 12 or c - lo_c > 6 or hi_c - c > 6:
            continue
        if (lo_c - lo_n) != (hi_c - hi_n):
            continue                      # the offset moved inside the bracket: not safe
        if (hi_n - lo_n) != (hi_c - lo_c):
            continue                      # a release was skipped or doubled in the run
        gap = lo_c - lo_n
        if not (540 <= gap <= 600):
            continue
        r.release_no = c - gap
        r.sources.add(f"interpolated({lo_c}->{lo_n},{hi_c}->{hi_n})")
        done += 1
    report.append(f"interpolation: {done} release numbers bracketed at one offset by anchors on both sides")
    return done


# ---------------------------------------------------------------------------
# output
# ---------------------------------------------------------------------------
def write_master(M: Master, targets):
    lines = ["\t".join(COLUMNS)]
    js = []
    for r in M.final:
        rec = {
            "release_no": r.release_no if r.release_no is not None else "",
            "catalogue": f"{r.catalogue:04d}" if r.catalogue else "",
            "suffix": r.suffix or "",
            "title": r.title,
            "album": r.album or "",
            "release_date": r.release_date or "",
            "isrc": r.isrc or "",
            "sc_genre": r.sc_genre or "",
            "sc_tags": r.sc_tags or "",
        }
        for s in SERVICES:
            rec[s] = r.urls.get(s, "")
        # working markers (leading underscore) never reach the table
        rec["sources"] = ";".join(sorted(x for x in r.sources if x))
        js.append(dict(rec, titles=sorted(r.titles)))
        lines.append("\t".join(str(rec[c]).replace("\t", " ").replace("\n", " ") for c in COLUMNS))
    body = "\n".join(lines) + "\n"
    # v1.23 / v8.07 — KEEP-FOREVER FOR THE MASTER TOO. Every rewrite first
    # copies the master it is about to replace into `_out/master_backups/`
    # (stamped, never overwritten), so a fold that merges rows or a route
    # that stops answering can be DIFFED against the last master instead of
    # argued about. Found the hard way: the 2026-09-19 offline run went from
    # 927 rows to 916 and there was no prior copy to prove it was only folding.
    try:
        bdir = OUT / "master_backups"
        bdir.mkdir(parents=True, exist_ok=True)
        prev = next((Path(t) for t in targets if Path(t).is_file()), None)
        if prev is not None:
            old_body = prev.read_text(encoding="utf-8")
            if old_body != body:
                stamp = time.strftime("%Y%m%d-%H%M%S")
                dest = bdir / f"DPS_MUSIC_MASTER.{stamp}.txt"
                k = 2
                while dest.exists():
                    dest = bdir / f"DPS_MUSIC_MASTER.{stamp}-{k}.txt"
                    k += 1
                dest.write_text(old_body, encoding="utf-8")
                print(f"backup: previous master ({old_body.count(chr(10)) - 1} rows) kept at {dest}")
    except OSError as e:
        print("could not back up the master", e)
    for t in targets:
        try:
            Path(t).write_text(body, encoding="utf-8")
        except OSError as e:
            print("could not write", t, e)
    (OUT / "DPS_MUSIC_MASTER.json").write_text(json.dumps(js, ensure_ascii=False, indent=0), encoding="utf-8")
    return len(js)


def coverage(M: Master):
    tot = len(M.final)
    cov = {s: sum(1 for r in M.final if s in r.urls) for s in SERVICES}
    cov["release_no"] = sum(1 for r in M.final if r.release_no is not None)
    cov["album"] = sum(1 for r in M.final if r.album)
    cov["catalogue"] = sum(1 for r in M.final if r.catalogue)
    cov["sc_genre"] = sum(1 for r in M.final if r.sc_genre)
    return tot, cov


# ---------------------------------------------------------------------------
# APPLY — fill this game's live/MusicManager.js
# ---------------------------------------------------------------------------
def apply_to_game(M: Master, report):
    p = ROOT / "live" / "MusicManager.js"
    text = p.read_text(encoding="utf-8")
    by_serial = {}
    for r in M.final:
        if r.catalogue and r.catalogue not in by_serial:
            by_serial[r.catalogue] = r
    by_key = {r.key: r for r in M.final}
    for r in M.final:
        for t in r.titles:
            by_key.setdefault(norm(t), r)
    filled = {"urls": 0, "albums": 0, "releases": 0, "entries": 0}
    helper = {"spotify": ("sp", r"open\.spotify\.com/track/([A-Za-z0-9]{22})"),
              "soundcloud": ("sc", r"soundcloud\.com/doug-stoothoff/([A-Za-z0-9\-_]+)"),
              "tidal": ("td", r"tidal\.com/track/(\d+)"),
              "amazon": ("az", r"amazon\.com/dp/([A-Z0-9]{10})"),
              "apple": ("ap", r"music\.apple\.com/us/album/([^&\s]+\?i=\d+)")}
    rx = re.compile(r"(\s*'(\w+)':\s*t\(\s*'((?:[^'\\]|\\.)+)'\s*,\s*(\d+)\s*,\s*'((?:[^'\\]|\\.)*)'\s*,\s*(M \+ '[^']+')\s*(?:,\s*(\{[^}]*\}))?\s*\)\s*,)", re.S)

    def fix(m):
        whole, key, disp, serial, album, file, urls = m.groups()
        serial = int(serial)
        r = by_serial.get(serial) or by_key.get(norm(disp))
        if not r:
            return whole
        filled["entries"] += 1
        have = {}
        if urls:
            for hm in re.finditer(r"(spotify|soundcloud|tidal|amazon|apple)\s*:\s*(\w+)\('([^']+)'\)", urls):
                have[hm.group(1)] = f"{hm.group(2)}('{hm.group(3)}')"
        new = dict(have)
        for s, (fn, pat) in helper.items():
            if s in new or s not in r.urls:
                continue
            mm = re.search(pat, r.urls[s])
            if mm:
                new[s] = f"{fn}('{mm.group(1)}')"
                filled["urls"] += 1
        alb = album
        if (not album or album == "—") and r.album:
            alb = r.album.replace("'", "\\'")
            filled["albums"] += 1
        if not new:
            if alb == album:
                return whole
            return whole.replace(f", '{album}',", f", '{alb}',", 1)
        order = ["spotify", "soundcloud", "tidal", "amazon", "apple"]
        body = ", ".join(f"{s}: {new[s]}" for s in order if s in new)
        indent = whole[:len(whole) - len(whole.lstrip())]
        return f"{indent}'{key}': t('{disp}', {serial}, '{alb}', {file}, {{ {body} }}),"

    text2 = rx.sub(fix, text)
    # the RELEASE map: add lookups the master carries and the map lacks
    mrel = re.search(r"const RELEASE = \{(.*?)\n  \};", text2, re.S)
    if mrel:
        present = set(int(x) for x in re.findall(r"(\d{3,4}):\s*\d+", mrel.group(1)))
        adds = []
        for serial, r in sorted(by_serial.items()):
            # the file's own doctrine: a release number is a lookup, and every
            # honest one so far sits 540..600 below its catalogue serial. A
            # value outside that band (or a zero) is a mis-read, not a find.
            if r.release_no and serial not in present and 100 <= serial <= 2000 and 540 <= serial - r.release_no <= 600:
                interp = next((x for x in r.sources if x.startswith("interpolated(")), None)
                adds.append(f"    {serial}: {r.release_no},   // {interp}" if interp else f"    {serial}: {r.release_no},")
            elif r.release_no is not None and serial not in present:
                report.append(f"  release rejected (gap {serial - (r.release_no or 0)}): {serial} -> {r.release_no} '{r.title[:50]}'")
        if adds:
            block = ("\n    // v7.98 — read from DPS_MUSIC_MASTER.txt (Instagram / hearthis / SoundCloud posts\n"
                     "    // and the Bandcamp sleeves), each a lookup, none a formula:\n" + "\n".join(adds))
            text2 = text2.replace(mrel.group(0), "const RELEASE = {" + mrel.group(1) + block + "\n  };", 1)
            filled["releases"] = len(adds)
    if text2 != text:
        p.write_text(text2, encoding="utf-8")
    report.append(f"apply: {filled['entries']} entries matched, {filled['urls']} URLs filled, {filled['albums']} albums filled, {filled['releases']} release numbers added to RELEASE")
    return filled


# ---------------------------------------------------------------------------
# APPLY — the OBJECT shape (Glacier Aid Call, Faithful or Fickle, and most of
# the 2026 games): 'key': { title, release, album, file, urls: { spotify: sp('..'), ... } }
# ---------------------------------------------------------------------------
VARIANT_TAIL_RX = re.compile(r"\s*[\(\[—–-]\s*(trim|short|edit|loop|cut|excerpt|intro|outro|middle eight|bed|instrumental bed|sting)\s*[\)\]]?\s*$", re.I)


def apply_object_db(M: Master, path: Path, report, helpers=("sp", "sc", "td", "az", "ap")):
    """Fill a `{ title, release, album, urls: {...} }` database from the master.
    Faithful means: a service key is added only where the entry has none (or
    an empty one); an existing link is never changed; albums only where blank
    or '—'. Match order: the entry's catalogue serial (`release`), then the
    exact title, then — for an in-game edit like "(Trim)" / "(Short)" / "Middle
    Eight" — the base title, because the streaming release IS the piece the
    edit was cut from. Each fill is reported with how it was matched."""
    text = path.read_text(encoding="utf-8")
    # In these games `release` is the DPS RELEASE NUMBER (the roman numeral's
    # ordinal), not the catalogue serial — Glacier's 'Sempiternal Skid
    # Canticle' is release 410, FoF's 'The Turn Of The Screw' 532. A release
    # number is only trusted as a key when exactly one master row carries it.
    by_release, by_key = {}, {}
    rel_count = {}
    for r in M.final:
        if r.release_no:
            rel_count[r.release_no] = rel_count.get(r.release_no, 0) + 1
            by_release.setdefault(r.release_no, r)
        for t in r.titles:
            by_key.setdefault(norm(t), r)
    for k, c in rel_count.items():
        if c > 1:
            by_release.pop(k, None)
    hel = {"spotify": ("sp", r"open\.spotify\.com/track/([A-Za-z0-9]{22})"),
           "soundcloud": ("sc", r"soundcloud\.com/doug-stoothoff/([A-Za-z0-9\-_]+)"),
           "tidal": ("td", r"tidal\.com/track/(\d+)"),
           "amazon": ("az", r"amazon\.com/dp/([A-Z0-9]{10})"),
           "apple": ("ap", r"music\.apple\.com/us/album/([^&\s]+\?i=\d+)")}
    rx = re.compile(r"('(\w+)':\s*\{\s*title:\s*(['\"])((?:(?!\3)[^\\]|\\.)+)\3,\s*release:\s*'?(\w+)'?,\s*album:\s*'([^']*)'(.*?)urls:\s*\{)([^}]*)(\})", re.S)
    filled = {"entries": 0, "urls": 0, "albums": 0, "matched": 0, "how": []}

    def fix(m):
        head, key, quote, title, relno, album, mid, urls, tail = m.groups()
        disp = title.replace("\\'", "'").replace('\\"', '"')
        r = by_key.get(norm(disp)); how = "title"
        if not r and str(relno).isdigit():
            r = by_release.get(int(relno)); how = f"release {relno}"
            # a release-number match must not contradict the title outright
            if r and norm(disp) not in {norm(t) for t in r.titles} and not any(norm(disp) in norm(t) or norm(t) in norm(disp) for t in r.titles):
                r = None
        if not r:
            base = VARIANT_TAIL_RX.sub("", disp).strip()
            if base and base != disp:
                r = by_key.get(norm(base)); how = f"base of '{disp[:30]}'"
        filled["entries"] += 1
        if not r:
            return m.group(0)
        filled["matched"] += 1
        # what the entry already holds PER SERVICE. A value is a real link only
        # when it names a track: an artist-profile fallback (`A_AMAZON`,
        # `ARTIST_SC`, `HT_PROFILE`, a bare profile URL, an empty string) is
        # exactly the blankness Douglas asked to have filled, and is REPLACED.
        held = {}
        for hm in re.finditer(r"(spotify|soundcloud|tidal|amazon|apple)\s*:\s*([^,}]+)", urls):
            svc, val = hm.group(1), hm.group(2).strip()
            real = bool(re.search(r"\w+\('[^']+'\)", val)) or (
                val.startswith(("'", '"')) and (re.search(r"/(track|dp|album|tracks)/", val) is not None
                                              or re.search(r"soundcloud\.com/doug-stoothoff/[A-Za-z0-9\-_]+", val) is not None
                                              or "trackAsin=" in val))
            if val.startswith(("'", '"')) and re.search(r"soundcloud\.com/doug-stoothoff['\"]$", val):
                real = False
            held[svc] = {"val": val, "real": real, "span": hm.span(2)}
        adds, replaces = [], []
        for svc, (fn, pat) in hel.items():
            if svc not in r.urls:
                continue
            h = held.get(svc)
            if h and h["real"]:
                continue
            mm = re.search(pat, r.urls[svc])
            if not mm:
                continue
            # a helper call only where the file defines the helper; else the URL itself
            expr = f"{fn}('{mm.group(1)}')" if re.search(r"const\s+" + fn + r"\s*=", text) else f"'{r.urls[svc]}'"
            if h:
                replaces.append((h["span"], expr))
            else:
                adds.append(f"{svc}: {expr}")
            filled["urls"] += 1
        new_urls = urls
        if replaces:
            for (a0, a1), expr in sorted(replaces, key=lambda x: -x[0][0]):
                new_urls = new_urls[:a0] + expr + new_urls[a1:]
        if adds:
            new_urls = new_urls.rstrip()
            new_urls = new_urls + (", " if new_urls and not new_urls.endswith(",") else " ") + ", ".join(adds) + " "
        if adds or replaces:
            filled["how"].append(f"{key} ← {how}: +{len(adds)} added, {len(replaces)} fallbacks replaced")
        alb = album
        if album in ("", "—") and r.album:
            alb = r.album.replace("'", "\\'")
            filled["albums"] += 1
            head = head.replace(f"album: '{album}'", f"album: '{alb}'", 1)
        return head + new_urls + tail

    text2 = rx.sub(fix, text)
    if text2 != text:
        path.write_text(text2, encoding="utf-8")
    report.append(f"apply({path.name}): {filled['entries']} entries, {filled['matched']} matched, {filled['urls']} URLs filled, {filled['albums']} albums filled")
    for h in filled["how"][:60]:
        report.append("  " + h)
    return filled


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline", action="store_true")
    ap.add_argument("--limit-net", type=int, default=None)
    ap.add_argument("--apply", action="store_true", help="fill live/MusicManager.js from the master")
    ap.add_argument("--no-net-spines", action="store_true", help="skip hearthis/soundcloud/apple")
    ap.add_argument("--no-retry", action="store_true", help="skip the modified re-try pass (oEmbed aliases, ISRC lookups)")
    ap.add_argument("--apply-object-db", type=Path, default=None, help="fill a { title, release, album, urls } MusicManager (Glacier / FoF shape) at this path")
    args = ap.parse_args()
    report = [f"DPS MUSIC MASTER — built {time.strftime('%Y-%m-%d %H:%M')}"]
    M = Master()
    net = Net(offline=args.offline, limit=args.limit_net)
    harvest_prior_master(M, report)
    harvest_catalogue(M, report)
    harvest_texts(M, report)
    harvest_game_dbs(M, report)
    harvest_game_code(M, report)
    if not args.no_net_spines:
        harvest_hearthis(M, net, report)
        harvest_soundcloud(M, net, report)
        harvest_featurefm(M, net, report)
        harvest_apple(M, net, report)
        resolve_orphans(M, net, report)
        if not args.no_retry:
            retry_pass(M, net, report)
    harvest_bandcamp_art(M, report)
    fold_variants(M, report)
    if not args.offline or True:
        verify_ids(M, net, report)     # cached oEmbed answers work offline too
    given = 0
    for r in M.final:
        for t in r.titles:
            g = GIVEN_RELEASES.get(norm(t)) or GIVEN_RELEASES.get(t.casefold())
            if g:
                if r.release_no and r.release_no != g:
                    report.append(f"  GIVEN disagrees with a read number: '{t}' read {r.release_no}, given {g} — given wins")
                r.release_no = g
                r.sources.add("given")
                given += 1
                break
    report.append(f"given: {given} release number(s) set from Douglas's own word")
    interpolate_releases(M, report)
    net.save()
    targets = [ROOT / "DPS_MUSIC_MASTER.txt", OUT / "DPS_MUSIC_MASTER.txt"]
    if GAMES.is_dir():
        targets.append(GAMES / "DPS_MUSIC_MASTER.txt")
    n = write_master(M, targets)
    tot, cov = coverage(M)
    report.append(f"written: {n} rows → " + " · ".join(str(t) for t in targets))
    report.append("coverage: " + ", ".join(f"{k} {v}/{tot}" for k, v in cov.items()))
    report.append(f"network calls this run: {net.calls}")
    if args.apply:
        apply_to_game(M, report)
    if args.apply_object_db:
        apply_object_db(M, args.apply_object_db, report)
    (OUT / "music_master_report.txt").write_text("\n".join(report) + "\n", encoding="utf-8")
    print("\n".join(report))


if __name__ == "__main__":
    main()
