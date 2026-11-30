# One army-size scheme for the whole game (proposal, 2026-10-17)

Douglas asked:
- "have we reconciled that your test battle's men are much bigger than those little garrison additions to the retinue … armies WILL eventually be big when you get close to emperor like 10's of thousands";
- "just like total war our men per unit varies by whether theyre archers and stuff … really filling out what a unit-type's definitions are";
- "everything where an army-size is a needed concept in the whole game";
- "the biggest factions early on do have huge armies just that the player may be lucky and evade them";
- "as a cavalier you are not-yet-of-concern unless moderately rarely you are";
- "threat scales with rise in the world", with variation from clientage, cooperation and reputation;
- "easy to hire but they might be backstabbing … not too likely … as much as regular human nature";
- "a Battle of Falkirk type of total war betrayal … it should cost your rivals … a big move to betray at scale".

## 1. Measured today: no army size means the same thing twice

| Where | How men are counted now | What that gives |
|---|---|---|
| Your column fight (`columnScene`) | one mark per person, at most 10 a side | the only honest count |
| Monster fight (`monsterScene`) | `column.length × 120` | 6 companions are fought as 720 men |
| House battle (`hostScene`) | strength point × 1,000 | at turn 0, power 8–41 means **8,000–50,000 men per house** |
| House field (`fieldScene`) | strength point × 120 | the same house is 1/8 the size on another screen |
| Your company (`syncCompany`) | followerForce ÷ 4 points; muster × 2–3 points; garrison ÷ 3 | at host scale **a 6-man squad becomes ~12,000 men** |
| Power over time (`G.step`, 400 turns, seed 31337) | median 26 → 103 → 517 → 2,000 → 5,627 | at × 1,000 a median house fields **5.6 million** by turn 400 |
| Nest war-bands | strength 4–25, the road clash rule | a "strength", no men at all |
| Road clash (`caravans.clash`) | odds = 50 + 6 × (difference in strength) | a gap of 7 is 90% whether it is 7 vs 14 or 700 vs 707 |
| Portal relief (`battleRelief`) | foot, strength 2–7, any house | a great house's relief = a cousin's |
| Unexpected friend | strength from atk/rung × 1.5 | ~3–15 points: thousands of men |

## 2. The scheme

### A. One currency: headcount

Every army is **units**. A unit has a **type** and a number of **men**. Everything else is derived from men × the type:
- the strength a battle is decided on;
- the marks drawn;
- the casualty report;
- the road odds.

There is one function for both sides, and nothing carries a separate "strength" that can drift from the men.

### B. Unit types, Total War style

A unit fills to its type's **full size**. A squad of 6 is a unit of 6 that can grow to its full size.

