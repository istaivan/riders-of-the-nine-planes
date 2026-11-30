// beastforms.js - V1243_EVERY_BEAST (Riders 12.43, Claude Opus 5.5). EVERY MONSTER ON A TOTAL WAR FIELD IS ITS OWN BODY.
//
// Douglas, 2026-11-19: "although its better than before, a lot of monster opponents are still incorrectly showing as humanoid troop
// types in total war battles"; "fix the holes in the bestiary then! get that asset generation of their bodies to match the other high
// quality beast bodies too"; "the 'forms' should be re-used but ... their compositing should be so high quality that the player
// doesn't notice that the filled-in-ones are done differently from the original Aura AI models"; "check that monstrous kin still
// wear some kind of monstrous-livery with the coats of arms ... 'we now have monsters but they're kind of boring black and white'".
//
// MEASURED (_out/claude-v1243/bestiary_holes_probe.mjs): a plane's host on the field comes through cutaway.foeRank, which kept a
// foe's glyph, colour and name and nothing else; monsterstage.cast() sees a figure with job '' and no glyphOnly and draws it as
// MEN. Of the 3,271 types in data.js ENEMIES, 3,265 came onto the field as men (only the six Edge Beasts, cast by name, did not).
// Even cast, bestiary.creatureKind() by name puts 2,809 of them in the one generic 'beast' body.
//
// THE RULE: every plane enemy is a beast unless it is one of the roster's humans (HUMAN_FOES). Its BODY is chosen by what its name
// says it is (RULES, most specific first): one of Aura AI's 66 bodies where Aura made that shape (wolf, wraith, construct, vine,
// jelly, wisp, clerk, goblin, ogre, ...), else a house FORM from the polyasset forms shelf (bear, boar, rat, frog, bee, beetle, fish,
// serpent, bird, owl, cat, stag, horse, drake, bat, ox, elephant). A name that says nothing takes a body from its arcana's pool,
// by a hash of its type id (the same type, the same body, every time). Its COLOURS are its own card colour, through the card-ramp
// mapping 12.29 built for the mounts (monstermodels' luminance -> a tonal ramp), applied to Aura's bodies and the forms alike, so the
// two are finished by one process and the forms never stand apart. The form bodies are finished by finish(): a skin map on every
// flat part, an organic surface, baked occlusion (see finish()).
//
// Knob: setEveryBeast(false) = 12.42 (foes through foeRank are men again).

import * as MM from './monstermodels.js';
import * as KIT from '../polyasset/forms/bodykit.js';
import { WING_FRAMES } from './dragons.js';   // V1246_FLYING_DRAGONS
import { drawArmsRect } from './heraldry.js';   // V1243_BEAST_LIVERY - the house's coat on its beasts' standard

export const MARK = 'V1243_EVERY_BEAST';
let ON = true;
export function setEveryBeast(v) { ON = !!v; return ON; }
export function everyBeastOn() { return ON; }

/** The roster's people: a man in a fight is drawn as a man. (The nest peoples are their own species and are cast elsewhere.) */
export const HUMAN_FOES = new Set(['brigand']);
export function isHumanFoe(e) {
  if (!e) return true;
  if (e.kit || e.human) return true;
  return HUMAN_FOES.has(String(e.type || ''));
}

