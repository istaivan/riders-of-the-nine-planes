// ============================================================================
// THE TOWN WATCH — v11.99 (V1199_HUNT).
//
// Douglas, 2026-11-11: a peaceful town is not a lordly strongpoint, and it
// still stands a watch. The watch starts from zero. The season the town comes
// over, a file of four. Then four more a season. An ordinary town stops at
// twelve. A town whose season is economically important stops at twenty.
// That is a town watch: moderately defended, not a household. Veterancy does
// not rise with the purse. A rich counter can put a good piece on an ordinary
// file, and the excess the town menu already endows is worn as well as counted
// as coin. One function, both sides.
// ============================================================================

export const MARK = 'V1199_HUNT';

export const FILE = 4;
export const CAP = 12;
export const CAP_RICH = 20;
export const KIT_CAP = 8;
export const KIT_MAX = 12;
const RICH_PIECE = 2;

/** A seat, a capital, or a place that already keeps a household garrison. */
export function strongpoint(site) {
  if (!site) return false;
  if (site.garrison) return true;
  if (site.isCapital) return true;
  const size = site.size;
  return size === 'seat' || size === 'capital';
}

export function peaceful(site) { return !!(site && !strongpoint(site)); }

/** Somebody holds it: a liege, or a house with a name. */
export function held(site) {
  if (!site) return false;
  if (site.liege) return true;
  const f = site.faction;
  return !!(f && (f.id || f.name));
}

/** Deep trade, a port, a Reach market, or an artificer's workshop. */
export function rich(site) {
  if (!site) return false;
  if (site.artificer) return true;
  const s = site.setting;
  return s === 'deep' || s === 'port' || s === 'reach';
}

/** Seasons the watch has stood. -1 when this place does not raise one. */
export function seasonsHeld(site, seasonNow) {
  if (!peaceful(site) || !held(site)) return -1;
  const since = site.watchSince != null ? (site.watchSince | 0)
    : (site.founded != null ? (site.founded | 0)
      : (site._founded != null ? (site._founded | 0) : (seasonNow | 0)));
  return Math.max(0, (seasonNow | 0) - since);
}

/** Men standing. 0 before it is held. 4 the season it comes over, then +4. */
export function men(site, seasonNow) {
  const n = seasonsHeld(site, seasonNow);
  if (n < 0) return 0;
  return Math.min(rich(site) ? CAP_RICH : CAP, FILE * (n + 1));
}

/**
 * What the watch is wearing, as guard, not as men and not as veterancy.
 * A rich town starts with one decent piece from its own counter.
 * Endowed pieces add their armour. The pile is capped.
 */
export function kitLift(items, isRich) {
  let n = isRich ? RICH_PIECE : 0;
  for (const it of items || []) n += Math.max(0, it && it.bonuses ? (it.bonuses.ac | 0) : 0);
  return Math.min(KIT_CAP, n);
}

/** Keep a gifted piece on the watch. The coin result is somebody else's job. */
export function arm(site, item) {
  if (!site || !item) return false;
  if (!Array.isArray(site.watchKit)) site.watchKit = [];
  if (site.watchKit.length >= KIT_MAX) return false;
  site.watchKit.push({
    name: item.name || 'a piece',
    slotType: item.slotType || null,
    bonuses: item.bonuses ? { ac: item.bonuses.ac | 0 } : null,
  });
  return true;
}

export function selfCheck() {
  const problems = [];
  const bare = { liege: 'you', size: 'town', setting: 'open', watchSince: 3 };
  if (men(bare, 3) !== 4) problems.push('a town the season it comes over does not stand a file of four');
  if (men(bare, 4) !== 8 || men(bare, 5) !== 12 || men(bare, 9) !== 12) problems.push('an ordinary watch does not grow by four and stop at twelve');
  const deep = { liege: 'you', size: 'town', setting: 'deep', watchSince: 0 };
  if (men(deep, 4) !== 20) problems.push('an economically important watch does not stop at twenty');
  const port = { faction: { id: 'h', name: 'House Hob' }, setting: 'port', founded: 1 };
  if (men(port, 1) !== 4) problems.push('a rival\'s peaceful port does not use the same file');
  if (men({ size: 'seat', liege: 'you', watchSince: 0 }, 5) !== 0) problems.push('a seat raised a town watch on top of its household');
  if (men({ garrison: true, liege: 'you', size: 'town', watchSince: 0 }, 3) !== 0) problems.push('a household garrison also raised a watch');
  if (men({ size: 'town', setting: 'open' }, 4) !== 0) problems.push('a town nobody holds already had a watch');
  const kit = [];
  arm({ watchKit: kit }, { name: 'a mail shirt', slotType: 'body', bonuses: { ac: 4 } });
  if (kit.length !== 1 || kitLift(kit, false) !== 4 || kitLift(kit, true) !== 6) problems.push('a gifted shirt is not worn, or a rich counter added nothing');
  if (kitLift([{ bonuses: { ac: 9 } }, { bonuses: { ac: 9 } }], true) !== KIT_CAP) problems.push('worn pieces grew the watch past the cap');
  const piled = { watchKit: [] };
  for (let i = 0; i < 20; i++) arm(piled, { name: 'a spear', bonuses: { ac: 1 } });
  if (piled.watchKit.length !== KIT_MAX) problems.push('the watch kept more pieces than a file can wear');
  return problems;
}
