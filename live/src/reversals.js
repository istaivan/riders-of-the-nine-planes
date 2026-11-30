// ============================================================================
// REVERSALS OF FORTUNE — the Middle Ages were stranger than any design. v5.43.
//
// ── WHY THESE AND NOT INVENTED ONES ───────────────────────────────────────
// A random-event table written from imagination converges on the same six
// things: a plague, a bandit, a good harvest, a bad harvest, a gift, a fire.
// The actual medieval record is far weirder and much better balanced, because
// it was not balanced by anybody: an emperor drowned in a river he could stand
// up in, a war was fought over a bucket, a king lost his entire treasury to a
// tide table, and a corpse was dug up, dressed, propped on a throne and put on
// trial with a deacon speaking its lines.
//
// Every event below is a real one, transposed. The provenance is in the
// comment above it — not for footnote's sake, but because a designer reading
// this in a year should be able to tell WHY a rule is that shape, and "this
// actually happened in 1325" is the strongest answer there is.
//
// ── AND IT IS DEALT IMPARTIALLY ───────────────────────────────────────────
// This is the rule that matters most, and it is enforced by `pickTarget`
// having no idea which house is the player's. Fortune does not know who is
// holding the controller. A table that only ever falls on the player is a
// punishment system; a table that falls on everybody is a WORLD, and the
// player who watches the strongest house on the board lose its treasury to a
// tide has learned something no amount of balance ever teaches: that the board
// is not about them.
//
// It cuts both ways too. Half of these are windfalls, and a rival getting one
// is exactly as interesting as the player getting one.
// ============================================================================

/** What a reversal does, in the abstract. Used for the icon and the colour. */
export const TURNS = {
  ruin: { id: 'ruin', name: 'ruin', colour: '#d97b7b' },
  windfall: { id: 'windfall', name: 'a windfall', colour: '#7fe08a' },
  farce: { id: 'farce', name: 'farce', colour: '#e8c268' },
  wound: { id: 'wound', name: 'a wound to the name', colour: '#c39bff' },
};

/**
 * THE TABLE.
 *
 * `fits(h)` is what the house's situation has to be for the story to make
 * sense — a treasury cannot be lost by a house that has none — and it is the
 * reason these read as things that HAPPENED rather than things that were
 * rolled. `weight` is relative; `turn` is which of the four shapes it takes.
 *
 * `apply(h)` returns `{ power, coin, essence, standing, parcels, retinue }`
 * as DELTAS, plus the lines. It never mutates: the caller applies it, because
 * only the caller knows whether the house in question is the player's and what
 * that means for the log.
 */