| Type | Full size | Worth per man | Role |
|---|---|---|---|
| levy (peasant spears) | 120 | 0.5 | fills a line; wavers |
| foot (spearmen, line) | 100 | 1.0 | the line; square against horse |
| billmen / heavy foot | 80 | 1.4 | shock foot |
| archers / slingers | 60 | 0.8 melee, plus volleys | range; an empty quiver goes into the line |
| crossbows (arbalesters) | 60 | 0.9, plus bolts | slower, harder volleys |
| light horse / scouts | 40 | 2.5 | flank, chase, screen |
| knights (the lord's own) | 24 | 5.0 | the wedge's shock |
| sappers / engines | 4 engines + 32 crew | engines | siege; needs a siege-works |
| naphtha throwers | 24 | 1.2, plus fire | raster fire; needs the craft |
| flyers | 12 | 6.0 | needs an aerie |
| battle magi | 8 | 8.0, plus spells | casters (`autofire` / `FIELD_SPELLS`) |
| oarsmen / marines | 100 | 1.0 at sea | the naval reading of foot and levy |

These live in one pure, self-checked table (`unittypes.js`). Today's wing kinds map onto it, so nothing that exists is lost.

### C. A house's size: a curve that flattens, proposed 900 × √power

| Power | When (median house) | Men |
|---|---|---|
| 8 | weakest at turn 0 | ~2,500 |
| 26 | median at turn 0 | ~4,600 |
| 41 | strongest at turn 0 | ~5,800: huge to a cavalier, and avoidable |
| 517 | median at turn 100 | ~20,000 |
| 2,000 | median at turn 200 | ~40,000 |
| 8,042 | strongest at turn 400 | ~81,000: an Emperor's tens of thousands |

The house's mix (retinue, foot, levy, horse, reserve, engines) is today's `armyOf` proportions, cut into units of each type's full size. The constant is the one dial: 900 gives the table above; 1,200 would put the strongest at turn 0 near 7,700.

### D. Your own side, at its real headcount

You, plus each follower (1 man each, their own kit), plus the muster, plus squads, plus volunteers, plus garrisons. Garrison strength becomes men, and a garrison only takes the field when it is defending.

The **same men** appear on every screen. Your column of 9 is 9 at man scale and 9 in the host's report.

### E. Drawing scale comes from the headcount, not the screen

| Men on the field | One mark is |
|---|---|
| up to about 40 | one man |
| up to about 2,000 | a file of a unit |
| up to about 20,000 | a host block |
| more | a house |

A cavalier and his squad never become a thousand-man block because the screen was a "host" screen.

### F. Every place an army size is needed

- **Column and monster fights:** real men. A monster's adjuncts are its own.
- **Nests and barbarians:** a nest is a warband of men, proposed **8 men per point of nest strength**: a burrow of ~40, a deep barrow of ~200. A band rides out with a third to all of them, as now. Booty dresses the foot, as now.
- **Road clashes** (bands, caravans, reprisals, sacking): odds come from the **ratio** of worth, not the difference. 6 against 12 and 6,000 against 12,000 are the same fight. Each unit's worth counts, so a knight is worth five spearmen.
- **Caravans and settlers' trains:** guards in men by type, typically 10–60. A great house's train is guarded like one.
- **Portal relief:** a contingent of the relieving house's own army, 10–25% of its men by disposition. A great house's relief is a real army; a cousin's is a few hundred.
- **Unexpected friend:** their own retinue at its headcount, knights and horse, typically 20–150.
- **Volunteers and squads:** already counted in men; they now fill typed units.
- **Wars between houses** (`greatgame` decide): strength is derived from units, men × worth. The board's harnesses keep the same winners at the same odds, so the Great Game's balance holds.
- **Naval:** the same units read at sea (oarsmen, marines).

### G. Who comes for you: threat grows with your rise

A great house **notices** you according to:
- your rung;
- your holdings near theirs;
- your reputation and clientage. A foolish refusal, a bad name or an unlucky enemy raise it; a client or patron lowers it.

A plain cavalier is beneath notice; a great host can stand on the map, and you may ride around it. A lucky noble or semi-noble start, about 1 in 40 for a platoon and about 1 in 1,000 for a Baron, starts with some notice. This uses `ascent` (rung, `townSway`) and the reprisal and rival hooks, rather than a new mechanic.

### H. Loyalty: betrayal at human-nature rates

- **Small scale (exists).** Faithless followers (`folk.js`, about 1 in 17 lesser hires) and the 1-in-8 desertion per volley (`column.js`) stay as they are. Easy to hire, sometimes a plant.
- **At scale (new), a Falkirk.** A rival can suborn an allied or client **wing** to leave the field, or rarely to turn. The rate, the cost and the warning:
  - It is **rare**: considered only when the rival is at war with you, can pay, and the wing is wavering, grudging or newly bought.
  - It **costs the rival** coin and standing up front, whether it works or not.
  - The house that turns loses reputation with every house that sees it.
  - It is **telegraphed**: the wing's disposition reads "wavering" before the battle, and the player can answer with pay, hostages, or the general's standard close by.
  - It uses the relief dispositions that already exist (sworn, wavering, grudging).
- **The feel: "Vladimir Harkonnen did indeed betray Leto I, but it was a white knuckle ride the whole time."** A betrayal at scale is a **plot**, not a die roll. It runs over several seasons, and the plotter pays every season. Each season it can be **exposed**: by your agents, by an Inn rumour, or by the suborned house getting cold feet.
  - If it is exposed, the plotter loses what it spent, takes a reputation blow, and gives you a casus belli.
  - **The intended victim gains a big reputation boost** when a plot against them fails, whether it was exposed or dropped, and whether or not they had to fight any of it. Surviving a great betrayal is a standing in itself: other houses read it as luck, strength or good intelligence, and treat you accordingly. The boost is larger the more the plotter spent and the greater the plotter's standing.
  - If it **springs**, it is decisive: a wing leaves or turns at the worst moment, as at Falkirk.
  - Most plots never spring. They are dropped when they get too costly, or exposed first.

  The plot takes its seasons from the Great Game turn, and its exposure chance from the agents and Inns that already exist (`spiesOn`, the mission rule).

## 3. Phases (each one shipped and measured on its own)

1. `unittypes.js`: the table, headcount to units, men to worth, men to marks. Pure and self-checked, with a harness.
2. **Houses:** the √ curve. `armyOf` gives typed units. Battles are decided on worth; the board's harnesses must keep their outcomes.
3. **Your side:** `syncCompany` and the column count real men. One count across every screen.
4. **The road:** the nest men, the clash on a ratio, caravan and settler guards, reprisals.
5. **Relief and friends:** contingents sized from the relieving house; the friend's real retinue.
6. **Notice and threat, then the Falkirk.**

## 4. For Douglas to settle

1. **The curve's constant:** 900 × √power (strongest at turn 0 ~5,800, top at turn 400 ~81,000), or a bigger or smaller dial.
2. **The unit sizes** in the table: these are my Total War-flavoured guesses, and yours to change.
3. **Nest men:** 8 per point of nest strength.
