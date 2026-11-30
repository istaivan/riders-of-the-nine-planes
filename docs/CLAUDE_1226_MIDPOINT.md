# CLAUDE 12.26 MIDPOINT — the bookmark (opened 2026-11-14 as 12.25 sealed)

**THE SCHEME: this file is the reminder of where the work is.** Re-read it after any context summary; tick it as steps land; write
`CLAUDE_1227_MIDPOINT.md` at the seal. Read first: `docs/CLAUDE_BREADCRUMB_v12_25.md` .. `v12_12.md`, the top of `ROADMAP.md`.
Rules: grafts in `_out/v1226/`; do NOT edit packed files while `package_zips.py` or the seal runs (stage outside the game folder);
write the breadcrumb with the phrase "appended below at seal time." BEFORE packaging; create new files with an open that refuses
to overwrite ('x'); ONE battery at a time; a new red is re-run alone and MEASURED before anything is changed; write code with the
Write tool, never a Bash heredoc; never put a trailing // comment on a line that has more code after it.

## DOUGLAS'S LIVE ASKS, 2026-11-14 (after the 12.25 seal) - these LEAD; the list under them follows
- [ ] A V1226_AURA_SHOW: "the Aura derived high quality models are approximately 3X too large in all dimensions relative to fortification
      walls ... all models are affected whether living entities or buildings"; the FORT kit keeps its height (it must match the
      procedural walls it stands among). Grafted (scaledoctrine.AURA_SHOW = 1/3); a still must confirm it.
- [ ] B FRONT EDGES: "continuing flaws in the presented-front-edge of the 3D models where terrain conformation is concerned: the rear
      areas seem okay but theres still partial submergence in the front ... deform the fronts a little to get them above the surface".
- [ ] C ENGINE FACING: "the kind of 90-degree off incorrect rotation with the siege engines ... do a visual learning from harness test
      screenshots until the siege engines have proper facing when on direct attack towards the fortification walls". MEASURED in
      game.paintEngines: every engine is a flat side-on silhouette in SCREEN space (a ram's beam lies along the screen's x) while the
      wall is up the field - so it always points 90 degrees off its line of attack.
- [ ] D SIEGE WITS: units "not properly noticing ... alternate pathways are now open due to destruction of wall segments that are quite
      close ... dumbly standing outside the intact wall segment yet isn't smart enough to notice that it can go in thru the opening and
      then flank the defenders standing at the inside of the wall". MEASURED in siege.contingency: a company the player has ever
      clicked keeps `_playerOrder` and is never steered again (only a fresh attack click at a foe inside counts); a kept way is not
      re-costed for 2 s when a nearer breach opens; a company that gets in is set to 'hold'. And MEASURED (fortress 1i, red since
      12.11): beside a CLOSED fort (|x| past the front's half width) the front wall is still treated as an endless line, so nobody can
      walk round to a side wall at all - a breach there can never be used; waysIn lists the front only.
- [ ] E THE TACTICS BRAIN: "extensively read the total war forums and other forums of similar genre games and from that aggregate teach
      the units to be smart about encircling and flanking ... build that noninfringing composite intelligence"; "whether total war
      battle units have the smarts to do flanking in the open, either ... beef up the basic tactics brains"; units must know "their
      own troop TYPE's strengths and weaknesses (rock paper scissors) ... infantry cavalry artillery and ranged attack (horses can
      trample archers and so on)".
- [ ] F THE TACTICS STAT: "all great game entities when present on the battle field or off of it, should have a certain learned-
      battlefield-acumen in Tactics which might be great or might be terrible ... cause all players of the great game to have that
      tactics stat and then to wire it appropriately in all the battles".
- [ ] G SIEGE ENGINES, GREATLY DIVERSIFIED: "up through everything known in total war's series up through 2026 but noninfringingly and
      of course consistent with the medieval technology level and also adding siege weaponry consistent with the magic system and
      exotic planar physics of THIS game" (17 today).
- [ ] I THE DEFENDER'S ENGINES, RECIPROCALLY: "do this reciprocally for defenses mounted WITHIN fortifications and i want to see you
      build out the full array of turret sconces like the way [a white city] had trebuchet alcoves in [the famous films], but then far
      more generally than that in the rest of the internet data from fan fiction or PD". OUR OWN, from the real works: engine
      platforms on towers and bastions, the cavalier (a raised battery inside the wall), casemates and embrasures, hoardings and
      machicolations, the wall-walk ballista, the counter-trebuchet in its emplacement behind the curtain, boiling and fire works,
      plus the magic system's and the planes' own. Each emplacement a place on the fort's plan that an engine stands IN (seated,
      contact-tested), that the besieger's engines and flyers can silence (V1212_SOON_BEAST_FORT).
      AND (Douglas): "the emplacements in the siege engine AI should be high ranking priority to destroy those" - the besieger's
      shooting engines pick a live defender's emplacement in reach BEFORE a wall course.
