/**
 * @param {number} att
 * @param {number} def
 * @returns {number}
 */
export function arcana_advantage(att, def) {
    const ret = wasm.arcana_advantage(att, def);
    return ret;
}

/**
 * @param {number} a
 * @returns {number}
 */
export function arcana_beats(a) {
    const ret = wasm.arcana_beats(a);
    return ret >>> 0;
}

/**
 * Full 5x5 matchup table, flattened, for the Practicum plate.
 * @returns {Int32Array}
 */
export function arcana_matrix() {
    const ret = wasm.arcana_matrix();
    var v1 = getArrayI32FromWasm0(ret[0], ret[1]).slice();
    wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
    return v1;
}

/**
 * @param {number} a
 * @returns {number}
 */
export function arcana_opens(a) {
    const ret = wasm.arcana_opens(a);
    return ret >>> 0;
}

/**
 * @param {number} capacity
 * @param {number} take
 * @param {number} times
 * @returns {number}
 */
export function arena_probe(capacity, take, times) {
    const ret = wasm.arena_probe(capacity, take, times);
    return ret >>> 0;
}

/**
 * @param {number} seed
 * @param {number} depth
 * @returns {number}
 */
export function artifact_affix(seed, depth) {
    const ret = wasm.artifact_affix(seed, depth);
    return ret;
}

/**
 * @param {number} seed
 * @param {number} depth
 * @returns {number}
 */
export function artifact_power(seed, depth) {
    const ret = wasm.artifact_power(seed, depth);
    return ret;
}

/**
 * 0 = ok, 1 = short, 2 = bad magic, 3 = bad version. Never panics.
 * @param {Uint8Array} buf
 * @returns {number}
 */
