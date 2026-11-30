// ============================================================================
// THE NAMING — how a mount acquires a name, and who gets to say it.
//
// v4.30, and it closes roadmap item 5, which has been open since v2.20:
// *"Mount naming in-game — `webpy/names.py` is built and tested; nothing in
// the client calls it yet."*
//
// That is the same disease this week has been full of. The RULE has existed in
// `cpp/stable.cpp` since v2.20 — eight routes, an esteem for each and a
// `static_assert` that a herald's entry cannot be overwritten. The NAMES and
// the eight stories have existed in `webpy/names.py` for as long. Both tested.
// Neither ever reached a player, so every mount in this game has been called
// "Steppe Courser" — a product name, not a name — for its entire history.
//
// ── THE RULE, WHICH IS THE WHOLE DESIGN ───────────────────────────────────
//
//     A NAME YOU GAVE YOURSELF IS WORTH THE LEAST, AND CAN ALWAYS BE
//     REPLACED. A NAME THE WORLD GAVE YOU IS WORTH MORE, AND CANNOT.
//
// You may call her whatever you like, as often as you like, and it counts for
// little outside your own head. The moment a hall bestows a name at table, or
// a herald enters one on the roll after a deed, or a rider you unhorsed calls
// her something unkind that sticks — **you have lost the ability to change
// it**, and she is worth more for that. Losing control of a name is the reward.
//
// ── WHY A THIRD IMPLEMENTATION ────────────────────────────────────────────
// `stable.cpp` proves the rule at compile time and cannot allocate a string.
// `names.py` mills the names and tells the stories and may never load. This is
// the one that answers at runtime, and it holds the SAME table — asserted
// against both in `tools/naming_parity.mjs`, because a route that is
// overwritable in one place and not in another is a name a player can steal
// back from a herald.
// ============================================================================

/** The routes, in `cpp/stable.cpp`'s order. The order is load-bearing. */
export const ROUTE = {
  unnamed: 0,
  rider: 1,        // you named her. Free, and worth the least.
  stablehands: 2,  // the folk who look after her did; you found out late
  rival: 3,        // named unkindly, after she threw you
  hall: 4,         // bestowed at table, with witnesses
  herald: 5,       // entered on the roll after a deed
  heirloom: 6,     // came down from the last of her line
  refused: 7,      // she will not answer to anything
  // v4.77 — APPENDED, never inserted. A route index is written into save data
  // as `mount.given.route`, so renumbering the middle of this table would
  // silently rename every mount in every saved journey.
  byname: 8,       // she arrived already answering to something
  retainer: 9,     // one of your own people named her, and it took
  lord: 10,        // a lord or better bestowed it, which is a different act
};

export const ROUTE_NAMES = ['unnamed', 'rider', 'stablehands', 'rival',
                            'hall', 'herald', 'heirloom', 'refused',
                            'byname', 'retainer', 'lord'];

/**
 * Esteem, overwritability, and the line the kit page shows.
 *
 * Byte-for-byte the `NAME_ROUTES` table in `cpp/stable.cpp` and `ROUTE_RULES`
 * in `webpy/names.py`. The prose is the C++'s, because it was written first
 * and it is better than a paraphrase.
 */
export const ROUTE_RULES = [
  { esteem: 0,  overwritable: true,
    line: 'she has no name yet, and does not seem to mind' },
  { esteem: 2,  overwritable: true,
    line: 'you named her yourself, which counts for little outside your own head' },
  { esteem: 5,  overwritable: true,
    line: 'the stable hands have been calling her something; you were the last to know' },
  { esteem: 7,  overwritable: false,
    line: 'a rider you unhorsed named her, and not kindly. It has stuck' },
  { esteem: 11, overwritable: false,
    line: 'a hall bestowed the name at table, with witnesses' },
  { esteem: 15, overwritable: false,
    line: 'a herald entered the name on the roll after the deed' },
  { esteem: 13, overwritable: false,
    line: 'the name came down from the last of her line, with everything that implies' },
  { esteem: 9,  overwritable: false,
    line: 'she will not answer to anything. Riders have started calling you the one with the nameless mare' },
  { esteem: 6,  overwritable: true,
    line: 'she came to you already answering to it. Somebody else chose it, and you will never know who' },
  { esteem: 8,  overwritable: false,
    line: 'one of your own people named her on the road, and it took before you had a say' },
  { esteem: 13, overwritable: false,
    line: 'a lord bestowed the name, which is a favour and a debt in the same breath' },
];

export function esteemOf(route) {
  const r = ROUTE_RULES[route | 0];
  return r ? r.esteem : 0;
}

