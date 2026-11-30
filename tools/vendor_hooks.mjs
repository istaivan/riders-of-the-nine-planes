// ESM resolve hook: teach node the browser importmap from live/index.html.
// "rot-js" and "three" are vendored, not installed — the build boots offline
// and so must the harness.
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const VENDOR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)), '..', 'live', 'vendor',
);
const MAP = {
  'rot-js': pathToFileURL(path.join(VENDOR, 'rot.js')).href,
  three:    pathToFileURL(path.join(VENDOR, 'three.js')).href,
};

export function resolve(specifier, context, next) {
  if (MAP[specifier]) return { url: MAP[specifier], shortCircuit: true };
  return next(specifier, context);
}
