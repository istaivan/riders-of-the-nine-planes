// tools/v1219_harness.mjs - V1219 (12.19, Claude Opus 5.5) gates. Run from the game root:
//   node --import ./tools/register_hooks.mjs tools/v1219_harness.mjs
// V1219_RIDER_COGNOMEN - the rider is styled by the names they EARNED (ascent.cognomen, cognomen.js), as every house has been since 12.16:
// 1. nothing earned: the rider's address is exactly the feat-and-deed bag's, as 12.18 built it
// 2. an earned name leads the cognomens and the style says "called Ogrifragus"; the bag's names follow, in their order
// 3. an Edge name leads the lesser one (as addressLord and cognomen.styleOf order them)
// 4. the real Game.playerAddress carries it into the "I am ..." introduction (her form kept)
// 5. the holdings splash (12.15's "known as" line) never says the name twice: hidden when the style line shows it, shown when that line
//    is cut short, absent with nothing earned
import { installDom } from './domstub.mjs';
installDom();
const { addressPlayer, pickCognomens, introduceAs } = await import('../live/src/address.js');
const { Game } = await import('../live/src/game.js');

let okN = 0, bad = 0;
const ok = (m) => { okN++; console.log('  ok  ' + m); };
const fail = (k, m) => { bad++; console.log('  FAIL ' + k + ': ' + m); };
console.log('v1219 harness');

const BAG = { feats: [], favourMax: 0, favourWarm: 0, questsKept: 3, questsBroke: 0, errandsKept: 2, errandsBroke: 0, grazes: 400, kills: 900, waited: 0, secrets: 0, bounty: 0, topSpeed: 0, returnedKit: 0, gifts: 0 };
const asc = (names) => ({
  houseName: 'Hawkmere', rung: 3, power: 40,
  holdings: [{ designation: 'K7', planeName: 'the Verdance', strength: 12, tithe: 'a tithe of wool' }],
  ...(names ? { cognomen: { slain: {}, names, first: names[0], at: 1 } } : {}),
});
const names = (ad) => ad.cognomens.map((c) => c.name);

// 1
{
  const bagged = pickCognomens(BAG).map((c) => c.name);
  const a = addressPlayer(asc(null), BAG, false), b = addressPlayer(asc([]), BAG, false);
  if (JSON.stringify(names(a)) === JSON.stringify(bagged) && JSON.stringify(names(b)) === JSON.stringify(bagged) && a.full === b.full && !/Ogrifragus|Extinctor/.test(a.full))
    ok(`1 nothing earned: the address is the bag's alone (${bagged.length} name(s): ${bagged.join(', ') || 'none'}) - "${a.full}"`);
  else fail('1 nothing earned', `bag ${JSON.stringify(bagged)} a ${JSON.stringify(names(a))} b ${JSON.stringify(names(b))}`);
}
// 2
{
  const bagged = pickCognomens(BAG).map((c) => c.name);
  const ad = addressPlayer(asc(['ogre']), BAG, false);
  const rest = names(ad).slice(1);
  if (names(ad)[0] === 'Ogrifragus' && ad.full.includes('called Ogrifragus') && JSON.stringify(rest) === JSON.stringify(bagged.slice(0, rest.length)) && ad.short.includes('called Ogrifragus'))
    ok(`2 earned: "${ad.full}" (short: "${ad.short}")`);
  else fail('2 earned', `${JSON.stringify(names(ad))} full "${ad.full}" short "${ad.short}"`);
}
// 3
{
  const ad = addressPlayer(asc(['ogre', 'oculant']), BAG, false);
  if (names(ad)[0] === 'Oculi Extinctor' && names(ad)[1] === 'Ogrifragus') ok(`3 the Edge name leads: ${names(ad).slice(0, 3).join(', ')}`);
  else fail('3 edge leads', JSON.stringify(names(ad)));
}
// 4
{
  const g = { ascent: asc(['oculant']), riderSex: 'f', greatGame: { lords: [] }, quests: [], errands: [], kills: 900, grazes: 400 };
  g.addressBag = Game.prototype.addressBag;
  const ad = Game.prototype.playerAddress.call(g);
  const say = introduceAs(ad);
  if (say.startsWith('I am ') && say.includes('called Oculi Extinctor')) ok(`4 the real playerAddress (riderSex f): "${say}"`);
  else fail('4 playerAddress', say);
}
// 5
{
  const splash = (vw, names) => {
    const texts = [];
    const ctx = { fillText(t) { texts.push(String(t)); }, measureText(s) { return { width: String(s).length * 8 }; } };
    const g = { ctx, vw, vh: 700, ascent: asc(names), riderSex: 'm', greatGame: { lords: [] }, quests: [], errands: [], kills: 900, grazes: 400, drawStorySplash() {} };
    for (const k of ['ellipsize', 'playerAddress', 'addressBag']) g[k] = Game.prototype[k];
    Game.prototype.drawHoldingSplash.call(g);
    return { said: texts.filter((t) => t.includes('Ogrifragus')).length, knownAs: texts.filter((t) => t.startsWith('known as')).length, texts };
  };
  const wide = splash(2400, ['ogre']), narrow = splash(400, ['ogre']), none = splash(2400, null);
  if (wide.said === 1 && wide.knownAs === 0 && narrow.knownAs === 1 && none.knownAs === 0 && !none.texts.some((t) => t.includes('Ogrifragus')))
    ok(`5 holdings splash: wide - the name once, in the style ("${wide.texts.find((t) => t.includes('Ogrifragus'))}"); narrow - the style cut short ("${narrow.texts[0]}") and "${narrow.texts.find((t) => t.startsWith('known as'))}" kept; nothing earned - no line`);
  else fail('5 holdings splash', `wide ${wide.said}/${wide.knownAs} narrow ${narrow.knownAs} none ${none.knownAs}: ${JSON.stringify(wide.texts.slice(0, 3))}`);
}