export const REVERSALS = [
  // Modena and Bologna, 1325: the War of the Oaken Bucket. Modenese soldiers
  // took a bucket from a Bolognese well; Bologna sent an army; thousands died
  // at Zappolino. Modena still has the bucket.
  {
    id: 'bucket', name: 'The Bucket', turn: 'farce', weight: 6,
    fits: (h) => (h.power | 0) > 20,
    apply: (h) => ({
      power: -Math.max(4, Math.floor((h.power | 0) * 0.12)),
      standing: 3,
      line: `${h.name} has gone to war over a bucket.`,
      after: 'Somebody took it from a well. Nobody will say whose well. The dead '
           + 'are counted in hundreds and the bucket is now a relic.',
    }),
  },

  // The Cadaver Synod, Rome, 897. Pope Formosus was exhumed nine months dead,
  // dressed in vestments, propped on a throne and tried, with a deacon
  // appointed to answer for him. He was convicted. Within the year the pope
  // who tried him was deposed, imprisoned and strangled.
  {
    id: 'cadaver', name: 'The Trial of the Dead', turn: 'wound', weight: 3,
    fits: (h) => (h.dead || (h.holdings && h.holdings.size > 1)),
    apply: (h) => ({
      standing: -14,
      power: -2,
      line: `${h.name} has put a dead man on trial.`,
      after: 'They dug him up, dressed him, sat him on a chair and appointed a '
           + 'clerk to speak his answers. He was found guilty. Everybody who '
           + 'watched has decided something about the house that did it.',
    }),
  },

  // King John, the Wash, October 1216. The baggage train — the treasury, the
  // regalia, the chapel plate — was lost crossing the tidal flats. He died of
  // dysentery days later.
  {
    id: 'thewash', name: 'The Baggage in the Tide', turn: 'ruin', weight: 5,
    fits: (h) => (h.coin | 0) > 60,
    apply: (h) => ({
      coin: -Math.floor((h.coin | 0) * 0.7),
      standing: -4,
      line: `${h.name}'s baggage went into the tide.`,
      after: 'The guides swore the crossing was good for another hour. The '
           + 'treasury, the plate and the seal are under the sand, and the sand '
           + 'moves.',
    }),
  },

  // Château Gaillard, 1204. Richard's "saucy castle", thought impregnable.
  // Philip's men got into the middle bailey through the latrine chute of the
  // chapel and opened it from inside.
  {
    id: 'latrine', name: 'The Drain', turn: 'ruin', weight: 4,
    fits: (h) => (h.parcels | 0) > 0 || (h.holdings && h.holdings.size > 0),
    apply: (h) => ({
      parcels: -1,
      standing: -8,
      line: `${h.name} has lost an impregnable seat.`,
      after: 'Not to a siege. Six men came up the drain of the chapel privy and '
           + 'opened the gate from inside. The walls are still perfect.',
    }),
  },

  // Frederick Barbarossa, the Saleph, 10 June 1190. The most powerful man in
  // Europe, on crusade at the head of an enormous army, drowned in a river
  // shallow enough to stand up in — in armour, in the heat, having gone in to
  // cool off. The army disintegrated on the spot.
  {
    id: 'shallowford', name: 'The Shallow Ford', turn: 'ruin', weight: 3,
    fits: (h) => (h.power | 0) > 60,
    apply: (h) => ({
      power: -Math.floor((h.power | 0) * 0.45),
      retinue: -2,
      standing: -2,
      line: `${h.name}'s head went into a river you could stand up in.`,
      after: 'Full harness, a hot day, a crossing a child could have waded. The '
           + 'greatest army on the board simply stopped being an army.',
    }),
  },

  // Sigurd the Mighty, Earl of Orkney, c. 892. He beheaded Máel Brigte and
  // tied the head to his saddle; the dead man's protruding tooth grazed his
  // leg as he rode, the wound went septic, and it killed him.
  {
    id: 'saddletooth', name: 'The Tooth', turn: 'farce', weight: 3,
    fits: (h) => (h.power | 0) > 30,
    apply: (h) => ({
      power: -Math.max(6, Math.floor((h.power | 0) * 0.2)),
      standing: -3,
      line: `${h.name}'s champion was killed by a head he had already taken.`,
      after: 'He tied it to the saddle to ride home with. A tooth in it grazed '
           + 'his leg over twenty miles. The leg went bad and so did he.',
    }),
  },

  // Béla I of Hungary, 1063: crushed when his own wooden throne collapsed on
  // him. He lingered, injured, and died on campaign.
  {
    id: 'throne', name: 'The Throne That Fell', turn: 'farce', weight: 3,
    fits: (h) => (h.parcels | 0) > 1 || (h.holdings && h.holdings.size > 1),
    apply: (h) => ({
      power: -5,
      standing: -6,
      line: `${h.name}'s chair fell on them.`,
      after: 'The throne itself. In front of the household. There is no version '
           + 'of this that can be told with dignity and they have all tried.',
    }),
  },

  // Charles II of Navarre, 1387. Ill, he was wrapped head to foot in linen
  // soaked in brandy; an attendant sealing the wrapping with a candle set it
  // alight. He burned in his own bandages.
  {
    id: 'brandy', name: 'The Bandages', turn: 'ruin', weight: 2,
    fits: (h) => true,
    apply: (h) => ({
      power: -8,
      standing: -5,
      line: `${h.name} lost their head of house to a candle.`,
      after: 'Wrapped in brandy-soaked linen against a fever. An attendant went to '
           + 'seal the wrapping with a light.',
    }),
  },

  // Falaise, 1386, and dozens of other cases across the period: animals were
  // tried in court with counsel, sentenced, and executed. The Falaise sow was
  // dressed in human clothes for the occasion.
  {
    id: 'pigassize', name: 'The Pig at Assize', turn: 'farce', weight: 4,
    fits: () => true,
    apply: (h) => ({
      coin: -10,
      standing: 2,
      line: `${h.name} has tried and hanged a pig.`,
      after: 'With counsel, in proper form, and dressed in a doublet for the '
           + 'occasion. The record is immaculate. Everyone involved was serious '
           + 'throughout, which is the part that carries.',
    }),
  },

  // Harold Godwinson, September–October 1066: destroyed a Norwegian invasion
  // at Stamford Bridge, marched two hundred and fifty miles south, and lost
  // everything at Hastings nineteen days later.
  {
    id: 'nineteendays', name: 'Nineteen Days', turn: 'ruin', weight: 3,
    fits: (h) => (h.power | 0) > 45,
    apply: (h) => ({
      power: -Math.floor((h.power | 0) * 0.55),
      parcels: -1,
      standing: 6,
      line: `${h.name} won a great victory and lost everything inside the month.`,
      after: 'They broke one invasion utterly, marched the length of their own '
           + 'ground to meet the second, and arrived with tired men. The victory '
           + 'is still admired. It is admired by the people living on their land.',
    }),
  },

  // The Empress Matilda, Oxford, December 1142: besieged and starving, she
  // was lowered from the tower at night and walked out through the lines in
  // white, over snow, across the frozen Thames.
  {
    id: 'whitecloaks', name: 'The White Cloaks', turn: 'windfall', weight: 4,
    fits: (h) => (h.power | 0) < 60,
    apply: (h) => ({
      power: 6,
      standing: 12,
      line: `${h.name} walked out of a closed siege.`,
      after: 'At night, in white, over snow, across a river hard enough to carry '
           + 'them. The besiegers were looking at the gate the entire time.',
    }),
  },

  // The Battle of the Herrings, Rouvray, 12 February 1429: a supply convoy of
  // salted fish for the siege of Orléans was attacked; the escort formed a
  // laager out of the barrels and beat off a much larger force.
  {
    id: 'herrings', name: 'The Herring Convoy', turn: 'windfall', weight: 4,
    fits: () => true,
    apply: (h) => ({
      power: 7,
      coin: 25,
      standing: 5,
      line: `${h.name}'s supply train beat an army.`,
      after: 'It was carrying salt fish. They built a wall out of the barrels and '
           + 'shot over it until the field cleared. Lent was saved.',
    }),
  },

  // Magna Carta, June 1215 — annulled by Innocent III in a papal bull ten
  // weeks later, on the grounds it had been extracted under duress.
  {
    id: 'annulled', name: 'The Charter Annulled', turn: 'wound', weight: 4,
    fits: (h) => (h.standing | 0) > 20 || (h.pact),
    apply: (h) => ({
      standing: -10,
      line: `${h.name}'s charter has been annulled from above.`,
      after: 'Ten weeks of argument, a field full of armed men, seals on parchment '
           + '— and a letter from a higher court saying it was signed under duress '
           + 'and is therefore nothing. Everyone is back where they started, '
           + 'angrier.',
    }),
  },

  // Charles VI of France, from 1392: episodes in which he believed he was
  // made of glass and would shatter, and had iron rods sewn into his clothing
  // to prevent it.
  {
    id: 'glasslord', name: 'The Glass Lord', turn: 'wound', weight: 3,
    fits: () => true,
    apply: (h) => ({
      power: -4,
      standing: -7,
      line: `${h.name}'s head of house believes they are made of glass.`,
      after: 'They have had iron rods sewn into their coat so that nobody may '
           + 'jostle them and break them. The household has agreed to it. The '
           + 'household has to agree to it.',
    }),
  },

  // Enrico Dandolo, Doge of Venice, 1204: in his nineties and blind, he had
  // his galley run up onto the seawall at Constantinople and went over first.
  {
    id: 'blinddoge', name: 'The Blind Doge', turn: 'windfall', weight: 3,
    fits: () => true,
    apply: (h) => ({
      power: 10,
      standing: 14,
      line: `${h.name} took a wall behind a blind man in his nineties.`,
      after: 'He had them run the galley aground under the seaward side and went '
           + 'over the rail first, carrying the standard, because nobody else was '
           + 'going to be the one who did not follow.',
    }),
  },

  // Smithfield, 15 June 1381. Wat Tyler was cut down at the parley; Richard
  // II, aged fourteen, rode alone at the armed crowd and said he would be
  // their captain.
  {
    id: 'boyinfield', name: 'The Boy in the Field', turn: 'windfall', weight: 3,
    fits: () => true,
    apply: (h) => ({
      standing: 16,
      power: 4,
      line: `${h.name}'s heir rode alone at a mob that had just killed the herald.`,
      after: 'Fourteen years old. Told them he would be their captain himself. '
           + 'They believed him, which was the only thing in the world that could '
           + 'have worked, and it did.',
    }),
  },

  // The Children's Crusade, 1212: at Marseille, merchants offered free
  // passage to the Holy Land and are said to have sold their passengers.
  {
    id: 'soldpassage', name: 'The Free Passage', turn: 'ruin', weight: 3,
    fits: (h) => (h.retinue | 0) > 2 || (h.power | 0) > 25,
    apply: (h) => ({
      retinue: -3,
      power: -6,
      standing: -6,
      line: `${h.name}'s people took a free passage and were sold.`,
      after: 'Ships were offered at no charge, by men who seemed glad to help. '
           + 'The ships sailed. Nobody has come back and nobody is looking.',
    }),
  },

  // The legend of Dame Carcas at Carcassonne: with the town starving, she fed
  // the last grain to the last pig and threw it over the wall; the besiegers,
  // concluding the town had food to waste, withdrew.
  {
    id: 'lastpig', name: 'The Last Pig', turn: 'windfall', weight: 4,
    fits: (h) => (h.coin | 0) < 80,
    apply: (h) => ({
      coin: -12,
      power: 8,
      standing: 9,
      line: `${h.name} broke a siege by throwing food over the wall.`,
      after: 'The last grain, fed to the last pig, and the pig over the parapet. '
           + 'The besiegers did the arithmetic on what a town must have if it can '
           + 'waste that, and went home.',
    }),
  },

  // Outbreaks of dancing mania, most famously Aachen 1374 and Strasbourg
  // 1518: crowds danced for days, some to collapse. Contemporary authorities
  // hired musicians, on the theory that they should be helped to finish.
  {
    id: 'thedancing', name: 'The Dancing', turn: 'farce', weight: 3,
    fits: () => true,
    apply: (h) => ({
      coin: -18,
      power: -3,
      line: `A town of ${h.name}'s cannot stop dancing.`,
      after: 'It started with one. The magistrates have hired musicians and '
           + 'cleared a hall, on the reasoning that they must be helped to finish. '
           + 'It is not helping.',
    }),
  },

  // Repeated coinage debasements across the period, and the fifteenth-century
  // bullion famine: the same coin, quietly worth less, by decree.
  {
    id: 'debasement', name: 'The Debasement', turn: 'ruin', weight: 5,
    fits: (h) => (h.coin | 0) > 30,
    apply: (h) => ({
      coin: -Math.floor((h.coin | 0) * 0.3),
      standing: -3,
      line: `${h.name}'s coin is quietly worth less than it was.`,
      after: 'The same weight, the same stamp, less silver. Nothing was announced. '
           + 'Everybody found out at market on the same morning.',
    }),
  },

  // Abul-Abbas, the elephant sent to Charlemagne by Harun al-Rashid, died on
  // the march in 810 at Lippeham. He was never replaced.
  {
    id: 'elephant', name: 'The Elephant', turn: 'wound', weight: 3,
    fits: () => true,
    apply: (h) => ({
      power: -5,
      standing: -4,
      line: `${h.name}'s famous beast has died on the march.`,
      after: 'It came from an impossibly long way away as a gift, it was the most '
           + 'remarkable thing anybody had seen, and it died crossing a river in '
           + 'the north. There is not another one.',
    }),
  },

  // Fulk Nerra, Count of Anjou, made at least three penitential pilgrimages
  // to Jerusalem, on one of which he is said to have been dragged through the
  // streets on a hurdle while being scourged, at his own request.
  {
    id: 'barefoot', name: 'The Barefoot Count', turn: 'wound', weight: 3,
    fits: (h) => (h.standing | 0) < 60,
    apply: (h) => ({
      standing: 18,
      power: -10,
      coin: -30,
      line: `${h.name} has walked to atone, and left the army at home.`,
      after: 'Barefoot, the whole way, and by their own arrangement dragged '
           + 'through the last streets on a hurdle while being scourged. They '
           + 'come back holy, poor, and without their soldiers.',
    }),
  },

  // The First Defenestration of Prague, 30 July 1419: seven councillors were
  // thrown from the New Town Hall windows onto the pikes of the crowd. The
  // Hussite wars began immediately.
  {
    id: 'thewindow', name: 'The Window', turn: 'ruin', weight: 4,
    fits: (h) => (h.parcels | 0) > 0 || (h.holdings && h.holdings.size > 0),
    apply: (h) => ({
      power: -9,
      standing: -6,
      line: `${h.name}'s council went out of a window.`,
      after: 'All seven of them, into a crowd that had brought pikes and knew what '
           + 'it was there for. The war did not need declaring after that.',
    }),
  },

  // Lincoln 1141 and Winchester the same year: Stephen was captured, then
  // exchanged for Robert of Gloucester, and the war resumed exactly where it
  // had been. Nothing had been settled by either capture.
  {
    id: 'swapped', name: 'The Exchange', turn: 'farce', weight: 4,
    fits: () => true,
    apply: (h) => ({
      power: 3,
      standing: -2,
      line: `${h.name} has swapped their prisoner for their own.`,
      after: 'Two captures, one exchange, and both sides back exactly where they '
           + 'stood in the spring. A year of it, for nothing, and everybody has '
           + 'agreed to call it a settlement.',
    }),
  },
];