/** Every body a beast may wear: where it comes from, how tall it stands (in men), and its body plan (gesturecore). */
export const BODIES = Object.freeze({
  // Aura AI's own (Fable 5.1 / Tripo -> glTF, live/polyasset/models)
  wolf: { src: 'aura', tall: 1.15, plan: 'quad' }, wraith: { src: 'aura', tall: 1.9, plan: 'human' },
  construct: { src: 'aura', tall: 2.4, plan: 'colossus' }, vine: { src: 'aura', tall: 2.0, plan: 'serpent' },
  jelly: { src: 'aura', tall: 1.2, plan: 'blob' }, wisp: { src: 'aura', tall: 0.9, plan: 'self' },
  clerk: { src: 'aura', tall: 1.6, plan: 'human' }, goblin: { src: 'aura', tall: 1.05, plan: 'slight' },
  ogre: { src: 'aura', tall: 2.6, plan: 'brute' }, gloam: { src: 'aura', tall: 1.5, plan: 'human' },
  beast: { src: 'aura', tall: 1.6, plan: 'quad' }, lizard: { src: 'aura', tall: 1.5, plan: 'human' },
  troglodyte: { src: 'aura', tall: 1.5, plan: 'bestial' }, beastman: { src: 'aura', tall: 1.7, plan: 'bestial' },
  // the house forms (polyasset forms shelf, bodykit), finished to stand among Aura's
  'form-bear': { src: 'form', recipe: 'bear', tall: 1.5, plan: 'quad', fur: true },
  'form-boar': { src: 'form', recipe: 'boar', tall: 1.0, plan: 'quad', fur: true },
  'form-rat': { src: 'form', recipe: 'rat', tall: 0.6, plan: 'quad', fur: true },
  'form-frog': { src: 'form', recipe: 'frog', tall: 0.7, plan: 'quad' },
  'form-bee': { src: 'form', recipe: 'bee', tall: 0.8, plan: 'winged' },
  'form-beetle': { src: 'form', recipe: 'beetle', tall: 0.75, plan: 'quad' },
  'form-fish': { src: 'form', recipe: 'fish', tall: 0.8, plan: 'serpent' },
  'form-serpent': { src: 'form', recipe: 'serpent', tall: 0.9, plan: 'serpent' },
  'form-roc': { src: 'form', recipe: 'roc', tall: 1.6, plan: 'winged' },
  'form-owl': { src: 'form', recipe: 'owl', tall: 1.0, plan: 'winged' },
  'form-greatcat': { src: 'form', recipe: 'greatcat', tall: 1.2, plan: 'quad', fur: true },
  'form-stag': { src: 'form', recipe: 'stag', tall: 1.7, plan: 'quad', fur: true },
  'form-horse': { src: 'form', recipe: 'horse', tall: 1.7, plan: 'quad', fur: true },
  'form-drake': { src: 'form', recipe: 'drake', tall: 2.0, plan: 'winged' },
  'form-dragon': { src: 'form', recipe: 'dragon', tall: 2.8, plan: 'winged', flies: true },   // V1246_FLYING_DRAGONS
  'form-wyvern': { src: 'form', recipe: 'wyvern', tall: 2.3, plan: 'winged', flies: true },   // V1246_FLYING_DRAGONS
  'form-amphiptere': { src: 'form', recipe: 'amphiptere', tall: 2.1, plan: 'winged', flies: true },   // V1246_FLYING_DRAGONS
  'form-salamander': { src: 'form', recipe: 'salamander', tall: 1.4, plan: 'serpent' },   // V1246_TAIL_FIELD
  'form-batbeast': { src: 'form', recipe: 'batbeast', tall: 1.3, plan: 'winged', fur: true },
  'form-cow': { src: 'form', recipe: 'cow', tall: 1.6, plan: 'quad', fur: true },
  'form-elephant': { src: 'form', recipe: 'elephant', tall: 3.0, plan: 'colossus' },
  'form-griffon': { src: 'form', recipe: 'griffon', tall: 1.8, plan: 'winged' },
  // V1247_SHELF_GAPS - 12 shelf gap forms closing FORMS_GAPS top ranks & Riders bestiary misses
  'form-squirrel': { src: 'form', recipe: 'squirrel', tall: 0.7, plan: 'quad', fur: true },
  'form-moth': { src: 'form', recipe: 'moth', tall: 0.9, plan: 'winged', flies: true, fur: true },
  'form-raven': { src: 'form', recipe: 'raven', tall: 1.0, plan: 'winged', flies: true },
  'form-crab': { src: 'form', recipe: 'crab', tall: 1.1, plan: 'quad' },
  'form-camel': { src: 'form', recipe: 'camel', tall: 2.0, plan: 'quad', fur: true },
  'form-hare': { src: 'form', recipe: 'hare', tall: 0.8, plan: 'quad', fur: true },
  'form-goat': { src: 'form', recipe: 'goat', tall: 1.25, plan: 'quad', fur: true },
  'form-swan': { src: 'form', recipe: 'swan', tall: 1.1, plan: 'winged', flies: true },
  'form-hydra': { src: 'form', recipe: 'hydra', tall: 2.5, plan: 'serpent' },
  'form-scorpion': { src: 'form', recipe: 'scorpion', tall: 1.15, plan: 'quad' },
  'form-gargoyle': { src: 'form', recipe: 'gargoyle', tall: 1.75, plan: 'winged', flies: true },
  'form-leviathan': { src: 'form', recipe: 'leviathan', tall: 2.8, plan: 'serpent' },
});
export const FORM_IDS = Object.freeze(Object.keys(BODIES).filter((k) => BODIES[k].src === 'form'));

