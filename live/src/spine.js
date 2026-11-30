// ============================================================================
// THE SPINE — the rest of the Great Game as one table. v8.51.
//
// Douglas: *"build the full logical scaffolding of the entire rest of the great
// game in an extremely inexpensive way right up to the emperor stuff and the
// external threat guys that are outside-the-great-game."*
//
// Pure. Nothing here draws or moves coin. It is the ORDER of the game written
// down once so every plate, harness and future sitting reads the same ladder:
//   PHASES   rider → seated → housed → assize → emperor → reign → the Edge,
//            each with what it wants, what it opens, and the one line that
//            tells the player the next step (nextStep is the HUD's / drop's).
//   MENUS    the whole Civ-1 bar as data — every plate, key, tab, hotkey,
//            mouse act and hover — so the doc, the fixtures and the game agree.
//   OUTSIDE  the threat that is not a house: THE EDGE. It wakes on closed
//            planes and on the Seat, presses a season at a time, and is answered
//            with the same objects the Great Game already has (garrisons,
//            campaign orders, sworn lords). One number (pressure), one roll.
// ============================================================================

export const PHASES = [
  { id: 'rider',   rung: 0, name: 'a hedge-rider', wants: 'a first parcel', next: 'Ride. The hall grants a parcel to a rider it has heard of; the Lists win one.', opens: [] },
  { id: 'seated',  rung: 2, name: 'seated',        wants: 'a house: three parcels, or two and a sworn town', next: 'Hold the ground: leave a garrison, fold a conquest in (every third season the weakest landed rival yields), read the EXCHEQUER.', opens: ['dominion', 'stores', 'exchequer', 'arsenal'] },
  { id: 'housed',  rung: 3, name: 'a house',       wants: 'the Assize: 5 parcels & power 66, or 3 & 44', next: 'Grow the towns (DEMESNE), swear a lord (HOUSE), order campaigns (C). A third of a plane lets a burgh stand.', opens: ['house', 'muster', 'demesne'] },
  { id: 'assize',  rung: 4, name: 'of the Assize', wants: 'a road at 90 and the weighing to carry', next: 'Walk one road (SUCCESSION). Press ONLY when it says THE MOMENT: every refusal hardens the coalition.', opens: ['board', 'succession', 'lineage'] },
  { id: 'emperor', rung: 5, name: 'Emperor',       wants: 'to keep the Seat: eight seasons unseated', next: 'Rivals press claims against you (coronation.js weighs them). Close a plane for a city; the Edge is watching.', opens: ['marches'] },
  { id: 'reign',   rung: 5, name: 'a reign',       wants: 'the Edge answered', next: 'THE EDGE presses the closed planes. Garrisons hold it; a campaign order drives it back; a sworn lord shares the watch.', opens: ['marches'], outside: true },
  { id: 'edge',    rung: 5, name: 'the Unmaking',  wants: 'nothing; it is the end of the board', next: 'Three seasons of the Edge unanswered on one plane and that plane is gone from the board — for everyone.', opens: [], outside: true },
];

/** v10.83 — the third season yields. Seated, not yet Emperor, and the
 *  endurance counter has landed on a third season. War keeps its own gate. */
export const YIELD_EVERY = 3;
export function yieldsThisSeason(s = {}) {
  if (!s || s.emperor || !s.seated) return false;
  const n = s.seasons | 0;
  if (n <= 0) return false;
  return n % YIELD_EVERY === 0;
}

/** Which phase a summarised state is in. `s`: { rung, emperor, reignSeasons, edgePressure }. */
export function phaseOf(s = {}) {
  if (s.emperor && (s.edgePressure | 0) >= EDGE.unmaking) return PHASES[6];
  if (s.emperor && (s.reignSeasons | 0) >= 1 && (s.edgePressure | 0) > 0) return PHASES[5];
  if (s.emperor) return PHASES[4];
  const r = s.rung | 0;
  return r >= 4 ? PHASES[3] : r >= 3 ? PHASES[2] : r >= 2 ? PHASES[1] : PHASES[0];
}

// ---------------------------------------------------------------------------
// THE MENUS — the Civ-1 bar, complete, as data (the doc and the fixtures read this)
// ---------------------------------------------------------------------------

