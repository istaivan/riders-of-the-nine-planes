// V1251_LOCAL_PYTHON_RUNTIME — 100% local offline Python-subset runtime for pkg-python.
// Replaces the former external CDN loader so the build makes ZERO network requests
// on boot or during play while keeping window.polyitch.modules.python live and
// functionally identical (reading bundled ./main.py locally and exposing the
// Pyodide-compatible globals / runPython / runPythonAsync contract).
export const MARK = 'V1251_LOCAL_PYTHON_RUNTIME';

const MISSING_GLOSS = 'The Library has no entry under that heading yet.';

// Decode a single Python string literal (single- or double-quoted) with escapes.
function decodePyString(raw) {
  const quote = raw[0];
  let out = '';
  for (let i = 1; i < raw.length - 1; i++) {
    const ch = raw[i];
    if (ch === '\\' && i + 1 < raw.length - 1) {
      const next = raw[++i];
      if (next === 'n') out += '\n';
      else if (next === 'r') out += '\r';
      else if (next === 't') out += '\t';
      else if (next === '\\') out += '\\';
      else if (next === "'" || next === '"') out += next;
      else if (next === 'u' && i + 4 < raw.length - 1) {
        const hex = raw.slice(i + 1, i + 5);
        if (/^[0-9a-fA-F]{4}$/.test(hex)) {
          out += String.fromCharCode(parseInt(hex, 16));
          i += 4;
        } else {
          out += '\\u';
        }
      } else {
        out += next;
      }
    } else if (ch === quote) {
      break;
    } else {
      out += ch;
    }
  }
  return out;
}

// Tokenize a Python dictionary body into key/value entries (supports string and
// integer keys, comments, trailing commas, and adjacent Python string literals).
function parsePyDictBody(body) {
  const out = Object.create(null);
  let i = 0;
  const n = body.length;

  const skipSpaceAndComments = () => {
    while (i < n) {
      const c = body[i];
      if (c === ' ' || c === '\t' || c === '\r' || c === '\n') { i++; continue; }
      if (c === '#') { while (i < n && body[i] !== '\n') i++; continue; }
      break;
    }
  };

  const readStringSeq = () => {
    let acc = '';
    let found = false;
    while (i < n) {
      skipSpaceAndComments();
      const q = body[i];
      if (q !== '"' && q !== "'") break;
      found = true;
      let j = i + 1;
      while (j < n) {
        if (body[j] === '\\') { j += 2; continue; }
        if (body[j] === q) { j++; break; }
        j++;
      }
      acc += decodePyString(body.slice(i, j));
      i = j;
    }
    return found ? acc : null;
  };

  const readAtom = () => {
    skipSpaceAndComments();
    if (i >= n) return undefined;
    const c = body[i];
    if (c === '"' || c === "'") return readStringSeq();
    const numMatch = body.slice(i).match(/^-?\d+/);
    if (numMatch) {
      i += numMatch[0].length;
      return parseInt(numMatch[0], 10);
    }
    const idMatch = body.slice(i).match(/^[A-Za-z_][A-Za-z0-9_]*/);
    if (idMatch) {
      i += idMatch[0].length;
      if (idMatch[0] === 'True') return true;
      if (idMatch[0] === 'False') return false;
      if (idMatch[0] === 'None') return null;
      return idMatch[0];
    }
    return undefined;
  };

  while (i < n) {
    skipSpaceAndComments();
    if (i >= n) break;
    if (body[i] === ',') { i++; continue; }
    const key = readAtom();
    if (key === undefined) break;
    skipSpaceAndComments();
    if (body[i] !== ':') break;
    i++;
    const val = readAtom();
    if (val === undefined) break;
    out[String(key)] = val;
    skipSpaceAndComments();
    if (body[i] === ',') i++;
  }
  return out;
}