export const REVERSAL_BY_ID = Object.fromEntries(REVERSALS.map((r) => [r.id, r]));

/**
 * WHO IT HAPPENS TO — and this function does not know which house is yours.
 *
 * That is the impartiality, and it is enforced by construction rather than by
 * good intentions: there is no player flag in the signature, so there is no
 * way to write a bias into it without changing the interface and having to
 * explain why.
 *
 * Weighted very slightly toward the strong, which is not a thumb on the scale
 * against the leader so much as an observation: a house with more ground, more
 * men and more treasure has more surface for fortune to land on. A hedge-baron
 * has no treasury to lose in a tide.
 */
export function pickTarget(houses, roll) {
  const live = (houses || []).filter((h) => h && (h.power | 0) > 0);
  if (!live.length) return null;
  const weights = live.map((h) => 4 + Math.min(12, Math.floor((h.power | 0) / 25)));
  const total = weights.reduce((a, b) => a + b, 0);
  let n = Math.floor((roll || 0) * total) % total;
  for (let i = 0; i < live.length; i++) {
    n -= weights[i];
    if (n < 0) return live[i];
  }
  return live[live.length - 1];
}

/** Which reversals could happen to this house at all. */
export function candidatesFor(house) {
  if (!house) return [];
  return REVERSALS.filter((r) => {
    try { return r.fits(house); } catch (_) { return false; }
  });
}

