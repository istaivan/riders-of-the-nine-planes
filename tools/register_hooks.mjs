import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
register('./vendor_hooks.mjs', pathToFileURL(import.meta.filename));
