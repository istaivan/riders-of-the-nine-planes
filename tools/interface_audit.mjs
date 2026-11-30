// ============================================================================
// INTERFACE AUDIT — is every key the game PROMISES actually bound, and is
// every key it BINDS actually documented?
//
//   node tools/interface_audit.mjs
//   node tools/interface_audit.mjs --self-test
//
// WHY THIS EXISTS. This project has now found the same shape of defect five
// times in one week, each time in new clothes:
//
//   v3.90  `stepFolk` guarded on a method that never existed — nobody had ever
//          moved, in any version.
//   v4.10  91% of the polyglot graft was not in the build.
//   v4.20  the ILBM decoder was not in the glue's load list.
//   v4.30  eight companion blurbs promised abilities that were never wired.
//   v4.65  the longest command plate drew ninety pixels past its own panel.
//
// Every one of them was a PROMISE THE SOURCE MADE AND THE ARTEFACT DID NOT
// KEEP, and every one was invisible because nothing compared the two. The
// keyboard is the biggest surface in the game where that can happen quietly:
// `COMMANDS` and `REF_PLATES` in screens.js are a CONTRACT the player reads,
// and `onKey` in game.js is what actually happens. Nothing has ever checked
// that they agree.
//
// ── WHAT IS CHECKED ───────────────────────────────────────────────────────
//
//   1. PROMISED BUT NOT BOUND. A key documented in the reference or on a
//      plate, which `onKey` never mentions. This is the bad direction: the
//      player presses it, nothing happens, and they conclude the game is
//      broken — correctly.
//   2. BOUND BUT NOT PROMISED. A key that works and is written down nowhere.
//      Reported, not failed: some are deliberately unlisted (debug, aliases).
//   3. THE PANE CONTRACT. Every modal that owns the keyboard must offer a way
//      out, and every draw method that registers clickable rows must register
//      a key that `onKey` handles.
//
// Deliberately COARSE on multi-key rows ("1 – 6", "a–r") — it extracts the
// single characters it is sure about and leaves the rest alone. A false alarm
// here trains somebody to ignore the output, which is worse than not checking.
// ============================================================================
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const problems = [];
const fail = (m) => { problems.push(m); console.log('  FAIL    ' + m); };
const ok = (m) => console.log('  ok      ' + m);
const note = (m) => console.log('  ·       ' + m);

const screens = await import('../live/src/screens.js');
const gameSrc = await readFile(path.join(ROOT, 'live', 'src', 'game.js'), 'utf8');

/**
 * Pull the single keys out of a documented label.
 *
 * "H" -> H.  "M at a Seat" -> M.  "1 – 6" -> nothing (a range; handled by the
 * digit check below). "WASD / Arrows" -> nothing. Only a leading token that is
 * one character, or one character followed by a space, is trusted.
 */
function documentedKeys(label) {
  const out = new Set();
  const s = String(label || '').trim();
  if (!s) return out;
  // A leading single character that is a letter or punctuation we bind.
  const lead = s.match(/^([A-Za-z?[\]/])(?:\s|$)/);
  if (lead) out.add(lead[1]);
  // "ENTER on V" style: a capital standing alone anywhere early.
  const named = s.match(/^(ENTER|ESC|TAB|SPACE|Backspace)\b/i);
  if (named) out.add(named[1].toUpperCase());
  return out;
}

/** Every key `onKey` actually compares against. */
function boundKeys(src) {
  const out = new Set();
  for (const m of src.matchAll(/k === '((?:\\.|[^'])*)'/g)) out.add(m[1]);
  for (const m of src.matchAll(/'([A-Za-z0-9?[\]/])'\.indexOf\(k\)/g)) out.add(m[1]);
  // Digit and letter RANGES used as guards: /^[1-6]$/.test(k)
  for (const m of src.matchAll(/\^\[(\w)-(\w)\]\$/g)) {
    const a = m[1].charCodeAt(0), b = m[2].charCodeAt(0);
    for (let c = a; c <= b; c++) out.add(String.fromCharCode(c));
  }
  // '123456'.indexOf(k) and friends
  for (const m of src.matchAll(/'([0-9]{2,})'\.indexOf\(k\)/g)) {
    for (const ch of m[1]) out.add(ch);
  }
  for (const m of src.matchAll(/PACK_LETTERS\.indexOf\(k\)/g)) out.add('a');
  return out;
}

