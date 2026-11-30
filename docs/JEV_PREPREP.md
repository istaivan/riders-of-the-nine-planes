# JEV PREPREP — riders-of-the-nine-planes

*2026-09-19 18:47 · 136 files, 113,929 lines under the web root · model claude-sonnet-5 · cap $5.00 a sweep · ZERO spent (this is analysis)*

A slice is one function, one bounded question, one JSON answer, one additive file with a deterministic
twin. Ranked by how decision-shaped the code is (branches, listed options, rolls). The PROMPT under each
is the form polyjev will put to Jev at sweep time; STATE and OPTIONS are filled from the running game then.

## What the ROADMAP already promised

- L3597: can never have, because they spent it on the tutorial.
- L8368: | 2026-08-23 | 6.47 -> **6.48** | **+0.01. THE COLUMN CLOSES.** The retainers had squads ("7, and they know it") but every man beyond the party was a Census number: in a monster fight they stood and w
- L8374: | 2026-08-23 | 6.41 -> **6.42** | **+0.02. THE TOWNS GROW, THE FACES COME BACK, AND THE BANK TRIPLES.** Four builds in one shipping: **THE TOWNS** — the March's towns stop being one rectangular plan: 
- L8423: | 2026-08-19 | 4.20 -> **4.30** | **+0.10. THE RETINUE STOPS BEING SCENERY.** Roadmap item 5 closed after eleven versions, and four reports that turned out to be one feature. **NOBODY BUT THE FOOTMAN 
- L8424: | 2026-08-19 | 4.10 -> **4.20** | **+0.10. POLYASSET SWEEP: THE DECODER NO PAGE COULD REACH.** An hour after the polyitch audit found 91% of the graft missing from the build, the same question was ask
- L8429: | 2026-08-19 | 3.74 -> **3.78** | **+0.04. CACHES THAT PAY IN WHAT YOU SPEND, A CROWDED FIRST PLANE, SIX WAYS DOWN, AND THE REACH WALKED OVERLAND.** **CACHES.** A hollow wall paid in essence, hitpoint
- L8494: | 2026-08-14 | 2.22 -> **2.23** | **+0.01. SHOPS — the front of the work, deliberately telescoped.** `live/src/market.js`: **eight houses** on the classic taxonomy, reflavoured — the Provisioner, Harn
- L8502: | 2026-08-13 | 2.14 -> **2.15** | **+0.01. ENTER RIDES AGAIN.** ENTER on the title had regressed to `openFiles('new')`, dumping the player into the save-state menu and **skipping the mount DRAW entire
- L14541: enough not to interrupt the next decision. Tied to the existing

## The slices

### 1. `decide:greatgame._agendaFor` — score 10.0 · worst $0.0126

- **where:** `live/src/greatgame.js` line 472, `_agendaFor` · 7 branches, 0 listed options, 6 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~516 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  _agendaFor(f) {
    const tags = chargeTags(f && f.arms);
    const has = (t) => tags.indexOf(t) >= 0;
    if (has('war') && this.rng() < 0.55) return AGENDAS.war;
    if (has('seal') && this.rng() < 0.55) return this.rng() < 0.5 ? AGENDAS.keep : AGENDAS.break;
    if (has('bureau')) return AGENDAS.study;
    if (has('horse') && this.rng() < 0.5) return AGENDAS.expand;
    if ((has('heir') || has('adopted')) && this.rng() < 0.55) {
      return this.rng() < 0.5 ? AGENDAS.expand : AGENDAS.keep;
    }
    return this._pick(AGENDA_LIST);
  }
```

</details>

### 2. `decide:covet.rivalEcho` — score 9.15 · worst $0.0128

- **where:** `live/src/covet.js` line 370, `rivalEcho` · 9 branches, 7 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~556 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
export function rivalEcho(outcome) {
  if (!outcome) return { power: 0, favour: 0 };
  switch (outcome.tag) {
    case 'posse':
    case 'feud':
    case 'duel':
      // Open defiance of one house is a recommendation to its enemies.
      return { power: 0, favour: 3 };
    case 'obliged':
    case 'retained':
      // Being visibly owned by one house cools every other house on you.
      return { power: 1, favour: -2 };
    case 'grace':
      // Generosity travels further than the house it was shown to.
      return { power: 0, favour: 2 };
    case 'bounty':
      return { power: 1, favour: -1 };
    default:
      return { power: 0, favour: 0 };
  }
}
```

</details>

### 3. `decide:address.pickCognomens` — score 8.1 · worst $0.0140