// V1219_CIVIL_OPEN / V1219_MILL_SEASON (civilbuildings.groundOwner / payerOf / book / millSeason - the same code the field's end runs)
// 6. who holds the March ground: the work's holder first, else the nearest town whose fat cross covers the tile, else no one
// 7. an open field books to the ground's holder (no shrine insult - a field has no gate); a siege books exactly as 12.16 did
// 8. a burnt mill costs its owner the season's milling once, at the season's turn (hooked in seasonTurn), then turns again
// 9. the idle mills ride the rider's save and the board's
const CIVIL = await import('../live/src/civilbuildings.js');
const { serializeAscent, restoreAscent } = await import('../live/src/ascent.js');
const { serializeGreatGame, restoreGreatGame } = await import('../live/src/journey.js');
const { AGENDAS } = await import('../live/src/greatgame.js');
const lordA = () => ({ id: 'L1', name: 'House Varr', faction: { name: 'House Varr' }, power: 20, essenceBank: 10, favour: 3 });
{
  const L1 = lordA(), lords = [{ id: 'P', name: 'you', isPlayer: true }, L1];
  const march = {
    works: { '5,5': { by: 'you', imp: 'windmill' }, '6,5': { by: 'L1', imp: 'windmill' } },
    objects: [{ kind: 'town', name: 'Ostrow', x: 20, y: 20, liege: 'you' }, { kind: 'city', name: 'Varrholt', x: 40, y: 40, faction: { name: 'House Varr' } }],
  };
  const held = (o) => o.liege === 'you';
  const at = (x, y) => { const g = CIVIL.groundOwner(march, x, y, held, lords); return g ? (g.who === 'you' ? 'you/' + g.how : g.lord.name + '/' + g.how) : 'none'; };
  const got = { work: at(5, 5), lordWork: at(6, 5), town: at(21, 20), rival: at(40, 42), corner: at(42, 42), far: at(30, 30) };
  const want = { work: 'you/work', lordWork: 'House Varr/work', town: 'you/town', rival: 'House Varr/town', corner: 'none', far: 'none' };
  if (JSON.stringify(got) === JSON.stringify(want)) ok(`6 the ground's holder: ${JSON.stringify(got)} (a fat cross leaves its corners, as the wrights' does)`);
  else fail('6 groundOwner', JSON.stringify(got));
}
{
  const cq = CIVIL.consequencesOf({ razed: ['civil-windmill', 'civil-farmhouse', 'civil-shrine'] });
  const L1 = lordA(), lords = [L1];
  const open = CIVIL.book(cq, CIVIL.payerOf(null, { who: 'lord', lord: L1 }, lords), { essence: 50, ascent: {} }, false);
  const rider = { essence: 50, ascent: {} };
  const mine = CIVIL.book(cq, CIVIL.payerOf(null, { who: 'you' }, lords), rider, false);
  const none = CIVIL.book(cq, CIVIL.payerOf(null, null, lords), { essence: 50, ascent: {} }, false);
  const L2 = lordA(), sieged = CIVIL.book(cq, CIVIL.payerOf({ attackerIsYou: true, lordId: 'L1' }, null, [L2]), { essence: 50, ascent: {} }, true);
  const def = { essence: 50, ascent: {} }, held = CIVIL.book(cq, CIVIL.payerOf({ attackerIsYou: false, lordId: 'L1' }, null, [lordA()]), def, false);
  if (cq.mills === 1 && open.to === 'House Varr' && L1.essenceBank === 8 && L1.power === 19 && L1.favour === 3 && L1.millsIdle === 1
      && mine.to === 'you' && rider.essence === 48 && rider.ascent.millsIdle === 1 && mine.power === 0 && none.to === null
      && L2.essenceBank === 8 && L2.power === 19 && L2.favour === 1 && sieged.insult === 2 && def.essence === 48)
    ok(`7 open field: House Varr's ground pays ${CIVIL.billOf(open)} (favour kept: no gate, no insult); your ground: ${CIVIL.billOf(mine)}; no one's: nothing; a siege as 12.16 (the besieged house 2 essence, 1 power, 2 favour; a defending rider 2 essence)`);
  else fail('7 book', JSON.stringify({ cq, open, L1, mine, rider, none, sieged, L2, def: def.essence }));
}
{
  const fs = await import('node:fs');
  const src = fs.readFileSync(new URL('../live/src/game.js', import.meta.url), 'utf8');
  const st = src.indexOf('  seasonTurn() {'), hook = src.indexOf('CIVIL.millSeason(this.ascent)', st);
  const tail = src.slice(st).search(/\r?\n  \}\r?\n/), next = tail < 0 ? -1 : st + tail;   // the method's own closing brace (CRLF or LF)
  const a = { millsIdle: 2 }, L = { millsIdle: 1, essenceBank: 5 };
  const first = CIVIL.millSeason(a), again = CIVIL.millSeason(a), lord = CIVIL.millSeason(L);
  const hooked = st > 0 && hook > st && (next < 0 || hook < next) && src.includes("CIVIL.groundOwner(this.march, this.march.x, this.march.y, (o) => this.wrightsHeld(o), lords)");
  if (first === 2 * CIVIL.MILL_SEASON && again === 0 && a.millsIdle === 0 && lord === CIVIL.MILL_SEASON && hooked)
    ok(`8 the season's turn: two burnt mills cost ${first} essence once (MILL_SEASON ${CIVIL.MILL_SEASON} each), the next season nothing; a house's one mill ${lord}; seasonTurn and the field's end call it`);
  else fail('8 millSeason', JSON.stringify({ first, again, lord, hooked, st, hook, next }));
}
{
  const back = restoreAscent(JSON.parse(JSON.stringify(serializeAscent({ ...asc(['ogre']), millsIdle: 3 }))));
  const old = restoreAscent(JSON.parse(JSON.stringify(serializeAscent(asc(null)))));
  const f = { id: 'f1', name: 'a house' };
  const gg = { turn: 3, era: 3, boardCap: 35, victor: null, fallen: [], lords: [{ id: 'f1', name: 'a house', faction: f, agenda: AGENDAS.expand, power: 20, research: 0, holdings: new Set(['material']), favour: 0, lastAct: '', millsIdle: 2 }] };
  const fresh = { turn: 0, era: 3, boardCap: 35, victor: null, fallen: [], claimed: new Map(), lords: [{ id: 'f1', name: 'a house', faction: f, agenda: AGENDAS.keep, power: 1, research: 0, holdings: new Set(), favour: 0, lastAct: '' }] };
  restoreGreatGame(fresh, JSON.parse(JSON.stringify(serializeGreatGame(gg))));
  const lb = fresh.lords.find((l) => l.id === 'f1');
  if (back.millsIdle === 3 && old.millsIdle === 0 && lb && lb.millsIdle === 2) ok('9 the idle mills ride the rider\'s save (3 back; an older save 0) and the board\'s (a house\'s 2 back)');
  else fail('9 saves', JSON.stringify({ back: back.millsIdle, old: old.millsIdle, lord: lb && lb.millsIdle }));
}

console.log(bad ? `v1219 FAILED ${bad} / OK ${okN}` : `v1219 OK ${okN}`);
process.exit(bad ? 1 : 0);
