// ============================================================================
// EMGLUE — read an Emscripten module's exports BY NAME, headless.
//
// WHY THIS EXISTS (found on the v7.11 peristaltic sweep):
//
// `live/polyitch/pkg-cpp/cpp_module.wasm` exports seventy-seven functions and
// every one of them is called `a`, `b`, `c`… Emscripten's optimiser minifies
// export names and puts the real ones in the JS glue beside it:
//
//     _ord_charter_count = Module["_ord_charter_count"] = wasmExports["M"];
//
// The browser is fine — the glue does the mapping and `polyglot.js` resolves
// `_ord_charter_count` off the loaded Module. But every audit in this tree
// instantiates the RAW WASM and looks the function up by its real name, which
// for this module can never succeed. So `bridge_audit` quietly skipped every
// C++ bridge while reporting "86 bridged functions called live", and there was
// no way to compare the C++ kernel against its JavaScript twin at all.
//
// That is the same shape as every defect this project keeps finding: a checker
// that silently covers less than it claims. This is the missing piece — parse
// the glue's own mapping and hand back exports addressable by their real
// names, so a headless check can call the kernel exactly as the page does.
// ============================================================================

import { readFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * The map Emscripten's glue writes: real C name -> minified wasm export.
 *
 * Matches both shapes the optimiser emits:
 *   _name = Module["_name"] = wasmExports["Q"];
 *   _name = wasmExports["Q"];
 */
export function exportMapFrom(glueSource) {
  const map = new Map();
  const re = /_([A-Za-z_][\w]*)\s*=\s*(?:Module\[\s*"_[^"]+"\s*\]\s*=\s*)?wasmExports\[\s*"([^"]+)"\s*\]/g;
  let m;
  while ((m = re.exec(glueSource)) !== null) map.set(m[1], m[2]);
  return map;
}

/**
 * Instantiate a module and hand back `{ exports, byName, minified }` where
 * `byName(fn)` finds a function however the toolchain spelled it: the bare
 * name, the Emscripten underscore, or the minified letter the glue maps it to.
 *
 * `imports` is passed straight through — a caller with a stub environment
 * (see `bridge_audit`) supplies its own.
 */
export async function loadEmscripten(wasmPath, gluePath, imports = {}) {
  const buf = await readFile(wasmPath);
  let glue = '';
  try { glue = await readFile(gluePath, 'utf8'); } catch (_) { glue = ''; }
  const map = exportMapFrom(glue);
  const { instance } = await WebAssembly.instantiate(buf, imports);
  const ex = instance.exports;
  const byName = (fn) => {
    if (typeof ex[fn] === 'function') return ex[fn];
    if (typeof ex['_' + fn] === 'function') return ex['_' + fn];
    const short = map.get(fn);
    if (short && typeof ex[short] === 'function') return ex[short];
    return null;
  };
  return {
    exports: ex,
    byName,
    map,
    minified: map.size > 0 && Object.keys(ex).some((k) => k.length <= 2),
  };
}

/** The pair of files for a polyitch package directory, by module base name. */
export function emPaths(root, pkgDir, base) {
  return {
    wasm: path.join(root, 'live', 'polyitch', pkgDir, `${base}.wasm`),
    glue: path.join(root, 'live', 'polyitch', pkgDir, `${base}.js`),
  };
}
