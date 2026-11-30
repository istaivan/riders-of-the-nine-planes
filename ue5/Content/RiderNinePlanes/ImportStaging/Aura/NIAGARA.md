# Aura FlipBook strips → Niagara (UE5)

Web is the ship. These strips are the same LOOK for PIE, not a second clock.

Staged under `ImportStaging/Aura/Anim/`. Each strip is a **horizontal 4×1**
(1024×256). Niagara SubUV: **4 along X, 1 along Y**. Loop the lattice and
the Unmaking; play the burst once.

| Strip | Niagara use | Loop | FPS |
|---|---|---|---|
| `aura_anim_lattice_crossing_strip.png` | crossing / moongate / ley SubUV | yes | 7 |
| `aura_anim_arcana_burst_strip.png` | SPEED-spend unleash, duel stamp, mastery | no | 8 |
| `aura_anim_unmaking_edge_strip.png` | March west overlay, death, kiln/void hazard | yes | 5 |

Hue-rotate the burst per arcana (ember 0, verdure 95, rime 175, umbra 255,
aether 200). Do not import the GIFs as in-game animation; GIFs are itch/docs.

Portrait stills in `Nobles/`, `Retinue/`, `Mounts/` are DataTable portrait
columns later. Stable id is tincture / school / arcana×gait, not a person.

`[AURA-BRIDGE v5.87-NIAGARA]`
