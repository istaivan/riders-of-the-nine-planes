// ============================================================================
// THE HOSTS — what a plane can put on a wing the battle already fights.
// v10.81.
//
// Reasoned backwards from the field, in this game's own materials.
//
// The pitched battle (odin/battle.odin, and battle.js beside it) fights six
// kinds of wing and will not grow a seventh. A seventh kind would be a
// second battle. What the early field campaigns asked a city to supply —
// arrows before the lines meet, a wall the defender stands on, a drill that
// keeps a levy from running, and a heavy horse only a settled estate can
// raise — is a chain of town works plus the bench that makes the gear.
//
// A named host is not a borrowed order of knighthood. It is a company this
// plane can feed. It stands only when four things meet on the SAME town:
//
//   the plane's arcana,
//   the building the improvement chain has already earned,
//   both of the rares that town works (one rare is a store; two are a craft),
//   and an artificer of the craft that can make the gear, at journeyman
//   or better.
//
// `dressArmy` is the one function both sides call. The deciding battle
// reads the added strength. The field reads the shot and the name.
// ============================================================================

/** The six kinds, in battle.js / odin order. A host never invents a seventh. */
export const KIND_ID = ['foot', 'horse', 'flyers', 'siege', 'levy', 'retinue'];

/** Reserve is the sixth formation. A host does not dress men who are not engaged. */
export const RESERVE_FORM = 5;

/**
 * One host per arcana. The pair of rares is the confluence: either one
 * alone pays its store and raises nothing that wears a name.
 */
export const COMPANIES = [
  {
    id: 'barded-household',
    name: 'barded household',
    kind: 'horse',
    arcana: 'verdure',
    building: 'war-stables',
    rares: ['heartwood', 'sunhoney'],
    tier: 2,
    slices: ['saddles', 'chanfrons', 'peytrals'],
    strength: 4,
    shot: 0,
    line: 'Heartwood frames and sunhoney rations bard a household only verdure can feed.',
  },
  {
    id: 'glass-shod-riders',
    name: 'glass-shod riders',
    kind: 'horse',
    arcana: 'ember',
    building: 'war-stables',
    rares: ['emberglass', 'starmetal'],
    tier: 2,
    slices: ['arms', 'chanfrons', 'peytrals'],
    strength: 4,
    shot: 0,
    line: 'Emberglass and star-metal shoe a riding that only the wastes can smelt.',
  },
  {
    id: 'ivory-outriders',
    name: 'ivory outriders',
    kind: 'horse',
    arcana: 'rime',
    building: 'war-stables',
    rares: ['mammothivory', 'rimepearls'],
    tier: 2,
    slices: ['chanfrons', 'cloaks', 'peytrals'],
    strength: 3,
    shot: 1,
    line: 'Ivory scale and rime pearls: a mounted shot the expanse alone can outfit.',
  },
  {
    id: 'amber-veils',
    name: 'amber veils',
    kind: 'foot',
    arcana: 'umbra',
    building: 'mark-loft',
    rares: ['graveamber', 'voidopal'],
    tier: 2,
    slices: ['cloaks', 'arms'],
    strength: 3,
    shot: 2,
    line: 'Grave amber and void opal veil a foot company that shoots before it closes.',
  },
  {
    id: 'flax-soarers',
    name: 'flax soarers',
    kind: 'flyers',
    arcana: 'aether',
    building: 'aerie',
    rares: ['skyiron', 'sunflax'],
    tier: 2,
    slices: ['shoes', 'cloaks', 'rings'],
    strength: 3,
    shot: 1,
    line: 'Sky iron and sunspun flax: wings that roost only where the nodes are.',
  },
];

const BY_ID = Object.fromEntries(COMPANIES.map((c) => [c.id, c]));

function asSet(v) {
  if (v instanceof Set) return v;
  return new Set(v || []);
}

/**
 * Which named hosts this town can raise. Pure. Both sides pass the same
 * shape: arcana, the artificer's tier and slice, the improvements standing,
 * and the rare ids the town works.
 */
export function companiesStanding(ctx) {
  const c = ctx || {};
  const arcana = c.arcana || '';
  const tier = c.tier | 0;
  const slice = c.slice || '';
  const built = asSet(c.built);
  const rareIds = asSet(c.rareIds);
  if (!slice || tier < 1) return [];
  const out = [];
  for (const co of COMPANIES) {
    if (co.arcana !== arcana) continue;
    if (!built.has(co.building)) continue;
    if (tier < co.tier) continue;
    if (!co.slices.includes(slice)) continue;
    if (!co.rares.every((id) => rareIds.has(id))) continue;
    out.push(co);
  }
  return out;
}

function scaled(n, scale) {
  if (!(n > 0)) return 0;
  const s = typeof scale === 'number' ? scale : 1;
  return Math.max(1, Math.round(n * s));
}

function findWing(army, kindName) {
  const kind = KIND_ID.indexOf(kindName);
  if (kind < 0) return null;
  return army.find((u) => (u.kind | 0) === kind && (u.form | 0) !== RESERVE_FORM)
    || army.find((u) => (u.kind | 0) === kind)
    || null;
}

/**
 * Dress the wings a house already fields. Building unlocks that the battle
 * used to ignore (foot, horse, levy) become men. A wall adds to the
 * defender's foot only. A mark loft gives the foot a shot the field can
 * loose. A named host adds its strength to the wing of its kind, and the
 * wing wears the host's name.
 */
