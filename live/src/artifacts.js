// ============================================================================
// NAMED ARTIFACTS — one of each, per journey. The First Rider's leftovers,
// the Guild's mistakes, the planes' own metal.
//
// Every fastening of the Eighteen Points — and the Nine of the Saddle —
// has at least one. Environments
// (a family, a home plane) and the plot (the Seal, the Unmaking, the moons,
// a prior rider) decide which one the ground is willing to give up.
// Once taken, it will not appear again this journey.
// ============================================================================

export const NAMED_ARTIFACTS = [
  // ---- LIGHT -------------------------------------------------------------
  {
    id: 'grasslamp', slotType: 'light', kind: 'lamp',
    name: 'the Grass-Lamp of the Steppe',
    glyph: '~', color: '#8fd694',
    bonuses: { light: 3, look: 2, mom: 1 },
    note: 'It burns hay and will not blow out.',
    lore: 'The Material Steppe keeps its own evening. This is how.',
    planes: ['material'], families: ['material'], sources: ['loot', 'shatter', 'unique'],
  },
  {
    id: 'emberjar-named', slotType: 'light', kind: 'emberjar',
    name: 'the Wastes\' Own Ember-Jar',
    glyph: '~', color: '#ff8a3c',
    bonuses: { light: 3, dmg: 2, pow: 1 },
    note: 'Ash falls upward around it.',
    lore: 'Health, Safety & Immolation never approved this. The Wastes did.',
    planes: ['fire'], families: ['fire'], sources: ['unique', 'warden', 'shatter'],
  },
  {
    id: 'sunless', slotType: 'light', kind: 'lantern',
    name: 'the Sunless Lantern',
    glyph: '~', color: '#7f8f6a',
    bonuses: { light: 4, look: 3 },
    note: 'It does not need oil. It needs dark.',
    lore: 'Struck in the last cavern, past where anyone digs.',
    planes: ['caverns'], families: ['caverns'], minDepth: 5, sources: ['unique', 'vault'],
  },
  {
    id: 'aurellamp', slotType: 'light', kind: 'lantern',
    name: "Aurel's Coin-Lantern",
    glyph: '~', color: '#ffe08a',
    bonuses: { light: 3, look: 2, essence: 1 },
    note: 'It brightens when the elder moon is full.',
    lore: 'A moongate is only a door. This is how you read the sky.',
    sources: ['guardian', 'shatter'], families: ['nodes', 'gilded'],
  },
  {
    id: 'ninthlamp', slotType: 'light', kind: 'lamp',
    name: "the Ninth's Own Lamp",
    glyph: '~', color: '#ff7ad9',
    bonuses: { light: 4, look: 2, pow: 2 },
    note: 'It lights what the Seal would rather keep dark.',
    lore: 'The last ordinance the First Rider fastened before the strike.',
    planes: ['seal'], families: ['seal', 'under'], minDepth: 8, sources: ['warden', 'unique'],
  },

  // ---- FINGER ------------------------------------------------------------
  {
    id: 'settersignet', slotType: 'finger', kind: 'signet',
    name: 'the Setter\'s Signet',
    glyph: '=', color: '#e8c268',
    bonuses: { essence: 2, pow: 1, hp: 6 },
    note: 'The house that drove the stanchions still wears this mark.',
    lore: 'Whoever set the Seal left a ring. The Guild filed it as "mislaid."',
    sources: ['unique', 'warden', 'vault'],
  },
  {
    id: 'filedring', slotType: 'finger', kind: 'sealring',
    name: 'the Filed Stanchion',
    glyph: '=', color: '#c39bff',
    bonuses: { pow: 2, ac: 1 },
    note: 'A clerk stamped a form. The form was a ring.',
    lore: 'The Brass Bureau considers this handled.',
    planes: ['bureau'], families: ['bureau', 'gilded'], sources: ['unique', 'shatter'],
  },
  {
    id: 'veshband', slotType: 'finger', kind: 'band',
    name: "Vesh's Swift Band",
    glyph: '=', color: '#9fd8ff',
    bonuses: { mom: 2, graze: 1 },
    note: 'The swift moon does not keep appointments. Neither does this.',
    lore: 'It turns on your finger when Vesh turns in the sky.',
    sources: ['guardian', 'loot'], families: ['frost', 'salt', 'nodes'],
  },
  {
    id: 'struckring', slotType: 'finger', kind: 'band',
    name: 'the Ring of the Struck Name',
    glyph: '=', color: '#cbb6bc',
    bonuses: { pow: 1, look: 2, essence: 1 },
    note: 'The inside is blank. That is the point.',
    lore: 'Before you, a rider whose name was taken out of the record.',
    sources: ['unique', 'vault'], minDepth: 4,
  },
  {
    id: 'exchangesignet', slotType: 'finger', kind: 'signet',
    name: 'an Exchange Signet',
    glyph: '=', color: '#ffd76a',
    bonuses: { essence: 3, hp: 4 },
    note: 'Nine centuries of mounts have been bought under this seal.',
    lore: 'None of them by you. Until the ring decided otherwise.',
    families: ['gilded'], minDepth: 9, sources: ['unique', 'guardian'],
  },

  // ---- NECK --------------------------------------------------------------
  {
    id: 'firstgorget', slotType: 'neck', kind: 'gorget',
    name: 'the Gorget of the First Charge',
    glyph: '"', color: '#d9c9a3',
    bonuses: { ac: 2, hp: 10, dmg: 1 },
    note: 'The first ordinance that was not a lamp.',
    lore: 'The First Rider fastened this and then never took a standing blow.',
    sources: ['warden', 'unique'],
  },
  {
    id: 'longrein', slotType: 'neck', kind: 'charm',
    name: "Vessa's Long-Rein Charm",
    glyph: '"', color: '#8fd694',
    bonuses: { mom: 2, look: 1 },
    note: 'She of the Long Rein. The charm still wants the horizon.',
    lore: 'Vessa of the Long Rein reached farther than the Guild will admit.',
    sources: ['guardian', 'unique', 'loot'],
  },
  {
    id: 'twomoontorque', slotType: 'neck', kind: 'torque',
    name: 'the Two-Moon Torque',
    glyph: '"', color: '#cfe0ff',
    bonuses: { pow: 2, look: 1, essence: 1 },
    note: 'Aurel and Vesh, in metal, arguing.',
    lore: 'A gate is open when both moons agree. This agrees with both.',
    families: ['nodes', 'void'], sources: ['shatter', 'unique'],
  },
  {
    id: 'asbestosgorge', slotType: 'neck', kind: 'gorget',
    name: 'the Asbestos Gorget',
    glyph: '"', color: '#ff9a3c',
    bonuses: { ac: 2, hp: 8, pow: 1 },
    note: 'Immolation issued it. Then lost the triplicate.',
    lore: 'The clerk was wearing three layers. This is the fourth.',
    planes: ['fire'], families: ['fire', 'kiln'], sources: ['unique', 'warden'],
  },

  // ---- BODY --------------------------------------------------------------
  {
    id: 'localcoat', slotType: 'body', kind: 'coat',
    name: 'the Coat of Local Pride',
    glyph: '[', color: '#8fd694',
    bonuses: { hp: 16, ac: 2, mom: 1 },
    note: 'Home, cut for a rider who never meant to leave it.',
    lore: 'The Nine were the head of the nail. This still smells of grass-wind.',
    planes: ['material'], families: ['material'], sources: ['unique', 'loot', 'guardian'],
  },
  {
    id: 'codecuirass', slotType: 'body', kind: 'cuirass',
    name: 'the Cuirass of the Code',
    glyph: '[', color: '#ffd76a',
    bonuses: { hp: 20, ac: 3 },
    note: 'Six strictures, beaten into plate.',
    lore: 'Sworn at a Seat. Paid per plane, if kept. The rigidity is the joke.',
    sources: ['warden', 'vault'], minDepth: 3,
  },
  {
    id: 'bardingvest-n', slotType: 'body', kind: 'barding',
    name: 'the First Saddle-Cloth',
    glyph: '[', color: '#e8c268',
    bonuses: { hp: 14, mom: 2, ac: 1 },
    note: 'Not a coat. The mount\'s own ordinance.',
    lore: 'The Thing That Was Ridden First wore this, or was this.',
    families: ['under', 'seal'], minDepth: 8, sources: ['warden', 'unique'],
  },

  // ---- HEAD --------------------------------------------------------------
  {
    id: 'ninefoldhelm', slotType: 'head', kind: 'helm',
    name: 'the Ninefold Helm',
    glyph: ']', color: '#ffffff',
    bonuses: { ac: 2, hp: 8, look: 2 },
    note: 'Nine planes, one brow.',
    lore: 'It fits whoever is riding for home, and no one else quite right.',
    sources: ['unique', 'warden'], families: ['material'],
  },
  {
    id: 'nodecirclet', slotType: 'head', kind: 'circlet',
    name: 'the Node-Circlet',
    glyph: ']', color: '#9fd8ff',
    bonuses: { pow: 3, look: 2 },
    note: 'Raw arcana wants to sit on your head. This lets it.',
    lore: 'The Nodes discharge. The sky is briefly a diagram. Then this.',
    planes: ['nodes'], families: ['nodes'], minDepth: 7, sources: ['unique', 'shatter'],
  },
  {
    id: 'permafrost', slotType: 'head', kind: 'helm',
    name: 'the Permafrost Helm',
    glyph: ']', color: '#bfe9ff',
    bonuses: { ac: 2, hp: 10, pow: 1 },
    note: 'Your breath does not fog. The cold here is not weather.',
    lore: 'Records & Provenance froze a deed into a brow-piece.',
    planes: ['frost'], families: ['frost', 'salt'], sources: ['unique', 'warden'],
  },
  {
    id: 'boneashcirc', slotType: 'head', kind: 'circlet',
    name: 'the Bone-Ash Circlet',
    glyph: ']', color: '#cbb6bc',
    bonuses: { pow: 2, look: 2, essence: 1 },
    note: 'Kiln-heat remembers the rider it was fired around.',
    lore: 'The Long Kilns do not distinguish between clay and a name.',
    families: ['kiln'], minDepth: 18, sources: ['unique', 'warden'],
  },

  // ---- LEGS --------------------------------------------------------------
  {
    id: 'marchgreaves', slotType: 'legs', kind: 'greaves',
    name: 'the March Greaves',
    glyph: '(', color: '#7a6a4a',
    bonuses: { ac: 2, hp: 10, mom: 1 },
    note: 'Terrain costs less when the Unmaking is behind you.',
    lore: 'Between planes, a country. These have walked all of it.',
    sources: ['guardian', 'loot'],
  },
  {
    id: 'unmakingchaps', slotType: 'legs', kind: 'chaps',
    name: 'Chaps of the West Wind',
    glyph: '(', color: '#ff5fb0',
    bonuses: { hp: 8, mom: 2 },
    note: 'The Unmaking takes leagues. These keep one.',
    lore: 'Do not stand still on the March. These already know.',
    sources: ['guardian', 'unique'], families: ['void', 'under'],
  },
  {
    id: 'slaggreaves', slotType: 'legs', kind: 'greaves',
    name: 'the Slag Greaves',
    glyph: '(', color: '#b98fc4',
    bonuses: { ac: 2, hp: 12, dmg: 1 },
    note: 'Clinker-fall does not mark them. It joins them.',
    lore: 'The Slag Fields throw away better plate than the Guild issues.',
    families: ['kiln'], minDepth: 19, sources: ['unique', 'warden'],
  },

  // ---- FEET --------------------------------------------------------------
  {
    id: 'homewardboots', slotType: 'feet', kind: 'boots',
    name: 'the Homeward Boots',
    glyph: ']', color: '#bfe9ff',
    bonuses: { mom: 2, hp: 6 },
    note: 'They always know which way the Nine are.',
    lore: 'Ride far enough and every chain runs back up toward a backwater.',
    sources: ['loot', 'guardian', 'unique'],
  },
  {
    id: 'pistonboots', slotType: 'feet', kind: 'spurs',
    name: 'the Piston Spurs',
    glyph: ']', color: '#ff9a3c',
    bonuses: { mom: 2, dmg: 2 },
    note: 'They fire once per stride. The horse understands.',
    lore: 'The Engine Floor does not walk. It cycles.',
    families: ['cog'], minDepth: 16, sources: ['unique', 'warden'],
  },

  // ---- HANDS -------------------------------------------------------------
  {
    id: 'grazegloves', slotType: 'hands', kind: 'gloves',
    name: 'the Gloves of the Clean Pass',
    glyph: '}', color: '#66e0ff',
    bonuses: { graze: 3, mom: 1 },
    note: 'The Searchers would call this best-in-class near-miss.',
    lore: 'A wingtip, a graze, a score. These remember every one.',
    sources: ['unique', 'shatter'],
  },
  {
    id: 'wardengaunt', slotType: 'hands', kind: 'gauntlets',
    name: 'the Gauntlets of a Fallen Warden',
    glyph: '}', color: '#ff5566',
    bonuses: { ac: 2, dmg: 2, hp: 6 },
    note: 'Braced, it shrugged. These are what was left of the shrug.',
    lore: 'A warden is bound to a stanchion. These came off when it did.',
    sources: ['warden'],
  },
  {
    id: 'pistongaunt', slotType: 'hands', kind: 'gauntlets',
    name: 'the Yard Gauntlets',
    glyph: '}', color: '#d9a441',
    bonuses: { dmg: 2, ac: 1, mom: 1 },
    note: 'Spark-fall has been beaten into the knuckles.',
    lore: 'The Cog Yards issue these to no one. They issue themselves.',
    families: ['cog'], minDepth: 16, sources: ['unique', 'loot'],
  },

  // ---- ARMS --------------------------------------------------------------
  {
    id: 'sundervam', slotType: 'arms', kind: 'vambrace',
    name: 'the Sundering Vambrace',
    glyph: '{', color: '#ff7ad9',
    bonuses: { dmg: 3, mom: 1 },
    note: 'Longest charge. Biggest blast. The arm that spends it.',
    lore: 'Everything, at once. This is the arm that agreed.',
    sources: ['unique', 'warden'], minDepth: 4,
  },
  {
    id: 'leybracers', slotType: 'arms', kind: 'bracers',
    name: 'the Ley-Bracers',
    glyph: '{', color: '#ff7ad9',
    bonuses: { pow: 2, ac: 1, look: 1 },
    note: 'Unsanctioned. The Guild denies the metal exists.',
    lore: 'A rift costs blood. These collect a little of it back.',
    sources: ['shatter', 'unique'], families: ['nodes', 'void'],
  },

  // ---- SHIELD ------------------------------------------------------------
  {
    id: 'chapterkite', slotType: 'shield', kind: 'kite',
    name: 'the Chapter Kite',
    glyph: ')', color: '#e8c268',
    bonuses: { ac: 3, hp: 8, essence: 1 },
    note: 'A Seat in the shape of a shield.',
    lore: 'Posted back to the chapter, they live. This is what they leave you.',
    sources: ['guardian', 'loot', 'unique'],
  },
  {
    id: 'sealheater', slotType: 'shield', kind: 'heater',
    name: 'the Heater of the Seal',
    glyph: ')', color: '#c39bff',
    bonuses: { ac: 3, hp: 10, pow: 1 },
    note: 'Nine stanchions, voided, in pale.',
    lore: 'A ward breaks only for a rider at full career. This knows the number.',
    sources: ['warden', 'unique'], minDepth: 5,
  },
  {
    id: 'formshield', slotType: 'shield', kind: 'buckler',
    name: 'the Surplus-Form Buckler',
    glyph: ')', color: '#e8c268',
    bonuses: { ac: 2, essence: 2 },
    note: 'Reclassified as armour, pending. Do not tell Records.',
    lore: 'The Bureau eats paper. This paper bites back.',
    planes: ['bureau'], families: ['bureau', 'gilded'], sources: ['unique', 'shatter'],
  },

  // ---- CLOAK -------------------------------------------------------------
  {
    id: 'marchduster', slotType: 'cloak', kind: 'duster',
    name: 'the Interplanar Duster',
    glyph: '(', color: '#7a6a4a',
    bonuses: { hp: 12, ac: 1, look: 1 },
    note: 'Dust of every March you have not yet crossed.',
    lore: 'The Unmaking eats the west. This has been eaten, and kept walking.',
    sources: ['guardian', 'loot'],
  },
  {
    id: 'gamemantle', slotType: 'cloak', kind: 'mantle',
    name: 'the Mantle of the Great Game',
    glyph: '(', color: '#c39bff',
    bonuses: { pow: 2, essence: 2, ac: 1 },
    note: 'You do not play. Your influence is the only currency that crosses.',
    lore: 'A lord or lady left this on a chair and did not come back.',
    sources: ['unique', 'vault'], minDepth: 6,
  },
  {
    id: 'hushmantle', slotType: 'cloak', kind: 'cloak',
    name: 'the Hush-Mantle',
    glyph: '(', color: '#a8b8ff',
    bonuses: { look: 3, ac: 1, pow: 1 },
    note: 'It makes less sound than the plane it came from.',
    lore: 'The Hush simply stops declining to be cloth.',
    families: ['void'], minDepth: 21, sources: ['unique', 'warden'],
  },
  {
    id: 'snarecloak', slotType: 'cloak', kind: 'cloak',
    name: 'the Snare-Cloak',
    glyph: '(', color: '#a8e05f',
    bonuses: { graze: 2, ac: 1, hp: 8 },
    note: 'A rooting wake, wearable.',
    lore: 'The Verdant Snarl unknots. Old paths reappear. This was one.',
    planes: ['verdant'], families: ['verdant'], sources: ['unique', 'shatter'],
  },

  // ---- WAIST -------------------------------------------------------------
  {
    id: 'ostlersash', slotType: 'waist', kind: 'sash',
    name: 'the Ostler\'s Pride-Sash',
    glyph: '-', color: '#e8c268',
    bonuses: { essence: 2, mom: 1, hp: 6 },
    note: 'The Guild\'s own. They will want it back. They will not get it.',
    lore: 'Weighting for seniority, temperament, and the availability of hay.',
    sources: ['loot', 'unique'],
  },
  {
    id: 'nailbelt', slotType: 'waist', kind: 'belt',
    name: 'the Belt of the Nail',
    glyph: '-', color: '#ff7ad9',
    bonuses: { dmg: 2, pow: 1, ac: 1 },
    note: 'The Nine are the head. This is a length of it.',
    lore: 'Eighteen grander planes lie beyond. The belt knows the count.',
    families: ['under', 'seal'], minDepth: 8, sources: ['warden', 'unique'],
  },
  {
    id: 'kelpsash', slotType: 'waist', kind: 'sash',
    name: 'the Tide-Larder Sash',
    glyph: '-', color: '#7fd0c4',
    bonuses: { hp: 10, essence: 1, mom: 1 },
    note: 'Declared in season, retroactively.',
    lore: 'The Tide Committee named kelp three things. This is the fourth.',
    families: ['salt'], minDepth: 13, sources: ['unique', 'loot'],
  },

  // ---- WRIST -------------------------------------------------------------
  {
    id: 'aurelcuff', slotType: 'wrist', kind: 'cuff',
    name: "Aurel's Cuff",
    glyph: '=', color: '#ffe08a',
    bonuses: { graze: 2, look: 1, essence: 1 },
    note: 'The elder moon sets the reach. This sets the wrist.',
    lore: 'Full moon is the deep descent every rider has gambled on once.',
    sources: ['guardian', 'shatter'],
  },
  {
    id: 'stanchionmanacle', slotType: 'wrist', kind: 'manacle',
    name: 'a Stanchion-Manacle',
    glyph: '=', color: '#8a8a92',
    bonuses: { ac: 2, hp: 8 },
    note: 'It was meant to hold a Seal. It will settle for an arm.',
    lore: 'Loosened, a stanchion leaves iron. This is a link of it.',
    sources: ['warden'],
  },
  {
    id: 'lastlink', slotType: 'wrist', kind: 'manacle',
    name: 'the Last Link',
    glyph: '=', color: '#ff8fe0',
    bonuses: { ac: 2, dmg: 1, pow: 1 },
    note: 'The Chainworks end here. Or begin.',
    lore: 'Not opened. Torn, again, wider — and this came off in the hand.',
    families: ['under'], minDepth: 24, sources: ['warden', 'unique'],
  },

  // ---- WIELD -------------------------------------------------------------
  {
    id: 'firstlance', slotType: 'wield', kind: 'lance',
    name: 'the First Rider\'s Lance',
    glyph: '\\', color: '#ffd76a',
    bonuses: { dmg: 4, mom: 2 },
    note: 'The charge that the Seal was struck with.',
    lore: 'A rider whose name was taken out of the record left the point behind.',
    sources: ['warden', 'unique'], minDepth: 6,
  },
  {
    id: 'careersaber', slotType: 'wield', kind: 'saber',
    name: 'the Saber Called Career',
    glyph: '|', color: '#e8c268',
    bonuses: { dmg: 3, pow: 1, mom: 1 },
    note: 'The Code notices a cast taken at a walk. This does not walk.',
    lore: 'Full career is the only number a ward will hear.',
    sources: ['unique', 'vault'],
  },
  {
    id: 'searchercrop', slotType: 'wield', kind: 'crop',
    name: 'the Searchers\' Crop',
    glyph: '/', color: '#c9a86a',
    bonuses: { mom: 2, graze: 2 },
    note: 'They grade on a curve. The curve is a trade secret.',
    lore: 'One whispers, "Synergy." The crop does not.',
    sources: ['loot', 'unique'],
  },
  {
    id: 'cinderlance', slotType: 'wield', kind: 'lance',
    name: 'the Cinder-Lance',
    glyph: '\\', color: '#ff8a3c',
    bonuses: { dmg: 4, pow: 1 },
    note: 'It opens the way a log opens in a fire.',
    lore: 'The Ember Wastes do not forge. They finish.',
    planes: ['fire'], families: ['fire', 'kiln'], sources: ['unique', 'warden'],
  },
  {
    id: 'quillance', slotType: 'wield', kind: 'saber',
    name: 'the Bursar\'s Quill-Saber',
    glyph: '|', color: '#e8c268',
    bonuses: { dmg: 2, essence: 2, pow: 1 },
    note: 'It writes a levy and collects it.',
    lore: '"It\'s not a fee, it\'s an engagement contribution." The edge agrees.',
    planes: ['bureau'], families: ['bureau', 'gilded'], sources: ['unique', 'shatter'],
  },
  {
    id: 'nailance', slotType: 'wield', kind: 'lance',
    name: 'the Nail-Head Lance',
    glyph: '\\', color: '#ff5fb0',
    bonuses: { dmg: 5, mom: 1, pow: 1 },
    note: 'The head of the nail, made to be ridden into the rest of it.',
    lore: 'The Undermost does not open. It is struck.',
    families: ['under'], minDepth: 25, sources: ['warden', 'unique'],
  },

  // ---- HOLD --------------------------------------------------------------
  {
    id: 'vessareins', slotType: 'hold', kind: 'reins',
    name: "Vessa's Long Reins",
    glyph: '~', color: '#8fd694',
    bonuses: { mom: 3, look: 1 },
    note: 'They reach farther than a heading should.',
    lore: 'She of the Long Rein. The Guild calls what she did prudence. It was not.',
    sources: ['unique', 'guardian'],
  },
  {
    id: 'setterbanner', slotType: 'hold', kind: 'banner',
    name: 'the Setter\'s Banner',
    glyph: 'P', color: '#e8c268',
    bonuses: { essence: 2, pow: 2, hp: 6 },
    note: 'The house that drove the Seal still flies, somewhere.',
    lore: 'Your influence is the only currency that crosses. This is a denomination.',
    sources: ['warden', 'vault'],
  },
  {
    id: 'trenchreins', slotType: 'hold', kind: 'reins',
    name: 'the Trench-Reins',
    glyph: '~', color: '#4f8390',
    bonuses: { mom: 2, ac: 1, hp: 8 },
    note: 'The weight of it. Even the horse understands the weight of it.',
    lore: 'Roads run down into the water and keep going. These do too.',
    families: ['salt'], minDepth: 13, sources: ['unique', 'warden'],
  },
  {
    id: 'flywheel', slotType: 'hold', kind: 'bit',
    name: "the Governor's Flywheel",
    glyph: '~', color: '#ff7a2c',
    bonuses: { mom: 2, dmg: 2 },
    note: 'Shutters, on a cam, exactly on time.',
    lore: 'The Governor does not walk. It over-runs.',
    families: ['cog'], minDepth: 17, sources: ['unique', 'warden'],
  },
  {
    id: 'betweenbit', slotType: 'hold', kind: 'bit',
    name: 'the Between-Bit',
    glyph: '~', color: '#8fa8ff',
    bonuses: { mom: 2, look: 2, pow: 1 },
    note: 'The Between simply stops declining to be a bit.',
    lore: 'Nothing at all, held in the hand, and the horse goes.',
    families: ['void'], minDepth: 22, sources: ['unique', 'warden'],
  },

  // ---- PACK-ONLY (writs / phials that are unique) ------------------------
  {
    id: 'lastphial', slotType: null, kind: 'phial',
    name: 'the First Rider\'s Last Phial',
    glyph: '!', color: '#ffd76a',
    bonuses: {},
    use: { heal: 40, enthusiasm: 16 },
    note: 'The last swallow before the Ninth.',
    lore: 'They drank, they struck, they were struck from the record.',
    sources: ['vault', 'warden'], minDepth: 7,
  },
  {
    id: 'sealwrit', slotType: null, kind: 'writ',
    name: 'the Writ of the Last Stanchion',
    glyph: '?', color: '#ff7ad9',
    bonuses: {},
    use: { score: 400, essence: 12, seeking: 14 },
    note: 'This one you strike yourself. There is no ninth chronicler.',
    lore: 'A form that is also a nail. Enact it and the plane notices.',
    planes: ['seal'], families: ['seal', 'under'], minDepth: 8, sources: ['warden', 'unique'],
  },

  // ---- THE SADDLE (Nine Points: five plates, cloth, shoeing, irons, seat)
  {
    id: 'steppechanfron', slotType: 'chanfron', kind: 'chanfron',
    name: 'the Steppe Chanfron',
    glyph: ']', color: '#8fd694',
    bonuses: { ac: 2, look: 2, hp: 4 },
    note: 'Grass-wind does not get in the eyes.',
    lore: 'The Material Steppe keeps its own evening. This is how the horse sees it.',
    planes: ['material'], families: ['material'], sources: ['loot', 'unique', 'guardian'],
  },
  {
    id: 'writcrinet', slotType: 'crinet', kind: 'crinet',
    name: 'the Writ-Crinet',
    glyph: '"', color: '#e8c268',
    bonuses: { ac: 2, essence: 2, hp: 6 },
    note: 'The neck-piece is also a form.',
    lore: 'The Brass Bureau filed a crinet as "ongoing correspondence." It still is.',
    planes: ['bureau'], families: ['bureau', 'gilded'], sources: ['unique', 'shatter'],
  },
  {
    id: 'emberpeytral', slotType: 'peytral', kind: 'peytral',
    name: 'the Ember Peytral',
    glyph: '[', color: '#ff8a3c',
    bonuses: { hp: 18, ac: 2, dmg: 1 },
    note: 'The chest-plate ticks. That is normal. They assure you.',
    lore: 'Health, Safety & Immolation never approved a hot lunch. The Wastes did.',
    planes: ['fire'], families: ['fire', 'kiln'], sources: ['unique', 'warden', 'shatter'],
  },
  {
    id: 'rimeflanchards', slotType: 'flanchards', kind: 'flanchards',
    name: 'the Rime Flanchards',
    glyph: '{', color: '#bfe9ff',
    bonuses: { ac: 3, hp: 10 },
    note: 'The flanks do not steam. The cold here is not weather.',
    lore: 'Records & Provenance froze a deed into a pair of side-plates.',
    planes: ['frost'], families: ['frost', 'salt'], sources: ['unique', 'warden'],
  },
  {
    id: 'ninthcrupper', slotType: 'crupper', kind: 'crupper',
    name: 'the Ninth Crupper',
    glyph: '(', color: '#ff7ad9',
    bonuses: { hp: 12, pow: 2, ac: 1 },
    note: 'It remembers the last strike.',
    lore: 'The First Rider fastened this after the Eighteen, and before the nail.',
    planes: ['seal'], families: ['seal', 'under'], minDepth: 8, sources: ['warden', 'unique'],
  },
  {
    id: 'vessacaparison', slotType: 'caparison', kind: 'caparison',
    name: "Vessa's Caparison",
    glyph: '(', color: '#c39bff',
    bonuses: { mom: 1, look: 2, essence: 1 },
    note: 'The cloth still smells of a rider who meant to come back.',
    lore: 'Vessa rode with the long reins. The cloth outlasted the name on the form.',
    sources: ['guardian', 'unique', 'loot'], families: ['nodes', 'shadow'],
  },
  {
    id: 'marchshoes', slotType: 'shoes', kind: 'shoes',
    name: 'the March-Shoes',
    glyph: ']', color: '#c9a86a',
    bonuses: { mom: 2, graze: 1 },
    note: 'Roads remember them. So does the Unmaking.',
    lore: 'Between planes, a country you must cross. These are how the crossing holds.',
    sources: ['loot', 'guardian'], families: ['material', 'gilded'],
  },
  {
    id: 'firstridersaddle', slotType: 'saddle', kind: 'saddle',
    name: "the First Rider's Saddle",
    glyph: '~', color: '#ffd76a',
    bonuses: { mom: 2, dmg: 2, hp: 8, ac: 1 },
    note: 'The seat the ordinance was written from.',
    lore: 'They sat. They fastened the Eighteen. Then they fastened this, and struck.',
    planes: ['seal'], families: ['seal', 'under', 'void'], minDepth: 8, sources: ['warden', 'unique'],
  },
  {
    id: 'ninthstirrups', slotType: 'stirrups', kind: 'stirrups',
    name: 'the Ninth Stirrups',
    glyph: '=', color: '#ff7ad9',
    bonuses: { mom: 2, dmg: 1, ac: 1 },
    note: 'One iron for each stanchion. The ninth does not match.',
    lore: 'The First Rider stood in these when the nail went in. The Guild filed them as "pair, incomplete."',
    planes: ['seal'], families: ['seal', 'under'], minDepth: 8, sources: ['warden', 'unique'],
  },
  {
    id: 'nailshoes', slotType: 'shoes', kind: 'shoes',
    name: 'the Nail-Head Shoes',
    glyph: ']', color: '#ff5fb0',
    bonuses: { mom: 1, ac: 2, pow: 2 },
    note: 'They take the weight. That is what they were for.',
    lore: 'Stood under the head of the nail for nine centuries. Still hold a charge.',
    planes: ['under'], families: ['under', 'seal'], minDepth: 8, sources: ['warden', 'unique'],
  },
  {
    id: 'embernails', slotType: 'shoes', kind: 'shoes',
    name: 'the Wastes\' Ember-Nails',
    glyph: ']', color: '#ff8a3c',
    bonuses: { mom: 2, dmg: 2 },
    note: 'They tick. The farrier will not take them back.',
    lore: 'Health, Safety & Immolation never approved a hot shoeing. The Wastes did.',
    planes: ['fire'], families: ['fire', 'kiln'], sources: ['loot', 'unique', 'shatter'],
  },
];