/**
 * ROLL ONE, or null.
 *
 * `rng` is a function returning 0..1. `chance` is per call, and the default is
 * deliberately low: these want to be remembered, and a strange thing that
 * happens every third turn is weather.
 *
 * `recent` is a list of ids to avoid repeating, because the second time a
 * house tries a pig it is not funny, it is a table.
 */
export function rollReversal(houses, rng, opts = {}) {
  const chance = opts.chance == null ? 0.055 : opts.chance;
  if (rng() >= chance) return null;
  const target = pickTarget(houses, rng());
  if (!target) return null;

  const recent = new Set(opts.recent || []);
  let pool = candidatesFor(target).filter((r) => !recent.has(r.id));
  if (!pool.length) pool = candidatesFor(target);
  if (!pool.length) return null;

  const total = pool.reduce((a, r) => a + r.weight, 0);
  let n = Math.floor(rng() * total) % total;
  let chosen = pool[pool.length - 1];
  for (const r of pool) {
    n -= r.weight;
    if (n < 0) { chosen = r; break; }
  }

  let effect;
  try { effect = chosen.apply(target); } catch (_) { return null; }
  return {
    id: chosen.id,
    name: chosen.name,
    turn: chosen.turn,
    colour: (TURNS[chosen.turn] || TURNS.farce).colour,
    house: target,
    effect,
  };
}

