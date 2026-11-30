# ANTIGRAVITY BREADCRUMB — v11.20

**Date:** 2026-10-19  
**Agent:** Antigravity  
**Version:** 11.20 (semver `11.20.0`)  
**Previous Handoff:** `docs/ANTIGRAVITY_BREADCRUMB_v11_19.md`  

---

## 1. What Was Completed in This Cycle

### War Regalia & Livery Standards on the Great Field
- In `live/src/battlefield.js`:
  - Added CP437 war crest and regalia marks to `MARK`:
    - `regalia: '☼'` (0x0F — commander sun-badge / heraldic regalia)
    - `crest: '▲'` (0x1E — war crest / helmet finial)
    - `bannerCloth: '█'` (0xDB — livery field)
  - Exported `WAR_REGALIA_CRESTS = { commander: '☼', flank: '▲', standard: '♦' }`.
  - In `buildSide`:
    - Commander wings and flank wings carry explicit `regalia` metadata (`banner: true`, `crest`, `livery`, `aura`).
    - Standard poles render at `top.sy - 1` with the unit's crest/regalia in golden/heraldic tinctures.
    - Close-magnitude figures display their commander crests over their heads.
- In `live/src/cutaway.js`:
  - Added and exported `regaliaOf(who)` extracting regalia descriptors and aura bonuses.
  - In `wingFigure`, `dressed`, and `yourRank`: figures inherit and propagate War Regalia metadata (`regalia`, `isCommander`, `isFlank`).

### Tactical Banner Morale Aura & Rout Resilience
- In `live/src/fieldcraft.js`:
  - Added and exported `bannerMoraleAura(bf, unit)`.
  - In `moraleTick`:
    - Friendly squads within 12 paces of a commander's standard receive the steadying banner aura (`u.bannerResolve = 0.10`).
    - Units recover morale out of the press faster under the banner (`if (!u.inCombat) m += 0.02 * dt`).
    - Damps rout propagation: nearby rout panic shock is attenuated by `(1 - u.bannerResolve)` (`routPen = 0.12 * (1 - u.bannerResolve)`).
  - In `live/src/battlefield.js` `advanceTactical`:
    - The squad rout threshold drops from 22% down to 18% when supported by a commander's standard.
- In `live/src/battle.js`:
  - In `fightTwin`: sides carrying commander standards gain +5% tactical combat resolve (`regaliaLean`).

### Audio Bank Expansion: Horn Call, Banner Flutter & Victory Cheer
- In `live/src/audio.js`:
  - Added 3 procedural synthesized SFX events to `synth()` and `SFX_EVENTS`:
    - `horn-call`: Dual brass harmonic fanfare (A3 fundamental with fifth and octave harmonics) signaling the General's rally horn.
    - `banner-flutter`: Modulated bandpass noise simulating heavy silk livery standards in the wind.
    - `victory-cheer`: Triumphal rising polyphonic triad chord celebrating decisive field victory.
- In `live/src/game.js`:
  - Wired `horn-call` to the tactical rally button and the `L` General's Horn keydown.
  - Wired `banner-flutter` to `beginGreatField()`.
  - Wired `victory-cheer` to tactical battle victory resolution (`c3.bf.resolved === 'victory'`).

### Documentation & Version Synchronization
- In `live/src/screens.js`:
  - Added v11.20 release note and set `export const VERSION = '11.20'`.
  - Updated `STORY.battle` (`WAR REGALIA, STANDARDS & SQUADS`) detailing the tactical banner resolve aura, regalia crests, and commander squad integration.
- In `package.json`:
  - Updated to `"version": "11.20.0"`.
- In `tools/linecount.py`:
  - Updated `live/src/linecount.js` (`TALLY_VERSION = '11.20'`) and `ROADMAP.md` line count table (1,052,847 hand-written code lines across 1,193 files).

---

## 2. Verification & Battery
- `tools/v1120_harness.mjs`: All 6 verification sections green (synthesized SFX, fieldcraft banner aura and rout damping, battlefield regalia and CP437 glyphs, cutaway regalia propagation, battle.js twin parity, version synchronization).
- `_out/verify_asar_v1120.py`: Created with 9 integrity checks for v11.20 markers.
- Full Battery (`_out/battery-v1120/SUMMARY`): **94 ok / 0 not** across all 94 test suites, harnesses, and parity suites.
