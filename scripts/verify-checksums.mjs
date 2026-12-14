#!/usr/bin/env node
/**
 * Checks every data file against data/CHECKSUMS.sha256.
 * The checksums are written when the data is exported from the files the live site uses,
 * so a match means your copy holds exactly the figures https://payrollfigures.com calculates with.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const lines = readFileSync('data/CHECKSUMS.sha256', 'utf8').trim().split('\n');
let bad = 0;
for (const line of lines) {
  const [hash, path] = line.split(/\s+/);
  const actual = createHash('sha256').update(readFileSync(path)).digest('hex');
  if (actual !== hash) {
    bad++;
    console.error(`changed: ${path}`);
  }
}
console.log(bad ? `${bad} of ${lines.length} data files differ from the published checksums` : `All ${lines.length} data files match the published checksums`);
process.exit(bad ? 1 : 0);