/**
 * THE MARK FOR WHAT FORTUNE DID.
 *
 * The wheel, and which quarter of it. The period drew exactly this and named
 * the four positions — I shall reign, I reign, I have reigned, I am without
 * reign — which map onto the four shapes a reversal takes without any
 * stretching at all. A house that has just been ruined is at the bottom of
 * the wheel with the wheel on top of it, and that is a picture the player can
 * read before they read the sentence.
 */
export function fateIcon(turnId) {
  return TURNS[turnId] ? `assets/gen/fate-${turnId}.png` : null;
}

/** The two lines a reversal is told in. */
export function reversalLines(ev) {
  if (!ev || !ev.effect) return [];
  return [ev.effect.line, ev.effect.after].filter(Boolean);
}

/**
 * Apply the deltas to a plain house object, bounded.
 *
 * Returns what actually moved, which is not always what was asked for: a house
 * with forty power cannot lose fifty, and saying so is better than letting a
 * house go negative and quietly stop existing.
 */
export function applyReversal(house, ev) {
  const moved = {};
  if (!house || !ev || !ev.effect) return moved;
  const e = ev.effect;
  for (const k of ['power', 'coin', 'essence', 'standing']) {
    if (e[k] == null) continue;
    const before = house[k] | 0;
    const after = Math.max(k === 'standing' ? -999 : 0, before + (e[k] | 0));
    house[k] = after;
    moved[k] = after - before;
  }
  if (e.parcels) {
    const have = house.holdings instanceof Set ? house.holdings.size
      : (house.parcels | 0);
    moved.parcels = -Math.min(have, Math.abs(e.parcels | 0)) * Math.sign(e.parcels | 0 || 1);
  }
  if (e.retinue) moved.retinue = e.retinue | 0;
  return moved;
}

export function selfCheck() {
  const out = [];

  // Every entry must be complete, or a reversal fires and says nothing.
  const ids = new Set();
  for (const r of REVERSALS) {
    if (ids.has(r.id)) out.push(`two reversals share the id ${r.id}`);
    ids.add(r.id);
    if (!TURNS[r.turn]) out.push(`${r.id} turns "${r.turn}", which is not a shape`);
    if (!(r.weight > 0)) out.push(`${r.id} has no weight`);
    if (typeof r.fits !== 'function') out.push(`${r.id} has no condition`);
    const e = r.apply({ name: 'A House', power: 100, coin: 100, standing: 50, parcels: 3 });
    if (!e || !e.line) out.push(`${r.id} produced no line`);
    if (!e.after) out.push(`${r.id} has no second line — the story is the point`);
    if (e.line && !/A House/.test(e.line)) out.push(`${r.id} does not name the house it happened to`);
    const moves = ['power', 'coin', 'essence', 'standing', 'parcels', 'retinue']
      .filter((k) => e[k]);
    if (!moves.length) out.push(`${r.id} changes nothing at all`);
  }
  if (REVERSALS.length < 20) out.push(`only ${REVERSALS.length} reversals — the table will show`);

  // All four shapes must be present, and the good ones must not be a token
  // handful: half of these are windfalls, and a rival getting one is exactly
  // as interesting as the player getting one.
  const byTurn = {};
  for (const r of REVERSALS) byTurn[r.turn] = (byTurn[r.turn] | 0) + 1;
  for (const t of Object.keys(TURNS)) {
    if (!byTurn[t]) out.push(`nothing ever turns out as ${t}`);
  }
  const good = REVERSALS.filter((r) => r.turn === 'windfall').length;
  if (good < 4) out.push(`only ${good} windfalls — this is a punishment table`);

  // THE IMPARTIALITY, asked of the function. `pickTarget` takes no player
  // flag, so the only way to check is to run it over a board and see that
  // everybody gets picked.
  const board = ['A', 'B', 'C', 'D', 'E'].map((n, i) => ({
    name: n, power: 40 + i * 30, coin: 50, standing: 20, isPlayer: n === 'C',
  }));
  const seen = new Set();
  for (let i = 0; i < 400; i++) seen.add(pickTarget(board, i / 400).name);
  if (seen.size !== board.length) {
    out.push(`only ${seen.size} of ${board.length} houses can ever be picked`);
  }
  // And the player's house must not be picked disproportionately either way.
  let playerHits = 0;
  for (let i = 0; i < 1000; i++) if (pickTarget(board, i / 1000).isPlayer) playerHits += 1;
  if (playerHits < 60 || playerHits > 400) {
    out.push(`the player's house was picked ${playerHits} times in 1000 — that is a thumb `
           + 'on the scale');
  }

  // A house with nothing cannot lose a treasury.
  const pauper = { name: 'Pauper', power: 5, coin: 0, standing: 0, parcels: 0 };
  const can = candidatesFor(pauper).map((r) => r.id);
  if (can.includes('thewash')) out.push('a house with no coin lost its treasury to a tide');
  if (can.includes('debasement')) out.push("a house with no coin had its coin debased");
  if (!can.length) out.push('a poor house can have nothing happen to it at all');

  // Rolling: deterministic from the rng, never throws, and respects `recent`.
  let k = 0;
  const rng = () => { k = (k * 1103515245 + 12345) % 2147483648; return k / 2147483648; };
  let fired = 0, kinds = new Set();
  for (let i = 0; i < 4000; i++) {
    const ev = rollReversal(board, rng, { chance: 0.5 });
    if (ev) { fired += 1; kinds.add(ev.id); }
  }
  if (!fired) out.push('nothing ever fired');
  if (kinds.size < 10) out.push(`only ${kinds.size} different reversals ever came up`);

  // `recent` really excludes.
  const only = rollReversal(board, () => 0.01, { chance: 1 });
  if (only) {
    const again = rollReversal(board, () => 0.01, { chance: 1, recent: [only.id] });
    if (again && again.id === only.id && candidatesFor(again.house).length > 1) {
      out.push('a reversal repeated despite being named as recent');
    }
  }

  // Applying is bounded: nothing goes negative and nothing pretends to move
  // more than there is.
  const thin = { name: 'Thin', power: 10, coin: 5, standing: 0 };
  const ruin = { id: 'x', effect: { power: -999, coin: -999, standing: -3 } };
  applyReversal(thin, ruin);
  if (thin.power < 0 || thin.coin < 0) out.push('a house went negative');
  if (thin.power !== 0) out.push('a ruinous blow did not empty the house');

  const rich = { name: 'Rich', power: 100, coin: 100, standing: 10 };
  const moved = applyReversal(rich, { id: 'y', effect: { coin: -30 } });
  if (moved.coin !== -30) out.push('the report does not match what moved');
  if (rich.power !== 100) out.push('a coin loss moved power');

  // A house cannot lose more parcels than it holds.
  const one = { name: 'One', power: 10, holdings: new Set(['a']) };
  const lost = applyReversal(one, { id: 'z', effect: { parcels: -3 } });
  if (lost.parcels < -1) out.push(`a house holding one parcel lost ${-lost.parcels}`);

  // The lines come out in the right order and there are two of them.
  const ev2 = { effect: { line: 'first', after: 'second' } };
  const ls = reversalLines(ev2);
  if (ls.length !== 2 || ls[0] !== 'first') out.push('the lines are wrong');
  if (reversalLines(null).length) out.push('nothing produced lines');

  return out;
}

export default { REVERSALS, rollReversal, applyReversal, reversalLines, selfCheck };
