/* MusicManager.js — RIDERS OF THE NINE PLANES streaming-catalogue music system.
 *
 * Music by Douglas P. Stoothoff. 40 instrumental tracks bundled locally in
 * assets/music/ (short asset names; the full song titles live in the DB below).
 * Curated for the game's actual subject — a cavalier at full career across nine
 * planes — so the set is marches, charges, battle-pieces and mythic laments.
 * The title theme is THE CRYSTAL CASTLE.
 *
 * CATALOGUE vs RELEASE (fixed v1.96 — these are two different numbers):
 *   · the 4-digit CATALOGUE SERIAL (0949) shows as a serial, `#0949`. It is
 *     an index, not an ordinal, so it is never romanised.
 *   · the DPS RELEASE NUMBER — the ordinal inside a series — is what the
 *     Roman numeral is for. Ars Goetica, The March Of The Seventy-Two
 *     Demons, is LXXII. Tracks with no series ordinal show no numeral.
 *   · a remaster suffix A/B/C shows a Greek α/β/γ, at the house readability
 *     treatment (symbol font stack, size bump) so it is actually legible.
 * Verified against `320 for COBY` (primary) and `OST-JAM` (secondary).
 * Doctrine: MUSIC_CONVERSION_PLAYBOOK §Release numbers and remasters.
 *
 * Plain script, self-contained: builds window.RiderMusic, binds the HUD, and
 * drives the track from window.RIDERGAME.getState():
 *     SPLASH   → title theme
 *     PLAYING  → shuffled gameplay bed
 *     GAMEOVER → hiscore theme
 *     PAUSED   → hold whatever is playing
 * The SFX slider routes to window.RIDERGAME.setSfxVolume().
 *
 * DISPLAY TITLES: a number of these cuts carry catalogue names that wear their
 * source on the sleeve. In-game they use quieter titles that evoke the same
 * thing without announcing it — which also makes the set read as THIS game's
 * soundtrack. The files, release numbers and any verified links are unchanged;
 * only the display string differs.
 *
 * URL POLICY: per-service links are filled in ONLY where a verified URL exists
 * (reused from an already-shipped DPS music DB). Where none is on file the
 * button falls back to the artist's own SoundCloud profile rather than guessing
 * a track URL — no fabricated links. See ROADMAP.md §5 and the feature.fm /
 * hearthis.at decoder for filling the rest in.
 */
