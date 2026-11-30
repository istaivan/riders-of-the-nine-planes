// ============================================================================
// THE CADASTRE — the Guild's land register, and the ground it describes.
//
// ── WHY THIS EXISTS (the plot, not the tech) ────────────────────────────────
// A cadastre is a land register: who holds which ground, and what the ground
// IS. The game already had both halves and had never put them in one drawer.
//
//   · `heraldry.js` grants arms to every chapter, directorate and house.
//   · `bureaucracy.js` collects on them. The Tariff is a schedule of fees.
//   · `greatgame.js` has those same lords fighting over twenty-seven planes.
//
// Arms without land are a costume, and a tithe without a parcel is theft. So
// there is a register underneath all three, and this is it. The Surveyor's
// Office is older than the Guild, resents it, and files anyway.
//
// ── THE WORLD ENLARGEMENT ───────────────────────────────────────────────────
// The Cadastre is not only plates. Every plane a rider enters is now a PARCEL
// with a designation, a holder, and a tithe in force — derived deterministic-
// ally from the plane and the depth, so the same journey always reads the
// same. The ground stops being scenery and starts being *administered*, which
// is the joke the Brass Bureau has been making since v1.20.
//
// It also explains the seams (v1.97) after the fact, which is the good kind of
// accident: the five lithologies are the five things the Surveyor records,
// because what the ground IS decides who may break it and with what.
//
// Additive: this names and describes. It changes no rule, no stat, no cost.
// ============================================================================

export const CADASTRE_DIR = 'polyasset/cadastre/';

export const CADASTRE_PREAMBLE = [
  'Arms without land are a costume. A tithe without a parcel is theft.',
  'The Surveyor’s Office is older than the Guild, resents it, and files',
  'anyway — because somebody has to know what the ground actually IS.',
];

// ---------------------------------------------------------------------------
// PARCELS — every plane is administered land.
// ---------------------------------------------------------------------------

const HOLDERS = [
  'the Ostlers’ Guild, Third Chapter',
  'the Brass Bureau, Directorate of Ways',
  'the Order That Keeps The Seal',
  'the Hanged Chapter',
  'House Verrick of the Long Fold',
  'the Farriers’ Moot',
  'the Directorate of Immolation',
  'House Ashlin, in abeyance',
  'the Guild, in escheat (no heir found)',
];

const TITHES = [
  'one saddle in nine',
  'the greater part of the second harvest',
  'a hoof-count, quarterly',
  'nothing — exempt by ancient error',
  'two stamps and a witness',
  'the tenth beast, or its weight in essence',
  'unassessed; the Surveyor declines to visit',
];

const TENURE = [
  'freehold', 'in fee', 'by service of the road', 'on sufferance',
  'disputed', 'sequestered', 'held against the Unmaking',
];

/** Deterministic: the same plane at the same depth is always the same parcel. */
export function parcelFor(planeDef, depth) {
  const id = (planeDef && (planeDef.id || planeDef.name)) || 'unknown';
  let h = 2166136261;
  const key = `${id}:${depth | 0}`;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const pick = (arr, salt) => arr[((h >>> salt) % arr.length)];
  // Designation: sheet / parcel, in the Surveyor's own notation.
  const sheet = 1 + ((h >>> 3) % 27);
  const parcel = 1 + ((h >>> 11) % 400);
  return {
    designation: `${String(sheet).padStart(2, '0')}–${String(parcel).padStart(3, '0')}`,
    holder: pick(HOLDERS, 5),
    tithe: pick(TITHES, 13),
    tenure: pick(TENURE, 19),
  };
}

/** One line, for the Atlas / plane omen. */
export function parcelLine(planeDef, depth) {
  const p = parcelFor(planeDef, depth);
  return `Parcel ${p.designation} · ${p.tenure} · held by ${p.holder}`;
}

// ---------------------------------------------------------------------------
// THE SHEETS — what the Surveyor filed, in what form, and its active game mechanic.
// ---------------------------------------------------------------------------