/** Every plate: key, rung, tabs (ledger plates), the acts a row or key performs, the hover words. */
export const MENU_SPEC = [
  { id: 'dominion',   key: 'K', at: 2, kind: 'list',   tabs: [], acts: { row: 'DOMINION parcel row (v8.18 second line)', C: 'order a campaign' }, hover: 'parcel: ground, garrison, strongbox, goods, artificer', face: { plate: 'demesne', hue: 0, flip: false } },
  { id: 'stores',     key: 'J', at: 2, kind: 'list',   tabs: [], acts: { row: 'a work: build when the pool allows', C: 'order a campaign' }, hover: 'store: in, out, what eats it', face: { plate: 'exchequer', hue: 40, flip: true } },
  { id: 'exchequer',  key: 'X', at: 2, kind: 'ledger', tabs: ['INCOME 1', 'UPKEEP 2', 'VASSALS 3', 'HOUSES 4'], acts: { header: 'sort / flip', S: 'cycle sort', arrows: 'row', Enter: 'parcel→DOMINION, house→BOARD, vassal→HOUSE, retainer→chain sheet' }, hover: 'every row and header', face: { plate: 'exchequer', hue: 0, flip: false } },
  { id: 'arsenal',    key: 'A', at: 2, kind: 'ledger', tabs: ['ARTIFICERS 1', 'SPOILS 2', 'UTILITY 3'], acts: { header: 'sort / flip', S: 'cycle sort', arrows: 'row', Enter: 'artificer→DOMINION, utility→STORES' }, hover: 'every row and header', face: { plate: 'arsenal', hue: 0, flip: false } },
  { id: 'house',      key: 'H', at: 3, kind: 'list',   tabs: [], acts: { row: 'a lord: the housebook', C: 'order a campaign' }, hover: 'who holds of you, of whom you hold', face: { plate: 'demesne', hue: 200, flip: true } },
  { id: 'muster',     key: 'O', at: 3, kind: 'list',   tabs: [], acts: { row: 'a retainer: elevate / mount', C: 'order a campaign' }, hover: 'force, mouths, wage', face: { plate: 'arsenal', hue: 150, flip: true } },
  { id: 'enterprise', key: 'R', at: 3, kind: 'ledger', tabs: ['WONDERS 1', 'AGENTS 2', 'CARAVANS 3', 'PROOF 4'], acts: { header: 'sort / flip', S: 'cycle sort', arrows: 'row', Enter: 'wonder→its town, agent→the Inn, train→its road, proof→ARSENAL' }, hover: 'every row and header', face: { plate: 'demesne', hue: 120, flip: false } },
  { id: 'demesne',    key: 'E', at: 3, kind: 'ledger', tabs: ['PLANES 1', 'TOWNS 2', 'CENSUS 3', 'FRONTIER 4'], acts: { header: 'sort / flip', S: 'cycle sort', arrows: 'row', Enter: 'plane/town→DOMINION, client→HOUSE, frontier→BOARD, census→TOWNS' }, hover: 'every row and header', face: { plate: 'demesne', hue: 0, flip: false } },
  { id: 'board',      key: 'G', at: 4, kind: 'list',   tabs: [], acts: { row: 'a house: its sheet', C: 'order a campaign' }, hover: 'power, disposition, the powergraph', face: { plate: 'demesne', hue: 300, flip: false } },
  { id: 'succession', key: 'V', at: 4, kind: 'pane',   tabs: [], acts: { Enter: 'press the claim (only when THE MOMENT says it carries)', Esc: 'close' }, hover: 'four roads, the field, the coalition, the moment', face: { plate: 'exchequer', hue: 300, flip: false } },
  { id: 'lineage',    key: 'Y', at: 4, kind: 'tree',   tabs: [], acts: { row: 'a person: their house' }, hover: 'descent, marriage, the nephew', face: { plate: 'arsenal', hue: 260, flip: false } },
  { id: 'marches',    key: 'M', at: 5, kind: 'ledger', tabs: ['WATCH 1', 'ANSWER 2', 'RELIEF 3', 'TREATY 4'], acts: { header: 'sort / flip', S: 'cycle sort', arrows: 'row', Enter: 'watch→DOMINION, answer→STORES, relief→recall, treaty→BOARD' }, hover: 'every row and header', face: { plate: 'demesne', hue: 45, flip: false } },
];

/** The plate face for a page: one of three paintings, hue-rotated and/or mirrored — ten looks from three files. */
export function faceFor(pageId) {
  const m = MENU_SPEC.find((x) => x.id === pageId);
  return m ? m.face : { plate: 'exchequer', hue: 0, flip: false };
}

// ---------------------------------------------------------------------------
// OUTSIDE THE GREAT GAME — THE EDGE
// ---------------------------------------------------------------------------

export const EDGE = {
  wakes: 1,        // pressure a season per closed plane once you are housed
  seat: 2,         // and two more a season while you sit the Seat
  garrison: 20,    // a garrison of this many on a plane answers one pressure a season
  order: 4,        // a campaign order answers four
  lord: 1,         // each sworn lord answers one
  unmaking: 12,    // pressure at which a plane is at the edge of being unmade
  says: 12,        // the pressure at which the season starts saying so out loud
};