export const ARTIFACT_BY_ID = Object.fromEntries(NAMED_ARTIFACTS.map((d) => [d.id, d]));

function bag(rng) {
  return rng && typeof rng === 'function' ? rng : Math.random;
}

export function instantiateNamed(def) {
  if (!def) return null;
  return {
    uid: `art-${def.id}-${Math.floor(Math.random() * 1e6).toString(36)}`,
    artifactId: def.id,
    slotType: def.slotType,
    kind: def.kind,
    name: def.name,
    glyph: def.glyph,
    color: def.color,
    bonuses: Object.assign({}, def.bonuses || {}),
    use: def.use ? Object.assign({}, def.use) : null,
    relic: def.relic || null,
    unique: true,
    sworn: !!def.sworn,
    house: def.house || null,
    plane: (def.planes && def.planes[0]) || null,
    note: def.note || '',
    lore: def.lore || '',
  };
}

/**
 * Pick one unfound named artifact for this place and this kind of fall.
 * Family and plane weigh heavily. A unique or a warden prefers a piece
 * that belongs here. Returns a kit item, or null if the slate is exhausted.
 */
/**
 * Out of depth — the Ringil-on-50-feet pick. minDepth does not bind.
 * Deeper uniques are more likely; that is the joke.
 */
export function pickOutOfDepth(rng, ctx = {}) {
  const found = ctx.found instanceof Set ? ctx.found : new Set(ctx.found || []);
  const open = NAMED_ARTIFACTS.filter((d) => !found.has(d.id));
  if (!open.length) return null;
  const scored = open.map((d) => ({
    d,
    s: 1 + ((d.minDepth | 0) * 3) + ((d.sources && d.sources.includes('unique')) ? 2 : 0),
  }));
  const total = scored.reduce((a, row) => a + row.s, 0);
  let tick = bag(rng)() * total;
  for (const row of scored) {
    tick -= row.s;
    if (tick <= 0) return instantiateNamed(row.d);
  }
  return instantiateNamed(scored[scored.length - 1].d);
}