const bound = boundKeys(gameSrc);
console.log('interface audit — what the game promises against what it binds');
console.log('');
note(`onKey compares against ${bound.size} distinct keys`);

// ---------------------------------------------------------------------------
// 1. PROMISED BUT NOT BOUND. The direction that actually hurts a player.
// ---------------------------------------------------------------------------
{
  const promised = new Map();      // key -> where it was promised
  for (const [label] of screens.COMMANDS) {
    for (const k of documentedKeys(label)) {
      if (!promised.has(k)) promised.set(k, `COMMANDS "${label}"`);
    }
  }
  for (const plate of screens.REF_PLATES) {
    for (const [label] of plate.rows) {
      for (const k of documentedKeys(label)) {
        if (!promised.has(k)) promised.set(k, `${plate.title} "${label}"`);
      }
    }
  }
  // The named keys the extractor emits in upper case map onto what onKey sees.
  const ALIAS = { ENTER: 'Enter', ESC: 'Escape', TAB: 'Tab', SPACE: ' ',
                  BACKSPACE: 'Backspace' };
  const missing = [];
  for (const [k, where] of promised) {
    const real = ALIAS[k] || k;
    if (bound.has(real)) continue;
    // A promised LOWERCASE key is often bound only in its capital form and
    // vice versa; the game binds both for most. Accept either.
    if (bound.has(real.toLowerCase()) || bound.has(real.toUpperCase())) continue;
    missing.push(`${k} — promised by ${where}`);
  }
  if (missing.length) {
    fail(`${missing.length} documented key(s) that onKey never compares against:`);
    for (const m of missing.slice(0, 8)) console.log('             ' + m);
  } else {
    ok(`all ${promised.size} keys promised by the reference and the plates are bound`);
  }
}

// ---------------------------------------------------------------------------
// 2. BOUND BUT NOT PROMISED. Reported, never failed.
// ---------------------------------------------------------------------------
{
  const doc = (JSON.stringify(screens.COMMANDS) + JSON.stringify(screens.REF_PLATES));
  const quiet = [];
  for (const k of bound) {
    if (k.length !== 1) continue;                 // Escape/Enter/Arrow* etc.
    if (!/[A-Za-z]/.test(k)) continue;            // digits are documented as ranges
    // Case-insensitively: the game binds `m` and `M` for the same thing all
    // over, and flagging the lowercase half of a documented pair is crying
    // wolf. A false alarm trains somebody to ignore the output.
    const re = new RegExp(`(^|[^A-Za-z])${k}([^A-Za-z]|$)`, 'i');
    if (re.test(doc)) continue;
    quiet.push(k);
  }
  if (quiet.length) {
    note(`${quiet.length} bound key(s) appear nowhere in the reference: ${quiet.sort().join(' ')}`);
  } else {
    ok('every letter key the game binds is written down somewhere');
  }
}