export function overwritable(route) {
  const r = ROUTE_RULES[route | 0];
  return r ? r.overwritable : true;
}

/**
 * THE RULE, STATED ONCE.
 *
 * A name may be replaced only if the OLD route permits it AND the new route is
 * at least as weighty. Without the second half a herald's entry could be undone
 * by a rider muttering something different, which would make the whole
 * hierarchy decorative.
 */
export function mayReplace(oldRoute, newRoute) {
  if (!overwritable(oldRoute)) return false;
  return esteemOf(newRoute) >= esteemOf(oldRoute);
}

// ---------------------------------------------------------------------------
// THE MILL — the same tables `webpy/names.py` carries
// ---------------------------------------------------------------------------

const ONSETS = ['br', 'c', 'd', 'f', 'g', 'h', 'k', 'l', 'm', 'n', 'r', 's',
                'sh', 'st', 't', 'th', 'v', 'w', 'gr', 'kr', 'sl', 'tr',
                'bl', 'ch', 'cl', 'cr', 'dr', 'dw', 'fl', 'fr', 'gl', 'gw',
                'pl', 'pr', 'qu', 'sc', 'sn', 'sp', 'sw', 'tw', 'wh', 'wr',
                'kn', 'ph', 'rh', 'sk', 'sm', 'sq', 'b', 'j', 'p', 'y', 'z',
                'bj', 'fj', 'hv', 'kv', 'lj', 'mj', 'nj', 'pj', 'rj', 'sj',
                'tj', 'vj', 'wj', 'zj', 'thr', 'spr', 'str', 'scr', 'spl',
                'shr', 'skl', 'skr', 'smr', 'snr', 'stl', 'stm', 'stn'];
const NUCLEI = ['a', 'e', 'i', 'o', 'u', 'ae', 'ea', 'ei', 'ow', 'au',
                'ai', 'ay', 'ey', 'ie', 'oa', 'oe', 'oi', 'ou', 'oy', 'ue',
                'ui', 'ya', 'ye', 'yo', 'yu', 'wa', 'we', 'wo', 'aw', 'ew',
                'ar', 'er', 'ir', 'or', 'ur', 'an', 'en', 'in', 'on', 'un',
                'am', 'em', 'im', 'om', 'um', 'al', 'el', 'il', 'ol', 'ul'];
// (the 'thw' onset was dropped on sight — "Thwistle" is not a horse's name)
const CODAS = ['', '', 'l', 'n', 'r', 'sk', 'st', 'th', 'll', 'rn', 'ch',
               'ft', 'nd', 'b', 'd', 'g', 'k', 'm', 'p', 't', 'z', 'x', 'v',
               'sh', 'ng', 'nk', 'nt', 'ns', 'mp', 'mb', 'ld', 'lf', 'lk',
               'lm', 'lp', 'lt', 'rd', 'rf', 'rk', 'rl', 'rm', 'rp', 'rt',
               'nch', 'rch', 'nce', 'nse', 'tch', 'dge', 'ght', 'ff', 'ss',
               'zz', 'tt', 'dd', 'nn', 'mm', 'rr', 'pp', 'ck', 'dg', 'ls',
               'rs', 'ns', 'ms', 'lp', 'rp', 'np', 'lb', 'rb', 'nb', 'mb',
               'lg', 'rg', 'nk'];

// The mill's banks are meant to GROW — this is the ×10 expansion (v6.40).
// 22×10×13 → 84×50×68 syllables. What is guarded is pronounceability, not
// size: every onset, nucleus and coda above is a real English or attested
// fantasy inventory, so a longer bank cannot mean an unnameable name.