- **where:** `live/src/address.js` line 131, `pickCognomens` · 16 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~803 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
export function pickCognomens(bag) {
  const b = bag || {};
  const out = [];
  const add = (id, name) => {
    if (!name || out.some((c) => c.id === id || c.name === name)) return;
    if (out.length >= COGNOMEN_CAP) return;
    out.push({ id, name });
  };

  const feats = b.feats || [];
  for (let i = feats.length - 1; i >= 0 && out.length < 2; i--) {
    const n = featCognomen(feats[i]);
    if (n) add(`feat-${i}`, n);
  }

  if ((b.questsKept | 0) >= 2 && (b.questsBroke | 0) === 0) {
    add('fidei', 'Defender of the Word');
  } else if ((b.questsKept | 0) >= 1 && (b.questsBroke | 0) === 0) {
    add('oath', 'Oath-Kept');
  }
  if ((b.errandsKept | 0) >= 2) add('errand', 'Errand-Kept');
  if ((b.questsBroke | 0) >= 2) add('late', 'Date-Passed');
  else if ((b.errandsBroke | 0) >= 2) add('late-errand', 'the Late');

  if ((b.returnedKit | 0) >= 2) add('restorer', 'the Restorer');
  else if ((b.returnedKit | 0) >= 1) add('owed', 'who gives back what was owed');
  if ((b.gifts | 0) >= 3) add('open', 'Open-Handed');
  if ((b.favourWarm | 0) >= 3) add('owed-halls', 'Well-Owed');
  else if ((b.favourMax | 0) >= 8) add('friend', 'Friend of the Hall');

  const grazes = b.grazes | 0;
  const kills = b.kills | 0;
  if (grazes >= 12 && grazes * 2 >= Math.max(1, kills)) add('grazer', 'the Grazer');
  if ((b.waited | 0) >= 24 && kills < 8) add('still', 'the Still');
  if ((b.secrets |
  …
```

</details>

### 4. `decide:game.rivalsWork` — score 7.65 · worst $0.0135

- **where:** `live/src/game.js` line 22597, `rivalsWork` · 9 branches, 4 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~696 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  rivalsWork() {
    if (!this.greatGame || !this.greatGame.lords) return;
    for (const lord of this.greatGame.lords) {
      if (!lord || lord.isPlayer) continue;
      const ceiling = lord.powerHigh != null ? lord.powerHigh : (lord.powerHigh = lord.power | 0);
      for (const school of householdSchools(lord.id, lord.power)) {
        const eff = STRATEGIC[school];
        if (!eff) continue;
        switch (eff.field) {
          case 'power':
            // Never past what the house was; households sustain, they do not
            // conquer. Growth stays the Great Game's own business.
            lord.power = Math.min(ceiling + 4, (lord.power | 0) + eff.amount);
            break;
          case 'favour':
            lord.favour = (lord.favour | 0) + eff.amount;
            break;
          case 'sight':
            lord.sees = (lord.sees | 0) + eff.amount;
            break;
          case 'reach':
            lord.marchBonus = (lord.marchBonus | 0) + eff.amount;
            break;
          default:
            break;
        }
      }
    }
    this.mendRivals();
  }
```

</details>

### 5. `decide:game.rivalMeetDispName` — score 7.1 · worst $0.0122

- **where:** `live/src/game.js` line 7812, `rivalMeetDispName` · 6 branches, 5 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~438 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js

  rivalMeetDispName(disp) {
    switch (disp) {
      case DISP_CURIOUS: return 'curious';
      case DISP_COVETOUS: return 'covetous';
      case DISP_PROUD: return 'proud';
      case DISP_HOSTILE: return 'hostile';
      case DISP_AFRAID: return 'afraid';
      default: return 'indifferent';
    }
  }
```

</details>

### 6. `decide:game.rivalOutsiderTick` — score 6.95 · worst $0.0140

- **where:** `live/src/game.js` line 4156, `rivalOutsiderTick` · 7 branches, 0 listed options, 1 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~802 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  rivalOutsiderTick() {
    const at = this.outsiderAtLarge;
    if (!at) return;
    const gg = this.greatGame;
    if (!gg || !gg.lords) return;
    const proto = ENEMIES[at.id] || {};
    // THE RIDE. Each season a house rides, its riders have a chance.
    const ride = gg.outsiderRide;
    if (ride) {
      const lord = gg.lords.find((l) => l.id === ride.houseId);
      if (lord) {
        const chance = Math.min(0.45, 0.12 + (lord.power | 0) / 220);
        if (ROT.RNG.getUniform() < chance) {
          lord.power = (lord.power | 0) + (proto.rank | 0) * 4;
          this.pushLog(`${lord.name}'s riders brought down ${proto.name}. `
            + 'The board saw who stood when it counted.', '#e8c268');
          if (this.chronicle) {
            this.chronicle.stamp('outsider', `${lord.name} broke the host first.`);
          }
          // It may be standing on this very plane; if it is, it is gone.
          this.enemies = this.enemies.filter((e) => !e || !e.outside);
          this.outsiderAtLarge = null;
          this.outsiderTruce = null;
          gg.outsiderTruce = null;
          gg.outsiderRide = null;
          return;
        }
        lord.lastAct = `rides against ${proto.name} again.`;
      }
    }
    // THE DAWDLE. The truce has a term; outlast it and the strongest house
    // stops pretending the call was ever its cause.
    const ages = (this.turns | 0) - 
  …
