// tools/v1178_harness.mjs
// V1178_VOTE_SEATS — a lost vote does not crown the rider. The heavier claim
// the Assize can hear becomes Emperor. A ceremony shortlist must not.
//
//   node --import ./tools/register_hooks.mjs tools/v1178_harness.mjs
import { installDom } from './domstub.mjs';
installDom();

const IR = await import('../live/src/interregnum.js');
const { Game } = await import('../live/src/game.js');
const { MOUNTS } = await import('../live/src/data.js');
const IMP = await import('../live/src/imperium.js');

const problems = [];
const check = (ok, msg) => {
  if (ok) console.log('  ok     ', msg);
  else { problems.push(msg); console.log('  FAIL   ', msg); }
};

const me = { id: 'you', name: 'You', scores: { election: 95, conquest: 10, acclamation: 10, precedent: 10 } };
const loud = (id) => ({ id, name: id, scores: { election: 100, conquest: 100, acclamation: 100, precedent: 100 }, coalitionWeight: 120 });
const quiet = { id: 'quiet', name: 'Quiet House', scores: { election: 100, conquest: 50, acclamation: 50, precedent: 50 }, coalitionWeight: 0 };
const five = ['a', 'b', 'c', 'd', 'e'].map(loud);

{
  const short = IR.pressClaim(me, five, { weight: 0 });
  const full = IR.pressClaim(me, five.concat([quiet]), { weight: 0 });
  check(short.won === true && !short.seat, '1 a five-house ceremony shortlist still crowns the lighter claim (the bug the ballot closes)');
  check(full.won === false && full.seat && full.seat.id === 'quiet', `2 the full vote seats Quiet (won ${full.won}, seat ${full.seat && full.seat.id})`);
  check(/now Emperor/i.test(full.says) && /refused/i.test(full.says), '3 the loss names who is Emperor and that you were refused');
  check(full.cost.standing > 0 && full.cost.coalition > 0, '4 a lost vote still costs standing and hardens the coalition');
}

{
  const tie = IR.pressClaim(me, [{ id: 'tie', name: 'Tie', scores: { election: 95, conquest: 10, acclamation: 10, precedent: 10 }, coalitionWeight: 0 }], { weight: 0 });
  check(tie.won === false && tie.seat && tie.seat.id === 'tie', '5 a tie does not elect the rider');
}

{
  const deaf = { id: 'deaf', name: 'Deaf', scores: { election: 89, conquest: 44, acclamation: 44, precedent: 44 }, coalitionWeight: 0 };
  const out = IR.pressClaim(me, [deaf], { weight: 0 });
  check(out.won === false && !out.seat, '6 a heavier claim the Assize will not hear seats nobody, including you');
}

{
  const win = IR.pressClaim(me, [{ id: 'small', name: 'Small', scores: { election: 20, conquest: 20, acclamation: 20, precedent: 20 }, coalitionWeight: 0 }], { weight: 0 });
  check(win.won === true && !win.seat, '7 a strictly heavier claim still seats you');
}

{
  const problems0 = IR.selfCheck();
  check(problems0.length === 0, `8 interregnum self-check (${problems0.slice(0, 3).join('; ')})`);
}

// The game path: pressTheClaim against a field whose true leader is not in the raw top five.
{
  const dom = globalThis.__riderDom;
  dom.resetListeners();
  const g = new Game(dom.canvas);
  g.loop = () => {};
  g.runSeed = 11780;
  g.newRun(MOUNTS[0], { seed: 11780 });
  let k = 0;
  while (g.state === 'booting' && k++ < 400) g.tickBoot();
  g.cutscene = null;
  g.state = 'play';
  g.movesMade = 600;
  g.score = 8000;
  g.ascent.emperor = false;
  g.imperium = IMP.emptyImperium(0);
  const lords = (g.greatGame.lords || []).filter((l) => l && !l.isPlayer);
  check(lords.length >= 6, `9 the board has six houses to ballot (${lords.length})`);
  // The herald's five are loud and argued down. Quiet is lighter on the raw
  // reading and heavier once the halls have spoken, and can press.
  g.myClaim = () => me;
  g.myCoalition = () => ({ members: [], weight: 0, road: 'election', bite: 0 });
  g.rivalClaimsAll = () => five.concat([quiet]);
  g.hearingRivals = () => five.slice();
  const score0 = g.score | 0;
  const hard0 = g.greatGame.playerCoalition | 0;
  const lost = g.pressTheClaim();
  const reign = IMP.currentReign(g.imperium);
  check(lost === false, '10 pressTheClaim does not report a win');
  check(!g.ascent.emperor && !g.wonEmperor, '11 the rider is not Emperor');
  check(reign && reign.houseId === 'quiet' && !reign.isPlayer, `12 Quiet reigns (house ${reign && reign.houseId}, player ${reign && reign.isPlayer})`);
  check((g.score | 0) < score0, '13 the loss cost standing');
  check((g.greatGame.playerCoalition | 0) > hard0, '14 the loss hardened the coalition');
  check((g.claimRefusals | 0) > 0, '15 the refusal was remembered');
}

if (problems.length) {
  console.log(`V1178 FAIL ${problems.length}`);
  process.exit(1);
}
console.log('V1178 OK');