const EPITHETS = [
  'the Unbidden', 'of the Long Ford', 'Twice-Shod', 'the Patient',
  'Who Will Not Stand', 'of the Cold Yard', 'the Nine-Gaited',
  'Who Carried the Writ', 'the Unbought', 'of the Broken Stirrup',
  'the Unshod', 'of the Cinder Road', 'Who Outrode the Storm', 'the Farrier\'s Favourite',
  'of the Salt Stair', 'the Twice-Sold', 'of the Thin Places', 'Who Won the Assize',
  'the Unbroken', 'of the Kiln', 'Who Answered the Hail', 'the Ninth-Ridden',
  'of the Ash Gate', 'the Loud', 'Who Never Bucked', 'of the Long Tally',
  'the Cold-Legged', 'of the Green Assize', 'Who Came Home', 'the Stanchion-Breaker',
  'of the Low Ford', 'the Barefoot', 'Who Took the Stairs', 'of the Rime Court',
  'the Marsh-Lunged', 'of the Ember Chair', 'Who Ran the Grange', 'the Unmaking\'s Guest',
  'of the Umbral Bench', 'the Double-Damned', 'Who Kept the Ledger', 'of the Aether Hall',
  'the Gilded', 'of the Iron Warrant', 'Who Ate the Dust', 'the Last of the Line',
  'of the Grey Market', 'the Unridden', 'Who Told the Tale', 'of the Nine Wells',
  'the Weather-Bound', 'of the Long Road', 'Who Slept Standing', 'the Half-Trained',
  'of the Deep Stair', 'the Well-Shod', 'Who Counted the Miles', 'of the Cold Keep',
  'the Battle-Shy', 'of the Outer Gate', 'Who Carried the Banner', 'the Off-Turn',
  'of the Stone Yard', 'the Fence-Sitter', 'Who Bought the Farm', 'of the Tall Steeple',
  'the Water-Tested', 'of the Crooked Lane', 'Who Refused the Ride', 'the Sun-Turned',
  'of the Hollow Hill', 'the Milk-Toothed', 'Who Outran the Reckoning', 'of the Far March',
  'the Frost-Bitten', 'of the Wide Water', 'Who Kept the Faith', 'the Half-Shod',
  'of the Narrow Pass', 'the Gate-Kisser', 'Who Swallowed the Bit', 'of the Upper Stair',
  'the Bitter', 'of the Red Nail', 'Who Crossed the Wold', 'the Salt-Cured',
  'of the Deep Fen', 'the High-Stepper', 'Who Remembered the Way', 'of the Quiet Yard',
  'the Long-Winded', 'of the Bell Tower', 'Who Paid the Toll', 'the Unanswered',
  'of the Grey Wold', 'the Wide-Loaded', 'Who Wore the Halter', 'of the Last House',
  'the Fallen-Faced', 'of the Second Gate', 'Who Ran the Course', 'the Still-Standing',
  'of the Burned Barn', 'the Half-Answered', 'Who Licked the Frost', 'of the Winter Road',
  'the Stubborn', 'of the Blue Nail', 'Who Made the Mile', 'the Unnamed-No-Longer',
];

const INSULTS = [
  'Kicker', 'the Ditch-Finder', 'Threefall', 'Bolter', 'the Unseated-Maker',
  'Nag-of-the-Ford', 'Stumble', 'the Late', 'Rein-Breaker',
  'The Leaning Tower', 'No-Foot', 'the Pack-Horse', 'Wrong Way', 'the Wall-Kisser',
  'Spare Parts', 'the Over-Shod', 'Lard-Barrel', 'the Quick-Giver', 'Puddle-Jumper',
  'the Stair-Dodger', 'Half-Horn', 'the Double-Bolter', 'Snail-Bait', 'the Turncoat',
  'Sack-Of-Nails', 'the Side-Stepper', 'Backward', 'the Trip-Wire', 'Gate-Feeder',
  'the Ditch-Sleeper', 'Hobble-Horse', 'the Quarter-Pint', 'Loose-Tongue', 'the White-Faced',
  'Bramble-Bottom', 'the Night-Flier', 'Crow-Bait', 'the Hoof-Pad', 'Milk-Face',
  'the Long-Eared', 'Hollow-Back', 'the Straggler', 'Cobweb-Breath', 'the Slow-Gate',
  'Bread-and-Butter', 'the Loose-Girthed', 'Fence-Jumper', 'the Broom-Horse', 'Tallow-Belly',
  'the Cold-Started', 'Mule-Brain', 'the Church-Steeple', 'Whistle-Britches', 'the Damp-Saddle',
  'Half-a-Hand', 'the Oat-Thief', 'Copper-Nose', 'the Long-Suffering', 'Straw-Haunches',
  'the Unshoed', 'Cinder-Tail', 'the Double-Loaded', 'Paper-Legs', 'the Sour-Mouthed',
  'Hobnail-Soup', 'the Pasture-Wide', 'Beanpole', 'the Draft-End', 'Whinny-Waste',
  'the Clog-Heeled', 'Stile-Topper', 'the Grange-Goblin', 'Wattle-Breath', 'the Plough-Lame',
  'Moss-Back', 'the Wagon-Rear', 'Sparrow-Heart', 'the Cold-Trot', 'Gorse-Belly',
  'the Rail-Sitter', 'Nickel-Nose', 'the Halt', 'Stubble-Face', 'the Turn-Round',
  'Cobblestone-Foot', 'the Half-Harnessed', 'Drizzle-Dog', 'the Short-Stirruped', 'Bed-Straw',
  'the Wind-Broken', 'Gallow-Wing', 'the Smoke-Filled', 'Nettle-Quarter', 'the Measured',
  'Sixpence-Short', 'the Well-Broken', 'Thistle-Tongue', 'the Stable-Made', 'Birch-Rod',
  'the Afterthought', 'Lame-Bridge', 'the Two-Pace', 'Gutter-Gallop', 'the Last-Picked',
];

