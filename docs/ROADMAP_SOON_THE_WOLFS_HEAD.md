# ROADMAP — SOON: THE WOLF'S HEAD (the Robin Hood arc)

Written 2026-11-11 by Claude (Fable 5.2) at Douglas's dictation, while the 11.97 battery ran.
Status: **FIRST CUT BUILT in v11.98** (`live/src/outlaw.js`, wired through game.js). **v12.04** stores the five unplayed roads, a rival outlaw record, the link price, the wager odds, and an Accuser's train (`V1204_WOLFS_HEAD_BACK`). They are not a button. **v12.05** plays one of those roads on the Customs page. The choice and the
flight, the Accusers, heavier hosts, shut halls, the folk hero and the Ballad, the term, three roads
back (the term, the pardon for service, redemption by fine), the retainers' errands, and the clientela's
steering. **THE HUNT BUILT in v11.99**, with the town watch: the fence (coin only, a quarter worse
either way, no essence bought), the trail (two nights on one square, or a walled town, to five, shown
as HUE beside DAY), and sanctuary (forty days at a shrine or a chapter house, once a place, and no
host strikes while it lasts). A folk hero's levy is higher, and endowing spare pieces sings one Ballad
step. **THE PARCEL CARD BUILT in v12.00**: a rival house keeps a file of four on each parcel, the same
decay thins a detached garrison on both sides, and a filed card keeps those men. Still owed: steadings
as shelter (the module on disk is a battlefield, not a camp), rob-and-endow from an Accuser's own train,
the wager of battle, the map mark and its price, the other five roads, rival houses running the arc, the
sixteen variants, THE BILL as its own plate, and the honours. The five dials below stay decided. Do not re-ask them.

## Douglas's words (the brief, kept whole)

> "roadmap for SOON that we want the Robin Hood arc : a nobleman has a trial under the existing trial
> system, they are sentenced to 1) death or 2) really bad demotion down to only a few parcels and they
> evade capture (especially if sentenced to death) and become 'something of a folk hero' which is a
> status they now hold from now on, and in the case of directly fleeing the court's justice for death
> penalty or almost-as-bad they have to fight harder than normal battles, but they can do things to
> Reverse Their Outlawry if they stay alive long enough."

> "think of some decent number of variants that we will wire ALL of them when we eventually can. take
> it from real middle ages stories and inspiration from fan fiction in fantasy and science fiction too.
> for example we might track a list of Their Accusers like in braveheart the movie we have the 3 guys
> that are creepers that engineered Falkirk that get taken out. ridding the Accusers makes Reversing
> the Outlawry easier or faster or both. the cavalier's retainers aren't stupid they intelligently can
> go after the accusers. obviously their clientela network can arrange the battles to happen near the
> cavalier so its not a mystery when they can find the path out."

## 0. The arc in one paragraph

A house is tried (bench.js, v11.97). The sentence is death, or a ruinous Attainder. Instead of the ride
ending, the condemned may **break from the court**. From that moment they are a **wolf's head**: outside
the law, hunted by heavier hosts than a lawful house ever meets, shut out of the halls. The countryside
takes them in, and the first season they survive they become **something of a folk hero**, a standing
that never leaves them, pardoned or not. The Bill that condemned them was signed by named **Accusers**.
Outlawry is reversed by living long enough and by one of several roads back; every Accuser removed,
exposed or reconciled makes every road shorter and cheaper. The outlaw's own people are not passive:
retainers propose and run errands against the Accusers, and the clientela (clients, sworn men, kin,
towns that love the house) **steers the Accusers' columns to within reach** and says so on the map.
The same arc runs for rival houses.

## 1. What already stands (so this is mostly wiring)

