// Exercise the recovered wiring through Game's own input, drawing and save paths.
import assert from 'node:assert/strict';
import { installDom, pressKey } from './domstub.mjs';
installDom();
const { Game } = await import('../live/src/game.js');
const { MOUNTS, PLANES } = await import('../live/src/data.js');
const CUT = await import('../live/src/cutaway.js');
const BATTLE = await import('../live/src/battle.js');
const ASCENT = await import('../live/src/ascent.js');
const dom = globalThis.__riderDom;
function boot() {
  dom.resetListeners();
  const game = new Game(dom.canvas); game.loop = () => {};
  game.newRun(MOUNTS[0], { seed: 11951 });
  for (let i=0; game.state === 'booting' && i<400; i++) game.tickBoot();
  game.cutscene = null; game.state = 'play';
  return game;
}
const g = boot();
assert.equal(g.dominionBandH(), 0, 'a starting rider has no menu band');
ASCENT.claimParcel(g.ascent, PLANES.find(p=>p.id==='material'), 0, null);
assert.equal(g.dominionBandH(), 20, 'land opens the actual menu band');
g.gearRefusals = 3; g.generousYields = 2; g.townGiftsGiven = 4; g.rashTownPresses = 1;
const saved = JSON.parse(JSON.stringify(g.serializeRun()));
assert.deepEqual(saved.judicialRecord, {gearRefusals:3,generousYields:2,townGiftsGiven:4,rashTownPresses:1});
g.deserializeRun(saved);
for (const [key,value] of Object.entries(saved.judicialRecord)) assert.equal(g[key],value,'saved '+key);
const oldSave = {...saved}; delete oldSave.judicialRecord;
g.deserializeRun(oldSave);
assert.equal(g.gearRefusals,0,'older saves default to a clean judicial record');

g.state='paused'; g.pausedFrom='march'; g.movesMade=600;
// A real inadmissible claim is shown rather than returning silently to the pause list.
const admitted = g.pressTheClaim();
assert.equal(admitted,false);
assert.equal(g.state,'assize_outcome');
g.vw=960; g.vh=600; g.render();
// V1195_OUTCOME_CLOSE_X — at 960x600 the card is 820 wide from (70,100): the X sits at its top right.
assert.equal(g.menuKeyAt(871,117),'Escape','the result card draws a close-X a mouse can press');
assert.equal(g.menuKeyAt(480,458),'Enter','the continue line is itself a button');
assert.equal(g.menuKeyAt(480,300),null,'no row from the page beneath survives on the card');
const count = g.claimPresses;
pressKey('t'); assert.equal(g.claimPresses,count,'the result screen cannot re-press a claim');
pressKey('Enter'); assert.equal(g.state,'march','dismissal resumes the map that was paused');

// Report measured changes and leave the capital case on its real game-over path.
g.state='play'; g.coin=100; g.gearRefusals=1; g.generousYields=0; g.townGiftsGiven=0;
g.ascent.holdings=[];
let before=g.assizeSnapshot(); g.applyLandsraadVerdict();
assert.equal(g.coin,70,'the existing tier-two fine really books');
g.beginAssizeOutcome({says:'The hearing is lost.'},before);
assert.equal(g.assizeOutcome.after.coin,70); assert.equal(g.assizeOutcome.verdict.title,'Fine');
g.render(); pressKey('Escape'); assert.equal(g.coin,70,'dismissal never books the fine twice');
g.gearRefusals=10; before=g.assizeSnapshot(); g.applyLandsraadVerdict();
const terminal=g.state;
assert.ok(g.player.hp<=0);
g.beginAssizeOutcome({says:'Capital judgment.'},before); g.render(); pressKey('Enter');
assert.equal(g.state,terminal,'capital result returns to the actual terminal state');
assert.ok(g.player.hp<=0,'dismissal cannot revive the rider');

g.newRun(MOUNTS[0],{seed:11951});
for(let i=0;g.state==='booting'&&i<400;i++)g.tickBoot();
g.cutscene=null; g.state='play';
assert.equal(g.gearRefusals,0,'a new ride cannot inherit the prior sentence');
const wing=(kind,men)=>({kind,form:0,strength:1,men,name:BATTLE.WINGS[kind].name});
g.enterCombatView(CUT.hostScene([wing(4,600)],[wing(BATTLE.WING.foot,500)],'left','right',g.battleContext('left','right'))); // levy wing 4 looses as bowmen
const bf=g.cut3d.bf;
pressKey('j'); assert.ok(bf.left.some(u=>u.holdFire),'J reaches the existing missile discipline');
assert.ok(bf.left.every(u=>u.order!=='withdraw'),'hold fire never issues retreat');
pressKey('j'); assert.ok(bf.left.every(u=>!u.holdFire),'J restores fire at will');
pressKey('f'); assert.ok(bf.left.some(u=>u.order==='withdraw'),'F retains its established retreat meaning');
console.log('V1195 OK: headings, hearing results, judicial saves and live hold-fire input');
process.exit(0);