export const CADASTRE = [
  { id: 'lith-bramble', name: 'BRAMBLE', form: '.tld  grid rule', file: 'lith-bramble',
    note: 'Verdure stone governed by cellular automata. Tracing its growth rule gives '
        + 'complete immunity to briar entanglement, allowing charges to maintain top speed.',
    mechanic: { key: 'bramble_passability', title: 'Verdure Grid Passability',
      desc: 'Immunity to briar and bramble entanglement; charge preserves speed' } },
  { id: 'lith-ice', name: 'ICE PLUG', form: '.scr  Bayer ramp', file: 'lith-ice',
    note: 'Rime stone indexed on Bayer ramps. Calibrates hoof traction against banded '
        + 'glacial frost, preserving 75% speed on tight turns without spin-out.',
    mechanic: { key: 'ice_traction', title: 'Rime Traction Ramp',
      desc: 'Turning on ice preserves 75% speed without spin-out' } },
  { id: 'lith-slag', name: 'SLAG', form: '.doi  cooled flow', file: 'lith-slag',
    note: 'Ember stone cooled into vesicular basalt. Provides absolute thermal '
        + 'insulation, allowing safe crossing of burning magma vents and volcanic fissures.',
    mechanic: { key: 'slag_insulation', title: 'Basalt Slag Insulation',
      desc: 'Zero heat damage when crossing magma seams or burning vents' } },
  { id: 'lith-brass', name: 'BRASS LATTICE', form: '.qoi  moire', file: 'lith-brass',
    note: 'Aether stone cut in moiré patterns. Dampens electro-static resonance, '
        + 'cutting lightning damage and galvanic shock from brass mechanisms by 50%.',
    mechanic: { key: 'brass_damping', title: 'Aetheric Moire Damping',
      desc: 'Lightning and electro-shock damage reduced by 50%' } },
  { id: 'lith-void', name: 'VOID-KNOT', form: '.doi  sparse field', file: 'lith-void',
    note: 'Umbra stone mapped as negative sparse space. Anchors spatial inertia across '
        + 'abyssal fissures, providing total immunity to instant-kill pit drops.',
    mechanic: { key: 'void_nullification', title: 'Umbral Void Nullification',
      desc: 'Complete immunity to instant-kill abyssal void drop tiles' } },

  { id: 'relief-steppe', name: 'THE STEPPE, IN RELIEF', form: '.stl  mesh',
    file: 'relief-steppe',
    note: 'Triangulated surface mesh of the high steppe. Grants +2 tiles of open-terrain '
        + 'vision and +1 range to mounted archery when riding flat horizons.',
    mechanic: { key: 'steppe_survey', title: 'Steppe Elevation Survey',
      desc: '+2 vision tiles and +1 mounted archery range on open terrain' } },
  { id: 'relief-caverns', name: 'THE CAVERNS, IN RELIEF', form: '.stl  mesh',
    file: 'relief-caverns',
    note: 'Subterranean acoustic elevation model. Traces acoustic reflections through '
        + 'gallery rock, revealing subterranean enemy movements up to 8 tiles away.',
    mechanic: { key: 'cavern_acoustics', title: 'Cavern Acoustic Mapping',
      desc: 'Reveals subterranean enemy footsteps up to 8 tiles away' } },
  { id: 'cadastral-sheet', name: 'A CADASTRAL SHEET', form: '.dxf  title block',
    file: 'cadastral-sheet',
    note: 'Master parcel deed and survey sheet. Traces boundary lines on HUD and '
        + 'demesne inspection, boosting tax and tithe revenue across held lands by +20%.',
    mechanic: { key: 'demesne_deed', title: 'Surveyed Demesne Deed',
      desc: '+20% parcel tithe and revenue yield across all held demesnes' } },
  { id: 'boundary-run', name: 'A BOUNDARY RUN', form: '.plt  pen survey',
    file: 'boundary-run',
    note: 'Perambulated pen-plot boundary circuit. Formally records holding borders, '
        + 'conferring +15 garrison defense against rival raids and usurpation.',
    mechanic: { key: 'frontier_bounds', title: 'Perambulated Frontier Bounds',
      desc: 'Holding border patrols gain +15% defense against rival probes' } },
  { id: 'march-geometry', name: 'THE MARCH, IN GEOMETRY', form: '.dxf  hyperbolic',
    file: 'march-geometry',
    note: 'Hyperbolic survey of inter-planar causeways. Optimizes travel angles across '
        + 'paved routes, cutting imperial road movement costs from 1.0 down to 0.5.',
    mechanic: { key: 'road_shortening', title: 'Hyperbolic Road Shortening',
      desc: 'Imperial paved road travel costs 0.5 travel points instead of 1' } },

  { id: 'twentyseven', name: 'THE TWENTY-SEVEN', form: '.ndc  rank-4',
    file: 'twentyseven',
    note: 'Pan-planar 4-axis tenure matrix. Holding demesnes across distinct elemental '
        + 'families yields a 1.25x prestige multiplier in imperial councils.',
    mechanic: { key: 'pan_hegemony', title: 'Pan-Planar Hegemony',
      desc: '1.25x prestige multiplier for holding ground across distinct families' } },
  { id: 'tithe', name: 'THE TITHE ROLL', form: '.ndc  cube', file: 'tithe',
    note: 'Three-dimensional tithe cube (depth x family x measure). Actively calculates '
        + 'holding stores, seasonal grain levies, and estate essence yields.',
    mechanic: { key: 'tithe_matrix', title: 'Tithe Matrix Yield',
      desc: 'Active 3-axis yield calculation for stores and parcel harvests' } },
  { id: 'weather', name: 'THE WEATHER BOOK', form: '.ndc  time x band',
    file: 'weather',
    note: 'Spectrographic weather forecast across planar bands. Predicts etheric squalls, '
        + 'negating travel delay and blizzard movement penalties on the march.',
    mechanic: { key: 'atmospheric_forecast', title: 'Atmospheric Forecast & Ward',
      desc: 'Negates travel speed penalties during planar blizzards and storms' } },
  { id: 'watertable', name: 'THE WATER TABLE', form: '.ndc  critical line',
    file: 'watertable',
    note: 'Hydrological depth chart tracking subterranean water tables. Maps stable '
        + 'ford crossings, eliminating current drag and drowning hazard in flooded valleys.',
    mechanic: { key: 'water_survey', title: 'Hydrological Subsurface Survey',
      desc: 'Fording rivers costs normal wading speed without flood risk' } },

  { id: 'vault-plan', name: 'A SEALED VAULT, IN PLAN', form: '.map  brush',
    file: 'vault-plan',
    note: 'Architectural blueprint of sealed guild vaults. Identifies hidden reliquary '
        + 'recesses, guaranteeing 1 additional grand relic or arcane draught in sealed chambers.',
    mechanic: { key: 'vault_blueprint', title: 'Vault Architectural Blueprint',
      desc: 'Sealed vaults guarantee 1 additional grand relic or phial' } },
  { id: 'node-shrine', name: 'A NODE SHRINE', form: '.mdl  alias mesh',
    file: 'node-shrine',
    note: 'Surrounding elevation of wayside node shrines. Communion at these sacred '
        + 'wayposts restores 100% essence and bestows 50 turns of swiftness.',
    mechanic: { key: 'shrine_communion', title: 'Node Shrine Communion',
      desc: 'Resting at wayside shrines restores 100% essence and grants swiftness' } },
  { id: 'surface-verdant', name: 'VERDANT SURFACING', form: '.wal  indexed',
    file: 'surface-verdant',
    note: 'Indexed living moss surfacing. Riding or halting on verdant turf allows '
        + 'mounts to graze naturally, restoring 1 vitality per turn in the field.',
    mechanic: { key: 'pasture_grazing', title: 'Lush Pasture Grazing',
      desc: 'Grazing mount on natural grass restores 1 vitality per turn' } },
  { id: 'first-survey', name: 'THE FIRST SURVEY', form: '.mac  1-bit',
    file: 'first-survey',
    note: '1-bit primordial charter of planar rights. Citing this ancient survey '
        + 'adds +2 precedent weight during Assize court hearings and title arbitrations.',
    mechanic: { key: 'antiquarian_rights', title: 'Antiquarian Demesne Rights',
      desc: 'Grants +2 legal precedent weight in Assize succession disputes' } },
  { id: 'parcel-card', name: 'A PARCEL CARD', form: '.pcx  punched', file: 'parcel-card',
    note: 'Punched deed index for provincial holdings. Detached garrisons assigned with '
        + 'a valid card maintain demesne stability indefinitely with zero decay.',
    mechanic: { key: 'punched_registry', title: 'Punched Parcel Registry',
      desc: 'Detached officer garrisons preserve holding stability with zero decay' } },
  { id: 'terrain-ledger', name: 'THE TERRAIN LEDGER', form: '.tld  tile ledger',
    file: 'terrain-ledger',
    note: 'Tile ledger classifying planar soil hardness and abrasiveness. Selecting '
        + 'appropriate gait and path cuts saddle, tack, and horseshoe wear by 50%.',
    mechanic: { key: 'litho_durability', title: 'Lithological Durability',
      desc: 'Reduces tack and horse shoeing wear-and-tear by 50%' } },
  { id: 'shells', name: 'THE SHELLS', form: '.doi  harmonic', file: 'shells',
    note: 'Harmonic shell diagram of nested realities. Descending through planar '
        + 'boundaries projects a resonant ward, providing +15 temporary shielding.',
    mechanic: { key: 'harmonic_shielding', title: 'Harmonic Shell Shielding',
      desc: 'Descending into nested planes grants +15 temporary shielding' } },
  { id: 'gate-network', name: 'THE GATE NETWORK', form: '.dxf  linked fibres',
    file: 'gate-network',
    note: 'Routing table of the twenty-seven moongates. Resolves portal drift, '
        + 'eliminating landing scatter and ensuring precise exit at the target quadrant.',
    mechanic: { key: 'moongate_route', title: 'Interconnected Moongate Route',
      desc: 'Eliminates moongate scatter; consistently exits at quadrant portal' } },
];

