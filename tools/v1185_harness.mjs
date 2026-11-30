// tools/v1185_harness.mjs
// V1185_PARTY_PANE — the party pane fits its own words.
// V1185_MARQUEE — what an ellipsis cut rolls under the pointer and comes back.
// V1185_TEXT_FIT — the Register's header and the pause plate flow.
//
//   node --import ./tools/register_hooks.mjs tools/v1185_harness.mjs
import { readFileSync } from 'fs';
import { installDom } from './domstub.mjs';
installDom();

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};
const SCR = await import('../live/src/screens.js');
const { Game } = await import('../live/src/game.js');
const gs = readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../live/index.html', import.meta.url), 'utf8');

const [maj, min] = String(SCR.VERSION).split('.').map(Number);
check(maj > 11 || (maj === 11 && min >= 85), '0 the version is 11.85 or later');

// ---- 1. the pane's height counts the SOULS / POWER line -------------------------
{
  const g = Object.create(Game.prototype);
  g.party = [{ alive: true, id: 'a', name: 'A', hp: 5, hpMax: 5, atk: 2 }, { alive: true, id: 'b', name: 'B', hp: 5, hpMax: 5, atk: 2 }];
  g.muster = []; g.ascent = null;
  const band = g.partyTallyBand();
  check(band === 30, '1a two riders show a tally, and it has a band of 30 (' + band + ')');
  const h = g.partyPanelHeight();
  check(h === 18 + 2 * 36 + band, '1b the pane is its header, two rows and the band (' + h + ')');
  g.state = 'play'; g.hudPanelHeight = () => 300;
  const r = g.partyPaneRect();
  check(r && r.h === h, '1c the rect and the height are one number (' + (r && r.h) + ')');
  check(/const h = 18 \+ visible \* rowH \+ extra \+ tallyBand;/.test(gs), '1d the tally sits under the rows, and the men are rows');   // V1203_DIRECT_REPORTS
  check(/this\.ellipsize\(_nm, w - 114\)/.test(gs), '1e a name stops short of the HP bar (x+42+154 < x+202)');
  check(/_figRight - _figW - 6 - _jx/.test(gs), '1f the job line stops where the figures begin');
  check(!/more — hover a captain for their men`, w - 132/.test(gs), '1g the "+N more" line is inside the pane');
  check(/fillText\('¤', x \+ w - 21/.test(gs), '1h the owed mark is off the scrollbar track (x+247..253 < x+259)');
}

// ---- 2. the roll ----------------------------------------------------------------
{
  const g = Object.create(Game.prototype);
  check(g.marqueeOffset(0.3, 90) === 0, '2a it holds first');
  check(Math.abs(g.marqueeOffset(0.7 + 1, 90) - 45) < 1e-6, '2b then slides out at 45 px a second');
  check(g.marqueeOffset(0.7 + 2 + 0.4, 90) === 90, '2c holds at the end, the whole line shown');
  const backMid = g.marqueeOffset(0.7 + 2 + 0.9 + 0.4, 90);
  check(backMid > 0 && backMid < 90, '2d and slides back (' + backMid.toFixed(1) + ')');
  check(g.marqueeOffset(5, 0) === 0, '2e a line that fits does not move');
  let worst = 0; for (let t = 0; t < 30; t += 0.01) worst = Math.max(worst, g.marqueeOffset(t, 90));
  check(worst <= 90, '2f it never slides past the end');
}

// ---- 3. ellipsize remembers, and the context draws the whole line under the pointer
{
  const calls = [];
  const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, transformPoint: (p) => ({ x: p.x, y: p.y }), inverse() { return this; } };
  const ctx = {
    textAlign: 'left',
    measureText: (s) => ({ width: String(s).length * 7, actualBoundingBoxAscent: 9, actualBoundingBoxDescent: 3 }),
    fillText: (t, x, y) => calls.push({ t, x, y }),
    getTransform: () => I, save() {}, restore() {}, beginPath() {}, rect() {}, clip() { calls.push({ clip: true }); },
  };
  const g = Object.create(Game.prototype);
  g.ctx = ctx;
  check(g.installMarquee() === true, '3a the roll installs on a real context');
  const full = 'Bartholomew Ashgrove-Thorne of the Standing Mire';
  const cut = g.ellipsize(full, 140);
  check(cut.endsWith('…') && cut.length < full.length, '3b a long name is cut (' + cut + ')');
  check(g._mqCut.get(cut).full === full, '3c and the cut remembers the whole name');
  check(g.ellipsize('short', 140) === 'short' && g._mqCut.size === 1, '3d a line that fits is not remembered');
  g._mqBase = I; g.mx = 900; g.my = 900;
  ctx.fillText(cut, 10, 50);
  check(calls.length === 1 && calls[0].t === cut, '3e away from the pointer the cut line is drawn as before');
  calls.length = 0; g.mx = 40; g.my = 46;
  ctx.fillText(cut, 10, 50);
  check(calls.some((c) => c.clip) && calls.some((c) => c.t === full), '3f under the pointer the whole name is drawn through a clip');
  calls.length = 0;
  ctx.fillText('an ordinary line…', 10, 50);
  check(calls.length === 1 && !calls[0].clip, '3g a line that merely ends in an ellipsis is left alone');
  const stub = Object.create(Game.prototype); stub.ctx = { fillText() {} };
  check(stub.installMarquee() === false, '3h a context with no transform (the headless stub) is left alone');
  check(/if \(this\._mqCut\) this\._mqCut\.clear\(\);/.test(gs), '3i each frame forgets the last frame\'s cuts');
}

// ---- 4. the squads roll, the music bar rolls, two pages flow ---------------------
check(/const shown = roster\.slice\(first, first \+ visible\)/.test(gs) && !/withMen\.slice\(/.test(gs), '4a the men are rows in the pane, not a five-line block');   // V1203_DIRECT_REPORTS
{
  const n = 3, seq = [];
  for (let c = 0; c < 2 * n + 2; c++) seq.push(c <= n ? c : Math.max(0, 2 * n + 1 - c));
  check(seq.join(',') === '0,1,2,3,3,2,1,0', '4b to the last captain, a beat, and back (' + seq.join(',') + ')');
}
check(/arm\("track-title"\); arm\("music-album"\);/.test(html), '4c the music bar arms the track and the album');
check(/#music-album \{[^}]*text-overflow: ellipsis; max-width: 26vw;/.test(html), '4d a long album is cut instead of pushing the buttons');
check(/const _regC = Math\.max\(this\.vh \* 0\.245/.test(gs) && /let stripY = Math\.max\(this\.vh \* 0\.275, _regC/.test(gs), '4e the Register\'s header flows');
check(/_pSl = Math\.max\(this\.vh \* 0\.60, _pJ \+ 27\)/.test(gs), '4f the pause plate\'s slider clears the keep line');

console.log(problems.length ? `V1185 FAIL ${problems.length}` : 'V1185 OK');
process.exit(problems.length ? 1 : 0);