// What the name says it is, most specific first. Words are matched whole-ish on the lower-cased name + type id.
// A rule word matches a whole word or the END of one (English compounds put the noun last: shiverfish, trenchmaw, pistonhound), and
// takes a plural. A few short words that would end too many others (ray, eel, ram, ox, cur, rat, cat, imp ...) match whole words only.
const WHOLE = new Set(['ray', 'eel', 'ram', 'ox', 'cur', 'rat', 'cat', 'jay', 'mole', 'asp', 'nag', 'cob', 'yak', 'gel', 'imp', 'hare', 'goat', 'crab', 'moth', 'swan', 'flea']);
const W = (s) => {
  const words = s.split('|'), tail = words.filter((w) => !WHOLE.has(w)), whole = words.filter((w) => WHOLE.has(w));
  const parts = [];
  if (tail.length) parts.push(`(${tail.join('|')})(e?s)?($|[^a-z])`);
  if (whole.length) parts.push(`(^|[^a-z])(${whole.join('|')})(e?s)?($|[^a-z])`);
  return new RegExp(parts.join('|'), 'i');
};
export const RULES = Object.freeze([
  // the undead and the shades
  ['wraith', W('wraith|ghost|ghast|wight|ghoul|revenant|spectre|specter|shade|haunt|lich|banshee|phantom|mourner|hollow|grave|crypt|bone|skelet|corpse|dead|night ?marcher|unheaded|reaper')],
  // the made things
  ['construct', W('golem|construct|automaton|cog|piston|gear|engine|clockwork|husk|statue|stone|ordinance|governor|harness|dummy|anvil|forge ?knight|iron')],
  // the clerks of the Outer planes
  ['clerk', W('clerk|scribe|auditor|notary|registrar|ledger|keeper|writ|stamp|folio|index|filing|file|margin|tally|quorum|register|record|brief|cipher|errat|protocol|forms?')],
  // the green and the growing
  ['vine', W('vine|root|thorn|briar|bramble|tree|treant|weald|hedge|seed|moss|fungus|mould|mold|spore|reed|creeper')],
  ['jelly', W('ooze|jelly|slime|spill|blob|sludge|puddle|stain|gel')],
  ['wisp', W('wisp|light|lantern|mote|spark|flare|glimmer|will-o|galemote|ember ?spirit|kindlight')],
  // beasts the shelf has a form for
  ['form-gargoyle', W('gargoyle')],   // V1247_SHELF_GAPS
  ['form-batbeast', W('bat')],
  ['form-moth', W('moth')],   // V1247_SHELF_GAPS
  ['form-bee', W('wasp|bee|hornet|fly|gnat|midge|mantis|dragonfly|locust|drone|swarm|stinger')],
  ['form-scorpion', W('scorpion')],   // V1247_SHELF_GAPS
  ['form-crab', W('crab|lobster|crustace|isopod')],   // V1247_SHELF_GAPS
  ['form-beetle', W('beetle|crawler|spider|tick|mite|louse|roach|scarab|carapace|chitin|centipede|millipede|flea')],
  ['form-wyvern', W('wyvern')],   // V1246_FLYING_DRAGONS
  ['form-amphiptere', W('amphiptere')],   // V1246_FLYING_DRAGONS
  ['form-dragon', W('dragon')],   // V1246_FLYING_DRAGONS
  ['form-hydra', W('hydra')],   // V1247_SHELF_GAPS
  ['form-leviathan', W('leviathan')],   // V1247_SHELF_GAPS
  ['form-drake', W('drake|wyrling|wyrm')],
  ['form-salamander', W('salamander|lindworm|lindwyrm')],   // V1246_TAIL_FIELD
  ['form-griffon', W('griffon|gryphon')],
  ['form-serpent', W('serpent|snake|worm|eel|grub|naga|asp|adder|viper|leech|lamprey|maw|larva|slug|snail')],
  ['form-fish', W('fish|shark|pike|carp|angler|ray|whale|kraken|squid')],
  ['form-frog', W('frog|toad|newt')],
  ['form-squirrel', W('squirrel|chipmunk')],   // V1247_SHELF_GAPS
  ['form-hare', W('hare|rabbit|bunny')],   // V1247_SHELF_GAPS
  ['form-rat', W('rat|mouse|vole|shrew|ferret|weasel|stoat|mole')],
  ['form-boar', W('boar|hog|swine|warthog')],
  ['form-cow', W('ox|bull|aurochs|cow|bison|yak|buffalo')],
  ['form-camel', W('camel|dromedary')],   // V1247_SHELF_GAPS
  ['form-elephant', W('elephant|mammoth|mastodon|behemoth')],
  ['form-bear', W('bear|ursine|badger')],
  ['form-greatcat', W('cat|lion|lynx|panther|tiger|sabre|saber|leopard|puma|cougar|jaguar')],
  ['form-goat', W('goat|ram|ibex|sheep')],   // V1247_SHELF_GAPS
  ['form-stag', W('stag|hart|elk|deer|moose|antelope')],
  ['form-horse', W('horse|steed|mare|stallion|cob|pony|nag|charger|kelpie')],
  ['form-owl', W('owl')],
  ['form-raven', W('raven|crow|rook|magpie|jay|shrike')],   // V1247_SHELF_GAPS
  ['form-swan', W('swan|goose|heron|duck|gull|dove')],   // V1247_SHELF_GAPS
  ['form-roc', W('bird|hawk|eagle|vulture|kite|falcon|roc|harpy')],
  // the rest of the bestiary's kinds
  ['wolf', W('wolf|hound|cur|dog|jackal|hyena|fox')],
  ['ogre', W('ogre|troll|giant|brute|mauler|colossus|titan|hulk|juggernaut')],
  ['goblin', W('goblin|imp|kobold|gremlin|sprite|pixie|fae|homunculus|ling')],
  ['lizard', W('lizard|gecko|skink|basilisk|newt-man|lizardman')],
  ['troglodyte', W('troglodyte|cave ?man|deep ?one|lurker|crawler-man')],
  ['beastman', W('beastman|minotaur|satyr|centaur|knight|rider|lancer|warden|lord|prince|king|queen')],
]);

