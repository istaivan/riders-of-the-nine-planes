// ============================================================================
// DRAGONS — V1246_FLYING_DRAGONS (Riders 12.46, Gemini 4 Neon).
// Closes V1227_SOON_FLYING_DRAGONS: researched dragon flight taxonomy,
// five original winged dragon species on the planes, and fielded tail/wing
// classification. Pure zero-import leaf module (no dependency cycles).
//
// RESEARCHED LORE SOURCES (public domain heraldry/bestiary + D&D 3.5e/5e SRD):
//   1. Arthur Charles Fox-Davies, "A Complete Guide to Heraldry" (1909, PD):
//      - Dragon: four legs + two bat-like membranous wings + barbed tail -> FLIES.
//      - Wyvern: two hind legs (raptor talons) + two membranous wings + coiled
//        barbed/stinger tail -> FLIES.
//      - Lindworm (German Lindwurm): wingless dragon (2 forelegs or 0) -> WALKS.
//      - Drake (4 legs, 0 wings) & Wyrm (limbless, 0 wings) -> WALK / CRAWL.
//   2. Edward Topsell, "The History of Four-Footed Beasts and Serpents"
//      (1607-1608, PD) & European heraldry:
//      - Amphiptere (Greek amphi + pteron, "two-winged"): limbless serpentine
//        body + two feathered wings -> FLIES.
//   3. D&D 3.5e SRD (True Dragon, Wyvern, Salamander) & 5e SRD (Wyvern):
//      - True Dragon: fly speed, breath weapon, secondary wing slam, Tail Slap
//        (Large+, 1.5x Str), Tail Sweep (Gargantuan+, 30-40 ft half-circle).
//      - Wyvern: fly 60 ft (3.5e poor) / 80 ft (5e), talons (Improved Grab),
//        venomous Tail Sting (10 ft reach), NO breath weapon.
//      - Salamander: wingless fiery serpentine reptile with Tail Slap.
//
// Knob: setFlyingDragons(false) restores 12.45 (no new flying-dragon flight/arms).
// ============================================================================

export const MARK = 'V1246_FLYING_DRAGONS';

let ON = true;
export function setFlyingDragons(v) { ON = !!v; return ON; }
export function flyingDragonsOn() { return ON; }

export const TAXONOMY = Object.freeze({
  dragon: Object.freeze({
    flies: true, legs: 4, wings: 'membrane', altitude: 2.8, stoop: 1.35,
    breath: true, talons: false, tail: 'sweep', recipe: 'dragon', form: 'form-dragon',
    source: 'Fox-Davies (1909, PD): 4 legs + 2 membrane wings; SRD 3.5e True Dragon: fly, breath, tail slap/sweep',
  }),
  wyvern: Object.freeze({
    flies: true, legs: 2, wings: 'membrane', altitude: 2.4, stoop: 1.30,
    breath: false, talons: true, tail: 'sting', recipe: 'wyvern', form: 'form-wyvern',
    source: 'Fox-Davies (1909, PD): 2 hind taloned legs + 2 membrane wings; SRD 3.5e/5e Wyvern: fly 60/80 ft, talons, venomous tail sting, no breath',
  }),
  amphiptere: Object.freeze({
    flies: true, legs: 0, wings: 'feathered', altitude: 2.6, stoop: 1.25,
    breath: true, talons: false, tail: 'slap', recipe: 'amphiptere', form: 'form-amphiptere',
    source: 'Topsell (1608, PD) & heraldry: Greek amphi-pteron, limbless winged serpent with 2 feathered wings',
  }),
  drake: Object.freeze({
    flies: false, legs: 4, wings: null, altitude: 0, stoop: 1.0,
    breath: true, talons: false, tail: 'slap', recipe: 'drake', form: 'form-drake',
    source: 'Fox-Davies / bestiary + Riders 12.27 ruling: 4 legs, 0 wings -> walks and breathes, tail slap',
  }),
  wyrm: Object.freeze({
    flies: false, legs: 0, wings: null, altitude: 0, stoop: 1.0,
    breath: true, talons: false, tail: 'sweep', recipe: 'drake', form: 'form-drake',
    source: 'Germanic/Norse bestiary + Riders 12.27 ruling: 0 wings -> crawls and breathes, tail sweep',
  }),
  lindworm: Object.freeze({
    flies: false, legs: 2, wings: null, altitude: 0, stoop: 1.0,
    breath: false, talons: false, tail: 'slap', recipe: 'salamander', form: 'form-salamander',
    source: 'Fox-Davies (1909, PD): Germanic wingless serpent-dragon -> grounded walker, tail slap',
  }),
});

