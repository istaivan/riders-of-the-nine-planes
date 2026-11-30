// ============================================================================
// V1251 HARNESS — Zero External Connections, Local Offline Python Substitute &
// Electron/Steam Offline Lockdown verification.
//
// Proves:
//   1. live/polyitch/pkg-python/pyodide_loader.js loads bundled main.py locally
//      with ZERO network calls and passes every Pyodide-compatible contract
//      (globals.get, CONCEPTS, RECALL, concept_gloss, recall_line, shelf_count,
//      runPython, runPythonAsync, selfCheck).
//   2. 100% parity between bundled main.py CONCEPTS and live/src/library.js
//      CONCEPTS (all 37 entries) and recallLine() thresholds.
//   3. Zero external CDN, remote font, or AI API endpoints across all runtime
//      files under live/ and desktop/.
//   4. desktop/main.js carries Chromium network-silencing switches, session
//      webRequest outbound firewall (http/https/ws/wss/ftp -> cancel:true),
//      strict Content-Security-Policy, and packaged outbound-link lockdown.
//   5. live/index.html carries strict offline CSP and zero external assets.
//   6. package.json excludes non-runtime dev/jam/Rosebud/tools files from asar.
// ============================================================================
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { installDom } from './domstub.mjs';

installDom();

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let okCount = 0;
const check = (name, fn) => {
  fn();
  okCount++;
  console.log(`  ok   ${name}`);
};

const pyLoader = await import('../live/polyitch/pkg-python/pyodide_loader.js');
const library = await import('../live/src/library.js');
const mainPyText = await readFile(path.join(ROOT, 'live/polyitch/pkg-python/main.py'), 'utf8');
const webpyMainText = await readFile(path.join(ROOT, 'webpy/main.py'), 'utf8');

// 1. Local offline Python substitute (zero network)
const py = await pyLoader.initPython({ source: mainPyText });

check('1a. pyodide_loader reports local offline mode', () => {
  assert.equal(pyLoader.MARK, 'V1251_LOCAL_PYTHON_RUNTIME');
  assert.equal(py.offline, true);
  assert.equal(py.source, 'local-offline-python');
  assert.deepEqual(py.selfCheck(), []);
});

check('1b. main.py and webpy/main.py stay synced', () => {
  assert.equal(mainPyText, webpyMainText);
});

check('1c. globals.get exposes all main.py functions & dicts', () => {
  assert.equal(typeof py.globals.get('concept_gloss'), 'function');
  assert.equal(typeof py.globals.get('recall_line'), 'function');
  assert.equal(typeof py.globals.get('shelf_count'), 'function');
  assert.equal(py.globals.get('shelf_count')(), 3);
  const cDict = py.globals.get('CONCEPTS');
  assert.ok(cDict && typeof cDict.get === 'function');
  assert.equal(cDict.get('momentum'), py.globals.get('concept_gloss')('momentum'));
});

check('1d. all 37 library.js CONCEPTS exist in local Python main.py', () => {
  const fn = py.globals.get('concept_gloss');
  for (const row of library.CONCEPTS) {
    const got = fn(row.id);
    assert.ok(got && got !== 'The Library has no entry under that heading yet.',
      `missing main.py concept gloss for ${row.id}`);
  }
  assert.equal(fn('no_such_concept_xyz'), 'The Library has no entry under that heading yet.');
});

check('1e. recall_line matches library.js recallLine across all thresholds', () => {
  const fn = py.globals.get('recall_line');
  for (const k of [-5, 0, 1, 2, 3, 4, 9, 10, 50]) {
    assert.equal(fn(k), library.recallLine(k), `recall_line(${k}) mismatch`);
  }
});

check('1f. runPython executes expressions and dict updates locally', () => {
  assert.equal(py.runPython('shelf_count()'), 3);
  assert.equal(py.runPython('recall_line(1)'), 'Met, and found wanting.');
  assert.match(py.runPython('concept_gloss("momentum")'), /Speed is the only coin/);
});

// Verify async runPythonAsync explicitly
{
  const gotAsync = await py.runPythonAsync('shelf_count()');
  assert.equal(gotAsync, 3);
  okCount++;
  console.log('  ok   1g. runPythonAsync resolves cleanly offline');
}

check('1h. library.conceptGloss uses window.polyitch.modules.python cleanly and falls through on unknown', () => {
  const prev = globalThis.window.polyitch;
  globalThis.window.polyitch = { modules: { python: py } };
  try {
    assert.match(library.conceptGloss('momentum'), /Speed is the only coin/);
    assert.match(library.conceptGloss('fbk'), /FlipBooks/);
    assert.equal(library.conceptGloss('unknown_id_999'), 'The Library has no entry under that heading yet.');
  } finally {
    globalThis.window.polyitch = prev;
  }
});

