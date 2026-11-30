// ============================================================================
// THE CARTULARY — the Guild's archive of everything it has filed about you.
//
// ── WHY THIS EXISTS (the plot, not the tech) ────────────────────────────────
// The Ostlers' Guild does not remember things. It FILES them. A cavalier who
// breaks the Seal has not finished the journey; the journey is finished when
// the Registrar has a document for it, in the correct form, on the correct
// stock. The Guild's position — stated in the Tariff, unchallenged for nine
// hundred years — is that an event which cannot be filed did not occur.
//
// This is the archive that results, and it is deliberately absurd in the way
// the Bureau is absurd: the CORRECT FORM for each record is whatever form the
// thing actually has, and the Guild is pedantic enough to insist on it.
//
//   · The Register has four axes, so it is filed as a CUBE, not a page. You
//     cannot flatten a rider x plane x stricture x outcome record onto paper
//     without losing an axis, and losing an axis is a filing error.
//   · Arms scale from a seal-ring to a banner, so they are filed as VECTORS.
//     A raster coat of arms is, in the Guild's phrase, "a rumour of arms".
//   · The Bureau accepts requisitions as HOLES IN CARD and not otherwise.
//   · The Chronicle is one continuous line that must touch every cell of the
//     run without crossing itself, which is a space-filling curve, which is
//     why the Chronicle plate looks like that.
//   · The Unmaking is filed as an ATTRACTOR because that is the only honest
//     description: a system that never repeats and never leaves.
//
// ── WHAT THIS MODULE IS ─────────────────────────────────────────────────────
// Pure data + a lore blurb per document. The files themselves live in
// `live/polyasset/cartulary/` and were authored by polyasset; every one has a
// PNG/WAV twin beside it, so this screen renders whether or not any exotic
// decoder is present. Additive: nothing here changes a rule, a stat, or a
// system that existed before it.
//
// Doctrine: POLYASSET_PLAYBOOK (the formats) · SPLASH_AND_CREDITS_PLAYBOOK
// (this is a *tech* plate and sits late in the deck, with the making-of).
// ============================================================================

export const CARTULARY_DIR = 'polyasset/cartulary/';

// The Registrar's own preamble, read aloud at every intake.
export const CARTULARY_PREAMBLE = [
  'The Guild does not remember. The Guild files.',
  'A journey is not concluded when the Seal breaks. It is concluded when the',
  'Registrar holds a document of the correct FORM — and the correct form of a',
  'thing is the form the thing has. This is not pedantry. Pedantry would be',
  'cheaper.',
];

