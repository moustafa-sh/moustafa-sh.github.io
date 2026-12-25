// Regenerate assets/js/data.js from data/tissues.json
// Usage: node tools/build-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const src = path.join(root, 'data', 'tissues.json');
const out = path.join(root, 'assets', 'js', 'data.js');

const data = JSON.parse(fs.readFileSync(src, 'utf8'));
const output =
  '/* Auto-generated from data/tissues.json — do not edit by hand */\n' +
  'window.QUIZ_DATA = ' + JSON.stringify(data, null, 2) + ';\n';

fs.writeFileSync(out, output, 'utf8');
console.log('Wrote', path.relative(root, out), '(' + Buffer.byteLength(output) + ' bytes)');