| Need | Already in the tree |
|---|---|
| A trial, a bill, a ladder, a yearly session, rivals tried too | `bench.js`, `landsraadSentence`, `benchSeason` (v11.97) |
| A capital sentence | `applyLandsraadVerdict` at a failed press: today it calls `die()` |
| Ground stripped, rank falling with it | `loseGroundToFortune`, `noteRung`, `applyPressBackfire` (v11.92) |
| A ruined lord who lives on landless | `fallOf` / `retainable` (v3.30): "you can hire the lord you ruined" |
| Hosts in five sizes that hunt | `hosts.js` (v11.72): war-band, raid, host, army, great host; `V1168_HUNT_ROUTE` |
| Outlaw war-bands on the March | `nests.js` bands; "the outlaw war-band of ..." (game.js) |
| The countryside as a body with an opinion | `levyfolk.js` (v11.79), town `regard`, steadings (v11.75), `coinage.js` (coin is the countryside's) |
| Risings behind a pretender | `downfall.js` (v11.70): nests and peasants together |
| Plots, plants and forged papers | `provocateurs.js` (v11.62), `setup.js` (the plot and the puff), the burning script's forged manifesto (v11.71) |
| Agents sent on errands, lawful or not | `agents.js`, the Quiet War and the knife (`culture.quietErrand`) |
| A duel that settles things | `duel.js` / the Lists (v3.90), champions sent by coalition houses (v4.60) |
| Clients, sworn lords, kin sponsor | `ascent.clients`, `ascent.swornLords`, `this.kin` (sponsor stands off the coalition) |
| Retainers who act on their own | `squads.js`, `retinuemagic.js` schools, commissions, `tryBattlefieldPromotion` |
| An Emperor who can change | `imperium`, `seatOtherEmperor`, councils (`downfall.councilVerdict`) |
| Pardons as paper | `writs.js` (writs of passage), the Assize's register |

## 2. The five acts

### Act I — The sentence (exists) and the choice (new)

Two sentences open the arc:

1. **Capital condemnation** (net grievance past six at a failed press for the Seat).
2. **Ruinous Attainder** ("almost as bad"): a new top band of the existing Attainder, reached when the
   bill is heavy enough that the house would be left with **three parcels or fewer** (proposal: net 9+,
   or any Attainder ordered while the house is already under a Bloodwrit it lost). The Bench orders the
   house stripped to a remnant: seat plus at most two parcels, every sworn lord released, arms abated.

At either, the result card (11.95's `drawAssizeOutcome`) gains a second line of buttons:

- **Submit.** Capital: the ride ends as it does today (the honest default; nothing is taken away).
  Ruinous Attainder: the house keeps its remnant, stays lawful, and climbs back the slow way.
- **Break from the court.** The flight (Act II).

A house with a clean or generous record never sees this card, exactly as today (the 11.94 shield).

### Act II — The flight

Not a button that always works. One resolved scene, on the scale the game already uses for a press:

- **Odds** from facts, not a die alone: mount top speed and momentum (the game's core verb), followers
  present, a sworn lord who holds the door, favour of the house whose hall it is, and whether the
  sentence was death (the condemned run harder: Douglas's "especially if sentenced to death").
- **Won clean:** out and away with the column.
- **Won dirty:** out, but someone is left behind: a named retainer taken (a later rescue errand), or the
  mount shot from under the rider (the remount store, v4.70, finally matters at a dramatic moment).
- **Lost:** capital is carried out (ride ends); a ruinous Attainder becomes captivity for a season
  (stores bleed, the remnant shrinks by one), after which the choice is offered once more from a cell
  (the Mortimer-in-the-Tower variant: an escape bought by a client).

The moment of flight **names the Accusers** (section 4) and stamps the chronicle.

### Act III — The wolf's head (harder than normal battles)

Status `outlaw` on the ascent (saved; see section 8). While it stands:

- **Any man's hand.** Hosts sent against the rider are drawn **one tier heavier** than `hosts.js` would
  otherwise send, and bounty parties ride from every Accuser's house. This is the "fight harder than
  normal battles" rule, stated as one number so it is tunable: `OUTLAW_TIER_SHIFT = 1`.
- **No relief from the halls.** Lawful allied hosts do not ride to the rider (they would be harbouring).
  Help comes only from the country (Act IV) and from houses that break with the court to do it.
- **The halls are shut.** Hall audiences, the Assize, tithes and the Ways' shares are suspended. Town
  markets trade through a fence: coin only, a worse rate, no essence.
- **The remnant holds or falls.** Parcels still held are garrisoned ground under siege pressure; each
  season one may be invested. Losing all of them does not end the ride: a landless outlaw is the purest
  form of the arc.
- **A fugitive leaves a trail.** Camping two nights on one square, or entering a walled town, raises
  the hue and cry (a meter the March HUD shows beside DAY, where 11.97 put the sky).
- **Sanctuary.** A shrine or a chapter house gives forty days: no host may strike, and nothing else may
  be done. It is a breath, not a cure (the medieval rule, and it gives shrines a second use).

### Act IV — Something of a folk hero (a status held from now on)

Earned, not granted: **survive one full season as a wolf's head**, or win one field against a bounty
host. From then `folkHero` is permanent, through pardon, through the Seat, through death into the Hall
of Riders.

What it does, on systems that exist:

- **The countryside turns out.** `levyfolk.answer` reads it: more peasants answer the outlaw's call
  than a lawful house of the same size could raise, on open country most of all.
- **Steadings shelter.** A steading (v11.75) hides the column for a night: the trail meter falls.
- **Coin, not essence.** The country pays in its own currency: gifts, a share of what the outlaw takes
  from an Accuser's train and gives away (see below).
- **Rob the rich.** Taking an Accuser's or the Seat's caravan (caravans, v9.68) and **endowing a town**
  with it (`endowTownSpoils`, v11.11) is the engine: it raises the Ballad and counts as a good deed on
  any later bill. Keeping the loot does neither.
- **The Ballad.** A number that only rises: fields won as an outlaw, loot given away, Accusers brought
  down, seasons survived. It feeds the **acclamation** road at the Assize (renown), so a folk hero's
  claim to the Seat is argued by the country itself. It is also what a pardon is weighed against.
- **The halls remember differently.** After any pardon, favour with houses of the old blood is capped
  for a time; favour with marcher houses and the nests' neighbours is raised. A folk hero is never
  quite one of them again.

### Act V — Reversing the outlawry

Two clocks and several roads.

**The term.** Outlawry has a term (proposal: twelve seasons, three family years; the Icelandic lesser
outlawry was three years abroad and then a man was whole again). Surviving the whole term reverses the
outlawry by itself: the sentence lapses, the house is lawful, the lost ground stays lost. This is the
floor: "stay alive long enough" always works.

**Each Accuser dealt with shortens the term by a quarter and cheapens every road below** ("easier or
faster or both"). With all of them dealt with, the Bill has no one left to speak to it and any road
below is open at once.

The roads (each a variant in section 3 leans on one of them):

1. **The King's pardon for service.** Break an outsider host or a warp vanguard on the Seat's behalf
   while outlawed (the Crown pardoned outlaws who served in its wars). One great field, pardon entire.
2. **Redemption by fine** (the Dictum of Kenilworth: the Disinherited bought their lands back at a
   multiple of their yearly value). Pay N seasons' yield of each lost parcel and it is restored; N
   falls with each Accuser dealt with (proposal: 5, 4, 3, 2).
3. **Wager of battle.** Challenge an Accuser in the Lists (`duel.js`). Win, and that Accuser is dealt
   with **and** his count on the Bill is struck in open court.
4. **The feat before the Seat** (Adam Bell, Clym of the Clough and William of Cloudesley won pardon by
   a shot nobody could make). A mount-skill trial drawn from the saddle's own achievement
   (`achievements.js`): do the mount's feat in front of the court.
5. **The Bill overturned.** If any Accuser was an **Engineer** (section 4) and is **exposed**, the
   trial is reheard: the Accuser stands where the rider stood, on the same ladder.
6. **A new Emperor's amnesty.** When the Seat changes hands, the new Emperor may clear the roll. Odds
   by favour and the Ballad. Backing a pretender (the rising, v11.70) is a way to make that happen.
7. **Take the Seat as an outlaw** (the Bruce: excommunicate, outlawed, crowned). The acclamation and
   conquest roads stay open to a wolf's head; election and precedent do not. Crowned, the rider
   pardons themself, and the Accusers answer to a council.
8. **Sit in judgment** (the Tale of Gamelyn: the outlaw king walks into the court, puts the false
   justice in the dock, and sits as justice himself). With the Ballad high and two Accusers down, the
   outlaw may ride into the Landsraad's next session with the country at his back: a field fought at
   the court's gate; won, he presides over that sitting.

Pardoned by any road: `outlaw` clears, `folkHero` stays, the Ballad stays, the chronicle says how.

## 3. The variants (all to be wired; each is a named shape of the same five acts)

Each variant is chosen by the facts of the trial, never by a menu. Several can be true of one ride.
The inspirations are named so the next agent knows the shape meant; the game uses its own names,
houses and words, and recreates none of these stories.

| # | Variant | Sparked when | What is different | The road it favours | Shape borrowed from |
|---|---|---|---|---|---|
| 1 | **The Greenwood** | Death sentence, flight won clean, a forest or mire region within reach | The classic: a hidden camp (a steading the outlaw founds), loot given to towns | Pardon for service; amnesty | Robin Hood |
| 2 | **The Disinherited** | Ruinous Attainder, defied | The remnant is the base; the fight is for specific named parcels | Redemption by fine | Fulk FitzWarin; the Disinherited after Evesham |
| 3 | **The Engineered Field** | An Accuser is an Engineer who caused the loss that led to the trial (a levy that did not come, a wing that withdrew) | The Accusers are the story; each one's fall is a set piece | The Bill overturned | Braveheart's Falkirk and the three who sold it |
| 4 | **The List** | Three or more Accusers, a retainer taken in the flight | A written list on a plate; names struck through as they fall; the rescue is on it | Wager of battle; the list emptied | The Count of Monte Cristo; a hundred revenge tales |
| 5 | **The Fen** | Flight into water country with a water or mire-capable mount | The host cannot follow where the mount can go (`moveCostRidden`); raids by boat | The term, outlasted | Hereward the Wake |
| 6 | **The Exile's Sword** | Flight off the plane entirely (a moongate, the Gate Network of 11.96) | Serve another plane's house as a captain; win ground abroad; come home with a host | Take ground, then pardon by strength | El Cid; Eustace the Monk |
| 7 | **The Lesser Outlawry** | Sentence one band below ruinous | A fixed three-year exile with a ransom paid up front; return whole if the term is kept, full outlaw if broken | The term | Icelandic law; Grettir |
| 8 | **The Marsh Host** | The Ballad is high and other outlaws exist on the board | Other condemned houses and war-bands gather under the rider: a host of the outlawed, with its own roll | Amnesty and enlistment: the Seat offers pardon to the whole host for one war | The Water Margin |
| 9 | **The Desert Power** | Flight into a nest people's country with regard there | A nest people (v10.86, v11.92 forms) adopts the house; their forms fight in its wings | Take the Seat as an outlaw | Dune's exile among the Fremen, and its Landsraad |
| 10 | **The Returning King** | The reigning Emperor is absent, a warden-in-absence rules (`culture.appointWarden`) and is an Accuser | The outlaw is loyal to the absent Seat against its steward | Amnesty when the Seat returns | Ivanhoe; the lionhearted king come home |
| 11 | **The Mask** | A companion of the right school (Lamplighter, Herald) is alive | Two names: the outlaw rides masked while a lawful face keeps one town open | Exposure of an Accuser from inside | Zorro; the Scarlet Pimpernel |
| 12 | **The Inherited Name** | The outlaw dies as a folk hero with an heir of age (`heirs.js`, `family.js`) | The heir takes up the name and the Ballad; the Accusers face a second generation | The term continues across the death | The Dread Pirate's mantle; every "the legend never dies" |
| 13 | **The Arena** | Flight lost on a ruinous Attainder, captivity | Fights in the Lists as a captive champion; the crowd is the country | The feat before the Seat | Gladiator |
| 14 | **The Vanished** | The term outlasted with no pardon sought and no Accuser reconciled | Never captured, never forgiven: the hero simply is not found. The highest Ballad ending | None: it is an ending, entered in the Hall of Riders | Owain Glyndwr |
| 15 | **The Loyal Forty-Seven** | The rider is dead or taken; the retainers live | The column carries on without its lord against the Accusers, then submits to judgment | The house's name cleared after the fact | The forty-seven ronin |
| 16 | **The Browncoat** | The trial followed a lost war against the Seat (a council or a pitched battle, v11.70) | Not a criminal, a loser: the old soldiers of the lost side are the network | The Marsh Host; amnesty | Any lost-cause frontier tale in science fiction |

## 4. The Accusers

**Who they are.** Not invented at random: drawn from what the bill was actually made of, at the moment
of sentence, so the list is always explicable.

- the house whose arms were worn out of its hall (the `gearRefusals` writer already knows the lord);
- the house that holds a town the rider pressed rashly (11.97's writer knows the site);
- the victim named on each breach of custom (`culture.breaches[].against`);
- the leader of the standing coalition against the rider;
- the reigning Emperor's house, when the trial followed a failed press;
- a provocateur's paymaster, when a plant was part of the record (`provocateurs.js`).

Three is the target (Douglas's Braveheart three); fewer if the facts name fewer, never more than five.

**What each one is.** One of three kinds, decided from facts:

- **Wronged.** Has a true grievance. Can be **reconciled** (kit returned, weregild paid, a marriage, a
  service) as well as beaten. Killing a Wronged accuser counts, and costs: it is a new breach.
- **Rival.** Signed for advantage. Can be beaten in the field, ruined on the board, or out-argued.
- **Engineer.** Arranged it: the withheld levy, the forged paper, the planted horse. Can be
  **exposed**, which reopens the trial (road 5). Engineers are hidden as Rivals until evidence turns up.

**Dealt with** means any of: beaten in a field the rider fought; house ruined; killed by an errand;
exposed; reconciled; beaten in the Lists; dead of time (heirs inherit the signature at half weight).

**What dealing with one does.** The term shortens by a quarter. The redemption multiple falls by one.
Bounty parties from that house stop. The Bill's count against the rider falls by that Accuser's share,
so a rehearing is lighter. The list plate strikes the name through.

**The plate.** A new ledger tab, THE BILL: each Accuser, their kind as far as it is known, where they
were last seen, what would deal with them, and the term remaining. It is the arc's whole state on one
page, and it is the answer to "what do I do now".

## 5. The retainers are not stupid

The outlaw's people act, on the systems that already move them:

- **They propose.** At camp (the night's dawn, where 11.96 already speaks), a retainer with the right
  school offers an errand against a named Accuser, with its odds stated: the Lamplighter to find where
  he rides; the Clerk to find the forged paper; the Herald to carry a challenge to the Lists; a
  serjeant with a squad to take his train. Y sends them, N keeps them close.
- **They choose well.** The target is the Accuser whose removal shortens the term most for the least
  risk, read from the same numbers the plate shows. A retainer does not propose an errand whose odds
  are worse than staying.
- **They act alone when the lord cannot.** If the rider is in sanctuary, captive, or two planes away,
  errands proceed without asking, at lower odds. Loyalty (already tracked) decides who stays at all
  when the house is outlawed: the forgiving two-thirds of `motive.js` are the ones who stay.
- **They can be lost.** A failed errand costs the retainer: taken (a rescue), killed, or turned.
  The errands run on `agents.js`; under outlawry every hostile errand is already a breach, so the
  price is fixed by the customs and not by a new rule.

## 6. The clientela arranges the meeting

Douglas: "their clientela network can arrange the battles to happen near the cavalier so its not a
mystery when they can find the path out."

- **Steering.** Each season, every living link of the clientela (a client town, a sworn man who stayed,
  the kin sponsor, a town with high regard, a steading that sheltered the column) makes one attempt to
  **draw an Accuser's column toward the rider**: a rumour of the outlaw's camp, a false muster, a
  market day. Success moves that Accuser's next host spawn to within a day or two's ride of the rider
  (`hosts.js` already picks where a host appears and `V1168_HUNT_ROUTE` already routes it).
- **It is said.** The March shows it: a marked square, a line in the log from the named client ("Word
  from Lorncastle: he rides with a raid, two days east, and thinks you are in the hills"), and the
  Accuser's name on THE BILL gains "within reach". Never a mystery.
- **The ground is chosen.** The clientela steers toward ground that favours the outlaw: a ford
  (11.96), a pass, a wood. The site rules (v11.68) then do the rest.
- **It has a price.** A link used is a link exposed: a client town that steered may be invested by the
  Accuser's house next season. Protecting the people who helped is part of the arc.

## 7. The same law for every house

Rival houses run the whole arc, because 11.97 already tries them on the same ladder.

- A rival sentenced to a ruinous Attainder may flee: it becomes an outlaw host on the March with its
  own Accusers (the rider may be one of them, if the rider's breach register says so).
- It can become a folk hero and can reverse its outlawry by the same roads, decided by the board.
- The rider may **shelter** a rival outlaw (harbouring: a breach, and a friend for life if he is
  restored), **hunt** him (a bounty, favour with his Accusers), or **be hunted as his Accuser**.
- A rival folk hero pressing for the Seat on the acclamation road is a new kind of late-game rival.

## 8. State, save and glass

- `ascent.outlaw` : { since, term, sentence, variantIds, flight, sanctuaryUntil, trail }.
- `ascent.folkHero` : { since, ballad } (never cleared).
- `ascent.accusers` : [{ houseId, name, kind, kindKnown, share, state, lastSeen }].
- All three named in `serializeAscent` and `restoreAscent`, with a reload check into a second Game
  (the lesson of 11.96: the save is a whitelist).
- Glass: the result card's second button row; THE BILL plate; a wolf's-head mark and the trail meter
  on the March's bottom line; the folk-hero word in the station strip; one splash page and one
  tutorial page; the Hall of Riders records the ending.

## 9. Build order (each step ships alone, with a harness that drives the Game)

1. **The choice and the flight.** The two sentences, the card's buttons, the flight scene, `outlaw`
   state saved. Submit remains exactly today's behaviour.
2. **The Accusers and THE BILL.** Named from the bill's facts; the plate; dealt-with by field and ruin.
3. **The wolf's head.** Tier shift, shut halls, the fence, the trail, sanctuary.
4. **The folk hero.** Earned; the levy, steadings, the Ballad, rob-and-endow.
5. **The term and the first three roads** (pardon for service, redemption by fine, wager of battle).
6. **The retainers' errands** against Accusers.
7. **The clientela's steering**, with its map mark and its price.
8. **The remaining roads** (the feat, the Bill overturned, amnesty, the Seat as an outlaw, sitting in
   judgment).
9. **Rival houses run the arc.**
10. **The variants**, in the table's order, each a small release once the acts stand.
11. **Splash, tutorial, plates, and the honours.**

## 10. Steam and Valve

- Nothing here changes the content survey: violence stays at the game's present level and the trial
  and execution are text and a result card, as they are today. Re-read `steam/CONTENT_SURVEY.md` at
  step 1 anyway and say so in that release's notes.
- New honours (achievements) are a partner-site change as well as a code change. Add none until the
  arc is playable end to end; then add them in one batch so the store count changes once.
- Controller: every new choice is a row with a key, like every other card (the interface audit holds
  this). Deck remains unclaimed until pad-played.

## 11. Decided by Douglas, 2026-11-11 (do not ask again)

Five questions were put to him as multiple choice. His answer to every one was the same:
**"variable among the ones you showed me."** So none of these is one fixed rule; each trial draws one
of the listed options. What follows each set, marked *proposal*, was Claude's reading of how a trial
should pick among them. Shown those five readings, Douglas answered: **"no you got it right."** So the
picking rules below are confirmed as well as the sets; the numbers inside them remain dials.

1. **The term of outlawry: 4, 8 or 12 seasons, variable.**
   *Proposal:* by the weight of the sentence. A lesser outlawry or a ruinous Attainder defied: 4.
   A death sentence fled: 8. A death sentence fled by a house that was itself in breach of the Old
   Accord, or that fled dirty leaving blood in the court: 12. Each Accuser dealt with still shortens
   whichever term was drawn by a quarter.
2. **The death sentence's card: "flee or submit" or "flight only", variable.**
   *Proposal:* by the court. Where the house has any friend on the Bench (kin, a pact, a sworn lord
   seated) the card offers both, because a friend leaves the door ajar and lets a man choose his end.
   Where the whole Bench is hostile there is no dignified submission on offer: flight is the only row,
   and a lost flight is the end.
3. **Killing a Wronged accuser: full with a new breach, half, or full at no cost, variable.**
   *Proposal:* by how he died. Killed in open field or in the Lists: full, no cost (it was lawful
   combat). Killed by an errand, a knife, or in his own hall: full, and entered as a new breach of
   custom. Dead while a reconciliation was on offer and refused by the rider: half.
4. **How many Accusers: as the facts name (1 to 5), always three, or three to five, variable.**
   *Proposal:* by the variant. The Engineered Field and The List are always three (the shape Douglas
   named from Braveheart). The Marsh Host and The Browncoat are three to five (a lost war has many
   signatories). Every other variant takes what the facts name, one to five.
5. **The ruinous Attainder: three parcels or fewer, the seat only, or half the house's ground, variable.**
   *Proposal:* by the size of the house and the weight of the bill. A great house (ten parcels or
   more): half its ground. A middling house: stripped to three. Any house whose bill is past twelve
   points, or a second ruinous sentence on the same house: the seat only.

The variation should be visible before it bites: THE CUSTOMS page (11.97 already shows "as it stands
the Bench would sentence...") should say which term, which card and which remnant the house would
face today.