/** By arcana, the bodies a name that says nothing may wear (a hash of its type picks one, the same every time). */
export const POOLS = Object.freeze({
  ember: ['form-drake', 'form-boar', 'form-beetle', 'beast', 'form-greatcat', 'ogre'],
  rime: ['form-bear', 'form-stag', 'wolf', 'form-owl', 'form-serpent', 'beast'],
  umbra: ['wraith', 'gloam', 'form-batbeast', 'form-rat', 'beast', 'form-serpent'],
  verdure: ['vine', 'form-boar', 'form-frog', 'beast', 'form-stag', 'form-beetle'],
  aether: ['wisp', 'construct', 'clerk', 'form-roc', 'jelly', 'beast'],
});
const POOL_ANY = ['beast', 'wolf', 'form-bear', 'form-boar', 'form-beetle', 'wraith', 'ogre', 'form-serpent'];

function hashStr(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }

/** The body a monster figure wears (a key of BODIES). Pure: the same figure, the same body. */
export function bodyOf(fig) {
  if (!fig) return 'beast';
  const name = `${String(fig.name || '').toLowerCase()} ${String(fig.type || '').toLowerCase()}`;
  const rawName = String(fig.name || '').toLowerCase();
  // V1246_FLYING_DRAGONS / V1247_SHELF_GAPS - English prepositional/relative titles ("the Drake of Every Filing", "the Hare With a Writ") carry their head noun BEFORE the preposition
  const preOf = rawName.split(/ (?:of|with|who|that|in|under) /)[0];
  const words = preOf.split(/[^a-z-]+/).filter((w) => w && !/^(the|a|an|of|with|that|who|is|to|for|in|on|and)$/.test(w));
  const head = words.length ? words[words.length - 1] : '';
  if (head) for (const [body, re] of RULES) if (re.test(head)) return body;   // the head noun first: "the Folio Drake" / "the Drake of Every Filing" is a drake
  for (const [body, re] of RULES) if (re.test(name)) return body;
  const pool = POOLS[String(fig.arcana || '')] || POOL_ANY;
  return pool[hashStr(String(fig.type || fig.name || '')) % pool.length];
}

// ---- the colours: the card's own colour through a tonal ramp (monstermodels V1229_CARD_RAMP), darkest first ---------------------
const hexRgb = (h) => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); const n = m ? parseInt(m[1], 16) : 0xa08a6a; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const RAMPS = new Map();
/** A six-stop ramp from one card colour (shadow to highlight, hue kept), or null; `keep` lets a share of the body's own colours through. */
export function rampOf(color, keep = KEEP) {
  if (!color) return null;
  const k = `${String(color).toLowerCase()}|${keep}`;
  if (RAMPS.has(k)) return RAMPS.get(k);
  const c = hexRgb(color), black = [12, 10, 14], white = [255, 250, 240];
  const rgb = [mixRgb(c, black, 0.82), mixRgb(c, black, 0.6), mixRgb(c, black, 0.36), mixRgb(c, black, 0.12), c, mixRgb(c, white, 0.38)];
  const r = { key: 'beast' + k, rgb, keep };
  RAMPS.set(k, r);
  return r;
}
/** The share of the body's own rendered colour kept under the ramp (eyes, teeth, claws keep a little of themselves). */
export const KEEP = 0.28;

// ---- the forms, finished: the polyasset forms shelf, then the surface Aura's bodies have ------------------------------------------
const SHELF = new Map();
export function useShelf(doc) { SHELF.clear(); for (const r of (doc && doc.recipes) || []) SHELF.set(r.id, r); return SHELF.size; }
export function shelfReady() { return SHELF.size > 0; }
if (typeof document !== 'undefined' && typeof fetch === 'function') {
  fetch('./polyasset/forms/recipes.json').then((r) => (r.ok ? r.json() : null)).then((d) => { if (d) useShelf(d); }).catch(() => { /* the Aura bodies stand */ });
}

