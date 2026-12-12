'use strict';

// `npm run check` — loyihadagi barcha .js fayllarni `node --check` bilan tekshiradi.

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const SKIP = new Set(['node_modules', '.git']);

function collect(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collect(full, out);
    else if (entry.name.endsWith('.js')) out.push(full);
  }
  return out;
}

let failed = 0;
const files = collect(ROOT);
for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
  } catch (err) {
    failed++;
    console.error(`XATO: ${path.relative(ROOT, file)}\n${err.stderr}`);
  }
}
console.log(`${files.length} ta fayl tekshirildi, ${failed} ta xato.`);
process.exit(failed ? 1 : 0);