export function dressArmy(army, adv, opts = {}) {
  const out = (army || []).map((w) => Object.assign({}, w));
  if (!adv || !opts.grounded) return out;
  const scale = opts.scale;
  const add = (kindName, n) => {
    const extra = scaled(n, scale);
    if (!extra) return null;
    const w = findWing(out, kindName);
    if (!w) return null;
    w.strength = Math.max(1, (w.strength | 0) + extra);
    return w;
  };
  add('foot', adv.foot | 0);
  add('levy', adv.levy | 0);
  if (!add('horse', adv.horse | 0) && (adv.horse | 0) > 0) {
    out.push({
      kind: KIND_ID.indexOf('horse'), form: 2,
      arcana: (out[0] && out[0].arcana) | 0,
      strength: scaled(adv.horse | 0, scale),
    });
  }
  const shot = adv.shot | 0;
  if (shot > 0) {
    const w = findWing(out, 'foot');
    if (w) {
      w.shotAdd = (w.shotAdd | 0) + shot;
      w.strength = Math.max(1, (w.strength | 0) + scaled(Math.floor(shot / 2), scale));
    }
  }
  if (opts.defending && (adv.wall | 0) > 0) {
    const w = add('foot', adv.wall | 0);
    if (w) w.wall = adv.wall | 0;
  }
  if ((adv.drill | 0) > 0) {
    add('foot', adv.drill | 0);
    add('levy', adv.drill | 0);
  }
  const seen = new Set();
  for (const raw of adv.companies || []) {
    const co = raw && raw.id ? (BY_ID[raw.id] || raw) : null;
    if (!co || seen.has(co.id)) continue;
    seen.add(co.id);
    const kind = KIND_ID.indexOf(co.kind);
    if (kind < 0) continue;
    let w = findWing(out, co.kind);
    if (!w) {
      w = {
        kind, form: co.kind === 'flyers' ? 4 : co.kind === 'horse' ? 2 : 0,
        arcana: (out[0] && out[0].arcana) | 0,
        strength: 0,
      };
      out.push(w);
    }
    w.strength = Math.max(1, (w.strength | 0) + scaled(co.strength | 0, scale));
    w.banner = co.name;
    if ((co.shot | 0) > 0) w.shotAdd = (w.shotAdd | 0) + (co.shot | 0);
  }
  return out;
}

export function selfCheck() {
  const problems = [];
  if (KIND_ID.length !== 6) problems.push(`${KIND_ID.length} kinds, the battle has 6`);
  const arcs = new Set(COMPANIES.map((c) => c.arcana));
  if (arcs.size !== COMPANIES.length) problems.push('two hosts share an arcana');
  for (const co of COMPANIES) {
    if (co.rares.length !== 2) problems.push(`${co.id} is not a confluence of two rares`);
    if (!KIND_ID.includes(co.kind)) problems.push(`${co.id} asks for a kind the battle does not fight`);
    if (co.tier < 2) problems.push(`${co.id} stands below a journeyman bench`);
  }
  const built = ['war-stables', 'forge', 'stables', 'mark-loft', 'aerie'];
  const verdure = {
    arcana: 'verdure', tier: 2, slice: 'saddles', built,
    rareIds: ['heartwood', 'sunhoney'],
  };
  const stood = companiesStanding(verdure);
  if (stood.length !== 1 || stood[0].id !== 'barded-household') problems.push('verdure did not raise its household');
  if (companiesStanding(Object.assign({}, verdure, { arcana: 'ember' })).length) {
    problems.push('ember raised a verdure household off verdure rares');
  }
  if (companiesStanding(Object.assign({}, verdure, { rareIds: ['heartwood'] })).length) {
    problems.push('one rare raised a host');
  }
  if (companiesStanding(Object.assign({}, verdure, { tier: 1 })).length) {
    problems.push('a workshop bench raised a journeyman host');
  }
  if (companiesStanding(Object.assign({}, verdure, { slice: 'helms' })).length) {
    problems.push('helm-smiths bard a household');
  }
  if (companiesStanding(Object.assign({}, verdure, { slice: '' })).length) {
    problems.push('a town with no bench raised a host');
  }
  const ember = companiesStanding({
    arcana: 'ember', tier: 3, slice: 'arms', built,
    rareIds: ['emberglass', 'starmetal'],
  });
  if (ember.length !== 1 || ember[0].id !== 'glass-shod-riders') problems.push('ember did not shoe its riders');
  const dressed = dressArmy(
    [{ kind: 1, form: 2, arcana: 0, strength: 10 }, { kind: 0, form: 0, arcana: 0, strength: 8 }],
    { horse: 0, foot: 0, levy: 0, shot: 2, wall: 3, drill: 0, companies: stood },
    { grounded: true, defending: false, scale: 1 },
  );
  const horse = dressed.find((w) => w.kind === 1);
  const foot = dressed.find((w) => w.kind === 0);
  if (!horse || horse.banner !== 'barded household' || horse.strength !== 14) {
    problems.push(`household dress was ${horse && horse.strength} ${horse && horse.banner}`);
  }
  if (!foot || (foot.shotAdd | 0) !== 2 || foot.strength !== 9) {
    problems.push(`mark loft left the foot at ${foot && foot.strength} shot ${foot && foot.shotAdd}`);
  }
  if (foot && foot.wall) problems.push('an attacker stood on the town wall');
  const held = dressArmy(
    [{ kind: 0, form: 3, arcana: 0, strength: 8 }],
    { wall: 3, companies: [] },
    { grounded: true, defending: true, scale: 1 },
  );
  if (!held[0] || held[0].strength !== 11 || held[0].wall !== 3) problems.push('the defender did not stand on the ringwall');
  const bare = dressArmy(
    [{ kind: 1, form: 2, strength: 10 }],
    { companies: stood },
    { grounded: false, scale: 1 },
  );
  if (bare[0].banner || bare[0].strength !== 10) problems.push('a landless warband kept a town host');
  return problems;
}
