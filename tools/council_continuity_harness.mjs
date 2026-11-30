// v11.76: exercise removal and restoration through actual saved state and key input.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const load=(p)=>import(pathToFileURL(process.cwd()+'/'+p));
const {installDom,pressKey}=await load('tools/domstub.mjs');installDom();
const {Game}=await load('live/src/game.js');
const {MOUNTS}=await load('live/src/data.js');
const DF=await load('live/src/downfall.js');
const IR=await load('live/src/interregnum.js');
const IMP=await load('live/src/imperium.js');
const bad=[];const check=(ok,message)=>{console.log((ok?'ok ':'FAIL ')+message);if(!ok)bad.push(message);};
function boot(state){
 globalThis.__riderDom.resetListeners();const g=new Game(globalThis.__riderDom.canvas);g.loop=()=>{};g.render=()=>{};
 g.newRun(MOUNTS[0],{seed:907128});let guard=0;while(g.state==='booting'&&guard++<400)g.tickBoot();
 if(state)g.deserializeRun(JSON.parse(JSON.stringify(state)));
 g.closeAllModals();g.cutscene=null;g.cut=null;g.state='play';g.movesMade=2500;return g;
}
function press(g){g.queueSeatBulletin('vacant',null);g.openQueuedSeatBulletin();check(!!g.seatBulletin,'vacant bulletin opens');pressKey('t');}
const dumpPath=process.env.RNP_COUNCIL_DUMP;
if(dumpPath){
 const state=JSON.parse(fs.readFileSync(dumpPath,'utf8')).entries[2].state;
 const g=boot(state);const council=DF.councilVerdict('Rider',g.ascent.power,g.councilElectors(g.greatGame.playerLord,true),'great');
 check(council.depose===505&&council.keep===486,'F8 reproduces 505 against / 486 for');
 check(g.uncontestedChance()===0,'F8 opposition cannot become silent acclamation');
 press(g);check(!g.ascent.emperor,'F8 T cannot annul unchanged council judgment');
 const rival=g.greatGame.lords.find(l=>l.id==='bureau_vaelhallow');rival.favour=6;
 const changed=g.restorationCouncil?.();check(changed&&!changed.blocked,'one 34-power house reverses the close majority immediately');
 g.successionOpen_ui=true;pressKey('Enter');check(g.ascent.emperor,'changed F8 balance can restore the rider immediately through the succession hearing');
}
// A self-contained 51/49 fixture, same vote and rule for either house.
const history=[{kind:'reign',houseId:'you',given:'Rider',to:2,endedBy:'deposed by the council',council:{cause:'great'}}];
if(DF.restorationVerdict){
 const tally=(p)=>DF.restorationVerdict(history,'you',10,[{power:p,favour:0},{power:100-p,favour:6}]);
 check(tally(51).blocked&&!tally(49).blocked&&tally(51).blocked,'51/49 can flip both ways without a timer');
 check(!IR.pressClaim({scores:{election:100,conquest:100,acclamation:100,precedent:100},restoration:tally(51)},[]).won,'all four roads cannot discard an adverse live vote');
 const rivalHistory=history.map(r=>({...r,houseId:'rival'}));
 check(DF.restorationVerdict(rivalHistory,'rival',10,[{power:51,favour:0},{power:49,favour:6}]).blocked,'rival restoration uses the same majority rule');
}else check(false,'restoration vote is wired');
{
 const g=boot();g.ascent.emperor=true;g.ascent.reign={held:true,seasons:3};g.ascent.power=40;
 g.greatGame.seatPlayer(g.ascent);const name=g.greatGame.playerLord?.name||'you';
 const scene={kind:'field',nameA:name,nameB:'rival',plan:{winner:'A',lossA:400,menA0:1000,lossB:100,menB0:1000}};
 g.cut3d={started:true,bf:{resolved:'victory',left:[{men0:1000,men:600}],right:[{men0:1000,men:900}]}};
 g.applyBattleCasualties(scene,{});check(!(g._councilQueue||[]).length,'costly victory does not falsely summon a removal council');
 g.cut3d.bf.resolved='defeat';g.cut3d.bf.left[0].men=950;g.cut3d.bf.right[0].men=600;
 g.applyBattleCasualties(scene,{});check((g._councilQueue||[]).length===1,'actual defeat summons council despite fewer casualties and stale winning plan');
 const payload=JSON.parse(JSON.stringify(g.serializeRun()));const savedQueue=JSON.stringify(g._councilQueue);
 g.deserializeRun(payload);check(JSON.stringify(g._councilQueue)===savedQueue,'pending council survives save/reload');
}
check(DF.selfCheck().length===0,'downfall self-check');
console.log(`COUNCIL CONTINUITY ${bad.length?'FAIL':'PASS'} ${bad.length} failures`);process.exit(bad.length?1:0);