// id, name, the in-fiction filing, the form, Registrar's note, and the active game mechanic.
export const CARTULARY = [
  { id: 'register', name: 'THE REGISTER', form: '.ndc  rank-4 cube',
    file: 'register',
    note: 'Rider by plane by stricture by outcome. Four-dimensional ledger governing '
        + 'planar descent. The Guild endows riders with additional essence on each '
        + 'descent scaled to their strictures and depth.',
    mechanic: { key: 'archival_endowment', title: 'Archival Endowment',
      desc: 'Grants +essence on plane descent scaled to (depth * (swornCount + 1))' } },
  { id: 'greatgame', name: 'THE GREAT GAME', form: '.ndc  OLAP cube',
    file: 'greatgame',
    note: 'Plane by family by measure. Reconstructed from customs receipts to track '
        + 'the lords’ board, actively securing +10% tribute value and +1 audience favor.',
    mechanic: { key: 'customs_recon', title: 'Customs Reconnaissance',
      desc: '+10% tribute value and +1 favor in lord audiences' } },
  { id: 'arms', name: 'A GRANT OF ARMS', form: '.dxf  vector plate',
    file: 'arms',
    note: 'Arms must hold from seal-ring to banner. Bearing verified heraldic vectors '
        + 'fortifies troop discipline, granting +1 cavalier AC and +1 follower attack roll.',
    mechanic: { key: 'grant_of_arms', title: 'Grant of Arms Insignia',
      desc: '+1 cavalier AC and +1 follower attack roll when bearing arms' } },
  { id: 'survey', name: 'THE MARCH SURVEY', form: '.plt  pen plotter',
    file: 'survey',
    note: 'Drawn by an uneditorialized pen-plotter. Traces true topological gradients '
        + 'across the March, cutting rough terrain travel penalties by 1 movement point.',
    mechanic: { key: 'plotter_trajectory', title: 'Pen-Plotter Trajectory',
      desc: 'Reduces rough terrain March travel cost by 1 (minimum 1)' } },
  { id: 'chronicle', name: 'THE CHRONICLE', form: '.plt  space-filling curve',
    file: 'chronicle',
    note: 'One continuous curve touching every cell of the run. Whenever a stanchion '
        + 'is loosened or a saga event is logged, the spine resonates, restoring 10% max HP.',
    mechanic: { key: 'saga_spine', title: 'Saga Spine Resonance',
      desc: 'Restores 10% max HP whenever a stanchion is loosened or saga logged' } },
  { id: 'moongate', name: 'THE MOONGATE TABLE', form: '.dxf  Hopf fibration',
    file: 'moongate',
    note: 'Two moons agreeing via linked Hopf fibres. Moongate traversal aligns dimensional '
        + 'corridors, granting 12 turns of total hazard immunity and unhindered gallop.',
    mechanic: { key: 'linked_fibres', title: 'Linked Fibre Navigation',
      desc: 'Moongate travel grants 12 turns of hazard immunity and unhindered gallop' } },
  { id: 'unmaking', name: 'THE UNMAKING', form: '.dxf  attractor',
    file: 'unmaking',
    note: 'Chaotic attractor mapping the void boundary. Establishing camp within 3 '
        + 'leagues of the creeping Unmaking anchors the field, retarding its advance by 1 league.',
    mechanic: { key: 'attractor_defiance', title: 'Attractor Defiance Field',
      desc: 'Camp made within 3 leagues of the Unmaking slows its advance by 1 league once per March' } },
  { id: 'leyrift', name: 'A LEYRIFT', form: '.doi  quaternion slice',
    file: 'leyrift',
    note: 'Unsanctioned quaternion slice through the boundary. Passing through a leyrift '
        + 'slips dimensional torque entirely (0 damage) and immediately grants +2 momentum.',
    mechanic: { key: 'quaternion_slip', title: 'Quaternion Slip',
      desc: 'Leyrift passage causes 0 torque damage and immediately grants +2 momentum' } },
  { id: 'seal', name: 'THE SEAL', form: '.ndc  critical line',
    file: 'seal',
    note: 'Critical line boundary anchored at non-trivial zeros. Stabilizes planar '
        + 'stanchions against collapse, cutting incoming warden wrath damage by 15%.',
    mechanic: { key: 'critical_anchor', title: 'Critical Line Anchor',
      desc: 'Reduces incoming warden wrath damage by 15%' } },
  { id: 'ninepoints', name: 'THE NINE POINTS', form: '.dxf  hyperbolic',
    file: 'ninepoints',
    note: 'Hyperbolic saddle projection of the nine anchor points. Relieves relativistic '
        + 'strain on destrier harnesses, permanently raising maximum mount speed cap by +1.',
    mechanic: { key: 'hyperbolic_rigging', title: 'Hyperbolic Saddle Rigging',
      desc: 'Increases maximum mount speed cap by +1' } },
  { id: 'lattice', name: 'THE LATTICE', form: '.doi  Ulam spiral',
    file: 'lattice',
    note: 'Ulam spiral charting planar resonant intersections. Attacks landed on '
        + 'prime-numbered turn steps channel prime nodal energy, dealing +20% critical damage.',
    mechanic: { key: 'prime_diagonal', title: 'Prime Diagonal Strike',
      desc: 'Attacks on prime-numbered turn steps deal +20% critical damage' } },
  { id: 'arcana', name: 'THE ARCANA TRIANGLE', form: '.doi  bifurcation',
    file: 'arcana',
    note: 'Bifurcating elemental triad. Striking a foe vulnerable to your mount’s active '
        + 'arcanum completes the circuit, immediately siphon-restoring 5 HP.',
    mechanic: { key: 'tri_harmonic', title: 'Tri-Elemental Harmonic',
      desc: 'Striking a target weak to current arcana restores 5 HP' } },
  { id: 'planes', name: 'THE NINE PLANES', form: '.doi  harmonic mode',
    file: 'planes',
    note: 'Harmonic modes of the concentric planar envelopes. Tuning into the resonant '
        + 'shell grants 25 essence upon descent and +10% all-elemental resistance.',
    mechanic: { key: 'shell_attunement', title: 'Resonant Shell Attunement',
      desc: 'Entering a plane grants 25 essence and +10% elemental resistance' } },
  { id: 'weave', name: 'THE WEAVE', form: '.doi  attractor',
    file: 'weave',
    note: 'Attractor field charting etheric fabric density. Navigating void or umbral '
        + 'terrain siphons ambient drift, gathering 1 free essence every 8 steps.',
    mechanic: { key: 'weave_absorption', title: 'Aetheric Weave Absorption',
      desc: 'In void or umbral areas, ambient motes grant 1 essence every 8 steps' } },
  { id: 'fodder', name: 'THE FEED TABLES', form: '.doi  golden angle',
    file: 'fodder',
    note: 'Golden-ratio packing tables for grain and provisions. Mount feeding yields '
        + '+50% stamina recovery and prolongs quality feed enthusiasm by 2 extra turns.',
    mechanic: { key: 'golden_packing', title: 'Golden Angle Feed Packing',
      desc: 'Feeding mount restores +50% stamina and grants 2 extra enthusiasm turns' } },
  { id: 'goetica', name: 'ARS GOETICA', form: '.ndc  time x frequency',
    file: 'goetica',
    note: 'Frequency litany of the seventy-two planar spirits. Reverberating through '
        + 'boss chambers breaks minion resolve, inflicting a permanent -2 morale penalty.',
    mechanic: { key: 'harmonic_litany', title: 'Harmonic Litany of 72',
      desc: 'Frequency resonance demoralizes boss chamber minions (-2 morale)' } },
  { id: 'roster', name: 'THE MOUNT ROSTER', form: '.tld  tile ledger',
    file: 'roster',
    note: 'Official Ostler Guild trade roster and registration ledger. Presenting recognized '
        + 'paperwork waives 25% of mount purchase coin and tack exchange fees.',
    mechanic: { key: 'stable_discount', title: 'Stable Paperwork Discount',
      desc: 'Trading mounts at trainers costs 25% less coin and tack fee' } },
  { id: 'requisition', name: 'A REQUISITION', form: '.pcx  punched card',
    file: 'requisition',
    note: 'Punched card warrant authorized by the Bureau. Entitles traveling cavaliers '
        + 'to an emergency resupply of ammunition or travel rations at chapter town gates.',
    mechanic: { key: 'bureau_ticket', title: 'Brass Bureau Requisition',
      desc: 'Free emergency provisions or quiver restock at chapter town gates' } },
  { id: 'almanac', name: 'THE ALMANAC', form: '.mac  1-bit plate',
    file: 'almanac',
    note: '1-bit ephemeris tracking seismic and masonry shifts. Doubles the acoustic '
        + 'detection range for secret hollow walls and hidden chambers (up to 3 tiles).',
    mechanic: { key: 'ephemeris_farsight', title: '1-Bit Ephemeris Farsight',
      desc: 'Detects secret hollow walls at double distance (3 tiles)' } },
  { id: 'bestiary', name: 'THE BESTIARY', form: '.doi  glyph sheet',
    file: 'bestiary',
    note: 'Glyph anatomical plates of the twenty-seven beasts. Looking or examining '
        + 'reveals defense thresholds, reach vectors, and elemental vulnerabilities.',
    mechanic: { key: 'recall_anatomy', title: 'Recall Anatomy Sheet',
      desc: 'Examine reveals enemy defense threshold, range, and vulnerabilities' } },
  { id: 'warden-hull', name: 'A WARDEN, IN PLAN', form: '.map  brush geometry',
    file: 'warden-hull',
    note: 'Architectural brush layout of warden frame joints. Pinpoints structural '
        + 'stress points, granting +25% armor-piercing damage when ramming braced wardens.',
    mechanic: { key: 'flaw_analysis', title: 'Structural Flaw Analysis',
      desc: 'Charge-ramming braced wardens deals +25% armor-piercing damage' } },
  { id: 'warden-skin', name: 'WARDEN PLATING', form: '.wal  indexed texture',
    file: 'warden-skin',
    note: 'Indexed lamellar plating analysis. Studies impact distribution to grant a '
        + 'flat 3-point damage reduction against crushing kinetic blows and boss projectiles.',
    mechanic: { key: 'plating_study', title: 'Plating Reduction Study',
      desc: 'Flat 3-point reduction against boss kinetic and projectile attacks' } },
];

/** The formats actually represented, for the plate's footer. */
export function cartularyFormats() {
  const seen = [];
  for (const d of CARTULARY) {
    const ext = (d.form.match(/\.[a-z0-9]+/) || [''])[0];
    if (ext && !seen.includes(ext)) seen.push(ext);
  }
  return seen;
}

export function cartularyMechanic(id) {
  const doc = CARTULARY.find((d) => d.id === id);
  return doc ? doc.mechanic : null;
}

export function allCartularyMechanics() {
  return CARTULARY.map((d) => ({ id: d.id, name: d.name, form: d.form, ...d.mechanic }));
}

export function selfCheck() {
  const problems = [];
  if (CARTULARY.length !== 22) problems.push(`CARTULARY length expected 22, got ${CARTULARY.length}`);
  for (const d of CARTULARY) {
    if (!d.mechanic || !d.mechanic.key || !d.mechanic.title || !d.mechanic.desc) {
      problems.push(`cartulary doc ${d.id} missing valid mechanic`);
    }
  }
  return problems;
}