export function pickNamedArtifact(rng, ctx = {}) {
  const found = ctx.found instanceof Set ? ctx.found : new Set(ctx.found || []);
  const plane = ctx.planeId || '';
  const fam = ctx.family || plane;
  const depth = ctx.depth | 0;
  const source = ctx.source || 'loot';
  const open = NAMED_ARTIFACTS.filter((d) => !found.has(d.id));
  if (!open.length) return null;

  const scored = [];
  for (const d of open) {
    if (d.minDepth && depth + 1 < d.minDepth) continue;
    let s = 1;
    if (d.planes && d.planes.includes(plane)) s += 8;
    if (d.families && (d.families.includes(fam) || d.families.includes(plane))) s += 6;
    if (d.sources && d.sources.includes(source)) s += 4;
    if (!d.planes && !d.families) s += 2;
    scored.push({ d, s });
  }
  const pool = scored.length ? scored : open.map((d) => ({ d, s: 1 }));
  const best = pool.reduce((m, row) => Math.max(m, row.s), 0);
  const top = pool.filter((row) => row.s >= best - 2);
  const choice = top[Math.floor(bag(rng)() * top.length) % top.length];
  return instantiateNamed(choice.d);
}

export function artifactCount() {
  return NAMED_ARTIFACTS.length;
}

export function artifactsForFamily(fam) {
  return NAMED_ARTIFACTS.filter((d) =>
    (d.families && d.families.includes(fam)) || (d.planes && d.planes.includes(fam)));
}