```

</details>

### 7. `decide:game.rivalMeetOptions` — score 6.6 · worst $0.0133

- **where:** `live/src/game.js` line 7825, `rivalMeetOptions` · 6 branches, 4 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~665 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  rivalMeetOptions() {
    const r = this.rivalMeet;
    if (!r) return [];
    switch (r.kind) {
      case ENC_CLAIM: return [
        { key: 'y', ans: ANS_YIELD, label: 'Yield: hand it over.' },
        { key: 'r', ans: ANS_REFUSE, label: 'Refuse: it is yours.' },
        { key: 'f', ans: ANS_FIGHT, label: 'Fight for it.' },
        { key: 'i', ans: ANS_IGNORE, label: 'Ride past.' },
      ];
      case ENC_CHALLENGE: return [
        { key: 'f', ans: ANS_FIGHT, label: 'Take the course.' },
        { key: 'r', ans: ANS_REFUSE, label: 'Decline; yield the road.' },
        { key: 'i', ans: ANS_IGNORE, label: 'Ride past.' },
      ];
      case ENC_HAILED: return [
        { key: 'g', ans: ANS_GREET, label: 'Greet them.' },
        { key: 'i', ans: ANS_IGNORE, label: 'Ride past.' },
      ];
      case ENC_AMBUSH: return [
        { key: 'f', ans: ANS_FIGHT, label: 'Meet them.' },
        { key: 'y', ans: ANS_YIELD, label: 'Yield.' },
      ];
      default: return [];
    }
  }
```

</details>

### 8. `decide:game.rivalMeetLine` — score 6.25 · worst $0.0127

- **where:** `live/src/game.js` line 7797, `rivalMeetLine` · 5 branches, 4 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~532 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  rivalMeetLine(enc, read) {
    const name = rivalMeetName(read);
    switch (enc.kind) {
      case ENC_CLAIM:
        return `${name} eyes what you carry. \u201cThat is mine, by the way.\u201d`;
      case ENC_CHALLENGE:
        return `${name} wants a course. The ground is flat enough.`;
      case ENC_HAILED:
        return `${name} hails you — and waits to see what the road makes of you.`;
      case ENC_AMBUSH:
        return `${name} comes at you, and the road is suddenly not wide enough.`;
      default:
        return `${name} sits their mount and watches you.`;
    }
  }
```

</details>

### 9. `decide:game.fileRivals` — score 6.0 · worst $0.0140

- **where:** `live/src/game.js` line 11123, `fileRivals` · 10 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~802 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  fileRivals(planeId) {
    if (!this.greatGame || !planeId) return 0;
    const plane = this.registerPlaneOf(planeId);
    if (plane < 0) return 0;
    if (!this._filedRivals) this._filedRivals = {};
    if (this._filedRivals[planeId]) return 0;
    this._filedRivals[planeId] = true;

    const mine = (this.ascent.holdings || [])
      .filter((h) => h.planeId === planeId && h.parcelIdx != null);
    if (!mine.length) return 0;

    let filed = 0;
    const lords = (this.greatGame.lords || []).filter((l) => {
      if (l.isPlayer || !l.holdings) return false;
      for (const r of l.holdings) if (String(r).startsWith(`${planeId}:`)) return true;
      return false;
    });
    for (const lord of lords) {
      // House 0 is the player. Rivals are numbered from one, and the number
      // has to survive so `designFor` can be asked about them later.
      const house = 1 + (this._rivalHouse ? Object.keys(this._rivalHouse).length : 0);
      if (!this._rivalHouse) this._rivalHouse = {};
      const rights = SURVEY.bornRights(planeId, lord.name, this.runSeed | 0);
      const idx = SURVEY.add(plane, house, rights, 4, true);
      if (idx < 0) break;                       // the plate is full; eight is eight
      this._rivalHouse[lord.name] = { plane, house, idx };
      // They touch the ground you hold here. That is what a rival ON a plane
      // means, and it is what makes y
  …
```

</details>

### 10. `decide:game.spawnMarchRivals` — score 6.0 · worst $0.0138

- **where:** `live/src/game.js` line 3759, `spawnMarchRivals` · 10 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~755 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  spawnMarchRivals() {
    const m = this.march;
    if (!m) return;
    const open = this.marchOpenTiles();
    if (!open.length) return;
    const seed = (this.runSeed + (m.depth | 0) * 8191 + 4242) >>> 0;
    let houses = [];
    if (this.greatGame && typeof this.greatGame.roamers === 'function' && this.regionId) {
      const here = this.greatGame.roamers().filter((l) => l.holdings.has(this.regionId));
      houses = here.slice(0, 3).map((l) => ({ id: l.id, name: l.name, arms: l.arms }));
    }
    const taken = new Set();
    for (const f of (this.marchFolk || [])) taken.add(`${f.x},${f.y}`);
    const free = (x, y) => {
      if (moveCost(m, x, y) == null) return false;
      if (objectAt(m, x, y)) return false;
      if (x === m.x && y === m.y) return false;
      if (taken.has(`${x},${y}`)) return false;
      return true;
    };
    this._rivalsMade = rivalsBegin(seed, houses, open, m.depth | 0, free);
    if ((this._rivalsMade | 0) > 0 && this.marchMsg == null) {
      const n = this._rivalsMade | 0;
      const how = rivalsBackingName();
      this.setMarchMsg(`${n} rival rider${n === 1 ? '' : 's'} on the road`
        + (how === 'wasm' ? ' — read by the AssemblyScript roster.' : ' — read by its twin.'),
        '#d4af37');
    }
  }
