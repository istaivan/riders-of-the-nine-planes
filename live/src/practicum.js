// ============================================================================
// THE PRACTICUM — the Guild's school of arms, and its case of plates.
//
// ── WHY THIS EXISTS (the plot, not the tech) ────────────────────────────────
// The Code already implied a school and nobody had drawn it. The Stricture Of
// Career does not say *try* to cast at speed; it says
//
//     "Magic taken at a walk is a confession. One casts at speed or one does
//      not cast."
//
// A rule phrased like that is not advice. It is a MARK, and a mark implies an
// examiner, a syllabus, and a case of drill plates that the examiner brings
// to the field. That is the Practicum, and the Instructor of Arms is the
// least popular officer in the Guild for exactly the reasons you would guess.
//
// ── THE ECHO ────────────────────────────────────────────────────────────────
// The Practicum withholds in the same shape the Register does. Six plates are
// ISSUED to a student. Six sit in the same case, in the same hand, and are
// not issued — the drills for the Withheld Strictures, which the Guild will
// neither teach nor destroy. The Instructor carries all twelve to every
// examination and has never been asked why.
//
// A cavalier who has ridden with all twelve has not been taught them. He has
// simply been in the room with the case often enough.
//
// ── FORM FOLLOWS RULE ───────────────────────────────────────────────────────
// Same filing doctrine as the Cartulary: the correct form of a thing is the
// form the thing has. A drill diagram is MEASURED, so it is drawn in lines. A
// radius given by a rule (2 + speed/2) is drawn at that radius. A matchup
// table with three axes is filed as a cube. The Instructor considers a
// prettier drawing to be a false one.
//
// Additive: nothing here changes a spell, a number, or a rule. It is the
// paperwork that was always implied by the rules that already existed.
// ============================================================================

export const PRACTICUM_DIR = 'polyasset/practicum/';

export const PRACTICUM_PREAMBLE = [
  'The Stricture Of Career does not counsel. It marks.',
  'Where there is a mark there is an examiner; where there is an examiner',
  'there is a case of plates. The Instructor brings twelve and issues six.',
];

