import { readFileSync } from 'node:fs';
import { createEngine } from '../src/search/engine';

const engine = createEngine(JSON.parse(readFileSync('public/data/dataset.json', 'utf8')));

test.each(['번개', '저항', '피해'])('실제 데이터에서 "%s"을 50ms 안에 찾는다', (q) => {
  const times = Array.from({ length: 20 }, () => {
    const start = performance.now();
    engine.global(q);
    return performance.now() - start;
  }).sort((a, b) => a - b);
  expect(times[10]).toBeLessThan(50);
});