const STABLE_NAMES = [
  'Biscuit', 'Old Girl', 'Tuppence', 'Kettle', 'Nettle', 'Sixpence',
  'Marchpane', 'Bramble', 'Pudding', 'Thistle',
  'Patch', 'Mouse', 'Bramble', 'Sunday', 'Sorrel', 'Magpie', 'Sparrow',
  'Clover', 'Thimble', 'Pippin', 'Midge', 'Button', 'Slate', 'Hemlock',
  'Dandelion', 'Cobweb', 'Tansy', 'Marrow', 'Ragwort', 'Fennel',
  'Bramble', 'Hob', 'Gorse', 'Larkspur', 'Crumble', 'Tallow', 'Sedge',
  'Vetch', 'Whinny', 'Dock', 'Rampion', 'Daisy', 'Borage', 'Comfrey',
  'Yarrow', 'Mallow', 'Woad', 'Nettle', 'Toadflax', 'Campion', 'Knotgrass',
  'Pennyroyal', 'Sowbread', 'Harebell', 'Cowslip', 'Woodruff', 'Squinancy',
  'Bridewort', 'Meadowsweet', 'Celandine', 'Sorrel', 'Goosegrass', 'Cleavers',
  'Groundsel', 'Chickweed', 'Bindweed', 'Dock', 'Burdock', 'Teasel', 'Darnel',
  'Rye-grass', 'Fescue', 'Brome', 'Cocksfoot', 'Meadow-grass', 'Tufted',
  'Creeping', 'Perennial', 'Annual', 'Hard', 'Soft', 'Velvet', 'Sheep\'s',
  'Tall', 'Short', 'Smooth', 'Rough', 'Narrow', 'Broad', 'Blue', 'Red',
  'Yellow', 'White', 'Green', 'Grey', 'Black', 'Brown', 'Pale', 'Bright',
  'Dull', 'Sharp', 'Blunt', 'Twisted', 'Straight', 'Crooked', 'Straggly',
  'Bushy', 'Wiry', 'Spindly', 'Stout', 'Lean', 'Plump', 'Lanky', 'Sturdy',
  'Wee', 'Great', 'Little', 'Mickle', 'Much', 'Mair', 'Less', 'Mest', 'Auld',
];

const HEIRLOOM_NAMES = [
  'Aldwin', 'Corrach', 'Dunnimar', 'Eskeld', 'Fenwarden', 'Grimhold',
  'Harrowfell', 'Kelmoor',
  'Ironbane', 'Wintermere', 'Ashgrave', 'Stormhold', 'Emberfell', 'Nightmere',
  'Copperwall', 'Greywatch', 'Hollowkeep', 'Ravenscar', 'Dunmoor', 'Frostgate',
  'Blackwater', 'Wolfdale', 'Cinderhelm', 'Thorncliff', 'Rimegard', 'Shadowfen',
  'Briarbank', 'Oldscar', 'Mistfall', 'Hearthstone', 'Longmere', 'Whisperwood',
  'Goldenthrall', 'Silverfield', 'Ironmarch', 'Steelwater', 'Bronzehill', 'Copperglen',
  'Tinhearth', 'Leadbrook', 'Nickelcrest', 'Zinccross', 'Brasshollow', 'Pewtergate',
  'Saltmarsh', 'Reedmoor', 'Fenlight', 'Mirewall', 'Quagmire', 'Bogholm', 'Fennmere',
  'Sedgewick', 'Rushfield', 'Willowbend', 'Alderwood', 'Birchgate', 'Hazeldale',
  'Rowanstead', 'Ashcombe', 'Elmhollow', 'Oakhaven', 'Pineborough', 'Yewgrave',
  'Larchford', 'Fircastle', 'Sprucefield', 'Cedarbank', 'Juniperwold', 'Laurelton',
  'Myrtleford', 'Hollymead', 'Ivycross', 'Vineyard', 'Thornbush', 'Gorsefield',
  'Heathmere', 'Moorland', 'Fellgate', 'Dalesford', 'Hollowmoor', 'Greycliffe',
  'Whitehaven', 'Blackmoor', 'Redstone', 'Greenfield', 'Bluewater', 'Yellowhill',
  'Stonemere', 'Claybrook', 'Flintford', 'Chalkhill', 'Graniteway', 'Basaltgate',
  'Pumicestone', 'Obsidianfell', 'Marblehall', 'Slateborough', 'Shalegate', 'Gneissford',
];

