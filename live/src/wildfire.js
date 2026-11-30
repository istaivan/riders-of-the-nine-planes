// ============================================================================
// WILDFIRE — the pots. v11.1.
//
// A finished wonder of this kind is the cache: every naphtha thrower of that
// house hurls the green fire, and the same house can break the pots over a
// town. The blast is the field's own fireball, larger and green. A camel
// hauls stone for the wonder while it rises, by the wonder's own road;
// nothing here is a second caravan.
//
// One strike a season. It spends iron and coin. It does not burn a house's
// own roof. What it does to a town is souls and stores, on the town that
// stands there.
// ============================================================================

export const STRIKE_COST = { iron: 4, coin: 12 };
export const INK = '#7CFF6B';

/** Dress a naphtha figure's shot as wildfire. A bow is left alone. */
export function armFigure(fig) {
  if (!fig) return fig;
  const shot = fig.shot;
  const naphtha = !!(fig.naphtha || (shot && (shot.naphtha || /naphtha|siphon|grenado/i.test(shot.kind || ''))));
  if (!naphtha || !shot) return fig;
  shot.wildfire = true;
  shot.naphtha = true;
  shot.color = INK;
  shot.glyph = shot.glyph || 'ô';
  shot.name = 'a pot of wildfire';
  fig.wildfire = true;
  fig.naphtha = true;
  return fig;
}

export function armSide(units) {
  for (const u of units || []) {
    if (!u) continue;
    armFigure(u.fig || u);
    if (u.shot) armFigure({ shot: u.shot, naphtha: u.naphtha || u.shot.naphtha });
  }
  return units;
}

/**
 * What the pots do to a town. Pure: the caller writes the numbers back.
 * Population falls by two fifths, and at least two souls when the town had
 * more than two. Stores on the town itself are halved. A town of one soul
 * keeps that one.
 */
export function strikeTown(town) {
  const t = town || {};
  const pop = Math.max(1, t.population | 0);
  const lost = pop <= 2 ? Math.max(0, pop - 1) : Math.max(2, Math.floor(pop * 0.4));
  const left = Math.max(1, pop - lost);
  const burned = {};
  const stores = (t.stores && typeof t.stores === 'object') ? t.stores : null;
  if (stores) {
    for (const k of Object.keys(stores)) {
      const n = stores[k] | 0;
      if (n > 0) burned[k] = Math.floor(n / 2);
    }
  }
  const name = t.name || 'the town';
  return {
    population: left,
    lost,
    burned,
    line: `The pots break over ${name}. ${lost} souls are gone, and half of what it kept is burned. The green fire does not choose a side once it is loose.`,
  };
}

/** Write a strike onto the town object. */
export function applyStrike(town) {
  const hit = strikeTown(town);
  if (town) {
    town.population = hit.population;
    if (town.stores && typeof town.stores === 'object') {
      for (const [k, n] of Object.entries(hit.burned)) town.stores[k] = (town.stores[k] | 0) - n;
    }
    town.wildfireStruck = (town.wildfireStruck | 0) + 1;
  }
  return hit;
}

export function selfCheck() {
  const problems = [];
  const bow = { shot: { kind: 'arrow', naphtha: false } };
  armFigure(bow);
  if (bow.shot.wildfire) problems.push('a bow was handed a pot');
  const pot = { naphtha: true, shot: { kind: 'quick_naphtha', naphtha: true, color: '#ff5522', name: 'quick-naphtha pots' } };
  armFigure(pot);
  if (!pot.shot.wildfire || pot.shot.color !== INK || pot.shot.name !== 'a pot of wildfire') problems.push('a naphtha thrower did not throw wildfire');
  const town = { name: 'Heskford', population: 10, stores: { grain: 8, iron: 3 } };
  const hit = applyStrike(town);
  if (town.population !== 6 || hit.lost !== 4) problems.push(`the pots did not take two fifths: ${town.population}/${hit.lost}`);
  if (town.stores.grain !== 4 || town.stores.iron !== 2) problems.push('the stores were not halved');
  const small = { name: 'a hut', population: 1 };
  if (applyStrike(small).population !== 1) problems.push('a last soul was erased');
  const own = strikeTown({ name: 'your roof', population: 10 });
  if (own.line.indexOf('your roof') < 0 || own.line.indexOf('green fire') < 0) problems.push('the strike did not say what it did');
  return problems;
}
