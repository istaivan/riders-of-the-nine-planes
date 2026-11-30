// ============================================================================
// CLASS ICONS — a tiny, tellable figure for every kind of soldier, school and
// the rider, the way the 8-bit Famicom status screens drew a class. v11.54.
//
// Douglas, 2026-10-21: "variegated portraiture that is fairly simple but
// tastefully distinct like the class icons of the characters in the status
// screen of 8-bit Famicom like Final Fantasy 1J thru 3J."
//
// ── THE RULES OF THE SET ──────────────────────────────────────────────────
//   16 x 16, four inks and a clear: '.' clear · 'd' dark · 'm' mid · 'l' light
//   · 'a' accent. Every icon is a figure facing three-quarters left, feet on
//   row 15, head in rows 1-5, so the set reads as one hand drew it. The thing
//   that tells the class is in the hands or on the head, never a caption.
//   The inks are chosen per palette (the house's field for 'm', its charge
//   for 'a'), so the same icon wears any livery.
//
// ── THE CONTRACT ──────────────────────────────────────────────────────────
//   ICONS                       id -> 16 rows of 16 chars
//   iconFor(id)                 the rows, or the foot soldier's when unknown
//   paint(ctx, id, x, y, size, palette)   draw one, scaled, from the recipe
//   ledgerBytes()               every icon as ONE SLD sprite ledger (polyasset
//                               Sprite Ledger, 4bpp, 8x8 tiles, deduplicated)
//   loadLedger() / useLedger()  the shipped ledger (fail-soft to the recipe)
//   PALETTES                    the default inks by side
// ============================================================================

export const SIZE = 16;
export const INKS = ['.', 'd', 'm', 'l', 'a'];