// v4.77 — the three appended routes need pools of their own, or `bestow`
// falls to its default and hands back an UNNAMED name under a named route.
// That is exactly what happened: `elevation.js`'s self-check reported "a
// retainer-given name was filed under the wrong route" on its first run,
// because adding a route to the ROUTE table, the rules table, the C++ twin
// and the Python twin still leaves the one switch that actually MAKES the
// name. A table extended in four places and forgotten in the fifth.

// What a soldier calls a horse: plain, physical, and slightly rude.
const RETAINER_NAMES = [
  'Marrow', 'Hob', 'Dun', 'Cinder', 'Sixteen', 'Ratcatcher',
  'Bootstrap', 'Gravy', 'The Sergeant', 'Bad Penny',
  'Brick', 'Mule', 'Spar', 'Tallow', 'Weasel', 'Pike', 'Flint', 'Grey',
  'Mud', 'Rusty', 'Plank', 'Gut', 'Nail', 'Bolt', 'Twitch', 'Lop',
  'Droop', 'Stub', 'Soot', 'Ember', 'Brine', 'Slag', 'Ash', 'Frosty',
  'Drizzle', 'Gale', 'Hobnail', 'Cob', 'Snag', 'Peg', 'Tack', 'Girth',
  'Cinch', 'Stirrup', 'Manger', 'Haywisp', 'Oat', 'Bran', 'Chaff', 'Straw',
  'Fodder', 'Draft', 'Yoke', 'Halter', 'Bit', 'Curb', 'Snaffle', 'Martingale',
  'Breeching', 'Crupper', 'Surcingle', 'Gag', 'Boss', 'Spur', 'Rowel', 'Cantle',
  'Pommel', 'Seat', 'Panel', 'Sweat', 'Lather', 'Froth', 'Slobber', 'Whisker',
  'Wither', 'Croup', 'Hock', 'Fetlock', 'Pastern', 'Coronet', 'Muzzle', 'Poll',
  'Forelock', 'Mane', 'Tail', 'Coat', 'Hide', 'Hoof', 'Shoe', 'Clinch',
  'Stamp', 'Paw', 'Claw', 'Talon', 'Fang', 'Tusk', 'Horn', 'Antler', 'Hoofbeat',
  'Trotter', 'Gambol', 'Caper', 'Buck', 'Balk', 'Shy', 'Spook', 'Jib', 'Balky',
];

// What she was already answering to when she came to you. Somebody else's
// taste, which is the whole flavour of the route.
const BYNAMES = [
  'Aurelie', 'Corvine', 'Mistral', 'Saffron', 'Perdita', 'Halcyon',
  'Verity', 'Solenne',
  'Amara', 'Bianca', 'Celestine', 'Delphine', 'Eglantine', 'Fleur', 'Giselle',
  'Héloise', 'Isabeau', 'Jolanthe', 'Katerine', 'Lisette', 'Margaux', 'Ninette',
  'Odette', 'Pascaline', 'Quenelle', 'Rosamonde', 'Severine', 'Thérèse',
  'Ursuline', 'Vivienne', 'Winnifred', 'Xanthe', 'Ysabel', 'Zephyrine',
  'Araminta', 'Beatrice', 'Cassandra', 'Desdemona', 'Evangeline', 'Fenella',
  'Guinevere', 'Hermione', 'Iseult', 'Jocasta', 'Katherine', 'Lavinia', 'Morgana',
  'Nerissa', 'Ophelia', 'Penelope', 'Quirina', 'Rosalind', 'Seraphina', 'Titania',
  'Urania', 'Valentine', 'Wilhelmina', 'Zenobia', 'Ariadne', 'Bathsheba', 'Cordelia',
  'Drusilla', 'Eudoxia', 'Fiammetta', 'Gwendolen', 'Hortense', 'Iphigenia', 'Juliana',
  'Keziah', 'Lucasta', 'Minerva', 'Nausicaa', 'Olympia', 'Philomena', 'Roxana',
  'Sibylla', 'Theodora', 'Undine', 'Vashti', 'Winifrede', 'Xenia', 'Yolanda', 'Zillah',
  'Adelheid', 'Berengaria', 'Calanthe', 'Damaris', 'Eluned', 'Frideswide', 'Godiva',
  'Hildegard', 'Isolde', 'Juniper', 'Kriemhild', 'Leonore', 'Mechtilde', 'Nerthus',
  'Ottilie', 'Priscilla', 'Quintessa', 'Ragnhild', 'Sigrun', 'Tamsin', 'Ulrica',
];

