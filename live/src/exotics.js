// ============================================================================
// THE EXOTICS — five resources the game never had until v11.55, hidden until
// something first shows the rider what to look for. v11.55.
//
// Douglas, 2026-10-21: "a few exotic resources you can collect and forge gear
// from, be hidden until finding certain classes of items or doing certain
// quests unlocks their visibility for the first time … -add- the new resource
// as one that never existed in the game until carrying out this instruction …
// unlocking their visibility is a steam achievement."
//
// None of these names appears anywhere in the game before this file.
//
//   MOONMILK        a luminous mineral milk that pools in cold stone (the Rime,
//                   the Nodes). SHOWN BY the lens-jelly: carry that Edge piece
//                   and the pools catch the light.
//   WYRMGLASS       glass the Maulwyrm's heat fused in sand (the Ember Wastes,
//                   the Kiln). SHOWN BY taking ground under a Bloodwrit: the
//                   Arbiter's witness names the glass in the deed.
//   GLOAMTHREAD     shadow that can be spun (the Umbral Reach, the Seal). SHOWN
//                   BY reading an obelisk: its verse names the thread.
//   THUNDERBRASS    a brass that holds a charge (the Cog, the Bureau). SHOWN BY
//                   the first reduction filed at the Forge: the farrier's pot
//                   rings with it.
//   GREENAMBER      sap gone to stone in a living tree (the Verdant Snarl, the
//                   Material). SHOWN BY taking a fort: the pulled-down timber
//                   shows the amber in its heart.
//
// Once shown, an exotic is GATHERED at SEAMS on the March (a new object kind,
// invisible until shown; one to three units each, spent when worked) and from a
// grown SHAFT on the exotic's ground (one a season); and FORGED at the Forge
// into gear, every piece carrying +SIGHT among its bonuses, the mount's included.
//
// ── THE CONTRACT ──────────────────────────────────────────────────────────
//   EXOTICS, byId(id)             the five
//   forFamily(family, seed)       which exotic a seam on this plane family holds
//   shownBy(trigger)              the exotic a trigger shows (or null)
//   freshState()                  { known: {}, held: {}, seams: 0, forged: 0 }
//   reveal(state, id)             true the first time; false after
//   RECIPES, recipesFor(state)    the Forge's exotic work, with what is held
//   craft(state, recipe)          spend the exotics; returns the item or null
//   selfCheck()
// ============================================================================

export const EXOTICS = [
  { id: 'moonmilk', name: 'moonmilk', glyph: '◌', color: '#dff4ff', families: ['frost', 'nodes'],
    shownBy: 'lensjelly', shownLine: 'Through the lens-jelly the cold stone shows pools of light: MOONMILK. You had ridden past it a hundred times.',
    seen: 'a pool of moonmilk, luminous in the stone' },
  { id: 'wyrmglass', name: 'wyrmglass', glyph: '◆', color: '#ff9a4a', families: ['fire', 'kiln'],
    shownBy: 'writ', shownLine: 'The Arbiter\'s deed names what lies under the ground you took: WYRMGLASS, the sand the wyrm\'s heat fused. Now you see it in every slag-field.',
    seen: 'a seam of wyrmglass, dark and smooth' },
  { id: 'gloamthread', name: 'gloamthread', glyph: '∿', color: '#b39ddb', families: ['shadow', 'seal'],
    shownBy: 'obelisk', shownLine: 'The obelisk\'s verse names a thing the dark can be spun into: GLOAMTHREAD. The shadows at your feet have a grain to them now.',
    seen: 'a skein of gloamthread in the shade' },
  { id: 'thunderbrass', name: 'thunderbrass', glyph: '⌁', color: '#ffd76a', families: ['cog', 'bureau', 'gilded'],
    shownBy: 'forge', shownLine: 'The farrier\'s pot rings as the reduction goes in: THUNDERBRASS, a brass that holds a charge. The sound tells you where the rest is.',
    seen: 'a bar of thunderbrass, humming' },
  { id: 'greenamber', name: 'greenamber', glyph: '●', color: '#8fd694', families: ['verdant', 'material', 'under'],
    shownBy: 'fort', shownLine: 'In the heart of the pulled-down timber: GREENAMBER, sap gone to stone. Every old tree on the March might hold it.',
    seen: 'a knot of greenamber in old wood' },
];
const BY_ID = Object.fromEntries(EXOTICS.map((e) => [e.id, e]));
export const byId = (id) => BY_ID[id] || null;

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0; h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0; h ^= h >>> 16;
  return h >>> 0;
}

/** The exotic a seam holds on this plane family (the family's own first; any, rarely, elsewhere). */
export function forFamily(family, seed) {
  const own = EXOTICS.filter((e) => e.families.includes(family));
  const u = hashStr(`seam:${seed}`) / 4294967296;
  if (own.length && u < 0.85) return own[Math.floor((u / 0.85) * own.length)];
  return EXOTICS[Math.floor(((u - (own.length ? 0.85 : 0)) / (own.length ? 0.15 : 1)) * EXOTICS.length) % EXOTICS.length];
}
export function shownBy(trigger) { return EXOTICS.find((e) => e.shownBy === trigger) || null; }
export function freshState() { return { known: {}, held: {}, seams: 0, forged: 0 }; }
/** Show an exotic for the first time. Returns the exotic when it was hidden until now, else null. */
export function reveal(state, id) {
  const e = byId(id);
  if (!state || !e || state.known[id]) return null;
  state.known[id] = true;
  return e;
}
export const isKnown = (state, id) => !!(state && state.known && state.known[id]);
export const held = (state, id) => (state && state.held && state.held[id]) | 0;
export function gather(state, id, n) { if (!state || !byId(id)) return 0; state.held[id] = held(state, id) + Math.max(0, n | 0); return n | 0; }

