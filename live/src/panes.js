// ============================================================================
// THE PANE KEYS — v12.03 (V1203_PANE_KEYS).
//
// The spell bar, the event log and the party pane each carry the window
// triple. A click sends pane:<id>:<verb> through onKey. That handler used to
// live in the play fallthrough, after the town branch and the march branch
// had already returned, so the buttons drew in a town and did nothing.
// One path answers them, ahead of those returns. Home puts every pane back.
// A two-part pane: key is a swallow, not a verb. Escape is not a pane.
// ============================================================================

export const MARK = 'V1203_PANE_KEYS';

export const RESET_KEY = 'Home';

export const IDS = ['spells', 'log', 'party'];

const VERBS = { scrunch: 'scrunched', hide: 'hidden', open: 'open' };

/** pane:<id>:<verb> with a known verb, or null. A swallow is not a verb. */
export function verbOf(key) {
  if (typeof key !== 'string') return null;
  const parts = key.split(':');
  if (parts.length !== 3 || parts[0] !== 'pane' || !parts[1]) return null;
  const state = VERBS[parts[2]];
  if (!state) return null;
  return { id: parts[1], state };
}

/** Set the pane. False when the key is not a verb, so the caller falls through. */
export function applyPaneKey(game, key) {
  const v = verbOf(key);
  if (!v || !game) return false;
  if (!game.paneState) game.paneState = {};
  game.paneState[v.id] = v.state;
  return true;
}

/** Home restores panes on the three views that keep them. The Atlas keeps Home. */
export function resetApplies(game) {
  const s = game && game.state;
  return s === 'play' || s === 'town' || s === 'march';
}

/** Every offered pane open, and any other pane that was down. */
export function resetPanes(game) {
  if (!game) return;
  if (!game.paneState) game.paneState = {};
  for (const id of IDS) game.paneState[id] = 'open';
  for (const id of Object.keys(game.paneState)) {
    const st = game.paneState[id];
    if (st === 'scrunched' || st === 'hidden') game.paneState[id] = 'open';
  }
}

export function anyDown(state) {
  if (!state) return false;
  return IDS.some((id) => state[id] === 'scrunched' || state[id] === 'hidden');
}

export function selfCheck() {
  const problems = [];
  const sc = verbOf('pane:spells:scrunch');
  if (!sc || sc.id !== 'spells' || sc.state !== 'scrunched') problems.push('scrunch');
  const hd = verbOf('pane:log:hide');
  if (!hd || hd.id !== 'log' || hd.state !== 'hidden') problems.push('hide');
  const op = verbOf('pane:party:open');
  if (!op || op.state !== 'open') problems.push('open');
  if (verbOf('pane:log') !== null) problems.push('swallow is not a verb');
  if (verbOf('Escape') !== null) problems.push('escape is not a pane');
  if (verbOf('pane:spells:nope') !== null) problems.push('unknown verb');
  const g = { state: 'town', paneState: { spells: 'scrunched', log: 'hidden', party: 'hidden', extra: 'scrunched' } };
  if (!applyPaneKey(g, 'pane:spells:open') || g.paneState.spells !== 'open') problems.push('apply');
  if (applyPaneKey(g, 'pane:log')) problems.push('swallow applied');
  if (!anyDown({ spells: 'hidden', log: 'open', party: 'open' })) problems.push('anyDown');
  if (anyDown({ spells: 'open', log: 'open', party: 'open' })) problems.push('anyDown open');
  resetPanes(g);
  if (g.paneState.spells !== 'open' || g.paneState.log !== 'open' || g.paneState.party !== 'open' || g.paneState.extra !== 'open') {
    problems.push('reset');
  }
  if (!resetApplies({ state: 'town' }) || !resetApplies({ state: 'play' }) || !resetApplies({ state: 'march' })) {
    problems.push('applies');
  }
  if (resetApplies({ state: 'atlas' }) || resetApplies({ state: 'march-out' })) problems.push('atlas applies');
  if (RESET_KEY !== 'Home') problems.push('key');
  return problems;
}