/** Five original flying dragon species on the planes (added to ENEMIES & PLANES in data.js). */
export const DRAGON_ENEMIES = Object.freeze({
  ashwyvern: Object.freeze({
    name: 'the Kiln Wyvern', glyph: 'W', color: '#ff8a3c', hp: 46, atk: 12, xp: 44, essence: 12,
    arcana: 'ember', dragonKind: 'wyvern', planes: Object.freeze(['fire', 'caverns']),
  }),
  rimewyvern: Object.freeze({
    name: 'the Crag Wyvern', glyph: 'W', color: '#8fd8ff', hp: 46, atk: 12, xp: 44, essence: 12,
    arcana: 'rime', dragonKind: 'wyvern', planes: Object.freeze(['frost', 'salt_shallows']),
  }),
  aetheramphiptere: Object.freeze({
    name: 'the Brass Amphiptere', glyph: 'S', color: '#ffd76a', hp: 52, atk: 13, xp: 52, essence: 14,
    arcana: 'aether', dragonKind: 'amphiptere', planes: Object.freeze(['nodes', 'gilded_approach']),
  }),
  umbradragon: Object.freeze({
    name: 'the Eclipse Dragon', glyph: 'D', color: '#c39bff', hp: 78, atk: 16, xp: 84, essence: 22,
    arcana: 'umbra', dragonKind: 'dragon', planes: Object.freeze(['shadow', 'seal']),
  }),
  verduredragon: Object.freeze({
    name: 'the Canopy Dragon', glyph: 'D', color: '#8fd694', hp: 74, atk: 15, xp: 78, essence: 20,
    arcana: 'verdure', dragonKind: 'dragon', planes: Object.freeze(['verdant']),
  }),
});

export const WINGED_FORMS = Object.freeze(['form-dragon', 'form-wyvern', 'form-amphiptere', 'form-moth', 'form-raven', 'form-swan', 'form-gargoyle']);   // V1247_SHELF_GAPS
export const WING_FRAMES = Object.freeze(['fold', 'up', 'middown', 'down', 'midup', 'glide', 'stoop']);
const WINGED_SET = new Set(WINGED_FORMS);

const BREATH_INK = Object.freeze({
  ember: '#ff7a2a', rime: '#bfe9ff', umbra: '#b39ddb', aether: '#ffd76a', verdure: '#a4e86a',
  brine: '#7fd4c8', silt: '#d8c9a8', gale: '#e8f0ff', marrow: '#efe6cf', gilt: '#ffe07a',
});

const WYVERN_GRAB = Object.freeze({
  per: 1, every: 4.5, style: 'drop',
  why: 'SRD 3.5e Wyvern: Improved Grab with talons, drops prey from aloft',
});

export function isWingedForm(bodyId) {
  return typeof bodyId === 'string' && WINGED_SET.has(bodyId.split('~')[0]);
}

export function wingFrameId(bodyId, frame) {
  if (!ON || !isWingedForm(bodyId)) return bodyId;
  const base = String(bodyId).split('~')[0];
  return frame && frame !== 'fold' ? `${base}~${frame}` : base;
}

function isHumanTroop(u, f) {
  if (!f || typeof f !== 'object') return false;
  if (f.beast || f.outside || f.glyphOnly || f.dragonKind) return false;
  const t = String(f.type || (u && u.type) || '').toLowerCase();
  if (t && DRAGON_ENEMIES[t]) return false;
  // An ordinary foot soldier (kind 0) with a surname like "Drake" is a man, never a dragon.
  return f.kind === 0 && !f.species && !f.mount && !f.mountId;
}