const TEX = new Map();
/** A grey detail map (mottle, grain and pores) a material's colour multiplies: the texture density of a Tripo body's skin. */
function detailTex(T, kind) {
  if (TEX.has(kind)) return TEX.get(kind);
  let tex = null;
  try {
    const n = 128, c = document.createElement('canvas'); c.width = n; c.height = n;
    const x = c.getContext('2d'); let s = hashStr(kind) || 1;
    const rnd = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
    x.fillStyle = '#dcdcdc'; x.fillRect(0, 0, n, n);
    for (let i = 0; i < 260; i++) {   // the mottle: soft blotches a little darker and a little lighter than the ground
      const r = 3 + rnd() * 11, v = Math.round(150 + rnd() * 105); x.fillStyle = `rgba(${v},${v},${v},0.42)`;
      x.beginPath(); x.arc(rnd() * n, rnd() * n, r, 0, Math.PI * 2); x.fill();
    }
    const grain = kind === 'shell' ? 900 : 2200;   // the grain: pores on a hide, fine flecks on a shell
    for (let i = 0; i < grain; i++) { const v = Math.round(150 + rnd() * 105); x.fillStyle = `rgba(${v},${v},${v},0.5)`; x.fillRect(rnd() * n, rnd() * n, 1, 1); }
    if (kind === 'shell') {   // plates: a shell reads by its seams
      x.strokeStyle = 'rgba(90,90,90,0.45)'; x.lineWidth = 1;
      for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(0, (i + 0.5) * n / 9); x.bezierCurveTo(n * 0.3, (i + 0.2) * n / 9, n * 0.7, (i + 0.8) * n / 9, n, (i + 0.5) * n / 9); x.stroke(); }
    }
    tex = new T.CanvasTexture(c);
    tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(3, 3);
    if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace;
  } catch (_) { tex = null; }
  TEX.set(kind, tex);
  return tex;
}
export const FINISH = Object.freeze({
  seg: [40, 28],          // a body's spheres are rebuilt this fine before they are sculpted (bodykit builds them 18 x 12)
  mass: 0.09,             // broad muscle masses, of the body's height (low-frequency noise); 0.045 did not read at sprite size
  clump: 0.03,            // the fine clumping of a hide or a coat (high-frequency noise)
  massFreq: 2.2, clumpFreq: 9,
  tufts: 560,             // tufts across a furred body's masses, at most (one merged mesh: one draw)
  tuftLen: 0.034, tuftWidth: 0.02, tuftFlat: 0.35, tuftMin: 0.05,   // short flat blades lying back (MEASURED: 7.5% cones read as quills)
  aoFloor: 0.5, aoBelly: 0.5,
});
// ---- value noise in 3D, for the sculpt (an integer hash on the lattice, smoothstep between) ----
function h3(x, y, z) { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1440662683)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
const sstep = (t) => t * t * (3 - 2 * t);
function noise3(x, y, z) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sstep(x - xi), yf = sstep(y - yi), zf = sstep(z - zi);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => h3(xi + dx, yi + dy, zi + dz);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), xf), L(c(0, 1, 0), c(1, 1, 0), xf), yf), L(L(c(0, 0, 1), c(1, 0, 1), xf), L(c(0, 1, 1), c(1, 1, 1), xf), yf), zf);
}
function fbm(x, y, z) { return (noise3(x, y, z) + 0.5 * noise3(x * 2.03, y * 2.03, z * 2.03) + 0.25 * noise3(x * 4.07, y * 4.07, z * 4.07)) / 1.75 * 2 - 1; }

/**
 * Finish a built form so it stands among Aura's bodies. MEASURED (beast_tour.js A): 12.43's first finish (a 1.2% lump and a fine detail
 * map) left the round-bodied forms (bear, boar, rat, frog, cat) reading as smooth toys beside Aura's sculpted bodies at sprite size.
 * (1) the SCULPT: every sphere rebuilt fine (FINISH.seg) and displaced along its normal by world-space noise - broad masses
 * (FINISH.mass) and fine clumping (FINISH.clump) - so neighbouring parts meet on one surface; (2) the SILHOUETTE: a furred body
 * (bodykit's coat, which carries its fur map) grows FINISH.tufts tufts over its masses, pointing out and down, merged into one mesh;
 * (3) the SKIN: every flat part takes a mottled detail map; (4) OCCLUSION baked into vertex colours, darker to the belly and the ground.
 * Done once per body; the field draws the cached sprites.
 */