export function blob_check(buf) {
    const ptr0 = passArray8ToWasm0(buf, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.blob_check(ptr0, len0);
    return ret >>> 0;
}

/**
 * @param {Uint8Array} buf
 * @returns {number}
 */
export function blob_depth(buf) {
    const ptr0 = passArray8ToWasm0(buf, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.blob_depth(ptr0, len0);
    return ret >>> 0;
}

/**
 * @param {Uint8Array} buf
 * @returns {number}
 */
export function blob_level(buf) {
    const ptr0 = passArray8ToWasm0(buf, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.blob_level(ptr0, len0);
    return ret >>> 0;
}

/**
 * @param {Uint8Array} buf
 * @returns {number}
 */
export function blob_seed(buf) {
    const ptr0 = passArray8ToWasm0(buf, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.blob_seed(ptr0, len0);
    return ret >>> 0;
}

/**
 * @param {Uint8Array} buf
 * @returns {number}
 */
export function blob_tail_len(buf) {
    const ptr0 = passArray8ToWasm0(buf, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.blob_tail_len(ptr0, len0);
    return ret >>> 0;
}

/**
 * @param {number} weight
 * @param {number} pressure
 * @param {number} depth
 * @returns {number}
 */
export function claim_due(weight, pressure, depth) {
    const ret = wasm.claim_due(weight, pressure, depth);
    return ret >>> 0;
}

/**
 * @param {number} planes
 * @param {number} wardens
 * @param {number} stanchions
 * @param {number} secrets
 * @returns {number}
 */
export function claim_pressure(planes, wardens, stanchions, secrets) {
    const ret = wasm.claim_pressure(planes, wardens, stanchions, secrets);
    return ret >>> 0;
}

/**
 * Threshold falls as the claim weight rises: weight 5 comes early.
 * @param {number} weight
 * @returns {number}
 */
export function claim_threshold(weight) {
    const ret = wasm.claim_threshold(weight);
    return ret >>> 0;
}

/**
 * @param {Uint8Array} tiles
 * @returns {number}
 */
export function grid_connected(tiles) {
    const ptr0 = passArray8ToWasm0(tiles, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.grid_connected(ptr0, len0);
    return ret >>> 0;
}

/**
 * @param {Uint8Array} tiles
 * @returns {number}
 */
export function grid_largest(tiles) {
    const ptr0 = passArray8ToWasm0(tiles, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.grid_largest(ptr0, len0);
    return ret >>> 0;
}

/**
 * @param {Uint8Array} tiles
 * @returns {number}
 */
export function grid_open_count(tiles) {
    const ptr0 = passArray8ToWasm0(tiles, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.grid_open_count(ptr0, len0);
    return ret >>> 0;
}

/**
 * @param {Uint8Array} tiles
 * @returns {number}
 */
export function grid_regions(tiles) {
    const ptr0 = passArray8ToWasm0(tiles, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.grid_regions(ptr0, len0);
    return ret >>> 0;
}

/**
 * @param {Uint8Array} tiles
 * @returns {number}
 */
export function grid_rle_len(tiles) {
    const ptr0 = passArray8ToWasm0(tiles, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.grid_rle_len(ptr0, len0);
    return ret >>> 0;
}

/**
 * @param {number} seed
 * @param {number} depth
 * @returns {number}
 */
export function has_vault(seed, depth) {
    const ret = wasm.has_vault(seed, depth);
    return ret;
}

/**
 * @param {number} aim
 * @returns {number}
 */
export function lists_aim_difficulty(aim) {
    const ret = wasm.lists_aim_difficulty(aim);
    return ret;
}

/**
 * @param {number} aim
 * @returns {number}
 */
export function lists_aim_is_foul(aim) {
    const ret = wasm.lists_aim_is_foul(aim);
    return ret >>> 0;
}

/**
 * @param {number} aim
 * @returns {number}
 */
export function lists_aim_worth(aim) {
    const ret = wasm.lists_aim_worth(aim);
    return ret;
}

/**
 * @param {number} a
 * @param {number} b
 * @returns {number}
 */
export function lists_beats(a, b) {
    const ret = wasm.lists_beats(a, b);
    return ret >>> 0;
}

/**
 * One duel in one call. Returns a packed result rather than a struct, because
 * crossing the wasm boundary with a struct means allocating, and this is called
 * from a frame callback.
 *
 * Packing, low bits first:
 *   bits  0..2   verdict (0 carried, 1 held, 2 no contest)
 *   bits  3..10  courses actually run
 *   bits 11..18  challenger points + 128 (biased, so it may be negative)
 *   bits 19..26  defender points + 128
 *
 * # The bit widths, and why they are these ones
 *
 * THE FIRST VERSION OF THIS OVERFLOWED INTO THE SIGN BIT. It biased points by
 * 512, giving fields of eleven and ten bits, and placed the last one at bit 22
 * — so it occupied bits 22 THROUGH 31, and bit 31 of an `i32` is the sign.
 * Every valid duel came back as a large negative number, which the caller
 * would have read as an error code, and the test caught it as
 * `a valid duel returned error -2138042343`.
 *
 * The generous bias was the cause. Points in a duel run from about -6 (two
 * fouls) to about +40 (three unhorsings); reserving room for +/-512 spent
 * eleven bits to express a number that needs seven. Everything is biased by
 * 128 now and the whole result lives in 27 bits, comfortably inside a positive
 * `i32` with room to spare.
 *
 * The general lesson, which is worth more than this function: HAND-PACKED
 * FIELDS NEED THE WIDTHS ADDED UP OUT LOUD. 3 + 8 + 8 + 8 = 27 is a sentence
 * that can be checked; four shift constants scattered through an expression is
 * not, and `lists_pack_width` below exists so the arithmetic is executable
 * rather than merely written in a comment.
 * @param {number} c_id
 * @param {number} c_house
 * @param {number} c_arcana
 * @param {number} c_skill
 * @param {number} c_seat
 * @param {number} d_id
 * @param {number} d_house
 * @param {number} d_arcana
 * @param {number} d_skill
 * @param {number} d_seat
 * @param {number} courses
 * @param {number} stake
 * @param {number} purse
 * @param {number} seed
 * @param {number} aim_c
 * @param {number} aim_d
 * @returns {number}
 */
export function lists_duel(c_id, c_house, c_arcana, c_skill, c_seat, d_id, d_house, d_arcana, d_skill, d_seat, courses, stake, purse, seed, aim_c, aim_d) {
    const ret = wasm.lists_duel(c_id, c_house, c_arcana, c_skill, c_seat, d_id, d_house, d_arcana, d_skill, d_seat, courses, stake, purse, seed, aim_c, aim_d);
    return ret;
}

/**
 * @param {number} code
 * @returns {number}
 */
export function lists_error_message_len(code) {
    const ret = wasm.lists_error_message_len(code);
    return ret >>> 0;
}

/**
 * The total width of the packed result, so a caller can verify the layout it
 * is about to unpack rather than trusting a comment.
 * @returns {number}
 */
export function lists_pack_width() {
    const ret = wasm.lists_pack_width();
    return ret >>> 0;
}

/**
 * @returns {number}
 */
export function lists_phase_count() {
    const ret = wasm.lists_phase_count();
    return ret >>> 0;
}

/**
 * The bias applied to both point fields.
 * @returns {number}
 */
export function lists_point_bias() {
    const ret = wasm.lists_point_bias();
    return ret >>> 0;
}

/**
 * The settlement on its own, since the packed result has no room for it.
 * @param {number} c_id
 * @param {number} c_arcana
 * @param {number} c_skill
 * @param {number} c_seat
 * @param {number} d_id
 * @param {number} d_arcana
 * @param {number} d_skill
 * @param {number} d_seat
 * @param {number} courses
 * @param {number} stake
 * @param {number} seed
 * @param {number} aim_c
 * @param {number} aim_d
 * @returns {number}
 */
export function lists_settlement(c_id, c_arcana, c_skill, c_seat, d_id, d_arcana, d_skill, d_seat, courses, stake, seed, aim_c, aim_d) {
    const ret = wasm.lists_settlement(c_id, c_arcana, c_skill, c_seat, d_id, d_arcana, d_skill, d_seat, courses, stake, seed, aim_c, aim_d);
    return ret;
}

/**
 * @param {Int32Array} power
 * @returns {number}
 */
export function lords_leader(power) {
    const ptr0 = passArray32ToWasm0(power, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.lords_leader(ptr0, len0);
    return ret;
}

/**
 * The rival nearest in power to `who`, excluding itself.
 * @param {Int32Array} power
 * @param {number} who
 * @returns {number}
 */
export function lords_nearest_rival(power, who) {
    const ptr0 = passArray32ToWasm0(power, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.lords_nearest_rival(ptr0, len0, who);
    return ret;
}

/**
 * @param {Int32Array} power
 * @param {number} who
 * @returns {number}
 */
export function lords_rank(power, who) {
    const ptr0 = passArray32ToWasm0(power, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.lords_rank(ptr0, len0, who);
    return ret;
}

/**
 * @param {Int32Array} power
 * @returns {number}
 */
export function lords_spread(power) {
    const ptr0 = passArray32ToWasm0(power, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.lords_spread(ptr0, len0);
    return ret;
}

/**
 * @param {number} plane
 * @param {number} depth
 * @returns {number}
 */
export function parcel_designation(plane, depth) {
    const ret = wasm.parcel_designation(plane, depth);
    return ret >>> 0;
}

/**
 * @param {number} plane
 * @param {number} depth
 * @returns {number}
 */
export function parcel_holder(plane, depth) {
    const ret = wasm.parcel_holder(plane, depth);
    return ret >>> 0;
}

/**
 * @param {number} plane
 * @returns {number}
 */
export function parcel_sheet(plane) {
    const ret = wasm.parcel_sheet(plane);
    return ret >>> 0;
}

/**
 * @param {number} plane
 * @param {number} depth
 * @returns {number}
 */
export function parcel_tenure(plane, depth) {
    const ret = wasm.parcel_tenure(plane, depth);
    return ret >>> 0;
}

/**
 * @param {number} plane
 * @param {number} depth
 * @returns {number}
 */
export function parcel_tithe(plane, depth) {
    const ret = wasm.parcel_tithe(plane, depth);
    return ret >>> 0;
}

/**
 * @param {number} biome
 * @returns {number}
 */
export function pass_form(biome) {
    const ret = wasm.pass_form(biome);
    return ret >>> 0;
}

/**
 * @param {number} seed
 * @param {string} a
 * @param {string} b
 * @param {number} biome
 * @param {number} index
 * @param {number} ways
 * @returns {string}
 */
export function pass_name(seed, a, b, biome, index, ways) {
    let deferred3_0;
    let deferred3_1;
    try {
        const ptr0 = passStringToWasm0(a, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ptr1 = passStringToWasm0(b, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len1 = WASM_VECTOR_LEN;
        const ret = wasm.pass_name(seed, ptr0, len0, ptr1, len1, biome, index, ways);
        deferred3_0 = ret[0];
        deferred3_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

/**
 * @param {number} biome
 * @returns {string}
 */
export function pass_verb(biome) {
    let deferred1_0;
    let deferred1_1;
    try {
        const ret = wasm.pass_verb(biome);
        deferred1_0 = ret[0];
        deferred1_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred1_0, deferred1_1, 1);
    }
}

/**
 * @returns {number}
 */
export function pass_version() {
    const ret = wasm.pass_version();
    return ret >>> 0;
}

/**
 * @returns {number}
 */
export function ret_baggage_count() {
    const ret = wasm.ret_baggage_count();
    return ret >>> 0;
}

/**
 * @returns {number}
 */
export function ret_coin() {
    const ret = wasm.ret_coin();
    return ret;
}

/**
 * @returns {number}
 */
export function ret_count() {
    const ret = wasm.ret_count();
    return ret >>> 0;
}

/**
 * @param {number} id
 * @param {number} rank
 * @returns {number}
 */
export function ret_enlist(id, rank) {
    const ret = wasm.ret_enlist(id, rank);
    return ret;
}

/**
 * @returns {number}
 */
export function ret_fighting_worth() {
    const ret = wasm.ret_fighting_worth();
    return ret;
}

/**
 * @param {number} kind
 * @param {number} quality
 * @param {number} relic
 * @returns {number}
 */
export function ret_gear_conspicuity(kind, quality, relic) {
    const ret = wasm.ret_gear_conspicuity(kind, quality, relic);
    return ret;
}

/**
 * @param {number} follower_id
 * @param {number} gear_id
 * @returns {number}
 */
export function ret_issue(follower_id, gear_id) {
    const ret = wasm.ret_issue(follower_id, gear_id);
    return ret;
}

/**
 * @param {number} rank
 * @param {number} kind
 * @returns {number}
 */
export function ret_may_bear(rank, kind) {
    const ret = wasm.ret_may_bear(rank, kind);
    return ret >>> 0;
}

/**
 * @returns {number}
 */
export function ret_most_conspicuous() {
    const ret = wasm.ret_most_conspicuous();
    return ret;
}

/**
 * @returns {number}
 */
export function ret_pay_season() {
    const ret = wasm.ret_pay_season();
    return ret >>> 0;
}

/**
 * @returns {number}
 */
export function ret_promote() {
    const ret = wasm.ret_promote();
    return ret >>> 0;
}

/**
 * @param {number} follower_id
 * @returns {number}
 */
export function ret_recall(follower_id) {
    const ret = wasm.ret_recall(follower_id);
    return ret;
}

/**
 * @returns {number}
 */
export function ret_relic_count() {
    const ret = wasm.ret_relic_count();
    return ret >>> 0;
}

/**
 * @param {number} coin
 */
export function ret_reset(coin) {
    wasm.ret_reset(coin);
}

/**
 * @param {number} gear_id
 * @param {number} kind
 * @param {number} quality
 * @param {number} relic
 * @param {number} blazon
 */
export function ret_stow(gear_id, kind, quality, relic, blazon) {
    wasm.ret_stow(gear_id, kind, quality, relic, blazon);
}

/**
 * The covetous NPC takes something. Returns 1 if it was actually taken.
 * @param {number} gear_id
 * @returns {number}
 */
export function ret_surrender(gear_id) {
    const ret = wasm.ret_surrender(gear_id);
    return ret >>> 0;
}

/**
 * @returns {number}
 */
export function ret_total_conspicuity() {
    const ret = wasm.ret_total_conspicuity();
    return ret;
}

/**
 * @returns {number}
 */
export function ret_wage_bill() {
    const ret = wasm.ret_wage_bill();
    return ret;
}

/**
 * Coin per season for a rank. Twin of live/src/companions.js wageOf.
 * 0–5 are Rank::wage. 6 knight and 7 baron are the JS foot beyond this
 * ladder; named here so the wasm and the twin cannot drift.
 * @param {number} rank
 * @returns {number}
 */
export function ret_wage_of(rank) {
    const ret = wasm.ret_wage_of(rank);
    return ret;
}

/**
 * Who is holding it? Returns the follower id, or -1 if it is stowed or gone.
 * @param {number} gear_id
 * @returns {number}
 */
export function ret_who_holds(gear_id) {
    const ret = wasm.ret_who_holds(gear_id);
    return ret;
}

/**
 * @returns {number}
 */
export function saddle_points() {
    const ret = wasm.saddle_points();
    return ret;
}

/**
 * @param {number} arcana
 * @param {number} lith
 * @returns {number}
 */
export function seam_can_open(arcana, lith) {
    const ret = wasm.seam_can_open(arcana, lith);
    return ret >>> 0;
}

/**
 * What would opening this seam gain? The size of the region it joins that
 * is NOT already the main region. 0 means the seam opens nothing new.
 * @param {Uint8Array} tiles
 * @param {number} x
 * @param {number} y
 * @returns {number}
 */
export function seam_gain(tiles, x, y) {
    const ptr0 = passArray8ToWasm0(tiles, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.seam_gain(ptr0, len0, x, y);
    return ret >>> 0;
}

/**
 * @param {number} seed
 * @param {number} x
 * @param {number} y
 * @returns {number}
 */
export function seam_lith(seed, x, y) {
    const ret = wasm.seam_lith(seed, x, y);
    return ret >>> 0;
}

/**
 * @param {number} lith
 * @returns {number}
 */
export function seam_opened_by(lith) {
    const ret = wasm.seam_opened_by(lith);
    return ret >>> 0;
}

/**
 * Plane-family → shoeing index. Matches live/src/kit.js SHOE_BY_FAMILY.
 * 0 material 1 verdant 2 frost 3 salt 4 fire 5 kiln 6 cog 7 bureau
 * 8 gilded 9 void 10 nodes 11 shadow 12 under 13 seal 14 caverns
 * @param {number} family
 * @returns {number}
 */
export function shoe_index(family) {
    const ret = wasm.shoe_index(family);
    return ret;
}

/**
 * The safest adjacent step away from pressure — used by fleeing fauna.
 * @param {Int32Array} xs
 * @param {Int32Array} ys
 * @param {Int32Array} power
 * @param {number} x
 * @param {number} y
 * @returns {number}
 */
export function threat_flee_dir(xs, ys, power, x, y) {
    const ptr0 = passArray32ToWasm0(xs, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ptr1 = passArray32ToWasm0(ys, wasm.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN;
    const ptr2 = passArray32ToWasm0(power, wasm.__wbindgen_malloc);
    const len2 = WASM_VECTOR_LEN;
    const ret = wasm.threat_flee_dir(ptr0, len0, ptr1, len1, ptr2, len2, x, y);
    return ret >>> 0;
}

/**
 * @param {Int32Array} xs
 * @param {Int32Array} ys
 * @param {Int32Array} power
 * @param {number} x
 * @param {number} y
 * @returns {number}
 */
export function threat_nearest(xs, ys, power, x, y) {
    const ptr0 = passArray32ToWasm0(xs, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ptr1 = passArray32ToWasm0(ys, wasm.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN;
    const ptr2 = passArray32ToWasm0(power, wasm.__wbindgen_malloc);
    const len2 = WASM_VECTOR_LEN;
    const ret = wasm.threat_nearest(ptr0, len0, ptr1, len1, ptr2, len2, x, y);
    return ret;
}

/**
 * @param {Int32Array} xs
 * @param {Int32Array} ys
 * @param {Int32Array} power
 * @param {number} x
 * @param {number} y
 * @returns {number}
 */
export function threat_owner(xs, ys, power, x, y) {
    const ptr0 = passArray32ToWasm0(xs, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ptr1 = passArray32ToWasm0(ys, wasm.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN;
    const ptr2 = passArray32ToWasm0(power, wasm.__wbindgen_malloc);
    const len2 = WASM_VECTOR_LEN;
    const ret = wasm.threat_owner(ptr0, len0, ptr1, len1, ptr2, len2, x, y);
    return ret;
}

/**
 * @param {Int32Array} xs
 * @param {Int32Array} ys
 * @param {Int32Array} power
 * @param {number} x
 * @param {number} y
 * @returns {number}
 */
export function threat_pressure(xs, ys, power, x, y) {
    const ptr0 = passArray32ToWasm0(xs, wasm.__wbindgen_malloc);
    const len0 = WASM_VECTOR_LEN;
    const ptr1 = passArray32ToWasm0(ys, wasm.__wbindgen_malloc);
    const len1 = WASM_VECTOR_LEN;
    const ptr2 = passArray32ToWasm0(power, wasm.__wbindgen_malloc);
    const len2 = WASM_VECTOR_LEN;
    const ret = wasm.threat_pressure(ptr0, len0, ptr1, len1, ptr2, len2, x, y);
    return ret;
}

/**
 * @param {number} seed
 * @param {number} plane
 * @returns {number}
 */
export function unique_prefix(seed, plane) {
    const ret = wasm.unique_prefix(seed, plane);
    return ret;
}

/**
 * @param {number} seed
 * @param {number} plane
 * @returns {number}
 */
export function unique_suffix(seed, plane) {
    const ret = wasm.unique_suffix(seed, plane);
    return ret;
}

/**
 * @param {number} seed
 * @param {number} depth
 * @returns {number}
 */
export function vault_cells(seed, depth) {
    const ret = wasm.vault_cells(seed, depth);
    return ret;
}

/**
 * @param {number} seed
 * @param {number} depth
 * @returns {number}
 */
export function vault_door(seed, depth) {
    const ret = wasm.vault_door(seed, depth);
    return ret;
}

/**
 * @param {number} seed
 * @param {number} depth
 * @returns {number}
 */
export function vault_guard(seed, depth) {
    const ret = wasm.vault_guard(seed, depth);
    return ret;
}

/**
 * @param {number} seed
 * @param {number} depth
 * @returns {number}
 */
export function vault_h(seed, depth) {
    const ret = wasm.vault_h(seed, depth);
    return ret;
}

/**
 * @param {number} seed
 * @param {number} depth
 * @param {number} x
 * @param {number} y
 * @returns {number}
 */
export function vault_hash(seed, depth, x, y) {
    const ret = wasm.vault_hash(seed, depth, x, y);
    return ret >>> 0;
}

/**
 * @param {number} seed
 * @param {number} depth
 * @returns {number}
 */
export function vault_treasure(seed, depth) {
    const ret = wasm.vault_treasure(seed, depth);
    return ret;
}

/**
 * @param {number} seed
 * @param {number} depth
 * @returns {number}
 */
export function vault_w(seed, depth) {
    const ret = wasm.vault_w(seed, depth);
    return ret;
}

/**
 * The whole legal pipeline, exposed as one call for the JS side.
 * Draft -> amend xN -> seal -> file, in that order, enforced by types.
 * @param {number} parcel
 * @param {number} tithe
 * @param {number} clauses
 * @returns {number}
 */
export function writ_receipt(parcel, tithe, clauses) {
    const ret = wasm.writ_receipt(parcel, tithe, clauses);
    return ret >>> 0;
}

/**
 * @param {number} parcel
 * @param {number} tithe
 * @param {number} clauses
 * @returns {number}
 */
export function writ_seal_mark(parcel, tithe, clauses) {
    const ret = wasm.writ_seal_mark(parcel, tithe, clauses);
    return ret >>> 0;
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            const offset = table.grow(4);
            table.set(0, undefined);
            table.set(offset + 0, undefined);
            table.set(offset + 1, null);
            table.set(offset + 2, true);
            table.set(offset + 3, false);
        },
    };
    return {
        __proto__: null,
        "./rider_vaults_bg.js": import0,
    };
}

function getArrayI32FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getInt32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
}

let cachedInt32ArrayMemory0 = null;
function getInt32ArrayMemory0() {
    if (cachedInt32ArrayMemory0 === null || cachedInt32ArrayMemory0.byteLength === 0) {
        cachedInt32ArrayMemory0 = new Int32Array(wasm.memory.buffer);
    }
    return cachedInt32ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    return decodeText(ptr >>> 0, len);
}

let cachedUint32ArrayMemory0 = null;
function getUint32ArrayMemory0() {
    if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
        cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
    }
    return cachedUint32ArrayMemory0;
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function passArray32ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 4, 4) >>> 0;
    getUint32ArrayMemory0().set(arg, ptr / 4);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(ptr, len) {
    numBytesDecoded += len;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true, fatal: true });
        cachedTextDecoder.decode();
        numBytesDecoded = len;
    }
    return cachedTextDecoder.decode(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedInt32ArrayMemory0 = null;
    cachedUint32ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;


    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('rider_vaults_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };
