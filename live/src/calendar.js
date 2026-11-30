// ============================================================================
// THE COUNT OF THE NINE (v11.40, Claude) — the calendar — days, months, years, Ages, and
// the story the calendar is counted from.
//
// Douglas, 2026-10-20: "90 days in a season so it's relatively forgiving ...
// with 90 days accrued then its correct that a season Advances but that it
// doesnt advance yet when you have a Roguelike plane prematurely, but that the
// Days are STORED and that we have a date in the HUD with appropriate
// fictional month-names and year-names and we need to wire that up to the
// plot, build me an in-universe creation myth ... giving the ages of the
// world", and "tie into it how the life forces of the universe link Horse and
// Rider and why the Cavaliers are kind of like the Jedi".
//
// The myth is built from what the game already says (screens.js story pages,
// the mount register's lore): the Nail and its Nine at the head, the First
// Rider and the Points of the Kit, essence as the lifeblood a charge is made
// of, the Unmaking in the west, the Seal, the two moons, the Ninth Rider.
//
// Pure: the game owns the day count and calls this for every word of a date.
// ============================================================================

export const MONTH_DAYS = 30;
export const SEASON_DAYS = 90;
export const YEAR_DAYS = 360;

/** Twelve months, three to a season, in the order of campaign.js SEASON_NAMES (thaw, grass, harvest, frost). */
export const MONTHS = [
  'Mudwane', 'Firstfurrow', 'Greenbridle',     // thaw
  'Longrein', 'Haycut', 'Highsun',             // grass
  'Sheafmonth', 'Tithemonth', 'Emberfall',     // harvest
  'Rimehollow', 'Deepstall', 'Lastlantern',    // frost
];
export const SEASONS = ['thaw', 'grass', 'harvest', 'frost'];

/** Years are named in a nine-year round, one emblem of the tack for each of the Nine. */
export const YEAR_NAMES = ['Bridle', 'Spur', 'Lance', 'Saddle', 'Shoe', 'Banner', 'Lantern', 'Seal', 'Stanchion'];

/** The historical Ages are the Great Game's eras (peerage.js AGE_CEILING says what each allows). */
export const AGES = [
  { era: 0, name: 'the Age of Lone Saddles', gist: 'riders and no halls; barons at most; the world has no history yet' },
  { era: 1, name: 'the Age of Writs',        gist: 'somebody has held two things long enough to write it down' },
  { era: 2, name: 'the Age of Halls',        gist: 'a whole plane answers to one hall' },
  { era: 3, name: 'the Age of Marches',      gist: 'the borders are worth warding' },
  { era: 4, name: 'the Age of Rims',         gist: 'everything short of a duchy is held by somebody' },
  { era: 5, name: 'the Age of the Open Seat', gist: 'the ladder is open to the top, and the throne waits' },
];

/** The four Ages before anybody counted, in the order the story tells them. */
export const MYTHIC_AGES = [
  'the Age of the Field', 'the Age of the First Riding', 'the Age of the Nail', 'the Age of the Seal',
];

export function ageOf(era) {
  return AGES[Math.max(0, Math.min(AGES.length - 1, era | 0))];
}

export function ordinal(n) {
  const v = n | 0, t = v % 100;
  return `${v}${(t >= 11 && t <= 13) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[v % 10] || 'th'}`;
}

/** Which season (counting from the journey's first) a day falls in. */
export function seasonIndex(day) {
  return Math.floor(Math.max(0, day | 0) / SEASON_DAYS);
}

/**
 * The date of `day` (days since the journey began). `epochYear` is the Count's
 * year the journey began in (seeded per run); `ageStartDay` is the day the
 * current Age began (the journey's first day if it began in it).
 */
export function dateOf(day, epochYear = 0, era = 0, ageStartDay = 0) {
  const d = Math.max(0, day | 0);
  const yearIx = Math.floor(d / YEAR_DAYS);
  const inYear = d % YEAR_DAYS;
  const month = Math.floor(inYear / MONTH_DAYS);
  const year = (epochYear | 0) + yearIx;
  const age = ageOf(era);
  return {
    day: d, dom: (inYear % MONTH_DAYS) + 1, month, monthName: MONTHS[month],
    season: Math.floor(month / 3), seasonName: SEASONS[Math.floor(month / 3)],
    year, yearName: YEAR_NAMES[((year % 9) + 9) % 9],
    age: age.name, yearOfAge: 1 + Math.floor(Math.max(0, d - (ageStartDay | 0)) / YEAR_DAYS),
  };
}

/** "12 Haycut · Year of the Lantern · 3rd year of the Age of Halls" */
export function dateLine(dt) {
  return `${dt.dom} ${dt.monthName} · Year of the ${dt.yearName} · ${ordinal(dt.yearOfAge)} year of ${dt.age}`;
}
/** "12 Haycut, Lantern" — for a narrow bar. */
export function shortDate(dt) {
  return `${dt.dom} ${dt.monthName}, ${dt.yearName}`;
}

/** The Count's year a journey begins in: the Register has been open some centuries. */
export function epochFor(runSeed) {
  return 412 + (((runSeed | 0) >>> 0) % 300);
}

// ---------------------------------------------------------------------------
// THE STORY THE CALENDAR IS COUNTED FROM — splash pages, in the deck's voice.
// ---------------------------------------------------------------------------
export const MYTH = {
  myth1: {
    heading: 'BEFORE THE NINE: THE FIELD AND THE FIRST RIDING',
    accent: '#d9c9a3',
    body: [
      'Before there were nine planes there was a field, and a mare was in it.',
      'Nothing else moved. Where she ran there was distance; where she stood,',
      'there was not. That was THE AGE OF THE FIELD, and it had no length,',
      'because nothing had yet been carried from one end of it to the other.',
      '',
      'Then somebody got on. Nobody agrees who; the Guild’s oldest page calls',
      'them only the First Rider, and the beast The Thing That Was Ridden First.',
      'When the two moved as one, the field TORE along their road. That tear',
      'was the first plane, and the life of the field poured into it.',
      '',
      'That life is ESSENCE. It is what a charge is made of. It still runs in',
      'the tear, and it runs only where something is being ridden.',
      'That was THE AGE OF THE FIRST RIDING.',
    ],
  },
  myth2: { // V1181_FARTHER_SAY
    heading: 'THE NAIL, THE SEAL, AND THE TWO MOONS',
    accent: '#c9a86a',
    body: [
      'The tear would not stop. Everything ridden came apart behind its rider.',
      'So the First Rider fastened the Eighteen Points of the Kit and the Nine',
      'of the Saddle, and struck THE NAIL down through the world to hold it.',
      'Twenty-seven planes along it: the Nine at the head, which are HOME, and',
      'the Outer Eighteen down its length. Beyond the point, twenty-seven',
      'farther planes, under laws the nail never named. Fifty-four in all.',
      'Nine stanchions brace the head. A mare stood under the head for nine',
      'centuries, taking the weight.',
      'That was THE AGE OF THE NAIL.',
      '',
      'At the point of the Nail something was already waiting. A SEAL was set',
      'over it, and a horse was left beside the Seal, saddled, for the Ninth',
      'Rider, who has not come. That was THE AGE OF THE SEAL.',
      '',
      'Two riders never dismounted. They are the moons: AUREL, the elder, who',
      'keeps one horse and lends it, and VESH, the swift, who keeps one and',
      'does not. Their gaits are the gates. Read the sky before you ride it.',
    ],
  },
  myth3: {
    heading: 'WHY THE HORSE, WHY THE RIDER, WHY THE CAVALIERS',
    accent: '#e8c268',
    body: [
      'A rider alone is a person. A horse alone is an animal. Together, at',
      'speed, on one heading, they are A ROAD, and the field’s life runs',
      'down it. That current is what you feel as momentum. A spell is the',
      'current let go at once, which is why a cast leaves you stationary: the',
      'road has closed, and until you ride again you are only a person on an',
      'animal, standing where anybody can reach you.',
      '',
      'Not everybody can be a road. The ones the current will run through are',
      'the CAVALIERS, and the halls, the levy and the unlettered all know it:',
      'a cavalier is not a soldier with a better horse. Every mount is a',
      'different throat for the same river, ember or rime or umbra or aether.',
      '',
      'Cavaliers keep THE CODE because a road turned on the people it carries',
      'tears the field again. Look west on the March: THE UNMAKING is the',
      'field coming apart where nobody rides any more.',
    ],
  },
  myth4: {
    heading: 'THE COUNT, AND THE AGES SINCE',
    accent: '#8fd6c8',
    body: [
      'The Ostlers’ Guild opened the REGISTER, and from that day the years',
      'were counted: THE COUNT. Three hundred and sixty days to a year,',
      'ninety to a season, thirty to a month, three months to a season:',
      '',
      '  THAW      Mudwane · Firstfurrow · Greenbridle',
      '  GRASS     Longrein · Haycut · Highsun',
      '  HARVEST   Sheafmonth · Tithemonth · Emberfall',
      '  FROST     Rimehollow · Deepstall · Lastlantern',
      '',
      'Years are named in a round of nine, one emblem of the tack for each of',
      'the Nine: Bridle, Spur, Lance, Saddle, Shoe, Banner, Lantern, Seal and',
      'Stanchion. The Ages since are the Ages of the board: of Lone Saddles,',
      'of Writs, of Halls, of Marches, of Rims, and of the Open Seat.',
      '',
      'Wages fall due when a season turns, wherever you are standing.',
    ],
  },
};

export function selfCheck() {
  const bad = [];
  if (MONTHS.length !== 12 || new Set(MONTHS).size !== 12) bad.push('twelve distinct months');
  if (YEAR_NAMES.length !== 9 || AGES.length !== 6) bad.push('nine year-names, six Ages');
  if (seasonIndex(89) !== 0 || seasonIndex(90) !== 1 || seasonIndex(359) !== 3 || seasonIndex(360) !== 4) bad.push('season boundaries');
  const d0 = dateOf(0, 412, 2, 0);
  if (d0.dom !== 1 || d0.monthName !== 'Mudwane' || d0.yearName !== YEAR_NAMES[412 % 9] || d0.yearOfAge !== 1) bad.push(`day 0: ${JSON.stringify(d0)}`);
  const d = dateOf(360 * 2 + 4 * 30 + 11, 412, 2, 0);
  if (d.monthName !== 'Haycut' || d.dom !== 12 || d.year !== 414 || d.yearOfAge !== 3 || d.seasonName !== 'grass') bad.push(`a later date: ${JSON.stringify(d)}`);
  if (!/^12 Haycut · Year of the \w+ · 3rd year of the Age of Halls$/.test(dateLine(d))) bad.push(`dateLine: ${dateLine(d)}`);
  if (dateOf(400, 0, 3, 380).yearOfAge !== 1) bad.push('the year of an Age counts from its start');
  for (const [k, p] of Object.entries(MYTH)) if (!p.heading || !Array.isArray(p.body) || p.body.length < 8) bad.push(`myth page ${k}`);
  return bad;
}
