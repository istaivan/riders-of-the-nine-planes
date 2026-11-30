// Probe the Electron wrap: origin, dpsDesktop, kernel, polyitch.
// RNP_PROBE=1 electron .  — or: npm run probe
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const electron = path.join(root, 'node_modules', 'electron', 'cli.js');
const child = spawn(process.execPath, [electron, '.'], {
  cwd: root,
  env: { ...process.env, RNP_PROBE: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let out = '';
child.stdout.on('data', (d) => { out += d; process.stdout.write(d); });
child.stderr.on('data', (d) => process.stderr.write(d));
child.on('exit', (code) => {
  if (!/PROBE /.test(out)) {
    console.error('probe: no PROBE line');
    process.exit(code || 2);
  }
  process.exit(code || 0);
});