/** Resolve the dragon/draconic taxon of a unit or enemy prototype, or null. */
export function taxonOf(ref) {
  if (!ref) return null;
  if (typeof ref === 'string') {
    const k = ref.trim().toLowerCase();
    if (DRAGON_ENEMIES[k]) return DRAGON_ENEMIES[k].dragonKind;
    if (TAXONOMY[k]) return k;
    return matchWords(k);
  }
  const f = (ref.fig && typeof ref.fig === 'object') ? ref.fig : ref;
  if (isHumanTroop(ref, f)) return null;
  const dk = ref.dragonKind || f.dragonKind;
  if (dk && TAXONOMY[dk]) return dk;
  for (const cand of [ref.type, f.type, ref.id, f.id]) {
    if (!cand) continue;
    const low = String(cand).trim().toLowerCase();
    if (DRAGON_ENEMIES[low]) return DRAGON_ENEMIES[low].dragonKind;
  }
  const txt = [ref.type, f.type, ref.species, f.species, f.name, ref.name].filter(Boolean).join(' ').toLowerCase();
  return matchWords(txt);
}

function matchWords(txt) {
  if (!txt) return null;
  if (/\bwyverns?\b/.test(txt)) return 'wyvern';
  if (/\bamphipteres?\b/.test(txt)) return 'amphiptere';
  if (/\blindw(?:o|y)rms?\b/.test(txt)) return 'lindworm';
  // Never match "dragonfly" as a dragon.
  if (/(^|[^a-z])dragons?($|[^a-z])/.test(txt)) return 'dragon';
  if (/wyrms?($|[^a-z])/.test(txt)) return 'wyrm';
  if (/drakes?($|[^a-z])/.test(txt)) return 'drake';
  return null;
}

/** Normalized flight trait record for qualifying flying dragons (dragon, wyvern, amphiptere), or null. */
export function flightOf(ref) {
  if (!ON || !ref) return null;
  const taxon = taxonOf(ref);
  const T = taxon && TAXONOMY[taxon];
  if (!T || !T.flies) return null;
  return {
    mountId: null,
    flight: true,
    hover: false,
    wings: T.wings,
    altitude: T.altitude,
    stoop: T.stoop,
    moatImmune: true,
    flyTags: ['winged', 'dragon', taxon],
  };
}

/** Aerial arms for a flying dragon species (breath for dragon/amphiptere; talons for wyvern), or null. */
export function armsOf(ref) {
  if (!ON || !ref) return null;
  const taxon = taxonOf(ref);
  const T = taxon && TAXONOMY[taxon];
  if (!T || !T.flies) return null;
  const f = (ref && typeof ref === 'object' && ref.fig) || ref || {};
  const arcana = ref.arcana || f.arcana || (DRAGON_ENEMIES[f.type || ref.type] && DRAGON_ENEMIES[f.type || ref.type].arcana) || 'ember';
  return Object.freeze({
    breath: !!T.breath,
    talons: !!T.talons,
    tear: T.talons ? 1.0 : 0.9,
    weight: taxon === 'dragon' ? 1.5 : (taxon === 'wyvern' ? 1.25 : 1.15),
    ink: BREATH_INK[arcana] || '#ff7a2a',
    what: T.breath ? 'its breath' : 'talons and venomous sting',
  });
}

/** Talon grab spec for a fielded flying wyvern (SRD 3.5e Improved Grab), or null. */
export function grabSpecOf(ref) {
  if (!ON || !ref) return null;
  return taxonOf(ref) === 'wyvern' ? WYVERN_GRAB : null;
}

/**
 * Tail attack mode for a fielded plane monster (T4, V1246_TAIL_FIELD):
 *   dragon / wyrm -> 'sweep' (SRD Gargantuan tail sweep + slap)
 *   wyvern        -> 'sting' (SRD venomous tail sting)
 *   drake / amphiptere / lindworm / salamander -> 'slap' (SRD tail slap)
 */