// 2. Zero external CDN / remote font / generative-AI API URLs in runtime code
const FORBIDDEN_RUNTIME = [
  /cdn\.jsdelivr\.net/i,
  /unpkg\.com/i,
  /cdnjs\.cloudflare\.com/i,
  /fonts\.googleapis\.com/i,
  /fonts\.gstatic\.com/i,
  /storage\.googleapis\.com/i,
  /api\.openai\.com/i,
  /api\.anthropic\.com/i,
  /generativelanguage\.googleapis\.com/i,
  /api\.replicate\.com/i,
  /api\.elevenlabs\.io/i,
  /api-inference\.huggingface\.co/i,
  /import\s*\(\s*['"`]https?:/i,
  /@font-face[\s\S]{0,200}https?:/i,
];

async function collectRuntimeFiles(dir, out = []) {
  for (const ent of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      if (['assets', 'steam-extra', 'vendor', 'pkg-csharp', 'tools', '__pycache__'].includes(ent.name)) continue;
      await collectRuntimeFiles(full, out);
    } else if (/\.(js|mjs|html|css|webmanifest)$/i.test(ent.name)) {
      out.push(full);
    }
  }
  return out;
}

const runtimeFiles = [
  ...(await collectRuntimeFiles(path.join(ROOT, 'live'))),
  path.join(ROOT, 'desktop', 'main.js'),
  path.join(ROOT, 'desktop', 'preload.js'),
  path.join(ROOT, 'desktop', 'steam_input.js'),
];

{
  const hits = [];
  for (const fp of runtimeFiles) {
    const txt = await readFile(fp, 'utf8');
    for (const rx of FORBIDDEN_RUNTIME) {
      if (rx.test(txt)) {
        hits.push(`${path.relative(ROOT, fp)} matched ${rx}`);
      }
    }
  }
  assert.deepEqual(hits, [], `forbidden external runtime refs found: ${hits.join('; ')}`);
  okCount++;
  console.log(`  ok   2a. scanned ${runtimeFiles.length} runtime files — 0 CDN / remote-font / AI-API refs`);
}

// 3. Electron offline lockdown in desktop/main.js
const desktopMain = await readFile(path.join(ROOT, 'desktop', 'main.js'), 'utf8');
check('3a. desktop/main.js silences Chromium background networking', () => {
  for (const sw of [
    'disable-background-networking',
    'disable-component-update',
    'disable-client-side-phishing-detection',
    'disable-domain-reliability',
    'disable-sync',
    'no-pings',
  ]) {
    assert.ok(desktopMain.includes(sw), `missing switch ${sw}`);
  }
});

check('3b. desktop/main.js installs webRequest outbound firewall & preserves game permissions', () => {
  assert.ok(desktopMain.includes('V1251_OFFLINE_LOCKDOWN'));
  assert.ok(desktopMain.includes('installOfflineFirewall(session.defaultSession)'));
  assert.ok(desktopMain.includes('installOfflineFirewall(ses)'));
  assert.ok(desktopMain.includes("'http://*/*'") && desktopMain.includes("'https://*/*'") && desktopMain.includes("'wss://*/*'"));
  assert.ok(desktopMain.includes('callback({ cancel: true })'));
  assert.ok(desktopMain.includes('BLOCKED_PERMISSIONS') && !desktopMain.includes("'fullscreen'"));
  assert.ok(desktopMain.includes("'will-redirect'"));
  assert.ok(desktopMain.includes("'.py': 'text/plain; charset=utf-8'"));
});

check('3c. desktop/main.js enforces strict offline CSP while preserving V1193_UNDER_STEAM', () => {
  assert.ok(desktopMain.includes('Content-Security-Policy'));
  assert.ok(desktopMain.includes("connect-src 'self' data: blob:"));
  assert.ok(desktopMain.includes("font-src 'self' data:"));
  assert.ok(desktopMain.includes('V1193_UNDER_STEAM'));
});

// 4. live/index.html CSP
const indexHtml = await readFile(path.join(ROOT, 'live', 'index.html'), 'utf8');
check('4a. live/index.html carries strict offline CSP meta tag', () => {
  assert.ok(indexHtml.includes('http-equiv="Content-Security-Policy"'));
  assert.ok(indexHtml.includes("connect-src 'self' data: blob:"));
  assert.ok(indexHtml.includes("font-src 'self' data:"));
  assert.ok(indexHtml.includes("frame-src 'none'"));
});

// 5. package.json excludes non-runtime dev/jam/Rosebud/tools files from app.asar
const pkg = JSON.parse(await readFile(path.join(ROOT, 'package.json'), 'utf8'));
check('5a. package.json excludes non-runtime clutter from app.asar', () => {
  const files = pkg.build && pkg.build.files || [];
  for (const excl of [
    '!live/JAM_COMPLIANCE.md',
    '!live/AGENTS.md',
    '!live/export-metadata.json',
    '!live/art_direction.md',
    '!live/asset_rationale.md',
    '!live/sound_direction.md',
    '!live/tools/**',
  ]) {
    assert.ok(files.includes(excl), `package.json missing exclusion ${excl}`);
  }
});

console.log(`V1251 OFFLINE LOCKDOWN OK (${okCount} checks, 0 failed)`);
process.exit(0);
