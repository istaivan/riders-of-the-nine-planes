// ============================================================================
// THE FACTOR — the stores have a market. v8.72.
//
// ── WHAT WAS THERE ────────────────────────────────────────────────────────
// Grain, iron and salt came in every season from the parcels and the towns,
// went out as the company's upkeep, and the rest piled up for ever. A house
// whose land fed it twice over was exactly as rich, in coin, as one that
// starved: the stores had no market. A parcel's strongbox has had a factor
// for its GOODS since v8.18 (holding.collect); the house's own stores never
// did.
//
// ── WHAT THIS IS ──────────────────────────────────────────────────────────
// At the season, after the stores are booked, the house factor sells HALF of
// what stands above the RESERVE — four seasons of the company's own upkeep,
// never less than a floor — at a fixed price a unit. Grain, iron and salt
// only: remounts are the stud's (the one thing this game is about is not
// sold off by a clerk) and parchment is the paper road to the Seat.
//
// The same function projects the sale (the EXCHEQUER, the STORES plate) and
// makes it (game.js tickStores), so a page can never promise a sale the
// season does not make. Pure.
// ============================================================================

// ============================================================================
// Re-exports from storesplate.js for headless runners, tests, and backwards compatibility.
// ============================================================================
export {
  PRICE_PER_TEN,
  RESERVE_FLOOR,
  RESERVE_SEASONS,
  SOLD,
  reserveOf,
  factorSale,
  saleLine,
  factorSelfCheck as selfCheck,
} from './storesplate.js';