export function monsterTailOf(u) {
  if (!u || typeof u !== 'object') return null;
  const f = (u.fig && typeof u.fig === 'object') ? u.fig : u;
  if (isHumanTroop(u, f)) return null;
  // Require monster/beast/outsider/dragonKind identity so human units never tail-slap
  const isMonster = !!(f.beast || f.outside || f.glyphOnly || f.dragonKind || u.dragonKind || DRAGON_ENEMIES[f.type || u.type]);
  if (!isMonster) return null;
  const taxon = taxonOf(u);
  if (taxon && TAXONOMY[taxon]) return TAXONOMY[taxon].tail;
  const txt = `${f.type || ''} ${f.name || ''} ${u.species || ''}`.toLowerCase();
  if (/salamander|hydra/.test(txt)) return 'slap';   // V1247_SHELF_GAPS
  if (/scorpion/.test(txt)) return 'sting';          // V1247_SHELF_GAPS
  if (/leviathan/.test(txt)) return 'sweep';         // V1247_SHELF_GAPS
  return null;
}

export function selfCheck() {
  const p = [];
  if (Object.keys(DRAGON_ENEMIES).length !== 5) p.push(`expected 5 DRAGON_ENEMIES, got ${Object.keys(DRAGON_ENEMIES).length}`);
  for (const [id, d] of Object.entries(DRAGON_ENEMIES)) {
    const fl = flightOf({ fig: { type: id, name: d.name, beast: true, arcana: d.arcana, dragonKind: d.dragonKind } });
    if (!fl || !fl.flight || !fl.moatImmune) p.push(`${id} did not resolve as flying dragon`);
    const ar = armsOf({ fig: { type: id, name: d.name, beast: true, arcana: d.arcana, dragonKind: d.dragonKind } });
    if (!ar) p.push(`${id} has no dragon arms`);
    if (d.dragonKind === 'wyvern' && (ar.breath || !ar.talons || !grabSpecOf({ fig: { type: id, dragonKind: 'wyvern', beast: true } }))) {
      p.push(`${id} wyvern should fight with talons/sting, not breath`);
    }
    if (d.dragonKind === 'dragon' && (!ar.breath || ar.talons)) p.push(`${id} true dragon should breathe`);
  }
  for (const ground of ['feral drake', 'ash wyrm', 'iron lindworm', 'the Folio Drake']) {
    if (flightOf({ fig: { name: ground, beast: true } })) p.push(`grounded taxon "${ground}" falsely flew`);
  }
  if (flightOf({ fig: { name: 'giant dragonfly', beast: true } })) p.push('dragonfly falsely matched dragon');
  if (taxonOf({ fig: { kind: 0, name: 'Drake' } }) !== null) p.push('human footman named Drake matched dragon taxon');
  if (monsterTailOf({ fig: { type: 'ashwyvern', name: 'the Kiln Wyvern', beast: true, dragonKind: 'wyvern' } }) !== 'sting') p.push('wyvern tail should be sting');
  if (monsterTailOf({ fig: { type: 'umbradragon', name: 'the Eclipse Dragon', beast: true, dragonKind: 'dragon' } }) !== 'sweep') p.push('true dragon tail should be sweep');
  if (monsterTailOf({ fig: { type: 'ashsalamander', name: 'ash salamander', beast: true } }) !== 'slap') p.push('salamander tail should be slap');
  if (wingFrameId('form-wyvern', 'up') !== 'form-wyvern~up' || wingFrameId('form-wyvern', 'fold') !== 'form-wyvern') p.push('wingFrameId broken');
  setFlyingDragons(false);
  const off = flightOf({ fig: { type: 'umbradragon', beast: true, dragonKind: 'dragon' } });
  setFlyingDragons(true);
  if (off !== null || !flyingDragonsOn()) p.push('setFlyingDragons(false) did not disable flying dragons');
  return p;
}
