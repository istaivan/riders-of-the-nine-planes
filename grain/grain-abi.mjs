// ============================================================================
// THE GRAIN ABI — how to actually call a Grain module from a browser page.
//
// POLYITCH-BRAG: tooling
//
// Grain compiles natively to WebAssembly, which makes it sound like the easiest
// graft in the set. It is not, and the reasons are worth writing down because
// none of them are in the obvious places.
//
// THREE THINGS STAND BETWEEN A `.gr` FILE AND A WORKING BROWSER CALL:
//
//   1. IT IMPORTS WASI. Every Grain module imports
//      `wasi_snapshot_preview1.fd_write`, even one that never prints. A browser
//      provides no WASI, so instantiation fails outright with:
//          "module is not an object or function"
//      ONE function satisfies it. Not a shim library, not a CDN dependency —
//      one function, written below, about fifteen lines.
//
//   2. `fd_write` MUST REPORT WHAT IT WROTE. A stub that just `return 0`
//      instantiates fine and then traps with `unreachable` the moment the
//      runtime starts, because the runtime reads back the byte count it was
//      promised. The stub must walk the iovecs and store the total at
//      `nwrittenPtr`. This is the single most misleading failure in the set:
//      the module loads, so the import looks solved, and the trap arrives later
//      somewhere unrelated.
//
//   3. `_start` MUST BE CALLED FIRST, and NUMBERS ARE TAGGED. Grain's runtime
//      initialises the heap in `_start`; calling an export before it reads
//      unmapped memory. And Grain does not pass raw machine integers — a
//      "simple number" is an immediate tagged value:
//
//          to Grain:    (n << 1) | 1
//          from Grain:  v >> 1
//
//      Pass a raw `10` and the runtime prints `UnknownNumberTag` to stdout and
//      traps. That message is the only clue you get, and it only appears if
//      your fd_write is correct enough to print it — which is why item 2 has to
//      be solved before item 3 is even visible.
//
// All three were determined empirically against Grain 0.7.2 on 2026-08-13 and
// are verified by `grain/verify.mjs`.
// ============================================================================

/** Encode a JS integer as a Grain simple number. */
export const toGrain = (n) => (n << 1) | 1;

/** Decode a Grain simple number back to a JS integer. */
export const fromGrain = (v) => v >> 1;

/**
 * Instantiate a Grain module for a browser-shaped host.
 *
 * Returns `{ instance, exports, call }`, where `call` handles the tagging so
 * callers work in ordinary integers and never see the representation.
 */
export async function loadGrain(bytes) {
  let inst = null;

  const wasi = {
    // The whole of the WASI surface Grain actually reaches for.
    fd_write: (fd, iovsPtr, iovsLen, nwrittenPtr) => {
      const buf = inst.exports.memory.buffer;
      const view = new DataView(buf);
      const u8 = new Uint8Array(buf);
      let total = 0;
      let text = '';
      for (let i = 0; i < iovsLen; i++) {
        const base = view.getUint32(iovsPtr + i * 8, true);
        const len = view.getUint32(iovsPtr + i * 8 + 4, true);
        for (let j = 0; j < len; j++) text += String.fromCharCode(u8[base + j]);
        total += len;
      }
      // NOT OPTIONAL. Omit this and the runtime traps with `unreachable`.
      view.setUint32(nwrittenPtr, total, true);
      if (text.trim() && typeof console !== 'undefined') {
        // A Grain runtime error arrives here as text, and it is the only
        // diagnostic there is. Never swallow it.
        console.warn('[grain]', text.trim());
      }
      return 0;
    },
  };

  const { instance } = await WebAssembly.instantiate(bytes, {
    wasi_snapshot_preview1: wasi,
  });
  inst = instance;

  // Initialise the runtime and the heap before touching any export.
  instance.exports._start();

  const call = (name, ...args) => {
    const fn = instance.exports[name];
    if (typeof fn !== 'function') {
      throw new Error(`grain: no export named ${name}`);
    }
    return fromGrain(fn(...args.map(toGrain)));
  };

  return { instance, exports: instance.exports, call };
}