// ---------------------------------------------------------------------------
// 3. THE PANE CONTRACT — no modal may trap you.
//
// Every `if (this.<pane>)` block that takes the keyboard in onKey must mention
// Escape. This is the rule v2.31's stability sweep established ("look for any
// flows where you cannot hit the ESC key"), and it has never been enforced by
// anything but memory.
// ---------------------------------------------------------------------------
{
  // NB the source is CRLF. The first version of this matched on `\n` alone,
  // found ZERO guards, and cheerfully reported "all 0 modals answer Escape" —
  // a check that is not looking, which is the exact failure this whole file
  // exists to catch. Newlines are normalised before matching, and finding no
  // guards at all is now itself a failure.
  const flat = gameSrc.split(String.fromCharCode(13)).join('');
  const onKey = flat.slice(flat.indexOf('  onKey('));
  const end = onKey.indexOf(String.fromCharCode(10) + '  }' + String.fromCharCode(10));
  const body = onKey.slice(0, end > 0 ? end : 60000);
  const guards = [...body.matchAll(
    /if \(this\.(\w+)\)\s*\{\s*\n\s*e\.preventDefault\(\);([\s\S]{0,900}?)\n    \}/g)];
  const trapped = [];
  for (const g of guards) {
    const name = g[1], block = g[2];
    if (/Escape/.test(block)) continue;
    // A block that CLEARS ITS OWN STATE unconditionally, or hands every key to
    // an answer function, is not a trap: any key at all gets you out. Six of
    // the eight the first version flagged were exactly this shape.
    if (new RegExp(`this\\.${name}\\s*=\\s*null`).test(block)) continue;
    // An answer function called as a STATEMENT (not inside an `if`) takes any
    // key: `this.settleClaim(k === 'y' || k === 'Y')` answers whatever you
    // press. The first version excluded exactly that shape by mistake and
    // reported the claim prompt as a trap.
    if (/^\s*this\.\w*(?:settle|resolve|answer|press)\w*\(/m.test(block)) continue;
    // A block that delegates to a *Key handler is checked at that handler.
    const del = block.match(/this\.(\w*Key)\(/);
    if (del) {
      const fn = gameSrc.slice(gameSrc.indexOf(`  ${del[1]}(`));
      if (/Escape/.test(fn.slice(0, 1400))) continue;
    }
    trapped.push(name);
  }
  if (!guards.length) {
    fail('the modal sweep matched NO keyboard-owning blocks — the check is not looking');
  } else if (trapped.length) {
    fail(`${trapped.length} modal(s) take the keyboard with no visible way out: ${trapped.join(', ')}`);
  } else {
    ok(`all ${guards.length} keyboard-owning modals answer Escape`);
  }
}

// ---------------------------------------------------------------------------
// 4. CLICKABLE ROWS MUST STAND FOR KEYS THAT EXIST.
//
// `menuHit(x, y, w, h, key)` registers a rectangle that stands for a
// KEYSTROKE. A row registered for a key onKey never handles looks clickable
// and is not — which is worse than not being clickable, and is exactly the bug
// v3.74 found in the town.
// ---------------------------------------------------------------------------
{
  const keys = new Set();
  for (const m of gameSrc.matchAll(/menuHit\([^;]*?,\s*'((?:\\.|[^'])*)'\s*\)/g)) keys.add(m[1]);
  for (const m of gameSrc.matchAll(/menuHit\([^;]*?,\s*String\((\w+)\s*\+\s*1\)\s*\)/g)) {
    for (const d of '123456789') keys.add(d);
  }
  const dead = [...keys].filter((k) => k.length === 1 && !bound.has(k)
                                    && !bound.has(k.toLowerCase()) && !bound.has(k.toUpperCase()));
  if (dead.length) {
    fail(`${dead.length} clickable row(s) stand for keys onKey does not handle: ${dead.join(' ')}`);
  } else {
    ok(`all ${keys.size} clickable row keys resolve to something onKey handles`);
  }
}

// ---------------------------------------------------------------------------
// 5. THE DIALOGUE IS CURRENT.
//
// A prompt that names a key must name a key that exists, and a page that
// describes a system must describe the system the game actually has. Checked
// as: every `pushLog`/`setMarchMsg` string that says "press X" or "X to ..."
// names a bound key.
// ---------------------------------------------------------------------------
{
  const said = new Set();
  for (const m of gameSrc.matchAll(/([A-Za-z]) to (?:take|accept|hand|ride|trade|keep|open|close|swear|treat|give|call|press|leave|answer)/g)) {
    said.add(m[1]);
  }
  const broken = [...said].filter((k) => !bound.has(k) && !bound.has(k.toLowerCase())
                                      && !bound.has(k.toUpperCase()));
  if (broken.length) {
    fail(`${broken.length} prompt(s) tell the player to press a key that is not bound: ${broken.join(' ')}`);
  } else {
    ok(`all ${said.size} keys named in prompts are bound`);
  }
}

// ---------------------------------------------------------------------------
// 5. EVERY MODAL PANE DRAWS A WAY OUT YOU CAN CLICK. (v5.00)
//
// Check 3 asks whether a modal ANSWERS Escape. This asks the other half: is
// there anything on screen to click. The two are different failures and only
// one of them was ever guarded — a pane that answers Escape and shows no
// control is a pane a mouse-first player is stuck in, and they will not think
// to press a key they were never told about.
//
// `drawCloseX` is the whole convention: it registers an ordinary menu row
// carrying 'Escape', so a click goes down exactly the path the keyboard uses.
// Nothing about closing a pane knows the mouse exists.
//
// A pane is counted as MODAL here if it paints a full-screen backdrop or a
// centred panel — that is what makes it a thing you are inside rather than a
// thing you are looking past. Panes that are deliberately transient (the boot
// splash, a cutscene beat, the shuffle, the ledger wipe) take any key at all
// and are exempt by name, with the reason attached to each.
// ---------------------------------------------------------------------------
{
  const TRANSIENT = {
    drawBoot: 'the boot sequence; it advances itself',
    drawShuffle: 'the mount shuffle; any key locks it',
    drawCutscene: 'a cutscene beat; space and r advance it',
    drawLedgerWipe: 'a confirmation that takes y or anything else',
    drawNaming: 'text entry; every glyph key is a character and ESC is the way out',
  };
  const flat = gameSrc.replace(/\r\n/g, '\n');
  const heads = [...flat.matchAll(/^  (draw[A-Z]\w*)\(/gm)].map((m) => m[1]);
  const naked = [];
  let modals = 0;
  for (let i = 0; i < heads.length; i++) {
    const a = flat.indexOf('\n  ' + heads[i] + '(');
    const b = i + 1 < heads.length ? flat.indexOf('\n  ' + heads[i + 1] + '(') : flat.length;
    const body = flat.slice(a, b > a ? b : a + 9000);
    const isPane = /fillRect\(0, 0, W, H\)|roundRect\(px, py, pw, ph|roundRect\(x, y, W, H/.test(body);
    if (!isPane) continue;
    if (TRANSIENT[heads[i]]) continue;
    modals += 1;
    if (!/drawCloseX/.test(body)) naked.push(heads[i]);
  }
  if (!modals) {
    fail('the pane sweep matched NO panes — the check is not looking');
  } else if (naked.length) {
    fail(`${naked.length} modal pane(s) draw no close-X, so a mouse cannot leave them: `
       + naked.join(', '));
  } else {
    ok(`all ${modals} modal panes draw a red X that closes them by the Escape path`);
  }
  for (const [k, why] of Object.entries(TRANSIENT)) {
    if (!flat.includes('  ' + k + '(')) {
      fail(`${k} is exempted from the close-X rule and no longer exists — the `
         + 'exemption list is stale');
    }
  }
}

// ---------------------------------------------------------------------------
// 6. NOTHING IS CUT BY A CHARACTER COUNT. (v5.05)
//
// Reported: the event log was losing the ends of sentences off its right edge.
// The cause was `t.slice(0, 77)` — a hard character count that was never
// measured against the band it drew into, so on a wide window it threw away
// text that would have fitted and on a narrow one it still overflowed. Either
// way the tail of the sentence was GONE: not clipped, not scrollable, not
// recoverable.
//
// `ellipsize` exists and asks the canvas how wide the text really is, which is
// the only question with an answer. So a character-count cut on drawn text is
// now a failure, and the fix is either `ellipsize` (for a label that has a
// fixed width) or a scrollbar (for prose somebody is meant to read).
// ---------------------------------------------------------------------------
{
  const flat = gameSrc.replace(/\r\n/g, '\n');
  const bad = [];
  const rx = new RegExp('\\.length > (\\d+) \\? [^\\n]*?\\.slice\\(0, (\\d+)\\)', 'g');
  let m;
  while ((m = rx.exec(flat))) {
    const line = flat.slice(0, m.index).split('\n').length;
    const width = parseInt(m[1], 10);
    // A short cut is a LABEL (a name in a column), which is a different thing
    // from prose and is allowed to be short. Sixteen is the widest label in
    // the tree; anything past thirty is a sentence.
    if (width > 30) bad.push(`game.js:${line} cuts at ${width} characters`);
  }
  if (bad.length) {
    fail(`${bad.length} place(s) cut drawn text by a character count instead of `
       + `measuring it: ${bad.join('; ')}`);
  } else {
    ok('no drawn text is cut by a character count — width is measured, not guessed');
  }

  // AND THE LOG'S HORIZONTAL REACH IS MEASURED OVER THE WHOLE HISTORY, not
  // over the lines that happen to be in view. Measuring the visible ones makes
  // the bar appear and vanish as you scroll vertically, which is a control
  // nobody can learn.
  if (!/_logWidestKey/.test(flat)) {
    fail('the log has no cached full-history width — its horizontal bar would '
       + 'depend on where you are scrolled vertically');
  } else ok('the log measures its widest line over the whole history, so the bar never hides');
}

if (process.argv.includes('--self-test')) {
  console.log('');
  console.log('self-test: asking about a key nothing binds');
  const caught = !bound.has('§');
  console.log(caught ? '  ok      an unbound key is detected as unbound'
                     : '  FAIL    an unbound key was reported as bound');
  if (!caught) process.exit(1);
}

console.log('');
if (problems.length) {
  console.log(problems.length + ' interface problem(s)');
  process.exit(1);
}
console.log('interface audit: the game binds what it promises, and nothing traps you.');
process.exit(0);