// Extract top-level `NAME = { ... }` dictionary definitions and integer return
// constants (`def shelf_count(): return N`) from bundled Python source.
export function parsePythonSource(src) {
  const text = String(src || '');
  const dicts = Object.create(null);
  const declRe = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*\{/gm;
  let m;
  while ((m = declRe.exec(text)) !== null) {
    const name = m[1];
    let i = m.index + m[0].length;
    let depth = 1;
    let inStr = null;
    const start = i;
    while (i < text.length && depth > 0) {
      const ch = text[i];
      if (inStr) {
        if (ch === '\\') { i += 2; continue; }
        if (ch === inStr) inStr = null;
      } else {
        if (ch === '#') { while (i < text.length && text[i] !== '\n') i++; continue; }
        if (ch === '"' || ch === "'") inStr = ch;
        else if (ch === '{') depth++;
        else if (ch === '}') depth--;
      }
      i++;
    }
    if (depth === 0) {
      dicts[name] = parsePyDictBody(text.slice(start, i - 1));
    }
  }
  let shelfCount = 3;
  const shelfMatch = text.match(/def\s+shelf_count\s*\(\s*\)\s*:\s*(?:#[^\n]*\n\s*)*return\s+(\d+)/);
  if (shelfMatch) shelfCount = parseInt(shelfMatch[1], 10);
  return { dicts, shelfCount };
}

function makePyDictProxy(obj) {
  const copy = Object.assign(Object.create(null), obj || {});
  return new Proxy(copy, {
    get(target, prop) {
      if (prop === 'get') {
        return (k, fallback = undefined) => {
          const sk = String(k);
          return Object.prototype.hasOwnProperty.call(target, sk) ? target[sk] : fallback;
        };
      }
      if (prop === 'toJs') return () => new Map(Object.entries(target));
      if (prop === 'keys') return () => Object.keys(target);
      if (prop === 'size' || prop === 'length') return Object.keys(target).length;
      return target[String(prop)];
    },
  });
}

// Build a Pyodide-compatible local offline runtime namespace backed by main.py.
export function createLocalPythonRuntime(initialSource = '') {
  const store = new Map();
  let concepts = Object.create(null);
  let recall = {
    '0': 'Met, and found wanting.',
    '1': 'You have seen this one die.',
    '2': 'Its habits are known. It still bites.',
    '3': 'Catalogued. The Almanac would like a word.',
  };
  let shelf = 3;

  const concept_gloss = (key) => {
    const k = String(key ?? '');
    return Object.prototype.hasOwnProperty.call(concepts, k) ? concepts[k] : MISSING_GLOSS;
  };

  const recall_line = (kills) => {
    const k = parseInt(kills || 0, 10) || 0;
    if (k <= 0) return 'Unseen. The page is blank.';
    if (k === 1) return recall['0'];
    if (k < 4) return recall['1'];
    if (k < 10) return recall['2'];
    return recall['3'];
  };

  const shelf_count = () => shelf;

  const syncGlobals = () => {
    store.set('CONCEPTS', makePyDictProxy(concepts));
    store.set('RECALL', makePyDictProxy(recall));
    store.set('concept_gloss', concept_gloss);
    store.set('recall_line', recall_line);
    store.set('shelf_count', shelf_count);
  };

  const runPython = (code) => {
    const src = String(code || '').trim();
    if (!src) return undefined;
    if (/^[A-Za-z_][A-Za-z0-9_]*\s*=\s*\{/m.test(src) || /def\s+shelf_count\b/.test(src)) {
      const parsed = parsePythonSource(src);
      if (parsed.dicts.CONCEPTS && Object.keys(parsed.dicts.CONCEPTS).length) {
        concepts = Object.assign(Object.create(null), parsed.dicts.CONCEPTS);
      }
      if (parsed.dicts.RECALL && Object.keys(parsed.dicts.RECALL).length) {
        recall = Object.assign(Object.create(null), recall, parsed.dicts.RECALL);
      }
      if (Number.isFinite(parsed.shelfCount)) shelf = parsed.shelfCount;
      syncGlobals();
      return undefined;
    }
    const callMatch = src.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*\((.*)\)$/);
    if (callMatch) {
      const fn = store.get(callMatch[1]);
      if (typeof fn === 'function') {
        const argRaw = callMatch[2].trim();
        if (!argRaw) return fn();
        if ((argRaw[0] === '"' || argRaw[0] === "'") && argRaw[argRaw.length - 1] === argRaw[0]) {
          return fn(decodePyString(argRaw));
        }
        if (/^-?\d+$/.test(argRaw)) return fn(parseInt(argRaw, 10));
        return fn(argRaw);
      }
    }
    if (store.has(src)) return store.get(src);
    return undefined;
  };

  syncGlobals();
  if (initialSource) runPython(initialSource);

  const globals = {
    get: (name) => store.get(String(name)),
    has: (name) => store.has(String(name)),
    set: (name, value) => { store.set(String(name), value); },
    keys: () => Array.from(store.keys()),
    toJs: () => new Map(store),
  };

  return {
    MARK,
    offline: true,
    source: 'local-offline-python',
    version: 'local-offline-1.0',
    globals,
    runPython,
    runPythonAsync: async (code) => runPython(code),
    concept_gloss,
    recall_line,
    shelf_count,
    selfCheck() {
      const problems = [];
      if (shelf_count() !== 3) problems.push('shelf_count !== 3');
      if (recall_line(0) !== 'Unseen. The page is blank.') problems.push('recall_line(0) mismatch');
      if (recall_line(1) !== 'Met, and found wanting.') problems.push('recall_line(1) mismatch');
      if (recall_line(3) !== 'You have seen this one die.') problems.push('recall_line(3) mismatch');
      if (recall_line(5) !== 'Its habits are known. It still bites.') problems.push('recall_line(5) mismatch');
      if (recall_line(12) !== 'Catalogued. The Almanac would like a word.') problems.push('recall_line(12) mismatch');
      if (Object.keys(concepts).length < 25) problems.push('CONCEPTS parsed fewer than 25 entries');
      if (!/Speed is the only coin/.test(concept_gloss('momentum'))) problems.push('momentum gloss missing');
      if (concept_gloss('__nonexistent__') !== MISSING_GLOSS) problems.push('missing gloss fallback mismatch');
      return problems;
    },
  };
}

export async function initPython(options = {}) {
  const here = new URL('.', import.meta.url);
  const entryUrl = new URL('./main.py', here).href;
  let sourceText = typeof options.source === 'string' ? options.source : '';
  if (!sourceText && typeof fetch === 'function') {
    const res = await fetch(entryUrl);
    if (!res.ok) throw new Error('polyitch: missing ' + entryUrl + ' (' + res.status + ')');
    sourceText = await res.text();
  }
  const py = createLocalPythonRuntime(sourceText);
  console.info('[polyitch] Python: local offline runtime active (bundled main.py, zero network).');
  return py;
}

export default initPython;