export function finish(T, grp, opt = {}) {
  if (!T || !grp) return grp;
  grp.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(grp);
  const y0 = box.min.y, h = Math.max(1e-3, box.max.y - box.min.y);
  const v = new T.Vector3(), n = new T.Vector3(), wv = new T.Vector3(), wn = new T.Vector3();
  const tuftAt = [];   // [world point, world normal, material] for the fur
  const meshes = [];
  grp.traverse((o) => { if (o.isMesh && o.geometry && o.geometry.getAttribute) meshes.push(o); });
  let furArea = 0;
  for (const o of meshes) {
    const mat = Array.isArray(o.material) ? null : o.material;
    // a glowing part (an eye, a rim) has a non-black emissive. MEASURED: testing emissiveIntensity (a standard material's defaults to 1)
    // held every part out, so 12.43's first finish laid no skin and grew no tufts (beast_tour: bear F0)
    const glowing = !!(mat && mat.emissive && (mat.emissive.r + mat.emissive.g + mat.emissive.b) > 0.001);
    const furred = !!opt.fur && !!(mat && !glowing && mat.metalness < 0.15);   // a furred BODY (BODIES.fur): its hide, not its claws or horn
    if (mat && !mat.map && !glowing) { mat.map = detailTex(T, mat.metalness > 0.15 ? 'shell' : 'hide'); }
    if (mat) { mat.vertexColors = true; mat.needsUpdate = true; }
    const sphere = o.geometry.type === 'SphereGeometry' && (!o.geometry.parameters || o.geometry.parameters.radius === 1);
    o.geometry = sphere ? new T.SphereGeometry(1, FINISH.seg[0], FINISH.seg[1]) : o.geometry.clone();
    const pos = o.geometry.getAttribute('position'), norms = o.geometry.getAttribute('normal');
    if (!pos) continue;
    const s = new T.Vector3(); o.getWorldScale(s);
    const nm = new T.Matrix3().getNormalMatrix(o.matrixWorld);
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      wv.copy(v).applyMatrix4(o.matrixWorld);
      if (norms) { n.fromBufferAttribute(norms, i); wn.copy(n).applyMatrix3(nm).normalize(); } else { n.set(0, 1, 0); wn.set(0, 1, 0); }
      if (sphere && norms && !glowing) {   // V1246_SCULPT_CLAMP - never distort glowing eyes or inflate small brow/claw spheres past 32% of their own radius
        const minS = Math.min(s.x, s.y, s.z);
        if (minS >= 0.03) {
          const p = wv.clone().multiplyScalar(1 / h);
          const rawD = h * (FINISH.mass * fbm(p.x * FINISH.massFreq, p.y * FINISH.massFreq, p.z * FINISH.massFreq)
            + (furred ? 1.6 : 1) * FINISH.clump * fbm(p.x * FINISH.clumpFreq + 17, p.y * FINISH.clumpFreq + 5, p.z * FINISH.clumpFreq + 11));
          const maxD = minS * 0.32;
          const d = Math.max(-maxD, Math.min(maxD, rawD));
          const along = Math.max(1e-4, Math.hypot(s.x * n.x, s.y * n.y, s.z * n.z));   // world length of one local unit along the normal
          v.addScaledVector(n, d / along); pos.setXYZ(i, v.x, v.y, v.z);
        }
      }
      const up = Math.max(0, Math.min(1, (wv.y - y0) / h));
      const facing = Math.max(-1, Math.min(1, wn.y));
      const ao = Math.max(FINISH.aoFloor, Math.min(1, FINISH.aoFloor + (1 - FINISH.aoFloor) * Math.pow(up, 0.55)))
        * (facing < 0 ? 1 - FINISH.aoBelly * -facing * (1 - up * 0.6) : 1);
      cols[i * 3] = ao; cols[i * 3 + 1] = ao; cols[i * 3 + 2] = ao;
    }
    pos.needsUpdate = true;
    o.geometry.setAttribute('color', new T.BufferAttribute(cols, 3));
    o.geometry.computeVertexNormals();
    if (sphere && furred && Math.min(s.x, s.y, s.z) >= FINISH.tuftMin * h) { const a = (s.x * s.y + s.y * s.z + s.z * s.x); furArea += a; tuftAt.push({ o, mat, a }); }
  }
  // the tufts: spread over the furred masses by area, out along the surface and drooping, one merged mesh
  if (tuftAt.length && furArea > 0) {
    const cone = new T.ConeGeometry(1, 1, 5, 1, false).toNonIndexed();   // closed: an open cone showed its dark inside
    cone.translate(0, 0.5, 0);
    const parts = [], m4 = new T.Matrix4(), q = new T.Quaternion(), upv = new T.Vector3(0, 1, 0);
    let seed = 7;
    const rnd = () => { seed = (Math.imul(seed, 1103515245) + 12345) | 0; return ((seed >>> 8) & 0xffff) / 65536; };
    for (const t of tuftAt) {
      const k = Math.max(4, Math.round(FINISH.tufts * t.a / furArea));
      const pos = t.o.geometry.getAttribute('position'), nr = t.o.geometry.getAttribute('normal');
      for (let j = 0; j < k; j++) {
        const i = Math.floor(rnd() * pos.count);
        wv.fromBufferAttribute(pos, i).applyMatrix4(t.o.matrixWorld);
        wn.fromBufferAttribute(nr, i).applyMatrix3(new T.Matrix3().getNormalMatrix(t.o.matrixWorld)).normalize();
        if (wn.y < -0.55) continue;   // none on the belly
        const dir = wn.clone().multiplyScalar(0.55).add(new T.Vector3(0, -0.75, -0.55)).normalize();   // lying back and down along the coat
        q.setFromUnitVectors(upv, dir);
        const L = h * FINISH.tuftLen * (0.6 + 0.8 * rnd()), W = h * FINISH.tuftWidth * (0.7 + 0.6 * rnd());
        m4.compose(wv.clone().addScaledVector(wn, -L * 0.3), q, new T.Vector3(W, L, W * FINISH.tuftFlat));
        const g = cone.clone(); g.applyMatrix4(m4); parts.push(g);
      }
    }
    if (parts.length) {
      let count = 0; for (const g of parts) count += g.getAttribute('position').count;
      const P = new Float32Array(count * 3), C = new Float32Array(count * 3); let off = 0;
      for (const g of parts) {
        const a = g.getAttribute('position');
        for (let i = 0; i < a.count; i++, off++) {
          P[off * 3] = a.getX(i); P[off * 3 + 1] = a.getY(i); P[off * 3 + 2] = a.getZ(i);
          const up = Math.max(0, Math.min(1, (a.getY(i) - y0) / h)), ao = FINISH.aoFloor + (1 - FINISH.aoFloor) * Math.pow(up, 0.55);
          C[off * 3] = ao; C[off * 3 + 1] = ao; C[off * 3 + 2] = ao;
        }
      }
      const fur = new T.BufferGeometry();
      fur.setAttribute('position', new T.BufferAttribute(P, 3)); fur.setAttribute('color', new T.BufferAttribute(C, 3));
      fur.computeVertexNormals();
      const fm = tuftAt[0].mat.clone(); fm.vertexColors = true; fm.side = T.DoubleSide; fm.needsUpdate = true;
      const mesh = new T.Mesh(fur, fm);
      const inv = new T.Matrix4().copy(grp.matrixWorld).invert(); mesh.applyMatrix4(inv);
      grp.add(mesh);
      grp.userData.tufts = parts.length;
    }
  }
  grp.userData.finished = MARK;
  return grp;
}

