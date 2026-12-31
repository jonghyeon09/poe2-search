import { mkdirSync, writeFileSync } from 'node:fs';
import { CATEGORIES } from '../src/data/categories';
import { convertAll } from '../src/data/convert';
import { countByCategory, validateDataset } from '../src/data/validate';
import { loadRaw } from './raw-cache';

const { version, raw } = await loadRaw();
const dataset = convertAll(raw, version);
const problems = validateDataset(dataset);
if (problems.length) throw new Error(problems.join('\n'));

const json = JSON.stringify(dataset);
mkdirSync('public/data', { recursive: true });
writeFileSync('public/data/dataset.json', json);

const counts = countByCategory(dataset);
console.log(`게임 버전 ${version}, ${(json.length / 1e6).toFixed(1)}MB`);
for (const c of CATEGORIES) console.log(`${c.label}: ${counts[c.id]}`);