/**
 * THE FORGE'S EXOTIC WORK. Each recipe spends exotics and gives a piece of gear;
 * every piece carries +SIGHT, because the exotics are the things that were hidden.
 */
export const RECIPES = [
  { id: 'moonlens', name: 'a moonmilk lens', slot: 'head', need: { moonmilk: 2 }, glyph: ']', color: '#dff4ff', bonuses: { sight: 3, look: 1 },
    lore: 'Ground from moonmilk set hard. The far country comes close.' },
  { id: 'wyrmvisor', name: 'a wyrmglass visor', slot: 'head', need: { wyrmglass: 3 }, glyph: ']', color: '#ff9a4a', bonuses: { sight: 5, ac: 1 },
    lore: 'Glass the wyrm made. Through it the whole March lies open.' },
  { id: 'gloamcloak', name: 'a cloak of gloamthread', slot: 'cloak', need: { gloamthread: 3 }, glyph: '(', color: '#b39ddb', bonuses: { sight: 2, graze: 2 },
    lore: 'Spun shadow. Hard to see, and a little easier to see from.' },
  { id: 'brasscaparison', name: 'a thunderbrass caparison', slot: 'caparison', mount: true, need: { thunderbrass: 2 }, glyph: '(', color: '#ffd76a', bonuses: { sight: 2, mom: 1 },
    lore: 'The beast wears the charge. It knows what is coming a league off.' },
  { id: 'brasschanfron', name: 'a thunderbrass chanfron', slot: 'chanfron', mount: true, need: { thunderbrass: 3 }, glyph: '[', color: '#ffd76a', bonuses: { sight: 4, ac: 2 },
    lore: 'A face-plate that hums. The beast looks where you have not yet.' },
  { id: 'ambercharm', name: 'a greenamber charm', slot: 'waist', need: { greenamber: 2 }, glyph: '*', color: '#8fd694', bonuses: { sight: 2, hp: 4 },
    lore: 'Old wood\'s memory. It has seen every road.' },
  { id: 'farseersaddle', name: 'the far-seer\'s saddle', slot: 'saddle', mount: true, need: { moonmilk: 2, thunderbrass: 2, greenamber: 1 }, glyph: '=', color: '#f4ecd8', bonuses: { sight: 8, mom: 1 },
    lore: 'Three exotics in one seat. From it the whole map is a near thing.' },
  { id: 'allseeing', name: 'the all-seeing circlet', slot: 'head', need: { moonmilk: 1, wyrmglass: 1, gloamthread: 1, thunderbrass: 1, greenamber: 1 }, glyph: ']', color: '#ffffff', bonuses: { sight: 99, pow: 1 },
    lore: 'One of each. Nothing on any map is hidden from the one who wears it.' },
];
export function recipesFor(state) {
  return RECIPES.map((r) => {
    const rows = Object.entries(r.need).map(([id, n]) => ({ id, n, have: held(state, id), known: isKnown(state, id) }));
    return { ...r, rows, visible: rows.some((x) => x.known), ready: rows.every((x) => x.have >= x.n) };
  }).filter((r) => r.visible);
}
/** Spend the exotics and make the piece (a kit item, worn by the rider or the mount). */
export function craft(state, recipe) {
  if (!state || !recipe) return null;
  for (const [id, n] of Object.entries(recipe.need)) if (held(state, id) < n) return null;
  for (const [id, n] of Object.entries(recipe.need)) state.held[id] = held(state, id) - n;
  state.forged = (state.forged | 0) + 1;
  // the shape kit.stampBase takes (kind, name, glyph, color, bonuses) plus the slot it fastens to
  return { kind: `exotic:${recipe.id}`, name: recipe.name, glyph: recipe.glyph, color: recipe.color, slotType: recipe.slot, bonuses: { ...recipe.bonuses }, lore: recipe.lore, exotic: true };
}

export function selfCheck() {
  const problems = [];
  if (EXOTICS.length !== 5) problems.push(`${EXOTICS.length} exotics, not five`);
  const ids = new Set();
  for (const e of EXOTICS) { if (ids.has(e.id)) problems.push(`two ${e.id}`); ids.add(e.id); if (!e.families.length || !e.shownBy || !e.shownLine) problems.push(`${e.id} is incomplete`); }
  for (const t of ['lensjelly', 'writ', 'obelisk', 'forge', 'fort']) if (!shownBy(t)) problems.push(`nothing is shown by ${t}`);
  const st = freshState();
  if (reveal(st, 'moonmilk') == null || reveal(st, 'moonmilk') != null) problems.push('reveal does not fire once');
  if (recipesFor(st).some((r) => !Object.keys(r.need).includes('moonmilk'))) problems.push('a recipe shows before its exotic is known');
  gather(st, 'moonmilk', 2);
  const lens = recipesFor(st).find((r) => r.id === 'moonlens');
  if (!lens || !lens.ready) problems.push('two moonmilk do not make the lens');
  const item = craft(st, lens);
  if (!item || item.bonuses.sight !== 3 || held(st, 'moonmilk') !== 0 || item.slotType !== 'head') problems.push('the lens was not crafted as a head piece with sight');
  if (craft(st, lens)) problems.push('crafted with nothing held');
  // every recipe carries sight; the family pick leans to the family
  for (const r of RECIPES) if (!(r.bonuses.sight > 0)) problems.push(`${r.id} carries no sight`);
  let frost = 0; for (let s = 0; s < 100; s++) if (forFamily('frost', s).id === 'moonmilk') frost++;
  if (frost < 60) problems.push(`the Rime's seams held moonmilk ${frost} times in 100`);
  return problems;
}