- [ ] J FLYING MOUNTS: "the longstanding deficit that the player has flying mounts, why aren't everybody's mounts capable of flight
      doing flight-sensible things at all in total war battles, theyre i think just dumbly being rendered as regular Horse which would
      be Wrong. get that done for all 96 mount types attributes". MEASURE FIRST: what each of the mounts in data.js MOUNTS carries
      (flight and its other attributes), what fieldmounts.mountOf draws for it, what the fight reads of it (hill vigour makes every
      mounted man "the horse under him"). THEN: a flying mount's wing flies (the ground's grade and heavy ground are nothing to it;
      it crosses a wall, a moat, a chasm; it stoops in a charge; it is drawn in the air with its shadow on the ground), and every
      other mount attribute does what it says on the field.
      AND DECIDE THEIR ATTACKS (Douglas): "can they blow up fort emplacements like [the winged beasts in the films], can they strafe
      infantry with breath weapons" - by what each mount IS in data.js (its breath, claws, weight), ours: a flyer TEARS DOWN an
      emplacement on a wall or tower (V1212_SOON_BEAST_FORT's flyers at the engines); a breather STRAFES a line of infantry along its
      pass; a heavy one STOOPS on archers and engines; each with a counter (massed bows, a ballista emplacement, a spear hedge).
- [ ] H (found while measuring) siege harness gate 4's "inside unbroken stone" steps are DEFENDER companies inside a shaped fort
      (a pukara: its front at u 5.95, the harness tests the constant WALL_Z 8) flagged outside - measure which is wrong, the flag or
      the harness's test.

## 12.26 — in order
- [ ] 1 V1224_SOON_CHASM_BRIDGES (ROADMAP; Douglas): the bridge over the chasm for the fort fights - find the span between two
      heights, the bridge as a work (trestle, arch, cantilever with a drawspan, the plane's own), it is ground (a deck height the
      contact test reads; cross in column), it is the fight (raise the span, hold the bridgehead, break the piers).
- [ ] 2 V1225_SOON_SKY_CASTLE (ROADMAP; Douglas): the mountain fort drawn above a cloud deck with billowing edges; only a really
      powerful house's capital, and only where the seat's square or a neighbour is MOUNTAIN on the overland. The fort kinds
      `skycastle`, `cloudmonastery`, `mountainhold` already exist in fortcraft.js.
- [ ] 3 Fort owed: stepped bays for a fort too large for one level; the batter drawn; siege engines seated and run through
      tools/surface_contact.mjs in a real storm.
- [ ] 4 Fatigue owed: a still of the breath on tired companies; the roster lists show the state; morale reads fatigue (measure
      first); the rival's general rests a spent company; hill vigour by each mount's own pane.
- [ ] 5 The lean on the gesture-pose path and mounts; a MASS card on a slope; frame cost of the 48 x 48 mesh and the glyph ray walk
      measured; the plane's rooms steepened or left, decided.
- [ ] 6 THE KNOWN REDS: v1206's further 12.06 pins; siege 4/5 and fortress 1i - MEASURE, then fix.
- [ ] 7 V1222_SOON_PLANE_SIEGE. 8 CONFORM owed. 9 MOUNTS owed. 10 V1219_SOON_WARDEN_POSTS (answered).
- [ ] SHIP 12.26 (copy `_out/v1225/ship_v1225_prep.py` + `ship_chain.sh`; one battery; linecount AFTER the stamp; zips; electron; seal)

## Known reds carried
fortress 1i · siege 4+5 · v1206 (12.06 pins past the kobolds).

## Douglas's standing decisions (ground and the field)
Medieval 1's steepness; the overland commands, the seed subordinate. Buildings and forts mate to the ground as real ones do. 3D
models may be slightly deformed to the slope, their skins re-rasterised. No body sunk or floating - one contact test for all.
Creatures have hill vigour from what they are. Companies start every battle fresh and tire (the breath shows it). Great bridges
and the sky castle are OUR OWN, for the fort fights; the sky castle only for a mighty house's capital beside a mountain square.

## Where I am
- 2026-11-14: opened at the 12.25 seal. Nothing started.