const I = (...rows) => rows;
export const ICONS = {
  // ---- the foot ----
  foot: I(
    '................',
    '......dddd......',
    '.....dllmld.....',
    '.....dlmmld.....',
    '......dmmd......',
    '....ddmmmmdd....',
    '...dmmammmmmd...',
    '...dmmammmmmd.a.',
    '...dmmammmmmd.a.',
    '....dmmmmmmd..a.',
    '....dmmddmmd..a.',
    '....dmd..dmd..a.',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  pike: I(
    '..........a.....',
    '..........l.....',
    '......dddda.....',
    '.....dllmla.....',
    '.....dlmmla.....',
    '......dmmda.....',
    '....ddmmmmaa....',
    '...dmmmmmmad....',
    '...dmmmmmmad....',
    '....dmmmmmad....',
    '....dmmddmad....',
    '....dmd..dad....',
    '....dmd..da.....',
    '....ddd..da.....',
    '...dddd..da.....',
    '..........a.....'),
  pavise: I(
    '................',
    '......dddd......',
    '.....dllmld.....',
    '.....dlmmld.....',
    '......dmmd......',
    '.aaaaaaaammdd...',
    '.ammmmmmammmmd..',
    '.ammaammammmmd..',
    '.ammaammammmmd..',
    '.ammmmmmammmmd..',
    '.ammmmmmaddmmd..',
    '.ammmmmma.dmd...',
    '.aaaaaaaa.dmd...',
    '..........ddd...',
    '.........dddd...',
    '................'),
  shock: I(
    '................',
    '......dddd...l..',
    '.....dddddd.ll..',
    '.....dlmmdd.l...',
    '......dmmd.ll...',
    '....ddmmmmdl....',
    '...dmmmmmmml....',
    '...dmmmmmmld....',
    '...dmmmmmlmd....',
    '....dmmmlmmd....',
    '....dmmdlmmd....',
    '....dmd.ddmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  // ---- the shot ----
  archer: I(
    '................',
    '......dddd......',
    '.....dllmld.a...',
    '.....dlmmld.a...',
    '......dmmd..a...',
    '....ddmmmmd.a...',
    '...dmmmmmmmla...',
    '...dmmmmmmlla...',
    '...dmmmmmlmla...',
    '....dmmmmmmla...',
    '....dmmddmmla...',
    '....dmd..dmda...',
    '....dmd..dmd.a..',
    '....ddd..ddd.a..',
    '...dddd..dddd...',
    '................'),
  crossbow: I(
    '................',
    '......dddd......',
    '.....dllmld.....',
    '.....dlmmld.....',
    '......dmmd......',
    '....ddmmmmdd....',
    '...dmmmmmmmmd...',
    '...dmmmmaaaaaa..',
    '...dmmmmmmdd.a..',
    '....dmmmmmd..a..',
    '....dmmddmmd.a..',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  sling: I(
    '..........a.a...',
    '......dddd.a....',
    '.....dllmla.....',
    '.....dlmmld.....',
    '......dmmd......',
    '....ddmmmmdd....',
    '...dmmmmmmmmd...',
    '...dmmmmmmmmd...',
    '...dmmmmmmmmd...',
    '....dmmmmmmd....',
    '....dmmddmmd....',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  javelin: I(
    '.............a..',
    '......dddd..a...',
    '.....dllmld.a...',
    '.....dlmmldl....',
    '......dmmdl.....',
    '....ddmmmml.....',
    '...dmmmmmmlmd...',
    '...dmmmmmlmmd...',
    '...dmmmmlmmmd...',
    '....dmmlmmmd....',
    '....dmlddmmd....',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  naphtha: I(
    '.........a.a....',
    '......dddd.a....',
    '.....dllmld.aa..',
    '.....dlmmld.aa..',
    '......dmmd.dmd..',
    '....ddmmmmddmd..',
    '...dmmmmmmmmmd..',
    '...dmmmmmmmmd...',
    '...dmmmmmmmmd...',
    '....dmmmmmmd....',
    '....dmmddmmd....',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  // ---- the magi and the schools ----
  magi: I(
    '...........aa...',
    '......dddd.aaa..',
    '.....dllmld.a...',
    '.....dlmmld.l...',
    '......dmmd..l...',
    '....ddmmmmd.l...',
    '...dmmmmmmmdl...',
    '...dmmmmmmmdl...',
    '...dmmmmmmmdl...',
    '...dmmmmmmmdl...',
    '...dmmmmmmmdl...',
    '...dmmmmmmmdl...',
    '...dmmmmmmmdl...',
    '...ddmmmmmdd....',
    '...ddddddddd....',
    '................'),
  chirurgy: I(
    '................',
    '......dddd......',
    '.....dllmld.....',
    '.....dlmmld.....',
    '......dmmd......',
    '....ddllllddaa..',
    '...dllllllld.a..',
    '...dllalllld.a..',
    '...dlaaalllda...',
    '....dllallld....',
    '....dllddlld....',
    '....dld..dld....',
    '....dld..dld....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  hedgecraft: I(
    '....a...a.......',
    '.....a.a.dddd...',
    '......a.dllmld..',
    '.....a..dlmmld..',
    '....a....dmmd...',
    '...a...ddmmmmdd.',
    '..a...dmmmmmmmmd',
    '..a...dmmmmmmmmd',
    '..a...dmmmmmmmmd',
    '..a....dmmmmmmd.',
    '..a....dmmddmmd.',
    '..a....dmd..dmd.',
    '..a....dmd..dmd.',
    '.......ddd..ddd.',
    '......dddd..dddd',
    '................'),
  plainsong: I(
    '................',
    '......dddd...a..',
    '.....dllmld.a.a.',
    '.....dlaald..a..',
    '......dmmd......',
    '....ddmmmmdd.a..',
    '...dmmmmmmmmda..',
    '...dmmmmmmmmd...',
    '...dmmmmmmmmd...',
    '....dmmmmmmd....',
    '....dmmddmmd....',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  ironwork: I(
    '................',
    '......dddd......',
    '.....dllmld.....',
    '.....dlmmld.....',
    '......dmmd..aaa.',
    '....ddmmmmdd.l..',
    '...dmmmmmmmmdl..',
    '...dmmmmmmmmdl..',
    '...dmmmmmmmmdl..',
    '....dmmmmmmdl...',
    '....dmmddmmdl...',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  beastspeech: I(
    '................',
    '......dddd......',
    '.....dllmld.....',
    '.....dlmmld.....',
    '......dmmd......',
    '....ddmmmmdd....',
    '...dmmmmmmmmd...',
    '...dmmmmmmmmd...',
    '...dmmmmmmmmd...',
    '....dmmmmmmd.a.a',
    '....dmmddmmd.aaa',
    '....dmd..dmd.ama',
    '....dmd..dmd.aaa',
    '....ddd..ddd.a.a',
    '...dddd..dddd...',
    '................'),
  precedent: I(
    '................',
    '......dddd......',
    '.....dllmld.....',
    '.....dlmmld.....',
    '......dmmd..llll',
    '....ddmmmmdd.lal',
    '...dmmmmmmmmdlal',
    '...dmmmmmmmmdlal',
    '...dmmmmmmmmdlll',
    '....dmmmmmmd....',
    '....dmmddmmd....',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  lamplight: I(
    '............a...',
    '......dddd.aaa..',
    '.....dllmldaaa..',
    '.....dlmmld.a...',
    '......dmmd..d...',
    '....ddmmmmd.d...',
    '...dmmmmmmmdd...',
    '...dmmmmmmmmd...',
    '...dmmmmmmmmd...',
    '....dmmmmmmd....',
    '....dmmddmmd....',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  drill: I(
    '................',
    '......dddd......',
    '.....dllmld.....',
    '.....dlmmld.....',
    '......dmmd......',
    '...ddddmmdddd...',
    '..dmmmmmmmmmmd..',
    '..dmmaaaaaammd..',
    '..dmmmmmmmmmmd..',
    '...dmmmmmmmmd...',
    '....dmmddmmd....',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  larceny: I(
    '................',
    '......dddd......',
    '.....ddddddd....',
    '.....dlddld.....',
    '......dmmd......',
    '....ddmmmmdd....',
    '...dmmmmmmmmd...',
    '...dmmmmmmmmd...',
    '...dmmmmmmmmda..',
    '....dmmmmmmd.a..',
    '....dmmddmmd.a..',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  vault: I(
    '................',
    '......dddd......',
    '.....dllmld.....',
    '.....dlmmld.....',
    '......dmmd......',
    '....ddmmmmdd....',
    '...dmmmmmmmmd...',
    '...dmaaaaaamd...',
    '...dmaddddamd...',
    '....daddddad....',
    '....daaaaaad....',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  // ---- the mounted, the engines, the lord, the rider ----
  horse: I(
    '................',
    '......dddd......',
    '.....dllmld.....',
    '.....dlmmld.....',
    '......dmmd......',
    '....ddmmmmdd....',
    '...dmmmmmmmmd...',
    '..ddmmmmmmmmdd..',
    '.dmmmmmmmmmmmmd.',
    '.dmmmmmmmmmmmmd.',
    '.dmmmmmmmmmmmmdd',
    '.ddmmdddddmmdd.d',
    '..dmd.....dmd...',
    '..dmd.....dmd...',
    '..ddd.....ddd...',
    '................'),
  flyers: I(
    '.a............a.',
    '.aa...dddd...aa.',
    '..aa.dllmld.aa..',
    '...aadlmmldaa...',
    '....aadmmdaa....',
    '....ddmmmmdd....',
    '...dmmmmmmmmd...',
    '...dmmmmmmmmd...',
    '...dmmmmmmmmd...',
    '....dmmmmmmd....',
    '....dmmddmmd....',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '................',
    '................'),
  siege: I(
    '..........a.....',
    '.........aa.....',
    '........aa......',
    '.......aa.......',
    '......aa........',
    '...ddddd........',
    '..dmmmmmd.......',
    '.dmmmmmmmddddd..',
    '.dmmmmmmmmmmmmd.',
    '.dmmmmmmmmmmmmd.',
    '..dmmmmmmmmmmd..',
    '..dd.dd..dd.dd..',
    '.dmd.dmd.dmd.dmd',
    '.dmd.dmd.dmd.dmd',
    '..d...d...d...d.',
    '................'),
  lord: I(
    '.....a.a.a......',
    '.....aaaaa......',
    '.....dllmld.....',
    '.....dlmmld.....',
    '......dmmd......',
    '....ddmmmmdd....',
    '...dmmammmmmd...',
    '...dmaaammmmd...',
    '...dmmammmmmd...',
    '....dmmmmmmd....',
    '....dmmddmmd....',
    '....dmd..dmd....',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
  rider: I(
    '......dddd......',
    '.....dllmld.a...',
    '.....dlmmld.a...',
    '......dmmd..a...',
    '....ddmmmmdda...',
    '...dmmmmmmmmd...',
    '..ddmmmmmmmmdd..',
    '.dmmmmmmmmmmmmd.',
    '.dmmmmmmmmmmmmd.',
    '.dmmmmmmmmmmmmdd',
    '.ddmmdddddmmdd.d',
    '..dmd.....dmd...',
    '..dmd.....dmd...',
    '..ddd.....ddd...',
    '................',
    '................'),
  levy: I(
    '................',
    '......dddd......',
    '.....dmmmmd.....',
    '.....dmmmmd.....',
    '......dmmd......',
    '....ddmmmmdd....',
    '...dmmmmmmmmd.l.',
    '...dmmmmmmmmd.l.',
    '...dmmmmmmmmd.l.',
    '....dmmmmmmd..l.',
    '....dmmddmmd..l.',
    '....dmd..dmd..l.',
    '....dmd..dmd....',
    '....ddd..ddd....',
    '...dddd..dddd...',
    '................'),
};

export const IDS = Object.keys(ICONS);
export const PALETTES = {
  left: { d: '#1a1c24', m: '#c9a86a', l: '#f4ecd8', a: '#ffd76a' },
  right: { d: '#1a1c24', m: '#8da4c4', l: '#e6eef8', a: '#b0c4de' },
  plain: { d: '#1a1c24', m: '#9fb0c0', l: '#e6e6f0', a: '#e8c268' },
};

export function iconFor(id) { return ICONS[id] || ICONS.foot; }

/** Paint one icon from its recipe (or from the ledger when loaded and asked), scaled to `size`. */
export function paint(ctx, id, x, y, size, palette) {
  const rows = iconFor(id);
  const pal = palette || PALETTES.plain;
  const px = size / SIZE;
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    const ch = rows[r][c];
    if (ch === '.' || !pal[ch]) continue;
    ctx.fillStyle = pal[ch];
    ctx.fillRect(x + c * px, y + r * px, px + 0.2, px + 0.2);
  }
}

// ---------------------------------------------------------------------------
// THE LEDGER — every icon as one SLD (polyasset Sprite Ledger), 4bpp, 8x8 tiles
// ---------------------------------------------------------------------------

const INK_INDEX = { '.': 0, d: 1, m: 2, l: 3, a: 4 };
/** The palette the ledger carries (RGBA): clear, dark, mid, light, accent in the plain inks. */
export const LEDGER_COLORS = [[0, 0, 0, 0], [26, 28, 36, 255], [159, 176, 192, 255], [230, 230, 240, 255], [232, 194, 104, 255]];

/** SLD1 bytes: one group 'classicons', every icon a 16x16 sprite of 2x2 tiles, tiles deduplicated. */
export function ledgerBytes() {
  const tiles = [], tileKey = new Map();
  const sprites = [];
  for (const id of IDS) {
    const rows = ICONS[id];
    const map = [];
    for (let ty = 0; ty < 2; ty++) for (let tx = 0; tx < 2; tx++) {
      const cell = new Uint8Array(64);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) cell[r * 8 + c] = INK_INDEX[rows[ty * 8 + r][tx * 8 + c]] | 0;
      const key = Array.from(cell).join(',');
      if (!tileKey.has(key)) { tileKey.set(key, tiles.length); tiles.push(cell); }
      map.push(tileKey.get(key));
    }
    sprites.push({ name: id, map });
  }
  const out = [];
  const u16 = (v) => out.push((v >> 8) & 255, v & 255);
  const u32 = (v) => out.push((v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255);
  const name = (s) => { out.push(s.length); for (const ch of s) out.push(ch.charCodeAt(0) & 127); };
  out.push(0x53, 0x4c, 0x44, 0x31, 1, 0, 8, 0);   // SLD1, version 1, flags 0 (no zlib), tile 8, pad
  u16(1);                                          // one group
  name('classicons');
  u16(LEDGER_COLORS.length); for (const c of LEDGER_COLORS) out.push(...c);
  u16(sprites.length);
  u32(tiles.length);
  out.push(4, 0);                                  // 4 bpp, pad
  for (const s of sprites) { name(s.name); u16(SIZE); u16(SIZE); u16(2); u16(2); }
  const payload = [];
  for (const t of tiles) for (let k = 0; k < 64; k += 2) payload.push((t[k] << 4) | t[k + 1]);
  for (const s of sprites) for (const m of s.map) payload.push((m >> 8) & 255, m & 255);
  u32(payload.length);
  return new Uint8Array(out.concat(payload));
}

let LEDGER = null, LOADING = null;
export const LEDGER_URL = './polyasset/classicons/classicons.sld';
export function useLedger(bank) { LEDGER = bank || null; }
export function ledger() { return LEDGER; }
export function loadLedger() {
  if (LEDGER || LOADING) return LOADING;
  const w = typeof window !== 'undefined' ? window : null;
  const dec = (w && w.decodeSLD) || (typeof globalThis !== 'undefined' && globalThis.decodeSLD);
  if (typeof fetch !== 'function' || typeof dec !== 'function') return null;
  LOADING = fetch(LEDGER_URL).then((r) => (r.ok ? r.arrayBuffer() : null)).then(async (b) => { if (b) LEDGER = await dec(new Uint8Array(b)); return LEDGER; }).catch(() => null);
  return LOADING;
}

export function selfCheck() {
  const problems = [];
  for (const [id, rows] of Object.entries(ICONS)) {
    if (rows.length !== SIZE || rows.some((r) => r.length !== SIZE)) problems.push(`${id} is not 16 x 16`);
    if (rows.some((r) => /[^.dmla]/.test(r))) problems.push(`${id} uses an ink outside the five`);
    const inked = rows.join('').replace(/\./g, '').length;
    if (inked < 30) problems.push(`${id} is nearly empty`);
    if (!/d|m/.test(rows[14] + rows[15] + rows[13])) problems.push(`${id} has no feet on the ground`);
  }
  if (IDS.length < 24) problems.push(`${IDS.length} icons, not the set`);
  const b = ledgerBytes();
  if (String.fromCharCode(...b.subarray(0, 4)) !== 'SLD1' || b[6] !== 8) problems.push('the ledger is not SLD1 with 8-px tiles');
  // the ledger reads back through the game's own decoder, when it is on the page
  const w = typeof window !== 'undefined' ? window : null;
  const parse = (w && w.parseSLD) || (typeof globalThis !== 'undefined' && globalThis.parseSLD);
  const asm = (w && w.assembleSLD) || (typeof globalThis !== 'undefined' && globalThis.assembleSLD);
  const blit = (w && w.blitSLD) || (typeof globalThis !== 'undefined' && globalThis.blitSLD);
  if (typeof parse === 'function' && typeof asm === 'function' && typeof blit === 'function') {
    try {
      const dir = parse(b); const bank = asm(dir, dir.payload);
      if (bank.groups[0].sprites.length !== IDS.length) problems.push('the ledger lost icons');
      const img = blit(bank, 'pike');
      const rows = ICONS.pike; let bad = 0;
      for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) { const o = (r * SIZE + c) * 4; const want = LEDGER_COLORS[INK_INDEX[rows[r][c]] | 0]; if (img.rgba[o] !== want[0] || img.rgba[o + 3] !== want[3]) bad++; }
      if (bad) problems.push(`the pike read back from the ledger differs in ${bad} pixels`);
    } catch (e) { problems.push(`the ledger does not read back: ${e.message}`); }
  }
  return problems;
}
