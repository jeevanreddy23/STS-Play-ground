#!/usr/bin/env node
/** Compatibility entry point: all content/links now compile from Markdown.
 * Forwards --check, --vault and --out without reading git or editing notes.
 */
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { main } from './build-vault-index.mjs';

export { main } from './build-vault-index.mjs';

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