// issued: is this drill taught, or is it one of the six that are not?
// Each drill now carries its substantive game mechanic.
export const PRACTICUM = [
  { id: 'charge-blast', name: 'CINDER BURST', form: '.dxf  drill diagram',
    file: 'charge-blast', issued: true,
    note: 'Cinder burst drill diagram. Measures exact conical propagation, expanding '
        + 'Cinder Burst radius by +1 tile and adding +4 direct fire damage to blast cones.',
    mechanic: { key: 'cinder_drill', title: 'Cinder Burst Drill',
      desc: '+1 blast radius and +4 fire damage to Cinder Burst cone' } },
  { id: 'nova', name: 'FROST NOVA', form: '.plt  pen ring',
    file: 'nova', issued: true,
    note: 'Frost Nova pen-plotter radial drill. Expands nova freeze radius to '
        + '(3 + speed/2) and guarantees 100% freeze chance on all engulfed hostiles.',
    mechanic: { key: 'frost_drill', title: 'Frost Nova Drill',
      desc: 'Frost Nova radius expands to (3 + speed/2) with 100% freeze' } },
  { id: 'lance', name: 'CHAIN BOLT', form: '.dxf  geodesics',
    file: 'lance', issued: true,
    note: 'Chain bolt geodesic curves. Traverses non-Euclidean curvature to chain '
        + 'lightning through up to 3 additional targets with full armor penetration.',
    mechanic: { key: 'chain_geodesic', title: 'Chain Bolt Geodesic',
      desc: 'Chain Bolt arcs through up to 3 additional foes with armor-pierce' } },
  { id: 'wake', name: 'VERDANT SNARE', form: '.plt  space-filling',
    file: 'wake', issued: true,
    note: 'Space-filling verdant wake pattern. Deploys non-overlapping bramble roots '
        + 'that extend entangle duration by +3 turns and drain 2 HP/turn from foes.',
    mechanic: { key: 'snare_spacing', title: 'Verdant Snare Spacing',
      desc: '+3 turns root duration and drains 2 HP/turn from snared enemies' } },
  { id: 'cleave', name: 'UMBRAL CLEAVE', form: '.dxf  linked fibres',
    file: 'cleave', issued: true,
    note: 'Bilateral umbral cleave geometry. Sweeps both flanks simultaneously for '
        + '+3 extra slash damage and cloaks the rider in a 2-turn shadowy wake.',
    mechanic: { key: 'cleave_flank', title: 'Umbral Cleave Flank Sweep',
      desc: '+3 slash damage and creates a 2-turn shadowy concealment wake' } },
  { id: 'sunder', name: 'SUNDERING CHARGE', form: '.dxf  attractor',
    file: 'sunder', issued: true,
    note: 'Sundering attractor shockwave drill. Focuses kinetic concussion into a '
        + 'frontal cone, shattering adjacent stone walls and stunning large foes for 2 turns.',
    mechanic: { key: 'sunder_shockwave', title: 'Sundering Attractor Shockwave',
      desc: 'Shatters adjacent stone walls and stuns large foes for 2 turns' } },

  { id: 'withheld', name: 'THE UNISSUED CASE', form: '.ndc  rank-4',
    file: 'withheld', issued: false,
    note: 'Unissued curriculum of the Withheld Strictures. Cavaliers bold enough '
        + 'to swear withheld oaths reap +50% bonus essence on every plane cleared.',
    mechanic: { key: 'withheld_syllabus', title: 'The Unissued Case Syllabus',
      desc: 'Sworn Withheld Strictures yield +50% bonus essence per plane' } },
  { id: 'sunspear', name: 'SUNSPEAR', form: '.doi  boundary set',
    file: 'sunspear', issued: false,
    note: 'Boundary set focus for the heavy lance. Unleashing Sunspear at top '
        + 'speed fires a 5-tile piercing beam dealing 15 radiant damage.',
    mechanic: { key: 'sunspear_focus', title: 'Solar Spear Focus',
      desc: 'Casting at max speed fires a 15-damage piercing radiant beam' } },
  { id: 'rimewall', name: 'RIMEWALL', form: '.doi  standing mode',
    file: 'rimewall', issued: false,
    note: 'Standing-mode cryo-barrier drill. Halting or pivoting abruptly projects '
        + 'an interlocking crystal rampart that absorbs the next incoming blow.',
    mechanic: { key: 'rimewall_stance', title: 'Glacial Rampart Stance',
      desc: 'Stopping or turning deploys a crystal rime barrier absorbing 1 hit' } },
  { id: 'nightstep', name: 'NIGHTSTEP', form: '.doi  attractor',
    file: 'nightstep', issued: false,
    note: 'Attractor phase shift contingency. When suffering a lethal strike below '
        + '10% HP, the rider instantly jaunts 3 tiles backward, evading death.',
    mechanic: { key: 'nightstep_jaunt', title: 'Shadow Jaunt Contingency',
      desc: 'Lethal hit below 10% HP jaunts 3 tiles back, saving the rider' } },
  { id: 'quickening', name: 'QUICKENING', form: '.doi  golden packing',
    file: 'quickening', issued: false,
    note: 'Golden-ratio metabolic overdrive. Harmonizes mount and cavalier respiration, '
        + 'doubling natural HP regeneration rate while remaining in the saddle.',
    mechanic: { key: 'quickening_metabolism', title: 'Verdant Metabolism',
      desc: 'Doubles natural health regeneration while in the saddle' } },
  { id: 'pyreseed', name: 'PYRE SEED', form: '.doi  prime diagonals',
    file: 'pyreseed', issued: false,
    note: 'Diagonal dispersion pattern for volatile cinders. Trampling foes seeds '
        + 'the turf with delayed embers that detonate for 8 fire damage underfoot.',
    mechanic: { key: 'pyreseed_embers', title: 'Immolation Embers',
      desc: 'Trampled foes drop burning seeds dealing 8 fire damage on trigger' } },

  { id: 'matchup', name: 'THE ARCANA MATCHUP', form: '.ndc  cube',
    file: 'matchup', issued: true,
    note: 'Three-dimensional elemental dominance matrix. Elevates arcanum superiority '
        + 'advantage, increasing weakness-strike damage from +15% to +35%.',
    mechanic: { key: 'matchup_mastery', title: 'Tactical Triad Mastery',
      desc: 'Elemental advantage deals +35% damage (up from +15%)' } },
  { id: 'falloff', name: 'DAMAGE FALLOFF', form: '.ndc  time x distance',
    file: 'falloff', issued: true,
    note: 'Ballistic wave conservation ledger. Eliminates radial blast falloff, '
        + 'ensuring spells deal 100% full damage across their entire radius.',
    mechanic: { key: 'falloff_conservation', title: 'Ballistic Conservation',
      desc: 'Eliminates blast damage falloff: 100% full damage across radius' } },
  { id: 'momentum', name: 'THE MOMENTUM LADDER', form: '.doi  bifurcation',
    file: 'momentum', issued: true,
    note: 'Bifurcating kinetic energy ladder. Translates velocity into destructive '
        + 'force, adding +15% impact ramming damage for every speed point above 3.',
    mechanic: { key: 'momentum_multiplier', title: 'Exponential Velocity Multiplier',
      desc: '+15% ramming impact damage per point of speed above 3' } },
  { id: 'graze', name: 'THE GRAZE', form: '.ndc  critical line',
    file: 'graze', issued: true,
    note: 'Critical threshold deflection drill. Scraping past hostile weapon arcs '
        + 'safely awards +3 score points and immediately boosts speed by +1.',
    mechanic: { key: 'graze_mastery', title: 'Close-Shave Mastery',
      desc: 'Near-miss grazing awards +3 score points and builds +1 instant speed' } },
  { id: 'trample', name: 'TRAMPLE', form: '.mdl  alias mesh',
    file: 'trample', issued: true,
    note: 'Alias mesh footprint of heavy war mounts. Charging over small and medium '
        + 'foes knocks them prone, canceling counterattacks and opportunity strikes.',
    mechanic: { key: 'trample_overrun', title: 'Heavy Steed Overrun',
      desc: 'Trampling small/medium foes knocks them prone, canceling counterattack' } },
  { id: 'warden-stagger', name: 'THE STAGGER', form: '.md2  keyframe',
    file: 'warden-stagger', issued: true,
    note: 'Boss recovery keyframe analysis. Ramming an iron warden at speed 4 or '
        + 'higher staggers its chassis for 3 turns, canceling pending wrath strikes.',
    mechanic: { key: 'warden_stagger_window', title: 'Boss Stagger Window',
      desc: 'Ramming a warden at speed 4+ staggers it for 3 turns, canceling wrath' } },
  { id: 'vfx-cinder', name: 'CINDER, IN FLIGHT', form: '.spr  sprite',
    file: 'vfx-cinder', issued: true,
    note: 'Trailing particle envelope of flame. Casting spells at speed leaves '
        + 'blazing embers behind the mount that burn tailing pursuers for 4 turns.',
    mechanic: { key: 'cinder_trail', title: 'Flaming Wake Trail',
      desc: 'Spells leave ignited tile trails burning pursuers for 4 turns' } },
  { id: 'vfx-rime', name: 'RIME, ON CONTACT', form: '.wal  indexed',
    file: 'vfx-rime', issued: true,
    note: 'Indexed frost crystallization pattern. Chills the battlefield ground, '
        + 'cutting enemy movement speed by 50% for 5 turns within the radius.',
    mechanic: { key: 'rime_chill', title: 'Deep Frost Chill',
      desc: 'Frost chills reduce enemy movement speed by 50% for 5 turns' } },
  { id: 'spread', name: 'SPREAD', form: '.tld  tile ledger',
    file: 'spread', issued: true,
    note: 'Cellular automata hazard propagation. Ground fire and freezing patches '
        + 'expand 1 tile outward per turn for 3 turns, widening control zones.',
    mechanic: { key: 'field_propagation', title: 'Field Propagation Surge',
      desc: 'Surface hazards expand 1 tile outward per turn for 3 turns' } },
  { id: 'threat', name: 'THE THREAT MAP', form: '.qoi  site cells',
    file: 'threat', issued: true,
    note: 'Site-cell reachability map. Displays hostile threat projection arcs and '
        + 'awards bonus score for out-riding and collapsing enemy kill-zones.',
    mechanic: { key: 'threat_voronoi', title: 'Voronoi Threat Radar',
      desc: 'Displays threatened cells on HUD; grants +2 dodge AC in threat zone' } },
];

export function practicumIssued() {
  return PRACTICUM.filter((p) => p.issued).length;
}
export function practicumWithheld() {
  return PRACTICUM.filter((p) => !p.issued).length;
}
export function practicumFormats() {
  const seen = [];
  for (const p of PRACTICUM) {
    const ext = (p.form.match(/\.[a-z0-9]+/) || [''])[0];
    if (ext && !seen.includes(ext)) seen.push(ext);
  }
  return seen;
}

export function practicumMechanic(id) {
  const p = PRACTICUM.find((item) => item.id === id);
  return p ? p.mechanic : null;
}

export function allPracticumMechanics() {
  return PRACTICUM.map((p) => ({ id: p.id, name: p.name, form: p.form, ...p.mechanic }));
}

export function selfCheck() {
  const problems = [];
  if (PRACTICUM.length !== 22) problems.push(`PRACTICUM length expected 22, got ${PRACTICUM.length}`);
  for (const p of PRACTICUM) {
    if (!p.mechanic || !p.mechanic.key || !p.mechanic.title || !p.mechanic.desc) {
      problems.push(`practicum drill ${p.id} missing valid mechanic`);
    }
  }
  return problems;
}


