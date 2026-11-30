// ============================================================================
// THE OSTLERS' STALLS — v11.49. A rail keeps more than one beast, and runs out.
//
// Douglas, 2026-10-21: the ostlers "are trying to give the same initial mount
// … that they already gave to the cavalier either for themselves or for a
// retainer. if they have a small number (1-6) more mounts they should be
// offering the 2nd mount and further down … or have a menu for the multiple
// mounts … variable offerings six mounts should be fairly rare, but multiples
// and a selection menu and then handling for depletion of the mounts".
//
// What was there: a plane trainer and a road stable each held ONE `offer`,
// drawn from the whole stud with no memory of the company — so a fresh rail
// could hold the very breed the rider or a retainer already rode, and a rail
// was spent by its one sale.
//
// Now every rail keeps STOCK: 1 to 6 distinct mounts (one is common, six is
// rare), never a breed already ridden in the company. Several, and the rail
// opens a menu; a sale takes that beast out of the stalls, and the rail stays
// open while any remain.
//
// PURE. Draws come from the rng the caller hands in.
// ============================================================================

/** How many beasts a rail keeps: 1..6, weights falling away; six is rare. */
export const STOCK_WEIGHTS = [0, 44, 26, 15, 9, 4, 2];   // index = count

export function stockSize(r) {
  const total = STOCK_WEIGHTS.reduce((a, b) => a + b, 0);
  let roll = (typeof r === 'function' ? r() : 0) * total;
  for (let n = 1; n < STOCK_WEIGHTS.length; n++) {
    roll -= STOCK_WEIGHTS[n];
    if (roll < 0) return n;
  }
  return 1;
}

/** Breeds the company already rides: the rider's own and every retainer's. */
export function riddenIds(mount, people) {
  const out = new Set();
  if (mount && mount.id) out.add(mount.id);
  for (const p of people || []) if (p && p.alive !== false && p.mount && p.mount.id) out.add(p.mount.id);
  return out;
}

/**
 * Fill a rail's stalls. `first` is the beast the rail was made with (kept at
 * the front unless the company already rides it); `pool` the breeds this rail
 * can stock; `ridden` the ids to keep out; `price(m, r)` a beast's price at
 * this rail (or null for its own keep). Returns [{ mount, price }], distinct
 * by id, 1..6 long, or [] when the pool holds nothing the company lacks.
 */
export function fillStalls(first, pool, ridden, r, price) {
  const want = stockSize(r);
  const out = [];
  const seen = new Set(ridden || []);
  const add = (m) => {
    if (!m || !m.id || seen.has(m.id)) return;
    seen.add(m.id);
    out.push({ mount: m, price: typeof price === 'function' ? price(m, r) : null });
  };
  add(first);
  const left = (pool || []).filter((m) => m && m.id && !seen.has(m.id));
  while (out.length < want && left.length) {
    const i = Math.floor((typeof r === 'function' ? r() : 0) * left.length) % left.length;
    add(left.splice(i, 1)[0]);
  }
  return out;
}

/** Take the beast with this id out of the stalls. Returns what is left. */
export function sell(stalls, id) {
  const i = (stalls || []).findIndex((s) => s && s.mount && s.mount.id === id);
  if (i >= 0) stalls.splice(i, 1);
  return stalls || [];
}

/** Drop any stall the company has come to ride since (bought elsewhere). */
export function prune(stalls, ridden) {
  return (stalls || []).filter((s) => s && s.mount && !(ridden && ridden.has(s.mount.id)));
}

/** One line for the rail: "3 in the stalls: the Ember Charger, the Rime Elk, the Peryton". */
export function stallsLine(stalls) {
  const n = (stalls || []).length;
  if (!n) return 'The stalls are empty now.';
  return `${n} in the stalls: ${stalls.map((s) => s.mount.name).join(', ')}`;
}

export function selfCheck() {
  const problems = [];
  let s = 0x1149;
  const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) >>> 0; return s / 4294967296; };
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 20000; i++) counts[stockSize(rnd)]++;
  if (counts[0] || counts[1] < counts[2] || counts[6] > counts[2] / 5 || !counts[6]) problems.push(`the stock sizes run ${counts.join('/')}`);
  const pool = Array.from({ length: 12 }, (_, i) => ({ id: `m${i}`, name: `M${i}`, cost: 10 + i }));
  // the breed already ridden is never stocked, not even as the rail's own first beast
  const ridden = riddenIds({ id: 'm0' }, [{ mount: { id: 'm1' } }, { alive: false, mount: { id: 'm2' } }]);
  for (let k = 0; k < 500; k++) {
    const st = fillStalls(pool[0], pool, ridden, rnd, (m) => m.cost);
    if (st.some((x) => ridden.has(x.mount.id))) { problems.push('a ridden breed was stocked'); break; }
    if (new Set(st.map((x) => x.mount.id)).size !== st.length) { problems.push('a breed was stocked twice'); break; }
    if (!st.length || st.length > 6) { problems.push(`a rail held ${st.length}`); break; }
  }
  if (riddenIds(null, [{ alive: false, mount: { id: 'm2' } }]).size !== 0) problems.push('a dead retainer\'s mount counts as ridden');
  // depletion
  const st = [{ mount: pool[3] }, { mount: pool[4] }];
  sell(st, 'm3');
  if (st.length !== 1 || st[0].mount.id !== 'm4') problems.push('a sale did not take the beast out of the stalls');
  sell(st, 'm4');
  if (st.length || stallsLine(st) !== 'The stalls are empty now.') problems.push('the last sale did not empty the stalls');
  if (prune([{ mount: pool[5] }, { mount: pool[6] }], new Set(['m5'])).length !== 1) problems.push('prune kept a breed the company rides');
  return problems;
}

export default { stockSize, riddenIds, fillStalls, sell, prune, stallsLine, selfCheck };