```

</details>

### 11. `decide:game.workRetinueIntent` — score 5.95 · worst $0.0141

- **where:** `live/src/game.js` line 24006, `workRetinueIntent` · 7 branches, 2 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~812 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  workRetinueIntent(c, intent, target, power, gate) {
    const spend = () => {
      c.workedThisPlane = (c.workedThisPlane | 0) + 1;
      c.cd = c.cooldown || 4;
      if (intent.say) this.pushLog(intent.say, c.color || '#9fb0c0');
    };

    switch (intent.act) {
      case 'chirurgy': {
        const amt = Math.min(Math.round(intent.heal * power),
                             this.player.hpMax - this.player.hp);
        if (amt <= 0) return false;
        this.player.hp += amt;
        c.hp = Math.max(1, c.hp - intent.cost);
        // THE PERMANENT COST — Call of Cthulhu's POW, and the only thing in
        // this game that takes something and does not give it back.
        if (gate.permanentCost) c.hpMax = Math.max(6, (c.hpMax | 0) - gate.permanentCost);
        this.spawnFloat(this.player.x, this.player.y, `+${amt}`, '#8fd694');
        this.spawnFloat(c.x, c.y, `-${intent.cost}`, '#ff8a8a');
        audio.synth('relic');
        spend();
        return true;
      }

      case 'hedgecraft': {
        if (!target) return false;
        // The satchel, rerolled every plane, and he does not choose it.
        const bag = satchelFor(this.runSeed | 0, this.depth | 0, c.id || c.name);
        const cantrip = bag[(c.workedThisPlane | 0) % bag.length];
        const dmg = Math.max(1, Math.round((cantrip.power + (intent.power | 0) / 2) * power));
        this.damageEnemy(tar
  …
```

</details>

### 12. `speak:game.doParley` — score 5.8 · worst $0.0139