/** Register every form body with monstermodels: built from the shelf and finished on the first draw, cached as Aura's are. */
let registered = 0;
export function register() {
  if (registered || !MM.registerBuilder) return registered;
  for (const id of FORM_IDS) {
    const B = BODIES[id];
    const frames = B.flies ? WING_FRAMES : ['fold'];
    for (const fr of frames) {
      const fid = fr === 'fold' ? id : `${id}~${fr}`;
      MM.registerBuilder(fid, { file: null, height: B.tall, by: `polyasset bodykit ${KIT.VERSION} + ${MARK} finish`, when: '2026-11-19' }, (T) => {
        const recipe = SHELF.get(B.recipe);
        if (!recipe) return null;
        const g = KIT.build(T, recipe, fr, { gain: 2.0 });
        return g ? finish(T, g, { fur: !!B.fur }) : null;
      });
    }
    registered++;
  }
  return registered;
}
register();

// ---- V1243_BEAST_LIVERY - a house's beasts wear its colours. MEASURED: the field computes each unit's livery and arms and handed them
// only to the men's sheets; a beast in a lord's service (nest kin in his army, a creature company) wore none. Now its lead body carries
// the house's standard (the coat itself, painted once into a cached banner) and every body stands on a ring of the livery. A wild
// plane monster serves no house and carries nothing (the caller passes no arms). Knob setBeastLivery(false) = no standard, no ring.
let LIVERY_ON = true;
export function setBeastLivery(v) { LIVERY_ON = !!v; return LIVERY_ON; }
export function beastLiveryOn() { return LIVERY_ON; }
const BANNERS = new WeakMap();   // arms -> Map(size bucket -> canvas)
export const LIVERY = Object.freeze({ pole: 1.45, bannerW: 0.34, bannerH: 0.44, ring: 0.62, bucket: 4 });
function bannerOf(arms, w, h) {
  if (typeof document === 'undefined' || !arms || typeof arms !== 'object') return null;
  const k = `${Math.round(w / LIVERY.bucket)}x${Math.round(h / LIVERY.bucket)}`;
  let m = BANNERS.get(arms); if (!m) { m = new Map(); BANNERS.set(arms, m); }
  if (m.has(k)) return m.get(k);
  let c = null;
  try {
    const W = Math.max(6, Math.round(w)), H = Math.max(8, Math.round(h));
    c = document.createElement('canvas'); c.width = W; c.height = H + Math.round(H * 0.18);
    const x = c.getContext('2d');
    drawArmsRect(x, arms, 0, 0, W, H);
    x.fillStyle = 'rgba(0,0,0,0.0)';
    x.beginPath(); x.moveTo(0, H); x.lineTo(W / 2, H + Math.round(H * 0.18)); x.lineTo(W, H); x.closePath();   // the swallow-tail's point
    x.save(); x.clip(); drawArmsRect(x, arms, 0, 0, W, H + Math.round(H * 0.18)); x.restore();
  } catch (_) { c = null; }
  m.set(k, c);
  return c;
}
/** Paint a beast's livery: the ring under every body, the house's standard behind the lead body (k 0). Returns what it drew. */
export function paintLivery(ctx, u, k, cast, x, y, hBody, livery1, livery2, arms) {
  if (!LIVERY_ON || !ctx || !cast || cast.edge || !arms || !(hBody > 2)) return 0;
  const H = hBody * (cast.menTall || 1);
  ctx.save();
  ctx.globalAlpha = 0.7; ctx.strokeStyle = livery1 || '#c9a86a'; ctx.lineWidth = Math.max(1, H * 0.035);
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(3, H * 0.34) * LIVERY.ring * 1.4, Math.max(1.5, H * 0.07), 0, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  if ((k | 0) !== 0) return 1;
  const poleTop = y - H * LIVERY.pole, px = x - (u && u.dir < 0 ? -1 : 1) * H * 0.22;
  const bw = Math.max(6, H * LIVERY.bannerW), bh = Math.max(8, H * LIVERY.bannerH);
  ctx.save();
  ctx.strokeStyle = '#2a2018'; ctx.lineWidth = Math.max(1, H * 0.022);
  ctx.beginPath(); ctx.moveTo(px, y - H * 0.1); ctx.lineTo(px, poleTop); ctx.stroke();
  ctx.fillStyle = livery2 || '#ffd76a'; ctx.beginPath(); ctx.arc(px, poleTop, Math.max(1, H * 0.025), 0, Math.PI * 2); ctx.fill();
  const b = bannerOf(arms, bw, bh);
  if (b) ctx.drawImage(b, px, poleTop + H * 0.03, bw, bh * 1.18);
  else { ctx.fillStyle = livery1 || '#c9a86a'; ctx.fillRect(px, poleTop + H * 0.03, bw, bh); }
  ctx.restore();
  return 2;
}

