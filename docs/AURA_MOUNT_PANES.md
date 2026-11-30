# THE MOUNT PANES - 80 painted busts, indexed to the rows they depict (V1211_RASTER_PANES, 2026-11-13)

Douglas: the 2D mount panes must be "as good as the Rosebud 2D assets" AND "semantically match the text index of what creature the mount IS".
Each pane was painted to a brief written from its row's own `id`, `name`, `arcana` and `color`, on a 4x4 contact sheet, and sliced BY POSITION
(sheet s, row r, col c -> mountcards.cardedMounts()[s*16 + r*4 + c]). A second pass reshaped every figure's lower body into an animal's
forequarters (withers, chest, forelegs) - a mount, not an animal-person. Files: `live/assets/mount-<id>.webp` (384x576, 2:3 like the sixteen
Rosebud busts, which are untouched). Sheets: `_out/v1211/sheets/` (originals + `edited_*_quad_1` used). Code: `mountcards.RASTER` (these 80 ids),
`mountcards.portraitOf(m)`, `isBespoke` true for them, `game.mountArt` returns `portraitOf`. The runtime-painted card (12.09) stays the fallback
if a file fails to load. Every place that shows a mount (title shuffle, Company page, jousting courses, arc cutscenes, death skeleton) goes through
`mountArt`, so all of them pick these up. 3D: the mount-kit class body + `monstermodels` tint should be sampled from the pane's dominant colour
(12.11+): the field rider then rides what the card shows. 

