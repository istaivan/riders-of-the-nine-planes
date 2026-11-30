// Photograph every ledger plate, every tab, the city screen and the bar's
// breakdown — the plates as a player sees them, for an agent that reads images.
//   node tools/plate_shots.mjs [out-dir]      (default _out/shots)
// Runs the Electron wrap from source, muted, with RNP_SHOTS set
// (desktop/main.js §SHOTS). v8.74.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.resolve(root, process.argv[2] || '_out/shots');
const electron = path.join(root, 'node_modules', 'electron', 'cli.js');
const child = spawn(process.execPath, [electron, '.', '--mute-audio'], {
  cwd: root,
  env: { ...process.env, RNP_SHOTS: out },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let text = '';
child.stdout.on('data', (d) => { text += d; process.stdout.write(d); });
child.stderr.on('data', (d) => process.stderr.write(d));
const timer = setTimeout(() => { console.error('plate_shots: timed out'); child.kill(); }, 240000);
child.on('exit', (code) => {
  clearTimeout(timer);
  const m = /SHOTS (\{.*\})/.exec(text);
  if (!m) { console.error('plate_shots: no SHOTS line'); process.exit(code || 2); }
  const r = JSON.parse(m[1]);
  if (r.error) { console.error('plate_shots:', r.error); process.exit(1); }
  console.log(`plate_shots: ${r.count} images in ${r.dir}`);
  process.exit(0);
});