// What a lord bestows. Latinate, a little grand, and impossible to shorten.
const LORDLY = [
  'Fortitude', 'Providence', 'Ascendant', 'Concordat', 'Regnant',
  'Auspice', 'Imperium', 'Sanction',
  'Magnificat', 'Triumph', 'Dominion', 'Sovereign', 'Covenant', 'Ordinance',
  'Testament', 'Vindication', 'Approbation', 'Conquest', 'Emancipation', 'Fidelity',
  'Gloriana', 'Hierarchy', 'Indemnity', 'Jurisdiction', 'Kensington', 'Loyalty',
  'Mandate', 'Nobility', 'Oriflamme', 'Prerogative', 'Quittance', 'Reverence',
  'Statute', 'Tranquillity', 'Ultimatum', 'Vigilance', 'Warranty', 'Xenodochy',
  'Yearning', 'Zealotry', 'Abolition', 'Benediction', 'Capitulation', 'Declaration',
  'Edict', 'Franchise', 'Grant', 'Habeas', 'Immunity', 'Judgement', 'Kingdom',
  'Liberty', 'Majesty', 'Necessity', 'Obligation', 'Patent', 'Question', 'Right',
  'Sentence', 'Title', 'Unity', 'Voice', 'Warrant', 'Yield', 'Absolution', 'Bond',
  'Charter', 'Decree', 'Exemption', 'Favour', 'Gage', 'Homage', 'Indulgence', 'Justice',
  'Keep', 'Largesse', 'Mercy', 'Nod', 'Ordainment', 'Passage', 'Quorum', 'Remission',
  'Suffrage', 'Tenure', 'Usufruct', 'Vouch', 'Writ', 'Award', 'Brevet', 'Cession',
  'Dotation', 'Endowment', 'Fief', 'Granting', 'Heirship', 'Inheritance', 'Jurat',
];

/** The same integer hash every kernel in this project uses. */
export function mix(seed, a, b) {
  let x = (seed >>> 0) ^ (Math.imul(a | 0, 374761393) >>> 0)
                      ^ (Math.imul(b | 0, 668265263) >>> 0);
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 3266489917) >>> 0;
  x ^= x >>> 13;
  return x >>> 0;
}

function pick(list, seed, a, b) {
  return list[mix(seed, a, b) % list.length];
}

/** One syllable. Onset, nucleus, coda — the shape of a horse's name. */
export function syllable(seed, i) {
  const h = mix(seed, i, 7);
  return ONSETS[h % ONSETS.length]
       + NUCLEI[(h >>> 8) % NUCLEI.length]
       + CODAS[(h >>> 16) % CODAS.length];
}

/** A stem of one or two syllables. Two is rarer and reads as grander. */
export function stem(seed) {
  const one = syllable(seed, 0);
  const cap = one.charAt(0).toUpperCase() + one.slice(1);
  if (mix(seed, 1, 3) % 100 < 28) {
    const two = syllable(seed, 1);
    return cap + two;
  }
  return cap;
}