| # | id | name | arcana / gait / colour | pane | sheet:cell | painted as |
|---|---|---|---|---|---|---|
| 1 | `stagbeetle` | Adamant Stag-Beetle | verdure / grind / `#7fa86a` | `assets/mount-stagbeetle.webp` | 1:1 | an adamant stag-beetle mount, iridescent green-black chitin, antlered mandibles |
| 2 | `salamander` | Magma Salamander | ember / even / `#ff9a3c` | `assets/mount-salamander.webp` | 1:2 | a magma salamander mount, black hide cracked with orange lava |
| 3 | `naga` | Gloamtide Naga | rime / even / `#7fd0c4` | `assets/mount-naga.webp` | 1:3 | a gloam-tide naga, teal-scaled serpent with a horse-like crest |
| 4 | `aurochs` | Ironhide Aurochs | verdure / grind / `#a08a63` | `assets/mount-aurochs.webp` | 1:4 | an ironhide aurochs, rust-brown bull with iron plates |
| 5 | `roc` | Tempest Roc | aether / surge / `#cfe0ff` | `assets/mount-roc.webp` | 1:5 | a tempest roc, pale storm-blue eagle with lightning in its feathers |
| 6 | `colossus` | Brass Colossus | aether / grind / `#e8c268` | `assets/mount-colossus.webp` | 1:6 | a brass colossus horse, riveted brass automaton head |
| 7 | `djinn` | Cinder Djinn | ember / burst / `#ffb347` | `assets/mount-djinn.webp` | 1:7 | a cinder djinn horse made of smoke and embers |
| 8 | `behemoth` | Void Behemoth | umbra / surge / `#b58fff` | `assets/mount-behemoth.webp` | 1:8 | a void behemoth, violet-black mass with a starry void inside |
| 9 | `tuftbeak` | Tuftbeak Bruin | verdure / grind / `#b9915e` | `assets/mount-tuftbeak.webp` | 1:9 | a tuft-beaked bruin, a bear with a feathered beak |
| 10 | `rustmuzzle` | Rust-Muzzle Mule | aether / even / `#a8763f` | `assets/mount-rustmuzzle.webp` | 1:10 | a rust-muzzle mule, patient brown mule with a rusted iron muzzle |
| 11 | `yondercat` | Yonder-Cat | umbra / burst / `#9b7fbe` | `assets/mount-yondercat.webp` | 1:11 | a yonder-cat, great violet panther with distant eyes |
| 12 | `quivering` | The Quivering Mount | verdure / grind / `#a8e05f` | `assets/mount-quivering.webp` | 1:12 | the quivering mount, a translucent green jelly in horse shape |
| 13 | `delveshark` | Delve-Shark | verdure / surge / `#8a7a5e` | `assets/mount-delveshark.webp` | 1:13 | a delve-shark, earth-brown burrowing land-shark |
| 14 | `cockatricecob` | Cockatrice Cob | ember / even / `#c9a86a` | `assets/mount-cockatricecob.webp` | 1:14 | a cockatrice cob, rooster-headed horse with scaled neck |
| 15 | `destrier` | Destrier Of The Code | aether / surge / `#ffd76a` | `assets/mount-destrier.webp` | 1:15 | the destrier of the code, gold-barded warhorse with runic scrollwork |
| 16 | `regnant` | Barded Nightmare Regnant | ember / burst / `#ff7a44` | `assets/mount-regnant.webp` | 1:16 | a barded nightmare regnant, black horse crowned in fire with red-orange barding |
| 17 | `sable` | Sable Hippogriff Sergeant | aether / even / `#cfd6de` | `assets/mount-sable.webp` | 2:1 | a sable hippogriff sergeant, grey-black eagle-horse with a sergeant's steel gorget |
| 18 | `palfrey` | The Lance-Bearer’s Palfrey | verdure / burst / `#e6e9ee` | `assets/mount-palfrey.webp` | 2:2 | the lance-bearer's palfrey, gentle white-grey palfrey with a green ribboned bridle |
| 19 | `tourney` | Griffon Of The Tourney | aether / surge / `#e0c07a` | `assets/mount-tourney.webp` | 2:3 | a griffon of the tourney, tawny gold griffon with tourney plumes |
| 20 | `emeritus` | Warhorse Emeritus | verdure / grind / `#c9b79a` | `assets/mount-emeritus.webp` | 2:4 | a warhorse emeritus, old scarred cream warhorse with a grey muzzle |
| 21 | `caravan` | Caravan Behemoth | verdure / grind / `#b8a06a` | `assets/mount-caravan.webp` | 2:5 | a caravan behemoth, huge tan pack-beast with a cargo yoke |
| 22 | `tariff` | Tariff Drake | ember / even / `#ffb347` | `assets/mount-tariff.webp` | 2:6 | a tariff drake, amber-orange drake with a toll-chain collar |
| 23 | `bondedroc` | Bonded Roc | aether / surge / `#dfe8ff` | `assets/mount-bondedroc.webp` | 2:7 | a bonded roc, pale blue roc with a sealed bond-ring |
| 24 | `consignment` | The Consignment Wyrm | umbra / surge / `#b58fff` | `assets/mount-consignment.webp` | 2:8 | the consignment wyrm, violet wyrm with ledger-tags on its horns |
| 25 | `kelpie` | Free-Port Kelpie | rime / burst / `#7fd0c4` | `assets/mount-kelpie.webp` | 2:9 | a free-port kelpie, teal water-horse dripping seawater and kelp |
| 26 | `marque` | Letter-Of-Marque Manticore | ember / even / `#ff9a3c` | `assets/mount-marque.webp` | 2:10 | a letter-of-marque manticore, orange lion-faced manticore with a captain's badge |
| 27 | `ninthrider` | The Ninth Rider’s Mount | umbra / surge / `#ff7ad9` | `assets/mount-ninthrider.webp` | 2:11 | the ninth rider's mount, pink-violet spectral horse with nine glowing eyes |
| 28 | `slade` | Slade Colossus | aether / grind / `#9aa4b0` | `assets/mount-slade.webp` | 2:12 | a slade colossus, slate-grey stone horse of layered rock |
| 29 | `unmaking` | The Unmaking Steed | umbra / burst / `#ff5fb0` | `assets/mount-unmaking.webp` | 2:13 | the unmaking steed, magenta-pink horse unravelling into threads |
| 30 | `aurelsown` | Aurel’s Own | aether / even / `#ffe08a` | `assets/mount-aurelsown.webp` | 2:14 | Aurel's own, radiant pale-gold horse with a sun-coin brow |
| 31 | `veshsown` | Vesh’s Own | rime / burst / `#cfe0ff` | `assets/mount-veshsown.webp` | 2:15 | Vesh's own, frost-blue horse with icicle mane |
| 32 | `firstridden` | The Thing That Was Ridden First | umbra / surge / `#e05fb0` | `assets/mount-firstridden.webp` | 2:16 | the thing that was ridden first, ancient magenta-black primordial beast |
| 33 | `gildedgrey` | Gilded Grey | aether / even / `#ffe08a` | `assets/mount-gildedgrey.webp` | 3:1 | a gilded grey, dapple-grey horse with gold leaf on its brow |
| 34 | `exchangebay` | Exchange Bay | aether / burst / `#d4b04a` | `assets/mount-exchangebay.webp` | 3:2 | an exchange bay, glossy bay with coin-stamped bridle |
| 35 | `vaulthorse` | Vault Horse | aether / grind / `#c2a03a` | `assets/mount-vaulthorse.webp` | 3:3 | a vault horse, heavy dark-gold horse with a locked iron collar |
| 36 | `escrowdrake` | Escrow Drake | ember / surge / `#ffd76a` | `assets/mount-escrowdrake.webp` | 3:4 | an escrow drake, gold-scaled drake holding a sealed scroll |
| 37 | `auditsteed` | Audit Steed | aether / even / `#e8c268` | `assets/mount-auditsteed.webp` | 3:5 | an audit steed, brass horse with ledger-rune markings |
| 38 | `writwyrm` | Writ Wyrm | aether / surge / `#ffe9a3` | `assets/mount-writwyrm.webp` | 3:6 | a writ wyrm, cream wyrm with paper-like scales inked with script |
| 39 | `shallowscob` | Shallows Cob | rime / even / `#7fd0c4` | `assets/mount-shallowscob.webp` | 3:7 | a shallows cob, teal sturdy cob with wet sand |
| 40 | `drownedgrey` | Drowned Grey | rime / grind / `#5fb8cc` | `assets/mount-drownedgrey.webp` | 3:8 | a drowned grey, waterlogged blue-grey horse with weeds and dead pale eyes |
| 41 | `trenchhorse` | Trench Horse | rime / grind / `#4f8390` | `assets/mount-trenchhorse.webp` | 3:9 | a trench horse, deep-sea teal horse with bioluminescent spots |
| 42 | `saltkelpie` | Salt Kelpie | rime / burst / `#8fd8e6` | `assets/mount-saltkelpie.webp` | 3:10 | a salt kelpie, white-blue crystalline water-horse crusted with salt |
| 43 | `tidebull` | Tide Bull | rime / grind / `#3f6f80` | `assets/mount-tidebull.webp` | 3:11 | a tide bull, deep blue-green bull with barnacled horns |
| 44 | `brinenaga` | Brine Naga | rime / surge / `#7fd0c4` | `assets/mount-brinenaga.webp` | 3:12 | a brine naga, teal sea-serpent with a finned horse-like head |
| 45 | `yardengine` | Yard Engine | ember / grind / `#d9a441` | `assets/mount-yardengine.webp` | 3:13 | a yard engine, amber steam-engine horse of boilers and pistons |
| 46 | `pistoncourser` | Piston Courser | ember / burst / `#ff9a3c` | `assets/mount-pistoncourser.webp` | 3:14 | a piston courser, orange-lit iron racing horse with piston legs |
| 47 | `governorsteed` | Governor’s Steed | ember / surge / `#ff7a2c` | `assets/mount-governorsteed.webp` | 3:15 | the governor's steed, flame-orange machine horse with a pressure gauge |
| 48 | `brassdray` | Brass Dray | aether / grind / `#96794a` | `assets/mount-brassdray.webp` | 3:16 | a brass dray, heavy dull-brass draught automaton with rivets |
| 49 | `clockdrake` | Clockwork Drake | ember / even / `#ffb347` | `assets/mount-clockdrake.webp` | 4:1 | a clockwork drake, amber brass drake with visible gears in its neck |
| 50 | `flywheelmare` | Flywheel Mare | ember / surge / `#d9a441` | `assets/mount-flywheelmare.webp` | 4:2 | a flywheel mare, amber iron mare with a flywheel at the shoulder |
| 51 | `ashmare` | Ash Mare | umbra / even / `#cbb6bc` | `assets/mount-ashmare.webp` | 4:3 | an ash mare, grey-pink horse of compacted ash crumbling at the mane |
| 52 | `kilnhound` | Kiln Hound | umbra / burst / `#e08a9c` | `assets/mount-kilnhound.webp` | 4:4 | a kiln hound, rose-red hound glowing from within like a kiln |
| 53 | `slagbeast` | Slag Beast | umbra / grind / `#b98fc4` | `assets/mount-slagbeast.webp` | 4:5 | a slag beast, violet-black slag creature with cooling red seams |
| 54 | `firedwyrm` | Fired Wyrm | ember / surge / `#e08a9c` | `assets/mount-firedwyrm.webp` | 4:6 | a fired wyrm, rose-red glazed ceramic wyrm with crackle glaze |
| 55 | `mournsteed` | Mourner’s Steed | umbra / even / `#cbb6bc` | `assets/mount-mournsteed.webp` | 4:7 | the mourner's steed, grey-mauve horse in a black mourning veil |
| 56 | `clinkercolt` | Clinker Colt | umbra / burst / `#8a4a5a` | `assets/mount-clinkercolt.webp` | 4:8 | a clinker colt, dark maroon colt of fused clinker with ember eyes |
| 57 | `hushmare` | Hush Mare | aether / burst / `#a8b8ff` | `assets/mount-hushmare.webp` | 4:9 | a hush mare, lavender-blue horse fading into silence, half transparent |
| 58 | `chordhorse` | Chord Horse | aether / surge / `#c9d8ff` | `assets/mount-chordhorse.webp` | 4:10 | a chord horse, pale blue horse whose mane is taut strings |
| 59 | `betweenbeast` | Between-Beast | aether / even / `#8fa8ff` | `assets/mount-betweenbeast.webp` | 4:11 | a between-beast, blue-grey horse-thing with doubled offset outlines |
| 60 | `restsable` | The Rest | umbra / grind / `#4a5a8a` | `assets/mount-restsable.webp` | 4:12 | The Rest, deep indigo horse at peace with closed eyes |
| 61 | `nullroc` | Null Roc | aether / surge / `#c9d8ff` | `assets/mount-nullroc.webp` | 4:13 | a null roc, blue-white roc whose feathers are empty outlines |
| 62 | `chordling_m` | Standing Wave | aether / burst / `#a8b8ff` | `assets/mount-chordling_m.webp` | 4:14 | a standing wave, lavender horse of a frozen wave-form ripple |
| 63 | `chainhorse` | Chain Horse | umbra / grind / `#ff8fe0` | `assets/mount-chainhorse.webp` | 4:15 | a chain horse, magenta horse bound in glowing chains |
| 64 | `nailmare` | Nail-Head Mare | umbra / surge / `#ff5fb0` | `assets/mount-nailmare.webp` | 4:16 | a nail-head mare, hot-pink black mare studded with iron nails |
| 65 | `undermost_m` | The Undermost Thing | umbra / surge / `#e05fb0` | `assets/mount-undermost_m.webp` | 5:1 | the undermost thing, magenta-black deep-earth beast with a skull head and too many eyes |
| 66 | `gallowsgrey` | Gallows Grey | umbra / burst / `#9a3f70` | `assets/mount-gallowsgrey.webp` | 5:2 | a gallows grey, plum-grey horse with a frayed rope halter |
| 67 | `lastlink` | The Last Link | umbra / grind / `#ff8fe0` | `assets/mount-lastlink.webp` | 5:3 | the last link, magenta horse of iron chain links |
| 68 | `firstsaddle` | The First Saddle | aether / even / `#ffd76a` | `assets/mount-firstsaddle.webp` | 5:4 | the first saddle, pale-gold ancient horse wearing the first leather saddle |
| 69 | `steppeking` | Steppe-King | verdure / even / `#e8d9a3` | `assets/mount-steppeking.webp` | 5:5 | a steppe-king, sand-gold stallion with braided mane and a crown of grass |
| 70 | `ninefoldgrey` | The Ninefold Grey | verdure / even / `#ffffff` | `assets/mount-ninefoldgrey.webp` | 5:6 | the ninefold grey, pure white horse with nine ghost-outlines |
| 71 | `localpride` | Local Pride | verdure / grind / `#8fd694` | `assets/mount-localpride.webp` | 5:7 | local pride, green-dappled farm horse with a rosette |
| 72 | `homeward` | Homeward | rime / burst / `#bfe9ff` | `assets/mount-homeward.webp` | 5:8 | homeward, ice-blue horse looking back with a lantern on its bridle |
| 73 | `ostlerspride` | The Ostler’s Pride | aether / surge / `#e8c268` | `assets/mount-ostlerspride.webp` | 5:9 | the ostler's pride, brass-gold show horse with polished bridle |
| 74 | `ninthhorse` | The Ninth Horse | umbra / surge / `#ff7ad9` | `assets/mount-ninthhorse.webp` | 5:10 | the ninth horse, pink-violet spectral horse with a 9 of light on its brow |
| 75 | `unridden` | The Unridden | aether / burst / `#ffffff` | `assets/mount-unridden.webp` | 5:11 | the unridden, pure white wild horse, no bridle, mane flying |
| 76 | `firstmare` | The First Mare | verdure / even / `#e8d9a3` | `assets/mount-firstmare.webp` | 5:12 | the first mare, sand-gold primeval mare with a gentle ancient face |
| 77 | `lastcavalier` | The Last Cavalier’s Mount | aether / surge / `#ffd76a` | `assets/mount-lastcavalier.webp` | 5:13 | the last cavalier's mount, gold-barded warhorse with a plume and a broken lance |
| 78 | `thingbeneath` | The Thing Beneath The Undermost | umbra / surge / `#e05fb0` | `assets/mount-thingbeneath.webp` | 5:14 | the thing beneath the undermost, magenta-black abyssal shape, mostly darkness and eyes |
| 79 | `ninthstanchion` | The Ninth Stanchion Itself | umbra / grind / `#ff7ad9` | `assets/mount-ninthstanchion.webp` | 5:15 | the ninth stanchion itself, pink-violet horse of carved standing-stone pillars |
| 80 | `thelongway` | The Long Way Home | rime / burst / `#bfe9ff` | `assets/mount-thelongway.webp` | 5:16 | the long way home, ice-blue travel-worn horse with a frost-rimed mane and a road-map saddlecloth |
