# How a fortress takes its ground — the siting research for THE FORT THAT HUGS THE HILL (Claude Opus 5.5, 2026-11-13, 12.17)

*Douglas, 2026-11-13: "take the fortifications and make them cleave or ADHERE or CONFORM to the terrain forms with variable height
distribution in the same way as you harvest off the internet the true historical use of high ground with fortresses for the entire
sweep of recorded history and locales in real life plus any fun stuff from fan fiction or public domain fantasy". ROADMAP
V1216_SOON_CONFORM. This doc is the RESEARCH FIRST step; `live/src/fortsiting.js` turns it into a SITING for every one of the 139 fort
kinds in `fortcraft`; the conforming geometry (laying a footprint's courses on the relief) is 12.18 and builds on both.*

## 1. What the record says (cited; web, 2026-11-13)
- **Contour forts and promontory forts are the two main siting types of hillforts.** Contour forts' defences "cut off the upper portion of
  a hill from the ground below by following, more or less, the line of the contours encircling it"; in Scotland banks and ditches are
  moulded to the hill. Promontory forts use a spur or headland whose approach "is limited by natural features such as cliffs, very steep
  slopes, rivers": inland, a ridge or spur "with steep slopes on 2 or 3 sides, and artificial ramparts on the other level approach"; on the
  coast, a linear earthwork across the narrow neck of a peninsula. Lesser types: hill-slope forts (on a slope, not enclosing the top) and
  plateau forts (level ground all round); Hogg's Scottish scheme adds cliff and ridge forts. Archaeologists caution the labels are broad
  topographic models only. ([Hillforts in Britain](https://www.wikipedia.org/wiki/Contour_fort),
  [Hillforts in Scotland](https://EN.wikipedia.com/wiki/Hillforts_in_Scotland))
- **Japanese castles: mountain, hill-on-plain, flatland.** *Yamajiro* on mountains use the terrain for defence; *hirayamajiro* put
  "the defensive installations on the mountain top while residential quarters were built in the foothills" (Himeji, Kumamoto); *hirajiro*
  stand on level ground (Osaka, Nagoya, Matsumoto), often on wetlands, sited "based on political or economic, rather than military
  criteria"; there is "no clear dividing line" between the styles. ([Columbia JAANUS: hirayamajiro](https://projects.mcah.columbia.edu/jaanus/node/3993),
  [yamajiro](https://projects.mcah.columbia.edu/jaanus/node/219), [Nippon.com](https://nippon.com/en/japan-data/h01787))
- **The Roman camp chose its ground.** Vegetius: avoid "pestilential areas near unhealthy marshes" and "arid plains and hills, lacking
  tree-cover", and a site "not liable to flooding from torrents"; the *De Munitionibus Castrorum* prefers "a gentle plateau above the
  plain" with wood, forage and water, avoiding positions overlooked by hills. The camp is laid out from its centre, the principia - a
  SQUARE that wants level ground. ([Vegetius, Book III](https://facultystaff.richmond.edu/~wstevens/history331texts/Vegetius.html),
  [Castra](https://EN.wikipedia.com/wiki/Castra))
- **The spur castle and its neck ditch.** A spur castle sits on a hill spur with steep slopes on three sides; a dry ditch cut across the
  narrowest part - the *Halsgraben*, neck ditch - is "often an important element in the defensive system of hill castles", especially in
  Germany and Central Europe (Bürglischloss: about 14.5 m wide, 5-6 m deep). ([Neck ditch](https://en.wikipedia.org/wiki/Neck_ditch),
  [Spur castle](https://wikiwand.com/en/Spur_castle))
- **The plateau whose cliffs are the wall.** Masada's plateau "abruptly ends in cliffs steeply falling about 400 m to the east and about
  90 m to the west"; Herod's wall "was built along the edge of the plateau, above the steep cliffs"; the Romans answered with a siege
  RAMP up the western side. ([Masada](https://www.wikiwand.com/en/articles/Masada), [History Hit](https://historyhit.com/masada-judeas-last-stand-against-rome))
- **India: the hill fort, best of all.** The Arthashastra's fort classes include the *giri-durga* (hill fort), with sub-types such as the
  fort on a flat hill summit and the *giri-parshva-durga*, whose works "extend down the hill slope, not just the summit"; the Manusmriti
  is said to hold the hill fort the best (Chittorgarh, Gwalior). ([Forts in India](https://en.wikipedia.org/wiki/Forts_in_India))
- **From the same sweep (the house's own fort gamut, 12.08 audit, and common knowledge, uncited here):** the motte raised where no hill
  stood, the acropolis and the citadel on the town's rock, the Andean *pukara* and the Maori *pā* terraced on their hills, the Korean
  *sanseong* following a mountain's ridges, the Great Wall and the Dacian walls along the ridgelines, the trace italienne that wanted level
  ground and a low profile, the water castle (*Wasserburg*) that wanted flat wet ground for its moat, the crannog in its lake, the sea fort
  on its rock. **Public-domain fantasy:** the citadel climbing its hill in tiers, the fairy-tale castle on the crag, Swift's flying island
  of Laputa (Gulliver's Travels, 1726).

## 2. The siting classes (`fortsiting.SITING`), and what each will do on the relief (12.18)
| class | the ground it wants | how its footprint lies on the relief |
|---|---|---|
| `summit` | a hill's top or a crag | the keep / citadel on the highest point; the ring as high as the hill allows |
| `contour` | a rounded hill | the courses FOLLOW one contour band round the hill - a ring on a hill is a contour line, not a circle |
| `spur` | a ridge end, steep on 2-3 sides | the walls on the steep sides' edge; the strong front and a NECK DITCH across the level approach |
| `plateau` | a flat top ending in cliffs | the wall along the cliff edge where it is steep enough (the cliff IS the wall); the siege comes up a ramp |
| `hillplain` | a hill standing out of a plain | the keep on the hill, the wards and the town down its foot (hirayamajiro, the kremlin, the alcazaba) |
| `terraced` | a steep hill | concentric rings climbing it, each a contour higher (pā, pukara, the tiered citadel) |
| `plain` | level ground | the square (castrum, trace italienne, hirajiro) - kept square ONLY where the ground is flat; on a slope it seeks the flattest ground near |
| `ridge` | a ridgeline or an escarpment | a CHAIN along the crest (the Great Wall, the Dacian walls, Hadrian's Wall on the Whin Sill) - the composite's chain mode |
| `water` | a shore, a lake, a river | on the water's edge or in it (crannog, sea fort, water castle); later: a wet moat only where water can reach |
| `free` | anywhere (it floats, it walks, it is inside) | no conforming (the sky castle, the walking castle, the hollow hill, the bridge kinds) |

## 3. Notes for 12.18's conforming
- One height function (the field's ground x relief, `slopes.heightOf`) for the fort, the fight and the map's contour lines.
- A siting's ground is SOUGHT near the siege's place (the hill under the March square), never invented; where the ground cannot give it
  (a contour fort on a flat field), the footprint lies as 12.17 lays it.
- Gates: every kind's footprint on ground of its siting, its courses within one contour band, no course on a slope its kind cannot hold;
  a flat field lays every fort exactly as before; the chain composite turns where the ridge turns.