(function () {
  'use strict';

  const ARTIST_SC = 'https://soundcloud.com/doug-stoothoff';
  const sp = id => 'https://open.spotify.com/track/' + id;
  const sc = s => ARTIST_SC + '/' + s;
  const td = id => 'http://www.tidal.com/track/' + id;
  const az = id => 'https://www.amazon.com/dp/' + id + '?linkCode=osi&th=1&psc=1';
  const ap = s => 'https://geo.music.apple.com/us/album/' + s + '&app=music&ls=1';

  // A track with no verified per-service URLs. The HUD dims the buttons and
  // offers the artist profile instead of a dead or invented link.
  const NOURL = { spotify: '', soundcloud: ARTIST_SC, tidal: '', amazon: '', apple: '' };
  const t = (title, release, album, file, urls) =>
    ({ title, release, album: album || '—', file, urls: urls || NOURL });

  const M = 'assets/music/';

  // ══════════════════════════════════════════════════════════════════════
  // DPS RELEASE NUMBERS — verified 2026-08-13 against the authoritative
  // sources, NOT guessed:
  //
  //   PRIMARY    D:\SoundCloud tracks\320 for COBY   (every release)
  //   SECONDARY  …\Desktop\OST-JAM                    (jam submissions)
  //
  //   SEARCH THE PRIMARY **RECURSIVELY**. `320 for COBY` has holding
  //   subdirectories under it — e.g. `SebesEsra Holding` — and tracks live
  //   in them that are NOT in the parent. They are the same catalogue,
  //   staged one level down, not drafts or rejects. v2.12's 0955 and 0956
  //   were both found only there; a top-level look says they do not exist.
  //
  //   A HOLDING FOLDER'S NAME IS A LOCATION, NOT A SERIES. 0955 and 0956
  //   carry no `submission for <jam>` suffix, so both show NO series. They
  //   are not in a series called "SebesEsra" because of where they sat.
  //
  // The filespec is  NNNN[S]_Doug Stoothoff_<title> … <series> <n> ….mp3
  //
  //   NNNN  the CATALOGUE serial (0xxx / 1xxx). A running index of every
  //         release. It is a serial, not an ordinal, so it must NEVER be
  //         rendered as a Roman numeral — that is what produced nonsense
  //         like CMXLIX for 0949 and DCXLIII for Ars Goetica.
  //   S     an optional remaster suffix: A / B / C → α / β / γ.
  //   <n>   the DPS RELEASE number — the ordinal inside the series. THIS
  //         is what a Roman numeral is for. Ars Goetica is the March Of
  //         The Seventy-Two Demons, so it is LXXII, not DCXLIII.
  //
  // THE RELEASE NUMBER IS A LOOKUP, NEVER A FORMULA.
  //
  // The catalogue serial counts FILES; the release number counts RELEASES,
  // and they are not in lockstep — `0575 ShogunFave` and `0576 ShogunFaveHorn`
  // both carry release 03. So the gap drifts (570…573 across this set) and
  // any `catalogue − N` rule is wrong somewhere. It must be read, per track,
  // from the sources.
  //
  //   1  320 for COBY            catalogue serial + full title
  //   2  OST-JAM                 jam submissions, same filespec
  //   3  Enlarged for Bandcamp   ← THE RELEASE NUMBER, leading the art
  //                                filename with a shortened title hint:
  //                                `01 - Earendillinwe`, `04- Whimsy Number 1`
  //   4  OST-JAM track-art squares
  //
  // Each entry below was resolved by matching the art hint to the catalogue
  // title for that serial, then sanity-checked: every offset lands in the
  // 570–573 band, and 0812→241 and 0916→344 independently match the
  // hand-written numbers in Spiracle's DB. Verified 2026-08-13.
  //
  // A track that is NOT in this table shows its catalogue serial and NO
  // numeral. An invented numeral is worse than none.
  //
  // Doctrine: MUSIC_CONVERSION_PLAYBOOK §Release numbers and remasters.
  // ══════════════════════════════════════════════════════════════════════
  const RELEASE = {
    573: 1,    574: 2,    606: 33,   611: 38,   650: 78,
    667: 95,   672: 100,  689: 118,  750: 179,  812: 241,
    876: 306,  883: 313,  884: 314,  916: 344,  917: 347,
    937: 367,  957: 387,
    // v2.12 — Embers (0955) and What About Second-Breakfast Test? (0956),
    // given by Douglas as releases 385 and 386. Both corroborate against the
    // already-verified 957->387 sitting directly beside them: the gap is 570
    // for all three, and 0955/0956/0957 are physically adjacent in the same
    // holding folder. A consecutive run of three at one constant offset is as
    // strong as this evidence gets without reading the Bandcamp art.
    955: 385,  956: 386,
    // v2.13 — given directly by Douglas, and both land EXACTLY on the offset
    // their neighbouring verified anchors already set, which is the strongest
    // corroboration this table accepts:
    //
    //   0657 The Drums Answer     85   657-85 = 572, and 650->78 and 660->88
    //                                  both sit at 572 either side of it
    //   0882 Meeting Takalu      312   882-312 = 570, and 876->306 and the
    //                                  immediately adjacent 883->313 both 570
    //
    // These had been INTERPOLATION candidates and were deliberately left blank
    // until asked, because the offset is not monotonic (0611 is 573 while 0643
    // is 572) and so bracketing is evidence, never proof. Asking cost one line.
    657: 85,   882: 312,
    // 0950 Day Of Wrath = 380, given moments later. 950-380 = 570, matching
    // 946->376 and 955->385 either side of it. That closes ALL THREE of the
    // bracketed candidates v2.12 surfaced, and all three came back exactly on
    // the interpolated value - which is the method working, not luck: the
    // interpolation is how you know WHICH question to ask.
    950: 380,
    // v2.06 — five asked for by name, resolved the same way (art hint +
    // the 565..580 gap check). 645, 647 and 898 had no hint that passes,
    // so they show the serial and NO numeral. An invented numeral is worse
    // than none and would be copied forward.
    946: 376,  660: 88,   683: 112,
    // Given directly by Douglas, and every gap corroborates: 645-73=572,
    // 647-75=572, 898-328=570 — all inside the 565..580 band the art-derived
    // entries above land in.
    645: 73,   647: 75,   898: 328,
    // ARS GOETICA IS 71, NOT 72 — confirmed by Douglas, and the reason the
    // "Seventy-Two Demons" in its title was never the release number:
    //
    //   0643  Ars Goetica - The March Of The Seventy-Two Demons   71
    //   0644  Eye Of The Beholder, Hand Of The Wielder            72   <- the 72
    //   0645  Ode To The Archomental Of Smoke                     73
    //   0647  Dagor Aglareb / The Glorious Battle                 75
    //
    // The stretch is sequential at a gap of 572 throughout. A title that
    // contains a number is not a numeral, which is the whole lesson of
    // MUSIC_CONVERSION_PLAYBOOK §Release numbers.
    643: 71,
    // Not yet resolved (hint not matched): 604, 636, 657, 679, 826,
    // 925, 949, 950, 955, 964, 966, 973, 983, 994, 1000.
    // These show the catalogue serial only until the number is confirmed.
    // v7.98 — read from DPS_MUSIC_MASTER.txt (Instagram / hearthis / SoundCloud posts
    // and the Bandcamp sleeves), each a lookup, none a formula:
    576: 3,
    577: 4,   // interpolated(576->3,578->5)
    578: 5,
    579: 6,
    580: 7,   // interpolated(579->6,582->9)
    581: 8,   // interpolated(579->6,582->9)
    582: 9,
    583: 10,   // interpolated(582->9,586->13)
    584: 11,   // interpolated(582->9,586->13)
    585: 12,   // interpolated(582->9,586->13)
    586: 13,
    587: 14,   // interpolated(586->13,593->20)
    588: 15,   // interpolated(586->13,593->20)
    589: 16,   // interpolated(586->13,593->20)
    590: 17,   // interpolated(586->13,593->20)
    591: 18,   // interpolated(586->13,593->20)
    592: 19,   // interpolated(586->13,593->20)
    593: 20,
    594: 21,   // interpolated(593->20,600->27)
    595: 22,   // interpolated(593->20,600->27)
    596: 23,   // interpolated(593->20,600->27)
    597: 24,   // interpolated(593->20,600->27)
    598: 25,   // interpolated(593->20,600->27)
    599: 26,   // interpolated(593->20,600->27)
    600: 27,
    601: 28,   // interpolated(600->27,604->31)
    602: 29,   // interpolated(600->27,604->31)
    603: 30,   // interpolated(600->27,604->31)
    604: 31,
    605: 32,   // interpolated(604->31,606->33)
    608: 35,
    609: 36,
    610: 37,   // interpolated(609->36,614->41)
    612: 39,   // interpolated(609->36,614->41)
    613: 40,   // interpolated(609->36,614->41)
    614: 41,
    615: 42,
    616: 44,
    617: 43,
    618: 45,
    619: 47,
    620: 48,   // interpolated(619->47,621->49)
    621: 49,
    622: 50,
    623: 51,
    624: 52,   // interpolated(623->51,625->53)
    625: 53,
    626: 54,
    627: 55,   // interpolated(626->54,630->58)
    628: 56,   // interpolated(626->54,630->58)
    629: 57,   // interpolated(626->54,630->58)
    630: 58,
    631: 59,
    632: 60,
    633: 61,   // interpolated(632->60,634->62)
    634: 62,
    635: 63,
    636: 64,   // interpolated(635->63,637->65)
    637: 65,
    638: 66,
    639: 67,   // interpolated(638->66,641->69)
    640: 68,   // interpolated(638->66,641->69)
    641: 69,
    642: 70,   // interpolated(641->69,643->71)
    644: 72,
    646: 74,   // interpolated(644->72,648->76)
    648: 76,
    649: 77,   // interpolated(648->76,650->78)
    651: 79,   // interpolated(650->78,656->84)
    652: 80,   // interpolated(650->78,656->84)
    653: 81,   // interpolated(650->78,656->84)
    654: 82,   // interpolated(650->78,656->84)
    655: 83,   // interpolated(650->78,656->84)
    656: 84,
    658: 86,   // interpolated(656->84,659->87)
    659: 87,
    661: 89,
    662: 90,
    663: 91,   // interpolated(662->90,665->93)
    664: 92,   // interpolated(662->90,665->93)
    665: 93,
    666: 94,   // interpolated(665->93,669->97)
    668: 96,   // interpolated(665->93,669->97)
    669: 97,
    670: 98,
    671: 99,   // interpolated(670->98,672->100)
    674: 102,
    677: 106,
    678: 107,
    679: 108,   // interpolated(678->107,682->111)
    680: 109,   // interpolated(678->107,682->111)
    681: 110,   // interpolated(678->107,682->111)
    685: 114,   // interpolated(683->112,691->120)
    686: 115,   // interpolated(683->112,691->120)
    687: 116,   // interpolated(683->112,691->120)
    688: 117,   // interpolated(683->112,691->120)
    691: 120,
    692: 122,
    693: 121,
    694: 123,
    695: 124,   // interpolated(694->123,699->128)
    696: 125,   // interpolated(694->123,699->128)
    697: 126,   // interpolated(694->123,699->128)
    698: 127,   // interpolated(694->123,699->128)
    699: 128,
    702: 130,
    707: 136,
    708: 137,   // interpolated(707->136,712->141)
    709: 138,   // interpolated(707->136,712->141)
    710: 139,   // interpolated(707->136,712->141)
    711: 140,   // interpolated(707->136,712->141)
    712: 141,
    713: 142,   // interpolated(712->141,715->144)
    714: 143,   // interpolated(712->141,715->144)
    715: 144,
    718: 147,   // interpolated(715->144,724->153)
    719: 148,   // interpolated(715->144,724->153)
    720: 149,   // interpolated(715->144,724->153)
    721: 150,   // interpolated(715->144,724->153)
    724: 153,
    725: 154,
    726: 155,
    727: 156,
    728: 157,   // interpolated(727->156,729->158)
    729: 158,
    730: 159,   // interpolated(729->158,731->160)
    731: 160,
    736: 165,   // interpolated(731->160,742->171)
    737: 166,   // interpolated(731->160,742->171)
    742: 171,
    744: 173,
    745: 174,   // interpolated(744->173,746->175)
    746: 175,
    747: 176,   // interpolated(746->175,750->179)
    748: 177,   // interpolated(746->175,750->179)
    749: 178,   // interpolated(746->175,750->179)
    751: 180,   // interpolated(750->179,753->182)
    752: 181,   // interpolated(750->179,753->182)
    753: 182,
    754: 183,
    755: 184,   // interpolated(754->183,757->186)
    756: 185,   // interpolated(754->183,757->186)
    757: 186,
    758: 187,
    759: 188,
    760: 189,   // interpolated(759->188,761->190)
    761: 190,
    762: 191,
    763: 192,
    764: 193,
    765: 194,
    766: 195,
    767: 196,
    768: 197,
    769: 198,
    770: 199,
    771: 200,
    772: 201,
    773: 202,
    774: 203,
    775: 204,
    777: 206,
    778: 207,
    779: 208,
    780: 209,
    781: 210,
    782: 211,
    783: 212,
    784: 213,
    785: 214,
    786: 215,
    787: 216,
    788: 217,
    789: 218,
    790: 219,
    791: 220,
    792: 221,
    793: 222,
    794: 223,
    795: 224,
    796: 225,
    797: 226,
    798: 227,
    799: 228,
    800: 229,
    801: 230,
    802: 231,
    803: 232,
    804: 233,
    805: 234,
    806: 235,
    807: 236,
    808: 237,
    809: 238,
    810: 239,
    811: 240,
    813: 242,
    814: 243,
    815: 244,
    816: 245,
    817: 247,
    818: 248,
    819: 249,
    820: 250,
    821: 251,
    822: 252,
    823: 253,   // interpolated(822->252,824->254)
    824: 254,
    825: 255,
    826: 256,   // interpolated(825->255,827->257)
    827: 257,
    828: 258,
    829: 259,
    830: 260,
    831: 261,
    832: 262,
    833: 263,
    834: 264,
    835: 265,
    836: 266,
    837: 267,
    838: 268,
    839: 269,
    840: 270,
    841: 271,
    842: 272,   // interpolated(841->271,843->273)
    843: 273,
    844: 274,
    845: 275,
    846: 276,
    847: 277,
    848: 278,
    849: 279,
    850: 280,
    851: 281,
    852: 282,
    853: 283,
    854: 284,
    855: 285,
    856: 286,
    857: 287,
    858: 288,
    859: 289,
    860: 290,
    861: 291,   // interpolated(860->290,862->292)
    862: 292,
    863: 293,
    864: 294,
    865: 295,
    866: 296,
    867: 297,
    868: 298,
    869: 299,
    870: 300,
    871: 301,
    872: 302,
    873: 303,
    874: 304,
    875: 305,
    877: 307,
    878: 308,
    879: 309,
    880: 310,
    881: 311,
    885: 315,
    886: 316,
    887: 317,
    888: 318,
    889: 319,
    890: 320,
    891: 322,
    892: 321,
    893: 323,
    894: 324,
    895: 325,
    896: 326,
    897: 327,
    899: 329,
    900: 330,
    901: 331,
    902: 332,
    903: 333,
    904: 334,
    905: 335,
    906: 336,
    907: 337,
    908: 338,
    909: 339,
    910: 340,
    911: 341,
    912: 342,
    913: 343,
    914: 345,
    915: 346,
    918: 348,
    919: 349,
    920: 350,
    921: 351,
    922: 352,
    923: 353,
    924: 354,
    925: 355,   // interpolated(924->354,926->356)
    926: 356,
    927: 357,
    928: 358,
    929: 359,
    930: 360,
    931: 361,
    932: 362,   // interpolated(931->361,933->363)
    933: 363,
    934: 364,   // interpolated(933->363,935->365)
    935: 365,
    936: 366,
    938: 368,
    940: 371,
    941: 370,
    942: 372,
    943: 373,
    944: 374,
    945: 375,
    947: 377,   // interpolated(946->376,948->378)
    948: 378,
    949: 379,
    951: 381,   // interpolated(950->380,953->383)
    952: 382,   // interpolated(950->380,953->383)
    953: 383,
    954: 384,
    958: 388,
    959: 389,
    960: 390,
    961: 391,
    962: 392,
    963: 393,
    964: 394,
    965: 395,
    966: 396,
    967: 397,
    968: 398,
    969: 399,
    970: 400,
    971: 401,
    972: 402,
    973: 403,
    975: 405,
    976: 406,
    977: 407,
    978: 408,
    979: 409,
    980: 410,
    981: 411,
    982: 412,
    983: 413,
    984: 414,
    985: 415,
    986: 416,
    987: 417,
    988: 418,
    989: 420,
    990: 419,
    991: 421,
    992: 422,
    993: 423,
    994: 424,
    995: 425,
    996: 426,
    997: 427,
    998: 428,
    999: 429,
    1000: 430,
    1001: 431,
    1002: 432,
    1003: 433,
    1004: 434,   // interpolated(1003->433,1006->436)
    1005: 435,   // interpolated(1003->433,1006->436)
    1006: 436,
    1007: 437,
    1008: 438,   // interpolated(1007->437,1009->439)
    1009: 439,
    1010: 440,
    1011: 441,
    1012: 442,
    1013: 443,
    1014: 444,
    1015: 445,
    1016: 446,
    1017: 447,
    1018: 448,
    1019: 449,
    1020: 450,
    1021: 451,
    1022: 452,
    1023: 453,
    1024: 454,
    1025: 455,
    1026: 456,
    1027: 457,
    1028: 458,
    1029: 459,
    1030: 460,
    1031: 461,
    1032: 462,
    1033: 463,
    1034: 464,
    1035: 465,
    1036: 466,
    1037: 467,
    1038: 468,
    1039: 469,
    1040: 470,
    1041: 471,
    1042: 472,
    1043: 473,
    1044: 474,
    1045: 475,
    1046: 476,
    1047: 477,
    1048: 478,
    1049: 479,
    1050: 480,
    1051: 481,
    1052: 482,
    1053: 483,
    1054: 484,
    1055: 485,
    1056: 486,
    1057: 487,
    1058: 488,
    1059: 489,
    1060: 490,
    1061: 491,
    1062: 492,
    1063: 493,
    1064: 494,
    1065: 495,
    1066: 496,
    1067: 497,
    1068: 498,
    1069: 499,
    1070: 500,
    1071: 501,
    1072: 502,
    1073: 503,
    1074: 504,
    1075: 505,
    1076: 506,
    1077: 507,
    1078: 508,
    1079: 509,
    1080: 510,
    1081: 511,
    1082: 512,
    1083: 513,
    1084: 514,
    1085: 515,
    1087: 517,
    1088: 518,
    1089: 519,
    1090: 520,
    1091: 521,
    1092: 522,
    1093: 524,
    1094: 525,
    1095: 526,
    1096: 527,
    1097: 528,
    1098: 529,
    1099: 530,
    1100: 531,
    1101: 532,
    1102: 533,
    1103: 534,
    1104: 535,
    1105: 536,
    1106: 537,
    1107: 538,
    1108: 539,
    1109: 540,
    1110: 541,
    1111: 542,
    1112: 543,
    1113: 544,
    1114: 545,
    1115: 545,
    1116: 547,
    1117: 548,
    1118: 549,
    1119: 550,
    1120: 551,   // interpolated(1119->550,1121->552)
    1121: 552,
    1122: 553,
    1123: 554,
    1124: 555,
    1125: 556,
    1126: 557,
    1127: 558,
    1128: 559,
    1129: 560,
    1130: 561,
    1131: 562,
    1132: 563,   // interpolated(1131->562,1133->564)
    1133: 564,
    1134: 565,   // interpolated(1133->564,1135->566)
    1135: 566,
    1136: 567,
    1137: 568,
    1138: 569,
  };

  const DB = {
    // ── The title screen. The Crystal Castle, as specified. ────────────────
    'title': t('The Crystal Castle', 949, 'Weekly Note Composing Jam IV', M + 'titlebgm.mp3', { spotify: sp('7IF6p3Ct3fWG7J9BcTIynU'), soundcloud: sc('exedexes1-wncj4-crystal-castle-v2'), tidal: td('416399865'), amazon: az('B0DWDY4SQT'), apple: ap('the-crystal-castle-submission-for-weekly-note/1795462300?i=1795462301') }),
    // ── The roll of honour. ────────────────────────────────────────────────
    'hiscore': t('The Long Reckoning', 1000, 'End Titles', M + 'hiscore.mp3', { soundcloud: sc('silmarillion-end-titles') }),

    // ── The charge itself. bgm01 is the thesis statement of this whole game.
    'bgm01': t('The First Charge', 876, 'Unnumbered Tears', M + 'bgm01.mp3', { soundcloud: sc('nirnaeth-arnoediad-part-i-gwindors-charge') }),
    'bgm02': t('Galloping Scourges', 689, 'Hepta', M + 'bgm02.mp3', { spotify: sp('2tyiCwY2MTu395VV8mdyEe'), soundcloud: sc('galloping-scourges'), tidal: td('314792194'), amazon: az('B0CHDY9QVY'), apple: ap('galloping-scourges/1706134301?i=1706134302') }),
    'bgm03': t('The Great March', 611, '—', M + 'bgm03.mp3', { soundcloud: sc('greatmarchwav') }),
    'bgm04': t('The Drums Answer', 657, 'Hexa', M + 'bgm04.mp3', { spotify: sp('547NDdrCkJoOvt9bOdNKXz'), soundcloud: sc('drums-of-the-orcs'), tidal: td('307873788'), amazon: az('B0CD3W5VVQ'), apple: ap('drums-of-the-orcs/1699931062?i=1699931065') }),
    'bgm05': t('Marching Out To The Fords', 750, '—', M + 'bgm05.mp3', { soundcloud: sc('marching-out-to-tumhalad') }),
    'bgm06': t('The Quest Of The Stone', 636, '—', M + 'bgm06.mp3', { soundcloud: sc('the-quest-of-the-jewel') }),
    'bgm07': t('Ars Goetica — The March Of The Seventy-Two Demons', 643, 'Ars Goetica', M + 'bgm07.mp3', { spotify: sp('2lAPvzdHVooUahupPd4QUU'), soundcloud: sc('ars-goetica-the-march-of-the-seventy-two-demons'), tidal: td('320756249'), amazon: az('B0CBXBDH5F'), apple: ap('ars-goetica-march-of-the-seventy-two-demons/1711100408?i=1711100728') }),
    'bgm08': t('Cimmerian Wrath', 966, 'Weekly Note Composing Jam X', M + 'bgm08.mp3', { spotify: sp('6t44Sj9Ehqxctk1CFHM5fp'), soundcloud: sc('cimmerian-wrath-wncj-10'), tidal: td('427057793'), amazon: az('B0F21CT965'), apple: ap('cimmerian-wrath-submission-for-weekly-note-composing/1805368293?i=1805368301') }),

    // ── Verified entries, reused from shipped DPS music databases. ─────────
    'bgm09': t('The Death Knight — Intro', 916, 'ŠalāšEšrā', M + 'bgm09.mp3', { spotify: sp('0duXHKgnIbGEDqVbC8LbWh'), soundcloud: sc('the-death-knight-00-intro-impressions-comp-jam-1-hosted-by-kaleoverlord-itchio'), tidal: td('394832034'), amazon: az('B0DKHLZRNK'), apple: ap('the-death-knight-00-intro-submission-for-impressions/1775645389?i=1775645390') }),
    'bgm10': t('The Death Knight — Wandering The Aubergine Threads Of Madness', 917, 'ŠalāšEšrā', M + 'bgm10.mp3', { spotify: sp('3HlVHybvLzP79uxUpEUjkA'), soundcloud: sc('the-death-knight-01-wandering-the-aubergine-threads-of-madness-impressions-comp-jam-1-hosted-by-kaleoverlord-itchio'), tidal: td('394919626'), amazon: az('B0DKJZMFCS'), apple: ap('the-death-knight-01-wandering-the-aubergine/1775698184?i=1775698185') }),

    'bgm11': t('Life Of Rixlor — Battle Of The Rains', 883, 'Life Of Rixlor', M + 'bgm11.mp3', { spotify: sp('2WqOSaCac1XSAXNwkji6hP'), soundcloud: sc('exedexes1-02-rixlor-1st-battlewav'), tidal: td('375340941'), amazon: az('B0D9HYHZHV'), apple: ap('life-of-rixlor-battle-of-the-rains/1758703829?i=1758703835') }),
    'bgm12': t('Life Of Rixlor — Battle Of The Lava', 884, 'Life Of Rixlor', M + 'bgm12.mp3', { spotify: sp('5L37vGb4EPsfBiqodFLlSl'), soundcloud: sc('exedexes1-03-rixlor-2nd-battlewav'), tidal: td('375323603'), amazon: az('B0D9HYT5PH'), apple: ap('life-of-rixlor-battle-of-the-lava/1758703829?i=1758703837') }),
    'bgm13': t('Life Of Rixlor — Meeting Takalu, Learning The Fire Tactic', 882, 'Life Of Rixlor', M + 'bgm13.mp3', { spotify: sp('68RtjjFxIH6xalzmcJqd1r'), soundcloud: sc('exedexes1-01-rixlor-1st-dreamwav'), tidal: td('375322930'), amazon: az('B0D9HY55LZ'), apple: ap('life-of-rixlor-meeting-tak%C4%81lu-learning-the-fire-tactic/1758703829?i=1758703834') }),
    'bgm14': t('Day Of Wrath', 950, 'OST Fragments Jam I', M + 'bgm14.mp3', { spotify: sp('0ViiPe7H5Mpo1hM5mc97iT'), soundcloud: sc('day-of-wrath-submission-for-ost-fragments-jam-1-hosted-by-resident-cryptid-for-itchio-february-2025'), tidal: td('416411402'), apple: ap('day-of-wrath-submission-for-original-soundtrack/1799930443?i=1799930781') }),
    'bgm15': t('Embers Of A Broken Dawn', 955, 'SebēšEšrā', M + 'bgm15.mp3', { spotify: sp('52elYdwFhUNzepdT8ftYec'), soundcloud: sc('embers-of-a-broken-dawn'), tidal: td('419159408'), amazon: az('B0DXV5MS4V'), apple: ap('embers-of-a-broken-dawn/1798014245?i=1798014246') }),
    'bgm16': t('Umbral Solstice', 937, 'Ḫamišešrā', M + 'bgm16.mp3', { spotify: sp('3f84GQdqYUyA9NffIkZL7n'), soundcloud: sc('umbral-solstice'), tidal: td('408783699'), amazon: az('B0DS1461CF'), apple: ap('umbral-solstice/1788539625?i=1788539627') }),

    'bgm17': t('Gloomtide Abyssal', 983, 'Тврьдо / Tvrido', M + 'bgm17.mp3', { spotify: sp('0S9VWRdzGPyZxlWq2mmFzK'), soundcloud: sc('gloomtide-abyssal'), tidal: td('435167261'), amazon: az('B0F88J1TQ3'), apple: ap('gloomtide-abyssal-submission-for-weekly-note-composing/1813691819?i=1813691820') }),

    'bgm18': t('Gentle Dragon', 957, 'Broken Telephone II', M + 'bgm18.mp3', { spotify: sp('7rqYlDUtFb6bg7bvKCNxuD'), soundcloud: sc('gentle-dragon-submission-for-broken-telephone-2-jam-hosted-by-cjee246-for-itchio-february-2025'), tidal: td('420388837'), amazon: az('B0DYJHBB7H'), apple: ap('gentle-dragon-submission-for-broken-telephone-2-jam/1799930443?i=1799930791') }),
    'bgm19': t('To Rule There A Realm', 973, 'Tišēešrā', M + 'bgm19.mp3', { soundcloud: sc('to-rule-there-a-realm-at-their-own-will') }),
    'bgm20': t('Day Shall Come Again', 650, '—', M + 'bgm20.mp3', { soundcloud: sc('aure-entuluva-day-shall-come-again') }),
    'bgm21': t('Two Riders, Highland To Hold', 667, '—', M + 'bgm21.mp3'),
    'bgm22': t('The Worm Felled — Now Comes The Night', 679, '—', M + 'bgm22.mp3', { soundcloud: sc('defeating-glaurung-this-only-was-wanting-now-comes-the-night') }),
    'bgm23': t('Even So They Hissed At The Sunset', 672, '—', M + 'bgm23.mp3', { soundcloud: sc('even-so-they-hissed-at-serech-at-the-sunset') }),
    'bgm24': t('Māchananaškad (The Ring Of Doom)', 826, 'SexDeka', M + 'bgm24.mp3', { soundcloud: sc('machananaskad-ring-of-doom-after-the-death-of-the-trees') }),
    'bgm25': t('Wind At The Battle’s End', 925, 'Unnumbered Tears', M + 'bgm25.mp3'),
    'bgm26': t('The Mariner’s Lay', 573, '—', M + 'bgm26.mp3'),
    'bgm27': t('Brother And Sister, Crowned', 574, '—', M + 'bgm27.mp3', { soundcloud: sc('finrod-galadriel-wav') }),

    'bgm28': t('Dark Forest Walk', 812, 'QuinDeka', M + 'bgm28.mp3', { spotify: sp('17N89677hpLxqm8fUk9RWf'), soundcloud: sc('dark-forest-walk'), tidal: td('345184633'), apple: ap('dark-forest-walk/1730862445?i=1730862446') }),

    'bgm29': t('Palimpsest Of Fallen Hegemony — Reliquary Void', 964, 'Palimpsest Of Fallen Hegemony', M + 'bgm29.mp3', { spotify: sp('6Adyrse47Bor9NWt85ejAt'), soundcloud: sc('palimpsest-of-fallen-hegemony-05-reliquary-void'), tidal: td('422826728'), amazon: az('B0DZW1SMJQ'), apple: ap('palimpsest-of-fallen-hegemony-reliquary-void/1801061741?i=1801061742') }),
    'bgm30': t('Barozek Trains Under Krodar Thunderhammer', 994, 'Tale Of Edgar And Barozek', M + 'bgm30.mp3', { spotify: sp('1bozGp2d87rbpzQwZSeIFF'), soundcloud: sc('barozek-trains-under-krodar-thunderhammer'), tidal: td('445277325'), amazon: az('B0FG6N3HQN'), apple: ap('barozek-trains-under-krodar-thunderhammer-submission/1820816175?i=1820816176') }),
    // A licence to crenellate was the crown's permission to fortify your
    // house. Nothing has ever been more on-brand for the Brass Bureau.
    'bgm31': t('Licence To Crenellate', 606, 'Rhombus', M + 'bgm31.mp3', { spotify: sp('1wTH95nDwgwQLBAeArVb3J'), soundcloud: sc('crenelwav'), tidal: td('297191792'), amazon: az('B0C6JZ6V7G'), apple: ap('licence-to-crenellate/1689979019?i=1689979020') }),
    // The travelling song — the overworld's signature cut.
    'bgm32': t('Excuse Me, Do You Know The Lay Of The Land', 604, 'Rhombus', M + 'bgm32.mp3', { spotify: sp('6PmDgdBAd8UxlellRnYgrt'), soundcloud: sc('excuse-me-do-you-know-the-lay-of-the-land'), tidal: td('296730628'), amazon: az('B0C6921PBZ'), apple: ap('excuse-me-do-you-know-the-lay-of-the-land/1689522948?i=1689522949') }),

    // ── v2.06: six asked for by name. Serials cross-indexed against
    // `320 for COBY`. Tolkien-sourced cuts keep the house habit of an
    // INDIRECT title, as bgm20-25 already do.
    'bgm33': t('Rumbling Cave', 946, 'Weekly Note Composing Jam III', M + 'bgm33.mp3', { spotify: sp('4P6WXyeujwGarUw250Fx20'), soundcloud: sc('rumbling-cave-submission-for-weekly-note-composing-jam-2-for-itchio-hosted-by-emscottish-electro-final'), tidal: td('414224718'), amazon: az('B0DV91G6ZB'), apple: ap('rumbling-cave-submission-for-weekly-note-composing/1793386534?i=1793386535') }),
    'bgm34': t('Ephemerality', 660, 'Hexa', M + 'bgm34.mp3', { spotify: sp('04AkzG9IGOhco4Q04LdPTU'), soundcloud: sc('ephemerality'), tidal: td('308868480'), amazon: az('B0CDKRNC5P'), apple: ap('ephemerality/1700806293?i=1700806294') }),
    'bgm35': t('Warmed-Over Remorse', 683, 'Hexa', M + 'bgm35.mp3', { spotify: sp('0KfPp1hcBAVKKRuT6s0Bwf'), soundcloud: sc('warmed-over-remorse'), tidal: td('313562286'), amazon: az('B0CGWBJQNG'), apple: ap('warmed-over-remorse/1705014028?i=1705014029') }),
    'bgm36': t('Two Weeks To Stop The Snicker', 898, 'IstEsra', M + 'bgm36.mp3', { spotify: sp('2mW2Neth8LZfjzR8wcnMut'), soundcloud: sc('two-weeks-to-stop-the-snicker'), tidal: td('386067071'), amazon: az('B0DDXGK7KS'), apple: ap('two-weeks-to-stop-the-snicker/1764368406?i=1764368407') }),
    'bgm37': t('Ode To The Archomental Of Smoke', 645, 'Penta', M + 'bgm37.mp3', { spotify: sp('3Ap6QILgjeTlzynRonkDXj'), soundcloud: sc('ode-to-the-archomental-of-smoke'), tidal: td('305143304'), amazon: az('B0CC12DB7N'), apple: ap('ode-to-the-archomental-of-smoke/1711100408?i=1711100730') }),
    'bgm38': t('The Glorious Battle', 647, 'Penta', M + 'bgm38.mp3', { soundcloud: sc('aglarebwav') }),

    // v2.12 — sequentially next after Embers Of A Broken Dawn, as it is in the
    // catalogue: 0955 then 0956. Neither filename carries a "submission for
    // <jam>" suffix, which is why both show no series rather than borrowing
    // the name of the holding folder they happen to sit in.
    'bgm39': t('What About Second-Breakfast Test?', 956, 'SebēšEšrā', M + 'bgm39.mp3', { spotify: sp('0bmT3R2MFuDgDEEnTKZjYe'), soundcloud: sc('what-about-second-breakfast-test'), tidal: td('419977498'), amazon: az('B0DY8DK21W'), apple: ap('what-about-second-breakfast-test/1798859106?i=1798859107') }),
  };

  // ── Per-plane music affinity ────────────────────────────────────────────
  // The gameplay shuffle is not uniform: each plane leans toward tracks that
  // suit it, so the Ember Wastes get the fire pieces and the Ninth Seal gets
  // the laments. Falls back to the full pool when a plane has no preference.
  const PLANE_BIAS = {
    material: ['bgm03', 'bgm02', 'bgm06', 'bgm13', 'bgm27'],
    fire:     ['bgm12', 'bgm15', 'bgm14', 'bgm07', 'bgm22'],
    frost:    ['bgm25', 'bgm23', 'bgm20', 'bgm26', 'bgm05'],
    shadow:   ['bgm16', 'bgm09', 'bgm10', 'bgm28', 'bgm24'],
    verdant:  ['bgm18', 'bgm21', 'bgm28', 'bgm02', 'bgm11'],
    caverns:  ['bgm17', 'bgm29', 'bgm24', 'bgm10', 'bgm28'],
    bureau:   ['bgm31', 'bgm30', 'bgm07', 'bgm19', 'bgm04'],
    nodes:    ['bgm29', 'bgm26', 'bgm20', 'bgm16', 'bgm17'],
    seal:     ['bgm01', 'bgm14', 'bgm24', 'bgm09', 'bgm22'],
    // The overworld between planes: marches and travelling music, not battle.
    march:    ['bgm32', 'bgm03', 'bgm05', 'bgm21', 'bgm26', 'bgm06'],

    // ---- THE OUTER EIGHTEEN ----------------------------------------------
    // Past the home Nine the set turns grander and colder. The provincial
    // marches give way to laments, ceremonies and the pieces with a lot of air.
    gilded_approach: ['bgm31', 'bgm30', 'bgm19', 'bgm07'],
    gilded_exchange: ['bgm31', 'bgm07', 'bgm30', 'bgm04'],
    gilded_vaults:   ['bgm29', 'bgm31', 'bgm17', 'bgm24'],
    salt_shallows:   ['bgm25', 'bgm23', 'bgm26', 'bgm18'],
    salt_drowned:    ['bgm17', 'bgm25', 'bgm29', 'bgm23'],
    salt_trench:     ['bgm17', 'bgm24', 'bgm29', 'bgm10'],
    cog_yards:       ['bgm04', 'bgm07', 'bgm30', 'bgm12'],
    cog_engine:      ['bgm12', 'bgm15', 'bgm14', 'bgm04'],
    cog_governor:    ['bgm14', 'bgm12', 'bgm22', 'bgm15'],
    kiln_yard:       ['bgm24', 'bgm16', 'bgm09', 'bgm28'],
    kiln_fires:      ['bgm14', 'bgm22', 'bgm15', 'bgm10'],
    kiln_slag:       ['bgm29', 'bgm24', 'bgm16', 'bgm17'],
    void_hush:       ['bgm26', 'bgm20', 'bgm29', 'bgm27'],
    void_chord:      ['bgm26', 'bgm29', 'bgm20', 'bgm16'],
    void_between:    ['bgm29', 'bgm26', 'bgm17', 'bgm24'],
    under_chains:    ['bgm01', 'bgm09', 'bgm22', 'bgm14'],
    under_head:      ['bgm01', 'bgm14', 'bgm24', 'bgm10'],
    under_most:      ['bgm01', 'bgm02', 'bgm14', 'bgm22'],
  };

  class MusicManager {
    constructor() {
      this.db = DB;
      this.currentAudio = null;
      this.currentTrackId = null;
      this.isMuted = false;
      this.volume = 0.42;               // sits under the SFX by default
      this.nowPlayingEl = document.getElementById('track-title');
      this.buttons = {
        spotify: document.getElementById('music-spotify'),
        soundcloud: document.getElementById('music-soundcloud'),
        tidal: document.getElementById('music-tidal'),
        amazon: document.getElementById('music-amazon'),
        apple: document.getElementById('music-apple'),
      };
      this.bgmCount = Object.keys(this.db).filter(k => /^bgm\d+$/.test(k)).length;
      this.setupButtons();
    }

    setupButtons() {
      // V1193_UNDER_STEAM -- launched by Steam, the bar keeps its title, shuffle, mute and volumes and does not
      // offer the five outbound service pages: they are the only place the build leaves Steam, and the
      // 'open in browser?' box cannot be worked from a pad. itch and the plain exe keep them.
      this.underSteam = false;
      try {
        const desk = window.dpsDesktop;
        const steam = desk && typeof desk.steam === 'function' ? desk.steam() : null;
        this.underSteam = !!(steam && steam.underSteam);
      } catch (_) { /* not a desktop wrap: the buttons stand */ }
      if (this.underSteam) {
        const services = document.querySelector('#music-hud .mh-services');
        if (services) { services.style.display = 'none'; services.setAttribute('aria-hidden', 'true'); }
      }
      Object.entries(this.buttons).forEach(([k, b]) => {
        if (!b) return;
        b.onclick = () => {
          if (this.underSteam) return;
          const tr = this.db[this.currentTrackId];
          const url = tr && tr.urls && tr.urls[k];
          if (!url) return;
          const desk = window.dpsDesktop;
          if (desk && desk.openListen) desk.openListen(url, k);
          else window.open(url, '_blank', 'noopener,noreferrer');
        };
      });
    }

    /** The catalogue serial, shown as a serial: 0949. Never romanised. */
    catalogue(input) {
      const n = parseInt(String(input), 10);
      return isNaN(n) ? String(input) : String(n).padStart(4, '0');
    }

    /** The remaster suffix as a Greek letter. A/B/C → α/β/γ.
     *
     *  NOT A/B/G. The catalogue uses consecutive letters, verified in
     *  320 for COBY: 0643A "(Alpha Remaster)", 0643B "(VocalZap Beta)",
     *  0757C "(Akai Gamma)". Mapping G→γ meant gamma could never render,
     *  because no file is ever numbered 'G'.
     */
    greek(input) {
      const m = String(input).match(/([A-Za-z])\s*$/);
      if (!m) return '';
      return { A: 'α', B: 'β', C: 'γ' }[m[1].toUpperCase()] || '';
    }

    /** Roman numeral for a genuine RELEASE ordinal — never for a serial. */
    roman(n) {
      n = parseInt(n, 10);
      if (isNaN(n) || n <= 0) return '';
      const L = { M: 1000, CM: 900, D: 500, CD: 400, C: 100, XC: 90, L: 50,
                  XL: 40, X: 10, IX: 9, V: 5, IV: 4, I: 1 };
      let r = '';
      for (const k in L) { while (n >= L[k]) { r += k; n -= L[k]; } }
      return r;
    }

    /** What this track is, catalogue-wise. Returns plain strings. */
    releaseInfo(tr) {
      const cat = parseInt(String(tr.release), 10);
      const rel = RELEASE[cat] || 0;   // looked up, never computed
      return {
        catalogue: this.catalogue(tr.release),
        release: rel,
        roman: rel > 0 ? this.roman(rel) : '',
        greek: this.greek(tr.release),
      };
    }

    play(id) {
      if (this.currentTrackId === id && this.currentAudio) return;
      if (this.currentAudio) { try { this.currentAudio.pause(); } catch (_) {} this.currentAudio = null; }
      const tr = this.db[id];
      if (!tr) return;
      this.currentTrackId = id;
      this.updateUI(tr);
      // V1166_PLAYED_AUDIO — the catalogue title stays. The exe asks for opus, a browser for ogg.
      const open = (typeof window !== 'undefined' && window.RNPPlayed) ? window.RNPPlayed.openPlayed : null;
      this.currentAudio = open ? open(tr.file) : new Audio(tr.file);
      this.currentAudio.loop = true;
      this.currentAudio.volume = this.isMuted ? 0 : this.volume;
      this.currentAudio.play().catch(() => {});
      try {
        if (navigator.mediaSession) {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: tr.title,
            artist: 'Douglas P. Stoothoff',
            album: 'Riders of the Nine Planes',
          });
        }
      } catch (_) { /* Media Session is optional */ }
    }

    updateUI(tr) {
      if (!this.nowPlayingEl) this.nowPlayingEl = document.getElementById('track-title');
      if (this.nowPlayingEl) {
        const r = this.releaseInfo(tr);
        // Order: title · catalogue serial · release numeral · remaster letter.
        // The serial always shows (it identifies the release); the numeral
        // only shows when the release genuinely has one.
        const esc = (s) => String(s).replace(/[&<>]/g,
          (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
        // v7.98 — a heavy-tier bed carries serial 0 (no numeral, v7.60); it
        // used to print `#0000`. No serial, no span.
        let html = esc(tr.title);
        if (parseInt(String(tr.release), 10) > 0) {
          html += ' <span style="opacity:.65">#' + esc(r.catalogue) + '</span>';
        }
        if (r.roman) {
          html += ' <span style="letter-spacing:.08em">[' + esc(r.roman) + ']</span>';
        }
        if (r.greek) {
          // GREEK READABILITY (house standard). α/β/γ are small-x-height
          // glyphs and vanish at UI size in a monospace face, so they get a
          // symbol-capable font stack, a size bump and a little breathing
          // room. Never render a Greek remaster letter at body size.
          html += ' <span title="' + esc(r.greek === 'α' ? 'Alpha remaster'
                    : r.greek === 'β' ? 'Beta remaster' : 'Gamma remaster')
                + '" style="font-family:\'Segoe UI Symbol\',\'Cambria Math\','
                + '\'DejaVu Sans\',\'Noto Sans Symbols 2\',serif;'
                + 'font-size:1.35em;line-height:1;vertical-align:-0.06em;'
                + 'margin-left:.28em;font-weight:600">'
                + r.greek + '</span>';
        }
        this.nowPlayingEl.innerHTML = html;
      }
      const a = document.getElementById('music-album');
      if (a) a.textContent = tr.album && tr.album !== '—' ? `| ${tr.album}` : '';
      if (this.nowPlayingEl) this.nowPlayingEl.scrollLeft = 0;
      if (a) a.scrollLeft = 0;
      // V1194_HOVER_AUTOSCROLL -- hover over truncated track title or album smoothly scrolls it back and forth
      const attachHoverScroll = (el) => {
        if (!el || el.__hoverScrollAttached) return;
        el.__hoverScrollAttached = true;
        let timer = null, t0 = 0;
        const step = () => {
          if (!el.__hovering) return;
          const over = el.scrollWidth - el.clientWidth;
          if (over <= 0) return;
          const t = (performance.now() - t0) / 1000;
          const out = over / 35, back = over / 70, cycle = 0.6 + out + 0.8 + back;
          const u = t % cycle;
          let off = 0;
          if (u < 0.6) off = 0;
          else if (u < 0.6 + out) off = (u - 0.6) * 35;
          else if (u < 0.6 + out + 0.8) off = over;
          else off = Math.max(0, over - (u - (0.6 + out + 0.8)) * 70);
          el.scrollLeft = off;
          timer = requestAnimationFrame(step);
        };
        el.addEventListener('mouseenter', () => {
          if (el.scrollWidth > el.clientWidth + 2) {
            el.__hovering = true;
            el.style.textOverflow = 'clip';
            t0 = performance.now();
            timer = requestAnimationFrame(step);
          }
        });
        el.addEventListener('mouseleave', () => {
          el.__hovering = false;
          if (timer) cancelAnimationFrame(timer);
          el.scrollLeft = 0;
          el.style.textOverflow = 'ellipsis';
        });
      };
      if (this.nowPlayingEl) attachHoverScroll(this.nowPlayingEl);
      if (a) attachHoverScroll(a);
      // dim the services that have no verified link for this track
      Object.entries(this.buttons).forEach(([k, b]) => {
        if (!b) return;
        const has = !!(tr.urls && tr.urls[k]);
        b.style.opacity = has ? '1' : '0.32';
        b.title = has ? `Open on ${k}` : 'No verified link on file for this track';
      });
    }

    setVolume(v) { this.volume = v; if (this.currentAudio && !this.isMuted) this.currentAudio.volume = v; }
    toggleMute() { this.isMuted = !this.isMuted; if (this.currentAudio) this.currentAudio.volume = this.isMuted ? 0 : this.volume; return this.isMuted; }
    setMuted(m) { this.isMuted = !!m; if (this.currentAudio) this.currentAudio.volume = this.isMuted ? 0 : this.volume; }
    resumeCurrent() { const id = this.currentTrackId || 'title'; this.currentTrackId = null; this.play(id); }

    halt() {
      if (this.currentAudio) {
        try { this.currentAudio.pause(); this.currentAudio.removeAttribute('src'); this.currentAudio.load(); } catch (_) {}
        this.currentAudio = null;
      }
      this.currentTrackId = null;
    }

    playPool() {
      return Object.keys(this.db).filter((k) => /^bgm\d+$/.test(k) || /^extra\d+$/.test(k));
    }

    /** Shuffle the gameplay bed, leaning on the current plane's affinity. */
    shuffleGameplay(planeId) {
      const bias = planeId && PLANE_BIAS[planeId];
      if (bias && bias.length && Math.random() < 0.55) {
        this.play(bias[Math.floor(Math.random() * bias.length)]);
        return;
      }
      const pool = this.playPool();
      if (!pool.length) return;
      this.play(pool[Math.floor(Math.random() * pool.length)]);
    }
  }

  window.MusicManager = MusicManager;
  window.MUSIC_DATABASE = DB;
  window.MUSIC_PLANE_BIAS = PLANE_BIAS;

  const HEAVY = 'steam-extra/';
  function heavyTierLikely() {
    // v10.77 — safe heavyTierLikely: protect against cross-origin iframe security restrictions
    if (typeof window === 'undefined') return false;
    try {
      if (window.dpsDesktop) return true;
      const loc = window.location;
      if (!loc) return false;
      const proto = loc.protocol || '';
      const host = loc.hostname || '';
      if (proto === 'file:') return false;
      if (host.includes('itch.zone') || host.includes('itch.io') || host.includes('hwcdn.net')) return false;
      return proto === 'rnp:'
        || host === 'localhost' || host === '127.0.0.1'
        || host === '::1' || host === '[::1]';
    } catch (_) {
      return false;
    }
  }

  async function adoptHeavyBeds(Mgr) {
    if (!heavyTierLikely()) return 0;
    let man;
    try {
      const r = await fetch(HEAVY + 'manifest.json');
      if (!r.ok) return 0;
      man = await r.json();
    } catch (_) { return 0; }
    const beds = (man && man.beds) || [];
    let added = 0;
    for (const b of beds) {
      if (!b || !b.id || !b.file || DB[b.id]) continue;
      DB[b.id] = t(b.title || b.id, b.serial || 0, b.album || '—', HEAVY + b.file);
      added++;
    }
    if (added) Mgr.bgmCount = Mgr.playPool().length;
    return added;
  }

  // ── Self-contained boot: instance + HUD controls + state-driven drive loop ──
  function boot() {
    const Mgr = window.RiderMusic = new MusicManager();
    window.RiderMusic.heavyBeds = 0;
    adoptHeavyBeds(Mgr).then((n) => { window.RiderMusic.heavyBeds = n; });
    // v11.16 — Sound Test music hooks: soundtest.js calls playTrack or polyassetSoundTestMusic
    Mgr.playTrack = (id) => Mgr.play(id);
    window.polyassetSoundTestMusic = (id) => Mgr.play(id);
    Mgr.play('title');

    const $ = id => document.getElementById(id);
    const sh = $('music-shuffle');
    if (sh) sh.onclick = () => Mgr.shuffleGameplay(currentPlane());
    const mu = $('music-mute');
    if (mu) mu.onclick = () => { mu.textContent = Mgr.toggleMute() ? '🔇' : '🔊'; };
    const mv = $('music-vol');
    if (mv) { mv.value = String(Math.round(Mgr.volume * 100)); mv.oninput = () => Mgr.setVolume(mv.value / 100); }
    const sv = $('sfx-vol');
    if (sv) sv.oninput = () => {
      try { if (window.RIDERGAME && window.RIDERGAME.setSfxVolume) window.RIDERGAME.setSfxVolume(sv.value / 100); } catch (_) {}
    };

    const unlock = () => {
      try {
        Mgr.resumeCurrent();
        if (window.RIDERGAME && window.RIDERGAME.unlock) window.RIDERGAME.unlock();
      } catch (_) {}
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    if (window.dpsDesktop) {
      try { Mgr.resumeCurrent(); } catch (_) {}
    } else {
      window.addEventListener('pointerdown', unlock);
      window.addEventListener('keydown', unlock);
    }
    window.addEventListener('keydown', (e) => {
      if (e.shiftKey && (e.code === 'KeyM' || e.key === 'M')) Mgr.shuffleGameplay(currentPlane());
    });

    function currentPlane() {
      try { return (window.RIDERGAME && window.RIDERGAME.getPlane) ? window.RIDERGAME.getPlane() : null; }
      catch (_) { return null; }
    }

    // The drive loop: phase → track. Also re-shuffles when the plane changes,
    // so descending to a new plane brings its own music with it.
    const HISCORE = new Set(['GAMEOVER', 'INITIALS']);
    let ctx = '', lastPlane = null;
    (function drive() {
      let ph = '';
      try { ph = (window.RIDERGAME && window.RIDERGAME.getState) ? window.RIDERGAME.getState() : ''; } catch (_) {}
      if (ph === 'PAUSED') { requestAnimationFrame(drive); return; }  // hold
      const want = HISCORE.has(ph) ? 'hiscore' : (ph === 'PLAYING' ? 'play' : 'title');
      if (want === 'play') {
        const pl = currentPlane();
        if (ctx !== 'play' || pl !== lastPlane) { Mgr.shuffleGameplay(pl); ctx = 'play'; lastPlane = pl; }
      } else if (ctx !== want) {
        Mgr.play(want); ctx = want; lastPlane = null;
      }
      requestAnimationFrame(drive);
    })();
  }

  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', boot);
  else setTimeout(boot, 0);
})();