// ---- V1243_TOSS_SQUAD - which walking bodies throw the men they kill, and what share (the rest fall where they stand). A club, a
// gore, a trunk throws; a bite, a lash, a claw does not. By body, then by kind (a nest warband's id is its species). Edge Beasts
// throw every man within their own cap (beastfx, 12.10), as before.
export const TOSS_SHARE = Object.freeze({
  ogre: 0.4, 'form-elephant': 0.55, 'form-bear': 0.25, 'form-boar': 0.3, 'form-cow': 0.3, 'form-stag': 0.25, construct: 0.35,
  beastman: 0.3, 'form-drake': 0.3, 'form-dragon': 0.4, 'form-wyvern': 0.25, 'form-amphiptere': 0.2, 'form-hydra': 0.35, 'form-leviathan': 0.4, 'form-camel': 0.2, 'form-goat': 0.15, 'form-griffon': 0.2, bugbear: 0.2,
});
export function tossShareOf(cast) {
  if (!cast) return 0;
  return TOSS_SHARE[cast.id] || TOSS_SHARE[cast.body] || TOSS_SHARE[cast.kind] || 0;
}

/** Stature and plan of a body, for monsterstage.cast. */
export function talls(body) { return (BODIES[body] && BODIES[body].tall) || 1.6; }
export function planOfBody(body) { return (BODIES[body] && BODIES[body].plan) || 'quad'; }

export function selfCheck() {
  const p = [];
  for (const [b, re] of RULES) { if (!BODIES[b]) p.push(`rule body ${b} is not a body`); if (!(re instanceof RegExp)) p.push(`rule ${b} is not a pattern`); }
  for (const [a, pool] of Object.entries(POOLS)) for (const b of pool) if (!BODIES[b]) p.push(`pool ${a}: ${b} is not a body`);
  const want = { 'dire wolf': 'wolf', 'frost moth': 'form-moth', 'gloam rat': 'form-rat', 'salt revenant': 'wraith', 'floe golem': 'construct',
    'strangle-vine': 'vine', 'shiverfish': 'form-fish', 'the Kitchen Ooze': 'jelly', 'node wisp': 'wisp', 'under-clerk': 'clerk',
    'ember wasp': 'form-bee', 'the Folio Drake': 'form-drake', 'the Sworn Bat': 'form-batbeast', 'slag brute': 'ogre', 'ash imp': 'goblin',
    'the Hare With a Writ': 'form-hare', 'the Tithe-Sheep': 'form-goat', 'bark shrike': 'form-raven', 'gloam gargoyle': 'form-gargoyle',
    'the Hoar-Leviathan': 'form-leviathan', 'hydra': 'form-hydra', 'desert scorpion': 'form-scorpion', 'red squirrel': 'form-squirrel' };
  for (const [name, body] of Object.entries(want)) { const got = bodyOf({ name, type: name.replace(/\W/g, '') }); if (got !== body) p.push(`"${name}" wears ${got}, not ${body}`); }
  if (bodyOf({ name: 'a quorum', type: 'quorum', arcana: 'aether' }) !== bodyOf({ name: 'a quorum', type: 'quorum', arcana: 'aether' })) p.push('bodyOf is not stable');
  if (!isHumanFoe({ type: 'brigand' }) || isHumanFoe({ type: 'wolf' }) || !isHumanFoe({ type: 'x', kit: {} })) p.push('isHumanFoe');
  const r = rampOf('#ff6a3c');
  if (!r || r.rgb.length !== 6 || !(r.rgb[0][0] < r.rgb[5][0])) p.push('rampOf is not darkest first');
  if (rampOf(null) !== null) p.push('rampOf(null)');
  setEveryBeast(false); const off = !everyBeastOn(); setEveryBeast(true);
  if (!off || !everyBeastOn()) p.push('setEveryBeast');
  if (talls('form-elephant') <= talls('form-rat') || planOfBody('form-drake') !== 'winged') p.push('talls/planOfBody');
  setBeastLivery(false); const lv = paintLivery({}, {}, 0, { menTall: 1 }, 0, 0, 40, '#f00', '#ff0', {}) === 0; setBeastLivery(true);   // V1243_BEAST_LIVERY
  if (!lv || paintLivery(null, {}, 0, {}, 0, 0, 40) !== 0 || paintLivery({}, {}, 0, { edge: true }, 0, 0, 40, '#f00', '#ff0', {}) !== 0) p.push('paintLivery draws where it should not');
  return p;
}