- **where:** `live/src/game.js` line 10134, `doParley` · 8 branches, 3 listed options, 0 rolls
- **why Jev:** the code puts words in a mouth; Jev could choose among the house's own lines by situation
- **the ask:** From this house's own line table, pick the line that fits this situation, or say none fits.
- **answer shape:** `{"lineId": "<id or none>", "reason": "<one sentence>"}`
- **prompt:** ~789 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  doParley(act) {
    const pane = this.parley;
    if (!pane) return;
    const f = pane.who;
    switch (act) {
      case PARLEY_ACT.leave:
        this.parley = null;
        this.pushLog('You ride on. They watch you go.', '#7f8a96');
        return;

      case PARLEY_ACT.take: {
        this.parley = null;
        // The hire path is the one `answerFolk` already ran, reused verbatim
        // rather than copied: one way for somebody to join, and it is tested.
        this.pendingHire = f;
        this.answerFolk(true);
        return;
      }

      case PARLEY_ACT.ask: {
        const rung = RUNGS[Math.max(0, Math.min(RUNGS.length - 1, f.rung | 0))];
        const kit = f.calling ? `They have been ${f.calling}.` : '';
        const worth = this.wouldHire(f)
          // v5.15 — asked of the retinue module when it has loaded. The wage
          // ladder decides whether somebody rides with you, and it is read
          // both here and in `parley.js`; one answer, one place.
          ? `They would ride for ${PG.wageOf(f.rung | 0) ?? wageOf(f)} coin the season.`
          : 'They are not looking for a place.';
        this.pushLog(`${f.name}: a ${rung}. ${kit} ${worth}`.replace(/\s+/g, ' ').trim(),
                     '#8fd6c8');
        f.impressed = (f.impressed | 0) + 1;
        // Asking costs the time, and time on a plane is not nothing.
        if (this.state === '
  …
```

</details>

### 13. `speak:heraldry.heraldrySelfCheck` — score 5.7 · worst $0.0140

- **where:** `live/src/heraldry.js` line 648, `heraldrySelfCheck` · 12 branches, 0 listed options, 0 rolls
- **why Jev:** the code puts words in a mouth; Jev could choose among the house's own lines by situation
- **the ask:** From this house's own line table, pick the line that fits this situation, or say none fits.
- **answer shape:** `{"lineId": "<id or none>", "reason": "<one sentence>"}`
- **prompt:** ~792 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
export function heraldrySelfCheck() {
  const miss = allChargeNames().filter((n) => !chargeFamily(n));
  if (miss.length) return 'unpainted: ' + miss.slice(0, 12).join(', ');
  const noPaint = [...new Set(allChargeNames().map(chargeFamily))]
    .filter((f) => f && !PAINTED_FAMILIES.has(f));
  if (noPaint.length) return 'no painter: ' + noPaint.join(', ');
  if (!ARMORY_BALANCE.balanced) return 'moiety unbalanced';

  const seen = { seme: 0, between: 0, counterchanged: 0, overall: 0, cotised: 0, gemel: 0, fieldOnly: 0 };
  for (let i = 0; i < 80; i++) {
    const a = generateArms(benchRng(2000 + i * 13), { fantasyBias: 0.4 });
    if (!a.blazon || a.blazon.length < 4) return 'empty blazon';
    if (a.chargeName && !chargeFamily(a.chargeName) && !a.chargeFamily) {
      return 'orphan charge: ' + a.chargeName;
    }
    if (a.seme) {
      seen.seme++;
      if (!/semé|crusilly|billety|bezanty|goutté/.test(a.blazon)) return 'seme not blazoned';
    }
    if (a.dressing && !/chapé|chaussé|vêtu/.test(a.blazon)) return 'dressing not blazoned';
    if (a.papelonne && !/papelonné/.test(a.blazon)) return 'papelonne not blazoned';
    if (a.cantonDiff && !/canton/.test(a.blazon)) return 'canton not blazoned';
    if (a.naissant && !/naissant/.test(a.blazon)) return 'naissant not blazoned';
    if (a.cotisedPotenty && !/potenty/.test(a.blazon)) return 'potenty cotise not blazoned';
    
  …
```

</details>

### 14. `decide:game.campaignSeason` — score 5.65 · worst $0.0140

- **where:** `live/src/game.js` line 25132, `campaignSeason` · 9 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~801 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  campaignSeason() {
    if (this._restoring) return null;
    const gg = this.greatGame;
    if (!gg || !gg.lords || !gg.map || !gg.map.regions) return null;
    const holderOf = (r) => {
      if (!r) return null;
      const byRegion = gg.claimed.get(r.id);
      if (byRegion) return byRegion;
      const byRealm = gg.claimed.get(r.realm);
      if (byRealm) return byRealm;
      return r.holder || null;
    };
    const season = this._season | 0;
    let planesRan = 0, acted = 0, moved = 0;
    const lines = [];
    const homes = PLANES.filter((p) => p.home).slice(0, CAMPAIGN.HOME_PLANES);
    let playerLost = 0;
    let saidFacts = false;
    let playerCampaigned = 0;
    const order = this.campaignOrder && this.campaignOrder.coin > 0 ? this.campaignOrder : null;
    for (let pi = 0; pi < homes.length; pi++) {
      const plane = homes[pi];
      const regions = [...gg.map.regions.values()].filter((r) => r.plane === plane.id || r.realm === plane.id);
      if (regions.length < 2) continue;
      const plan = CAMPAIGN.planPlane(regions, holderOf, gg.lords, this.ascent && this.ascent.power,
        (r) => this.garrisonOnRegion(r));
      const playerLocal = plan.houses.indexOf('you');
      const playerBudget = order ? Math.round(order.coin * 1.5 + (this.ascent.power | 0)) : 0;
      const out = CAMPAIGN.runPlane(PG, pi, plan, season, playerLocal, playerBudget);
      if (ou
  …
```

</details>

### 15. `decide:game.resolveRivalMeet` — score 5.65 · worst $0.0140

- **where:** `live/src/game.js` line 7861, `resolveRivalMeet` · 9 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~803 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  resolveRivalMeet(ans) {
    const r = this.rivalMeet;
    if (!r) return;
    this.rivalMeet = null;
    const { i, kind } = r;
    const read = r.read || {};
    const name = rivalMeetName(read);
    const delta = rivalsAnswer(i, kind, ans);
    if (delta) {
      this.score = Math.max(0, (this.score | 0) + delta * 10);
      this.pushLog(delta > 0
        ? 'The road will tell it your way.'
        : 'The road will tell it theirs.', delta > 0 ? '#8fd694' : '#7f8a96');
    }
    if (kind === ENC_CLAIM && ans === ANS_YIELD) {
      const arts = this.artifacts || [];
      if (arts.length) {
        const gone = arts.shift();
        this.pushLog(`${name} takes ${gone.name}.`, '#c9a86a');
      }
    }
    // A fight is a course: bind the roster rider into the Lists and open the
    // real, playable duel. The roster settles the outcome on close.
    if (ans === ANS_FIGHT) {
      rivalsEnterLists(i);
      const L = this.openDuel(this.rivalAsFolk(r), {
        stake: 2 + Math.max(0, Math.min(8, Math.round((read.standing | 0) / 12))),
      });
      if (L) {
        L.who.rivalIndex = i;
        this.pushLog(`A course against ${name}, in the open road.`, '#e8c268');
      }
      return;
    }
    // Closing words per kind, so every answer lands somewhere visible.
    if (kind === ENC_CLAIM && ans === ANS_REFUSE) {
      this.pushLog(`${name} will not forget being refused.`, 
  …
```

</details>

### 16. `decide:game.rivalMayPress` — score 5.3 · worst $0.0140

- **where:** `live/src/game.js` line 8766, `rivalMayPress` · 8 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~801 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
  rivalMayPress() {
    if (!this.greatGame || !this.ascent || this.ascent.emperor) return null;
    if (!this.successionOpen()) return null;
    const rivals = this.rivalClaims();
    if (!rivals.length) return null;
    const mine = contestedWeight(this.myClaim().scores, this.myCoalition().weight);
    const best = rivals
      .map((r) => Object.assign({ w: contestedWeight(r.scores, 0).weight }, r))
      .sort((a, b) => b.w - a.w)[0];
    if (!best || !pressable(best.scores)) return null;
    if (best.w <= mine.weight) return null;
    // Even then, they hesitate — a house that presses and is refused is
    // finished, and they know it. Two turns of leading before they move.
    best.led = (this._rivalLed && this._rivalLed.id === best.id)
      ? (this._rivalLed.turns | 0) + 1 : 1;
    this._rivalLed = { id: best.id, turns: best.led };
    if (best.led < 3) {
      this.pushLog(`${best.name} is being spoken of as the next Emperor. `
        + `They are ahead of you by ${best.w - mine.weight}.`, '#ff8a8a');
      return null;
    }
    // THEY PRESS, AND THEY CARRY IT.
    this.pushLog(`${best.name} presses their claim, and the Assize hears it. `
      + 'The Known Multiverse has an Emperor, and it is not you.', '#ff5566');
    if (this.chronicle) {
      this.chronicle.stamp('ascent', `${best.name} took the Imperial Seat.`);
    }
    this.lostToRival = best.name;
    audi
  …
```

</details>

### 17. `decide:surveyor.designFor` — score 5.3 · worst $0.0140

- **where:** `live/src/surveyor.js` line 770, `designFor` · 8 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~805 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
export function designFor(plane, house) {
  const m = useOdin && odin();
  if (m && typeof m.cp_design_aim === 'function') {
    const aim = m.cp_design_aim(plane | 0, house | 0);
    return {
      aim,
      target: m.cp_design_target(plane | 0, house | 0),
      from: -1,
      worth: m.cp_design_worth(plane | 0, house | 0),
      feasible: aim !== 0,
    };
  }
  const b = boards[plane | 0];
  const none = { aim: 0, target: -1, from: -1, worth: 0, feasible: false };
  if (!b || !b.parcels.length) return none;
  const h = house | 0;
  let d = none;

  // 1. RELIEVE MY OWN CUT-OFF GROUND.
  for (let i = 0; i < b.parcels.length; i++) {
    if (b.parcels[i].holder !== h || !cutOff(plane, i)) continue;
    for (let j = 0; j < b.parcels.length; j++) {
      if (b.parcels[j].holder === h || !b.adj[i][j]) continue;
      const w = potentialYield(plane, i) * 3 + 6;
      if (w > d.worth) d = { aim: 1, target: j, from: i, worth: w, feasible: true };
    }
  }
  if (d.feasible) return d;

  // 2. OTHERWISE TAKE SOMETHING WORTH HAVING, and weigh what it is defended by.
  for (let i = 0; i < b.parcels.length; i++) {
    if (b.parcels[i].holder !== h) continue;
    for (let j = 0; j < b.parcels.length; j++) {
      if (b.parcels[j].holder === h || !b.adj[i][j]) continue;
      let w = potentialYield(plane, j) * 2 + b.parcels[j].ground;
      w += Math.floor(b.parcels[j].unrest / 10);
   
  …
```

</details>

### 18. `decide:surveyor.designLine` — score 5.3 · worst $0.0131

- **where:** `live/src/surveyor.js` line 853, `designLine` · 8 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~618 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
export function designLine(plane, house, detail, nameOfParcel) {
  const d = designFor(plane, house);
  const lvl = Math.max(0, Math.min(3, detail | 0));
  if (lvl === 0) return '';
  if (!d.feasible) {
    return lvl >= 2 ? 'they intend to sit still this season' : 'their people are quiet';
  }
  if (lvl === 1) return 'something is being got ready';
  const naming = (i) => (typeof nameOfParcel === 'function'
    ? nameOfParcel(i) : String.fromCharCode(65 + (i | 0)));
  const what = d.aim === 1
    ? `to break through to their own stranded ${naming(d.from)}`
    : `to take ${naming(d.target)}`;
  if (lvl === 2) return `they mean ${what}`;
  return `they mean ${what}`
    + (prospects(plane, house, d.target)
        ? ' — and they have the men for it'
        : ' — and they have not got the men for it, yet');
}
```

</details>

### 19. `speak:game.heraldOfficeKey` — score 5.0 · worst $0.0140

- **where:** `live/src/game.js` line 31243, `heraldOfficeKey` · 10 branches, 0 listed options, 0 rolls
- **why Jev:** the code puts words in a mouth; Jev could choose among the house's own lines by situation
- **the ask:** From this house's own line table, pick the line that fits this situation, or say none fits.
- **answer shape:** `{"lineId": "<id or none>", "reason": "<one sentence>"}`
- **prompt:** ~791 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js

  heraldOfficeKey(k) {
    const office = this.heraldOffice;
    if (!office) return;
    if (k === 'Escape' || k === 'Backspace') {
      this.heraldOffice = null;
      this.pushLog('The Herald sands the page and waits.', '#7f8a96');
      return;
    }
    const deedCount = Math.max(1, this.heraldDeeds().length);
    if (k === 'ArrowUp' || k === 'ArrowLeft') { office.sel = (office.sel + deedCount - 1) % deedCount; return; }
    if (k === 'ArrowDown' || k === 'ArrowRight') { office.sel = (office.sel + 1) % deedCount; return; }
    if (k === '1') {
      this.heraldOffice = null;
      if (!this.mount) return;
      if (this.mount.given && !mayReplace(this.mount.given.route | 0, ROUTE.herald)) {
        this.pushLog(`The roll already calls her ${callHer(this.mount)}. The Herald will not overwrite it.`, '#ff8a8a');
        return;
      }
      if (!this.worldNames(ROUTE.herald, 'the Herald', 'The Herald enters the mount on the roll.')) {
        this.pushLog('The Herald finds no name that can be entered.', '#ff8a8a');
      }
      return;
    }
    if (k === '2') {
      const deeds = this.heraldDeeds();
      if (!deeds.length) {
        this.pushLog('There is no unfiled deed in your keeping.', '#7f8a96');
        return;
      }
      const d = deeds[Math.max(0, Math.min(deeds.length - 1, office.sel | 0)) % deeds.length];
      this.heraldedDeeds.push({ source: d.id, label
  …
```

</details>

### 20. `decide:covet.pickPretext` — score 4.85 · worst $0.0120

- **where:** `live/src/covet.js` line 325, `pickPretext` · 1 branches, 0 listed options, 1 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~393 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
export function pickPretext(item, rng) {
  const pool = pretextsFor(item);
  if (!pool.length) return null;
  return pool[Math.floor(rng() * pool.length) % pool.length];
}
```

</details>

### 21. `decide:secrets.pickWeighted` — score 4.85 · worst $0.0121

- **where:** `live/src/secrets.js` line 352, `pickWeighted` · 1 branches, 0 listed options, 1 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~428 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js

function pickWeighted(list, rng, mapWeight) {
  let total = 0;
  for (const it of list) total += mapWeight(it);
  let r = rng.getUniform() * total;
  for (const it of list) {
    r -= mapWeight(it);
    if (r <= 0) return it;
  }
  return list[list.length - 1];
}
```

</details>

### 22. `decide:campaign.planPlane` — score 4.6 · worst $0.0141

- **where:** `live/src/campaign.js` line 93, `planPlane` · 6 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~819 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
export function planPlane(regions, holderOf, lords, ascentPower, holdingGarrison) {
  // held ground first, so a plane of nine regions never drops a holding to
  // fit the Odin's eight; the free ground is what gets left out
  const held = regions.filter((r) => holderOf(r) != null);
  const free = regions.filter((r) => holderOf(r) == null);
  const parcels = held.concat(free).slice(0, MAX_PARCELS);
  const houses = [];               // local index → lord id
  const local = new Map();         // lord id → local index
  const lordById = new Map((lords || []).map((l) => [l.id, l]));
  const seated = new Set();
  const label = (r) => r.name || (r.biome ? `${String(r.biome).replace(/_/g, ' ')} (${r.rx | 0},${r.ry | 0})` : r.id);
  const rows = parcels.map((r) => {
    const lordId = holderOf(r);
    let h = NO_HOUSE;
    if (lordId != null) {
      if (!local.has(lordId) && houses.length < MAX_HOUSES) { local.set(lordId, houses.length); houses.push(lordId); }
      h = local.has(lordId) ? local.get(lordId) : NO_HOUSE;
    }
    const lord = lordId != null ? lordById.get(lordId) : null;
    // a house's SEAT on this plane is the first ground it holds here: a
    // seatless house is cut off everywhere (the Odin's own proof), and would
    // spend every season "relieving" itself
    const isSeat = !!(lord && !seated.has(lordId));
    if (lord) seated.add(lordId);
    // v8.30 — the p
  …
```

</details>

### 23. `decide:rivals.rivalsStep` — score 4.6 · worst $0.0140

- **where:** `live/src/rivals.js` line 1154, `rivalsStep` · 6 branches, 0 listed options, 0 rolls
- **why Jev:** the code decides for a non-player and a policy could weigh more than it does
- **the ask:** Given this state, which of the listed options should this actor take, and why in one sentence?
- **answer shape:** `{"choice": "<one of the option ids>", "confidence": 0.0, "reason": "<one sentence>"}`
- **prompt:** ~801 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js
export function rivalsStep(g) {
  const eng = pickModule();
  const out = { fresh: [], arrived: [] };
  const m = g && g.march;
  if (!m || STATE.count === 0) return out;

  eng.rehash();
  eng.separate(1);
  eng.stepAll(1, 1);
  eng.tickReplans(m.w, m.h);
  eng.tickCooldowns();

  const lookBonus = 0;
  const fresh = eng.sweepRecognition(m.x | 0, m.y | 0, lookBonus);
  const depth = STATE.depth;

  for (let i = 0; i < STATE.count; i++) {
    const mm = meta(i);
    const seenNow = eng.hasFlag(i, RF_SEEN);
    const x = eng.getX(i), y = eng.getY(i);
    const arrived = (x === eng.getDestX(i) && y === eng.getDestY(i)
      && !(mm.prevX === eng.getDestX(i) && mm.prevY === eng.getDestY(i)));
    mm.prevX = x; mm.prevY = y;

    if (seenNow && !mm.seen) {
      mm.seen = true;
      mm.certain = eng.recognise(i, chebDist(x, y, m.x | 0, m.y | 0), lookBonus) >= 2;
      const d = chebDist(x, y, m.x | 0, m.y | 0);
      const houseName = mm.house >= 0 && STATE.houses[mm.house]
        ? STATE.houses[mm.house].name : 'no house';
      const how = mm.certain ? 'You know the arms' : 'You read the arms';
      const loco = LOCOMOTION[(eng.getLoco(i) | 0) % LOCOMOTION.length];
      out.fresh.push({
        i,
        line: `${how} of ${mm.name}${mm.house >= 0 ? ` — ${houseName}` : ''}, `
          + `${loco.name}, ${d} tile${d === 1 ? '' : 's'} off.`,
        certain: mm.certain,
      }
  …
```

</details>

### 24. `speak:heraldry.paintMarshalled` — score 4.4 · worst $0.0140

- **where:** `live/src/heraldry.js` line 2565, `paintMarshalled` · 4 branches, 3 listed options, 0 rolls
- **why Jev:** the code puts words in a mouth; Jev could choose among the house's own lines by situation
- **the ask:** From this house's own line table, pick the line that fits this situation, or say none fits.
- **answer shape:** `{"lineId": "<id or none>", "reason": "<one sentence>"}`
- **prompt:** ~798 tokens in, 400 out max

<details><summary>the code as Jev would see it</summary>

```js

function paintMarshalled(ctx, a, x, y, w, h) {
  const cut = (coat, sx, sy, sw, sh) => {
    ctx.save();
    ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
    paintCoat(ctx, coat, x, y, w, h);
    ctx.restore();
  };
  const squash = (coat, sx, sy, sw, sh) => {
    ctx.save();
    ctx.beginPath(); ctx.rect(sx, sy, sw, sh); ctx.clip();
    paintCoat(ctx, coat, sx, sy, sw, sh);
    ctx.restore();
  };

  switch (a.marshalling) {
    case 'impaled':
      squash(a.dexter, x, y, w / 2, h);
      squash(a.sinister, x + w / 2, y, w / 2, h);
      // Fox-Davies ch. XXXIII: a bordure on an impaled coat stops at the pale.
      erasePalarBordure(ctx, a.dexter, x, y, w, h, true);
      erasePalarBordure(ctx, a.sinister, x, y, w, h, false);
      ctx.save();
      ctx.strokeStyle = 'rgba(11,11,16,0.85)';
      ctx.lineWidth = Math.max(1, w * 0.02);
      ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
      ctx.restore();
      break;

    case 'dimidiated':
      cut(a.dexter, x, y, w / 2, h);
      cut(a.sinister, x + w / 2, y, w / 2, h);
      ctx.save();
      ctx.strokeStyle = 'rgba(11,11,16,0.85)';
      ctx.lineWidth = Math.max(1, w * 0.02);
      ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
      ctx.restore();
      break;

    case 'quarterly': {
      const q = a.quarters;
      squash(q[
  …
```

</details>

## Learnings for polyjev (recursive — read back before the next game)

- 128 candidate places across 136 files: advise 7, decide 82, speak 36, tune 3
- 4 decisions are ROLLED (rng inside) — the cheapest, safest slices: Jev replaces a coin, the coin stays as the fallback. First candidates: decide:greatgame._agendaFor, decide:game.rivalOutsiderTick, decide:covet.pickPretext
- worst case per question at claude-sonnet-5: $0.0120–$0.0141; a $5 sweep buys 354+ questions of the dearest shape
- the ROADMAP names 9 deferred decision/advice promises — read them before the code; a promised advisor is a better slice than a found rng
