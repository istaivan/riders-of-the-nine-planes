// V1131_REGRESSION — geometry, playable delves and real arrival separation.
{
const {default:assert}=await import('node:assert/strict');
const {installDom,pressKey}=await import('./domstub.mjs');
installDom();
const {Game}=await import('../live/src/game.js');
const {PLANES,MOUNTS}=await import('../live/src/data.js');
const R=await import('../live/src/reach.js');
const A=await import('../live/src/ascent.js');
const D=await import('../live/src/demesne.js');
const P=await import('../live/src/dominionplate.js');
function boot(seed) {
  const dom=globalThis.__riderDom;dom.resetListeners();
  const g=new Game(dom.canvas);g.render=()=>{};g.loop=()=>{};
  g.newRun(MOUNTS[0]);g.boot.seed=seed;
  for(let i=0;g.state==='booting'&&i<600;i++)g.tickBoot();
  g.cutscene=null;return g;
}
for(const plane of PLANES.slice(0,9)){
  const map=R.buildReach(1131,PLANES), regions=R.regionsOf(map,plane.id);
  const a=A.emptyAscent(),h=A.claimParcel(a,plane,0,null);
  h.regions=regions.map(r=>r.id);h.folds=regions.length-1;
  h.parcelCapacity=regions.length;h.pop=25;
  assert.equal(A.shareOfHolding(h),1,plane.id);
  assert.equal(A.wholePlanes(a).length,1);
  assert.equal(A.isStanchiar(a),true);
  assert.equal(A.planeTithe(a,plane.id).tithe,2*regions.length);
  assert.equal(D.growth(h,{parcels:regions.length,whole:true}).gate.open,true);
  assert.equal(D.planeRows(a)[0].toClose,0);
  assert.equal(P.parcelRows(a)[0].shareWord,`${regions.length}/${regions.length}`);
}
const old=R.buildReach(1131,PLANES,R.shapesFromSave({v:'11.28'},PLANES));
assert.deepEqual(R.shapeOf(old,'material'),{w:3,h:3});
assert.equal(R.neighbourIn(old,'material:0,0','up'),'material:0,2');
const modern=R.buildReach(1131,PLANES);
assert.deepEqual(R.shapeOf(modern,'material'),{w:4,h:2});
assert.equal(R.neighbourIn(modern,'material:0,0','left'),'material:3,0');
const g=boot(1131);
g.reach=old;g.greatGame.map=old;g.regionId='material:0,2';
g.ascent.holdings=[{planeId:'material',folds:7,regionId:g.regionId,parcelCapacity:9}];
const save=JSON.parse(JSON.stringify(g.serializeRun()));
const restored=boot(1132);restored.deserializeRun(save);
assert.deepEqual(R.shapeOf(restored.reach,'material'),{w:3,h:3});
assert.equal(restored.ascent.holdings[0].parcelCapacity,9);
assert.equal(A.wholePlanes(restored.ascent).length,0);
delete save.realmShapes;save.v='11.28';
restored.deserializeRun(save);
assert.deepEqual(R.shapeOf(restored.reach,'material'),{w:3,h:3});
console.log('GEOMETRY PASS: actual planes close, tithe/growth/plates agree, old worlds keep geometry across JSON and real Game restoration.');

}
{
const {default:assert}=await import('node:assert/strict');
const {installDom,pressKey}=await import('./domstub.mjs');
installDom();
const {Game} = await import('../live/src/game.js');
const {MOUNTS, ENEMIES} = await import('../live/src/data.js');
const T = await import('../live/src/thoroughfares.js');
function boot(seed) {
  const dom=globalThis.__riderDom;dom.resetListeners();
  const g=new Game(dom.canvas);g.render=()=>{};g.loop=()=>{};
  g.newRun(MOUNTS[0]);g.boot.seed=seed;
  for(let i=0;g.state==='booting'&&i<600;i++)g.tickBoot();
  g.cutscene=null;return g;
}
assert.deepEqual(T.selfCheck(),[]);
for (const kind of ['reach','march']) {
  const g=boot(1131);
  g.depth=8;g.regionId='reach:0,0';g.enterMarch(true);g.cutscene=null;
  const source=g.march,site=source.objects.find(o=>o.kind===kind+'Delve');
  assert.ok(site,kind+' real overworld entrance');
  const n=source.objects.length;g.stampThoroughfareSites();assert.equal(source.objects.length,n);
  source.x=site.x;source.y=site.y;
  const before={depth:g.depth,region:g.regionId,stanchions:g.chronicle.stanchionsBroken,holdings:g.ascent.holdings.length,turn:g.greatGame.turn};
  pressKey('>');
  assert.equal(g.state,'play');
  assert.equal(g.planeDef.id,kind);
  assert.equal(g.thoroughfare.kind,kind);
  assert.equal(g.warden,null);assert.equal(g.moongate,null);assert.equal(g.leyRift,null);
  assert.ok(g.enemies.some(e=>!e.benign));
  for(const e of g.enemies.filter(e=>!e.benign)) {
    assert.ok(ENEMIES[e.type],e.type);
    assert.ok(e.atk<=Math.round(ENEMIES[e.type].atk*1.55),e.type+' attack cap');
    assert.ok(!e.outside&&!e.returned);
  }
  assert.equal(g.greatGame.turn,before.turn,'side road is not an extra campaign season');
  const geometry=JSON.stringify(g.world.tiles);
  const payload=JSON.parse(JSON.stringify(g.serializeRun()));
  const loaded=boot(1132);loaded.deserializeRun(payload);loaded.cutscene=null;
  assert.equal(loaded.thoroughfare.kind,kind);
  assert.equal(JSON.stringify(loaded.world.tiles),geometry);
  loaded.player.x=loaded.stairsUp.x;loaded.player.y=loaded.stairsUp.y;pressKey('<');
  assert.equal(loaded.state,'march');assert.equal(loaded.thoroughfare,null);
  assert.equal(loaded.regionId,before.region);assert.equal(loaded.depth,before.depth);
  assert.equal(loaded.march.x,site.x);assert.equal(loaded.march.y,site.y);
  assert.equal(loaded.chronicle.stanchionsBroken,before.stanchions);
  assert.equal(loaded.ascent.holdings.length,before.holdings);
  pressKey('>');assert.equal(loaded.thoroughfare.kind,kind);
  loaded.player.x=loaded.portal.x;loaded.player.y=loaded.portal.y;
  const essence=loaded.essence;pressKey('>');
  assert.equal(loaded.state,'march');assert.equal(loaded.essence,essence+12);
  pressKey('>');loaded.player.x=loaded.portal.x;loaded.player.y=loaded.portal.y;
  const again=loaded.essence;pressKey('>');
  assert.equal(loaded.essence,again,'completion reward paid once');
  console.log(`DELVE PASS ${kind}: entrance key, population cap, JSON restore, return key, no extra stanchion, one-time crossing reward`);
}

}
{
const {default:assert}=await import('node:assert/strict');
const {installDom}=await import('./domstub.mjs');
installDom();
const {Game}=await import('../live/src/game.js');
const {MOUNTS}=await import('../live/src/data.js');
const ROT=await import('rot-js');
const g=new Game(globalThis.__riderDom.canvas);g.render=()=>{};g.loop=()=>{};
g.newRun(MOUNTS[0]);g.boot.seed=1131;while(g.state==='booting')g.tickBoot();g.cutscene=null;
g.regionId='reach:0,0';g.enterMarch(true);g.enterThoroughfare('reach');g.effects=[];
g.findUnexpectedFriend=()=>({id:'regression-friend',name:'A friend',hp:20,hpMax:20});
let immediate=0,delayed=0;
for(let seed=1;seed<=100;seed++){
 ROT.RNG.setSeed(Math.imul(seed,2654435761)>>>0);g.pendingUnexpectedFriend=null;g.folk=[];g.effects=[];
 g.turns=100;
 g.effects.push({kind:'breach',good:false,cx:g.player.x,cy:g.player.y,age:0,ttl:2.4,text:'HOSTILE ARRIVAL'});
 g.queueUnexpectedFriend({x:g.player.x,y:g.player.y});
 if(g.pendingUnexpectedFriend){delayed++;assert.ok(g.pendingUnexpectedFriend.dueTurn>=102&&g.pendingUnexpectedFriend.dueTurn<=106);g.turns=g.pendingUnexpectedFriend.dueTurn;g.tickUnexpectedFriend();}
 else immediate++;
 assert.equal(g.folk.length,1);
 const f=g.folk[0];assert.ok((f.x-g.player.x)**2+(f.y-g.player.y)**2>=100);
 assert.ok(g.isFloor(f.x,f.y));
 assert.equal(g.effects.length,2);
 const [a,b]=g.effects.map(e=>g.breachCaption(e));assert.ok(b.y-a.y>=60);
}
assert.ok(immediate>0&&immediate<20);assert.ok(delayed>80);
console.log(`ARRIVAL PASS: ${delayed} staggered / ${immediate} immediate across 100 seeded arrivals; every friend on free floor >=10 tiles away; captions cascade`);

}
console.log('V1131 PASS');process.exit(0);