export function cadastreFormats() {
  const seen = [];
  for (const s of CADASTRE) {
    const ext = (s.form.match(/\.[a-z0-9]+/) || [''])[0];
    if (ext && !seen.includes(ext)) seen.push(ext);
  }
  return seen;
}

export function cadastreMechanic(id) {
  const s = CADASTRE.find((item) => item.id === id);
  return s ? s.mechanic : null;
}

export function allCadastreMechanics() {
  return CADASTRE.map((s) => ({ id: s.id, name: s.name, form: s.form, ...s.mechanic }));
}

export function selfCheck() {
  const problems = [];
  if (CADASTRE.length !== 22) problems.push(`CADASTRE length expected 22, got ${CADASTRE.length}`);
  for (const s of CADASTRE) {
    if (!s.mechanic || !s.mechanic.key || !s.mechanic.title || !s.mechanic.desc) {
      problems.push(`cadastre sheet ${s.id} missing valid mechanic`);
    }
  }
  return problems;
}



// ---------------------------------------------------------------------------
// THE ASSAY OFFICE (v2.04) — a ~10% widening of the Cadastre, no more.
//
// The Surveyor records what the ground IS. Somebody has to CERTIFY it, and
// that is a different office with a different temperament. The Assay Office
// does not visit. It computes, from what the Surveyor sends, and it will not
// certify a writ that reached it out of order — draft, then seal, then file,
// and a clerk who files a draft is not corrected, he is returned.
//
// This is the in-fiction reason the Rust module exists and is shaped the way
// it is: the Office's rules are *typed*, not remembered. A writ that cannot
// be filed early is better than a rule that says you should not.
// ---------------------------------------------------------------------------

export const ASSAY_OFFICE = {
  name: 'THE ASSAY OFFICE',
  motto: 'It does not visit. It computes.',
  duties: [
    'Certifies a parcel designation against the Surveyor\u2019s sheet.',
    'Seals writs, in order, and returns anything filed out of it.',
    'Assays the arcana lattice \u2014 which stone yields to which.',
    'Reckons the pressure on a contested beast (the claim roll).',
    'Counts the ground: how many regions a plane has, and what a seam joins.',
  ],
  note: 'The Office is unloved and unbribable, and the two facts are '
      + 'related. Its clerks are said to be unable to imagine a writ in the '
      + 'wrong order \u2014 not unwilling, unable.',
};
