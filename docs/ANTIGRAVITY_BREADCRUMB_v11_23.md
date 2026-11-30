# ANTIGRAVITY BREADCRUMB — v11.23

**Date:** 2026-10-19  
**Agent:** Antigravity  
**Version:** 11.23 (semver `11.23.0`)  
**Previous Handoff:** `docs/ANTIGRAVITY_BREADCRUMB_v11_22.md`  

---

## 1. What Was Completed in This Cycle

### Polyasset PAX Livery Packaging & QOI Heraldic Badges
- In `live/polyasset/pax.js`, `live/polyasset/qoi.js` & `live/src/companions.js`:
  - Imported `../polyasset/pax.js` and `../polyasset/qoi.js`.
  - Added and exported `generateHeraldicBadgeQOI(charge, primaryRGB, secondaryRGB, w=8, h=8)`:
    - Procedurally renders 8x8 heraldic badges for core ordinaries (`cross`, `saltire`, `chevron`, `pale`, `fess`, `diamond`).
    - Produces fully compliant QOI byte streams with `qoif` magic header, 4-channel RGBA records, and 8-byte end marker `[0,0,0,0,0,0,0,1]`.
  - Added and exported `decodeHeraldicBadgeQOI(buf)`:
    - Decodes QOI image buffers into `{ width, height, rgba }`.
  - Added and exported `packHeraldicLiveryPAX(name, dataBytes)`:
    - Packs livery badges into standard uncompressed ZIP containers (`house/${name}`) readable by `pax.js` with IEEE 802.3 CRC32 verification, local headers, central directory, and EOCD.
  - Added and exported `extractHeraldicLiveryPAX(paxBytes, memberName)`:
    - Recovers exact member payloads from PAX archives.

### Retainer Accoutrements & Prestige System
- In `live/src/companions.js`:
  - Exported `ACCOUTREMENTS`:
    - `mantle`: Heraldic Mantle (prestige +3, atk +1, ac +2, loyalty +5, glyph 'Ω')
    - `signet`: House Signet Ring (prestige +4, ac +1, loyalty +8, glyph '§')
    - `pennon`: Livery Pennon (prestige +2, atk +2, loyalty +4, glyph '¶')
    - `baldric`: Embroidered Baldric (prestige +2, atk +1, ac +1, loyalty +3, glyph '¥')
    - `gorget`: Steel Gorget (prestige +3, ac +3, loyalty +2, glyph 'U')
  - Exported `equipAccoutrement(companion, id)` and `removeAccoutrement(companion, id)`:
    - Fastens heraldic accoutrements to companion kit and dynamically recalculates live combat numbers via `applyFollowerKit(c)`.
  - Exported `companionPrestige(c)`:
    - Calculates overall follower standing: `(c.rung * 2) + cost + (promoted ? 5 : 0) + accoutrementPrestige`.
  - In `followerKitLive(c)`:
    - Dynamically incorporates bonus attack and AC from equipped accoutrements.
  - In `makeCompanion(def)`:
    - Automatically initializes `accoutrements: []` and `livery: null`.
  - Updated `selfCheck()` with assertions for QOI, PAX, and accoutrement equipping/removal.

### Promotion Logic & SFX Expansion
- In `live/src/audio.js`:
  - Added 3 procedural synthesized SFX events to `synth()` and `SFX_EVENTS`:
    - `tack-clink`: High-frequency metallic buckle / stirrup clink with dual-resonance chime.
    - `parchment-unroll`: Friction-filtered broad noise texture with crisp commission papyrus sweep.
    - `seal-stamp`: Heavy wax seal compression thud with metallic matrix click.
- In `live/src/game.js`:
  - In companion promotion handling:
    - Preserves `accoutrements` and `livery` across promotion.
    - Automatically invests promoted retainers with a Heraldic Mantle (`mantle`).
    - Plays `audio.synth('seal-stamp', 0.6)` and `audio.synth('parchment-unroll', 0.5)`.

### Documentation & Version Synchronization
- In `live/src/screens.js`:
  - Added v11.23 release note and set `export const VERSION = '11.23'`.
  - Updated `STORY.retinue` (`THEY DO NOT CAST LIKE YOU — HERALDIC LIVERY & ACCOUTREMENTS`) detailing PAX packaging, QOI badges, and companion accoutrements.
- In `package.json`:
  - Updated to `"version": "11.23.0"`.
- In `tools/linecount.py`:
  - Updated `live/src/linecount.js` (`TALLY_VERSION = '11.23'`) and `ROADMAP.md` line count table (1,054,266 hand-written code lines across 1,199 files).

---

## 2. Verification & Battery
- `tools/v1123_harness.mjs`: All 6 verification sections green.
- `_out/verify_asar_v1123.py`: Created with 10 integrity checks for v11.23 markers.
- Full Battery (`_out/battery-v1123/SUMMARY`): 97 ok / 0 not across all 97 test suites, harnesses, audits, and parity suites.