/**
 * One season of the Edge. `s`: { housed, emperor, wholePlanes, garrisons (men on
 * closed planes), order (a campaign order stood), lords (sworn), pressure }.
 * Returns { pressure, delta, line, kind } — kind: 'quiet' | 'presses' | 'held' | 'edge'.
 */
export function edgeSeason(s = {}) {
  const p0 = s.pressure | 0;
  if (!s.housed) return { pressure: 0, delta: 0, line: null, kind: 'quiet' };
  const wake = (s.wholePlanes | 0) * EDGE.wakes + (s.emperor ? EDGE.seat : 0);
  const answer = Math.floor((s.garrisons | 0) / EDGE.garrison) + (s.order ? EDGE.order : 0) + (s.lords | 0) * EDGE.lord;
  const delta = wake - answer;
  const pressure = Math.max(0, p0 + delta);
  let kind = 'quiet', line = null;
  if (wake > 0 && delta > 0) { kind = 'presses'; line = `The Edge presses at the closed planes (pressure ${pressure}). Garrisons of twenty, a campaign order and sworn lords hold it.`; }
  else if (wake > 0 && delta <= 0 && p0 > 0) { kind = 'held'; line = `The watch holds the Edge (pressure ${pressure}).`; }
  if (pressure >= EDGE.unmaking) { kind = 'edge'; line = `THE UNMAKING is at the border: pressure ${pressure}. Three seasons more and a closed plane is gone from the board.`; }
  return { pressure, delta, line, kind };
}

/** The line the HUD / the drop shows: where you are, and the one next step. */
export function nextStep(s = {}) {
  const ph = phaseOf(s);
  return { phase: ph.id, name: ph.name, wants: ph.wants, line: ph.next, outside: !!ph.outside };
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];
  const keys = MENU_SPEC.map((m) => m.key);
  if (new Set(keys).size !== keys.length) problems.push('two menus share a key');
  for (const bad of ['C', 'S', 'Enter', 'Tab', '1', '2', '3', '4']) if (keys.includes(bad)) problems.push(`menu key ${bad} collides with a plate key`);
  for (const m of MENU_SPEC) if (!m.face || !['exchequer', 'arsenal', 'demesne'].includes(m.face.plate)) problems.push(`${m.id} has no plate face`);
  if (phaseOf({ rung: 0 }).id !== 'rider' || phaseOf({ rung: 4 }).id !== 'assize' || phaseOf({ emperor: true }).id !== 'emperor') problems.push('phaseOf is off');
  if (phaseOf({ emperor: true, reignSeasons: 2, edgePressure: 3 }).id !== 'reign') problems.push('a pressed reign is not a reign');
  if (phaseOf({ emperor: true, reignSeasons: 2, edgePressure: 12 }).id !== 'edge') problems.push('the Unmaking did not arrive at 12');
  const q = edgeSeason({ housed: false, wholePlanes: 3, pressure: 5 });
  if (q.pressure !== 0) problems.push('the Edge pressed a rider who is not housed');
  let s = { housed: true, emperor: true, wholePlanes: 1, garrisons: 0, order: false, lords: 0, pressure: 0 };
  for (let i = 0; i < 4; i++) s.pressure = edgeSeason(s).pressure;
  if (s.pressure !== 12 || edgeSeason(s).kind !== 'edge') problems.push(`an unanswered Seat on one closed plane reads ${s.pressure} after four seasons (12 wanted)`);
  const held = edgeSeason({ housed: true, emperor: true, wholePlanes: 1, garrisons: 40, order: true, lords: 1, pressure: 6 });
  if (!(held.pressure < 6)) problems.push('two garrisons, an order and a lord did not push the Edge back');
  for (const ph of PHASES) if (!ph.next || !ph.wants) problems.push(`${ph.id} has no next step`);
  if (YIELD_EVERY !== 3) problems.push('the yield is no longer every third season');
  if (!yieldsThisSeason({ emperor: false, seated: true, seasons: 3 })) problems.push('the third season did not yield');
  if (yieldsThisSeason({ emperor: false, seated: true, seasons: 6 }) !== true) problems.push('the sixth season did not yield');
  if (yieldsThisSeason({ emperor: false, seated: true, seasons: 2 })) problems.push('a season before the third yielded');
  if (yieldsThisSeason({ emperor: false, seated: true, seasons: 0 })) problems.push('season zero yielded');
  if (yieldsThisSeason({ emperor: true, seated: true, seasons: 6 })) problems.push('an emperor still yielded');
  if (yieldsThisSeason({ emperor: false, seated: false, seasons: 3 })) problems.push('a rider who is not seated yielded');
  return problems;
}