/** A compound, for a herald's roll: two stems run together. */
export function compound(seed) {
  const a = syllable(seed, 2), b = syllable(seed, 3);
  const s = a + b;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const ORDINALS = ['Zeroth', 'First', 'Second', 'Third', 'Fourth', 'Fifth',
                  'Sixth', 'Seventh', 'Eighth', 'Ninth'];

/**
 * PRODUCE A NAME BY A GIVEN ROUTE, with the witness that goes with it.
 *
 * Returns `{ text, route, turn, witness }`. The witness is the half that makes
 * a name a story: "a hall at table" and "a rider you unhorsed" are the same
 * number of characters and completely different facts.
 */
export function bestow(route, seed, turn, witness) {
  const t = turn | 0;
  switch (route | 0) {
    case ROUTE.unnamed:
      return { text: '', route: ROUTE.unnamed, turn: t, witness: '' };
    case ROUTE.rider:
      return { text: stem(seed), route, turn: t,
               witness: witness || 'nobody in particular' };
    case ROUTE.stablehands:
      return { text: pick(STABLE_NAMES, seed, t, 11), route, turn: t,
               witness: witness || 'the stable hands' };
    case ROUTE.rival:
      return { text: pick(INSULTS, seed, t, 13), route, turn: t,
               witness: witness || 'a rider you unhorsed' };
    case ROUTE.hall:
      return { text: `${stem(mix(seed, t, 17))} ${pick(EPITHETS, seed, t, 19)}`,
               route, turn: t, witness: witness || 'a hall at table' };
    case ROUTE.herald:
      return { text: compound(mix(seed, t, 23)), route, turn: t,
               witness: witness || 'a herald of the assize' };
    case ROUTE.heirloom: {
      const base = pick(HEIRLOOM_NAMES, seed, t, 29);
      const n = 2 + (mix(seed, t, 31) % 6);
      return { text: `${base} the ${ORDINALS[n] || n + 'th'}`, route, turn: t,
               witness: witness || 'the line it came from' };
    }
    case ROUTE.refused:
      return { text: '(will not answer)', route, turn: t,
               witness: witness || 'everyone who has tried' };
    case ROUTE.byname:
      return { text: pick(BYNAMES, seed, t, 37), route, turn: t,
               witness: witness || 'whoever had her before you' };
    case ROUTE.retainer:
      return { text: pick(RETAINER_NAMES, seed, t, 41), route, turn: t,
               witness: witness || 'one of your own people' };
    case ROUTE.lord:
      return { text: `${pick(LORDLY, seed, t, 43)} ${pick(EPITHETS, seed, t, 47)}`,
               route, turn: t, witness: witness || 'a lord, in front of his household' };
    default:
      return { text: '', route: ROUTE.unnamed, turn: t, witness: '' };
  }
}

/** The sentence the kit page shows under the name. */
export function storyOf(name) {
  if (!name || name.route === ROUTE.unnamed) return ROUTE_RULES[0].line;
  const rule = ROUTE_RULES[name.route | 0] || ROUTE_RULES[0];
  return name.witness ? `${rule.line} — ${name.witness}.` : `${rule.line}.`;
}

/**
 * TRY TO NAME A MOUNT. Returns `{ ok, name, why }`.
 *
 * Refusals name the rule they hit, because "nothing happened" when you press
 * the key is how a player learns that a system is broken rather than that it
 * has an opinion.
 */
export function nameMount(mount, route, seed, turn, witness) {
  if (!mount) return { ok: false, name: null, why: 'There is nothing to name.' };
  const held = mount.given || null;
  const from = held ? (held.route | 0) : ROUTE.unnamed;
  if (held && !mayReplace(from, route)) {
    return {
      ok: false, name: held,
      why: overwritable(from)
        ? `She is ${held.text}, and that name is worth more than the one you are offering.`
        : `She is ${held.text}. ${ROUTE_RULES[from].line} — that is not yours to undo.`,
    };
  }
  const name = bestow(route, seed, turn, witness);
  mount.given = name;
  return { ok: true, name, why: '' };
}

/** What to call her, in one place, so nothing has to decide this twice. */
export function callHer(mount) {
  if (!mount) return 'the mount';
  if (mount.given && mount.given.text) return mount.given.text;
  return mount.name || 'the mount';
}

/** The name plus its standing, for the HUD and the trade pane. */
export function nameLine(mount) {
  if (!mount || !mount.given || !mount.given.text) return '';
  const r = ROUTE_RULES[mount.given.route | 0] || ROUTE_RULES[0];
  return `${mount.given.text} · ${ROUTE_NAMES[mount.given.route | 0]} · esteem ${r.esteem}`;
}

// ============================================================================
// SELF-CHECK
// ============================================================================
export function selfCheck() {
  const problems = [];

  // THE TABLE MATCHES ITS TWO TWINS. If these drift, a name a herald entered
  // could be overwritten in one implementation and not another — which is the
  // one bug in this feature that would actually matter.
  // Counted against ROUTE, not against a literal 8 — the literal was still 8
  // when v4.77 appended three routes, so the module's own self-check was the
  // thing that had to be corrected before the feature could be believed.
  const declared = Object.keys(ROUTE).length;
  if (ROUTE_RULES.length !== declared) {
    problems.push(`${declared} routes are declared and ${ROUTE_RULES.length} have rules`);
  }
  if (ROUTE_NAMES.length !== declared) {
    problems.push(`${declared} routes are declared and ${ROUTE_NAMES.length} have names`);
  }

  // AND EVERY ROUTE ACTUALLY MAKES A NAME.
  //
  // v4.77 appended three routes to the ROUTE table, the rules table, the C++
  // twin and the Python twin — and not to `bestow`'s switch, which is the one
  // place that produces the string. They fell to the default and came back
  // UNNAMED under a named route: a mount that had been named by a retainer,
  // filed as having no name at all. Four tables agreed and the function did
  // not, and the parity tool compares tables. This asks the FUNCTION.
  for (let r = 1; r < declared; r++) {
    if (r === ROUTE.unnamed) continue;
    const made = bestow(r, 4242, 7, '');
    if ((made.route | 0) !== r) {
      problems.push(`bestow(${ROUTE_NAMES[r]}) came back as ${ROUTE_NAMES[made.route | 0]}`);
    }
    if (!made.text) problems.push(`bestow(${ROUTE_NAMES[r]}) produced no name at all`);
    if (!made.witness) problems.push(`bestow(${ROUTE_NAMES[r]}) named nobody as witness`);
  }
  const wantEsteem = [0, 2, 5, 7, 11, 15, 13, 9];
  for (let i = 0; i < wantEsteem.length; i++) {
    if (esteemOf(i) !== wantEsteem[i]) {
      problems.push(`route ${i} has esteem ${esteemOf(i)}, the C++ says ${wantEsteem[i]}`);
    }
  }
  // The static_asserts in stable.cpp, restated here.
  if (overwritable(ROUTE.herald)) problems.push("a herald's entry was overwritable");
  if (overwritable(ROUTE.hall)) problems.push('a hall bestowal was overwritable');
  if (!overwritable(ROUTE.rider)) problems.push('your own name for her was not');

  // THE RULE. You may rename what you named; you may not rename what the world
  // named; and you may not "replace" a great name with a small one.
  if (!mayReplace(ROUTE.rider, ROUTE.rider)) problems.push('you could not rename your own horse');
  if (!mayReplace(ROUTE.unnamed, ROUTE.rider)) problems.push('an unnamed horse could not be named');
  if (mayReplace(ROUTE.herald, ROUTE.rider)) problems.push("a rider undid a herald's roll");
  if (mayReplace(ROUTE.hall, ROUTE.stablehands)) problems.push('the stables outranked a hall');
  if (!mayReplace(ROUTE.stablehands, ROUTE.hall)) problems.push('a hall could not outrank the stables');

  // EVERY ROUTE PRODUCES SOMETHING SAYABLE, and only `unnamed` is empty.
  for (let r = 0; r < 8; r++) {
    const n = bestow(r, 4242, 7);
    if (r === ROUTE.unnamed) {
      if (n.text !== '') problems.push('an unnamed mount was given a name');
      continue;
    }
    if (!n.text) problems.push(`route ${ROUTE_NAMES[r]} produced no name`);
    if (!n.witness) problems.push(`route ${ROUTE_NAMES[r]} named no witness`);
    if (!storyOf(n)) problems.push(`route ${ROUTE_NAMES[r]} told no story`);
  }

  // DETERMINISTIC. The Chronicle writes these down.
  if (bestow(ROUTE.hall, 9, 3).text !== bestow(ROUTE.hall, 9, 3).text) {
    problems.push('the same hall named the same horse twice differently');
  }

  // AND THE MILL IS NOT A CONSTANT.
  {
    const seen = new Set();
    for (let s = 0; s < 200; s++) seen.add(bestow(ROUTE.rider, s, 1).text);
    if (seen.size < 60) problems.push(`200 seeds gave only ${seen.size} names`);
  }

  // NAMING A MOUNT WORKS, AND REFUSES IN WORDS.
  {
    const m = { name: 'Steppe Courser' };
    const first = nameMount(m, ROUTE.rider, 11, 1);
    if (!first.ok) problems.push(`naming an unnamed mount failed: ${first.why}`);
    if (callHer(m) !== first.name.text) problems.push('the mount is not called what it was named');
    const again = nameMount(m, ROUTE.rider, 12, 2);
    if (!again.ok) problems.push('you could not change a name you gave yourself');
    const heraldNamed = nameMount(m, ROUTE.herald, 13, 3);
    if (!heraldNamed.ok) problems.push('a herald could not enter a name on the roll');
    const stolen = nameMount(m, ROUTE.rider, 14, 4);
    if (stolen.ok) problems.push("a rider renamed a horse the herald had entered");
    else if (!stolen.why) problems.push('the refusal said nothing');
    if (callHer(m) !== heraldNamed.name.text) problems.push('a refused rename changed the name anyway');
  }

  // AN UNNAMED MOUNT STILL HAS SOMETHING TO BE CALLED.
  if (callHer({ name: 'Steppe Courser' }) !== 'Steppe Courser') {
    problems.push('an unnamed mount lost its kind');
  }
  if (nameLine({ name: 'Steppe Courser' }) !== '') {
    problems.push('an unnamed mount claimed a name line');
  }
  return problems;
}
