import { convertBases } from '../src/data/convert/bases';
import { convertMods } from '../src/data/convert/mods';
import { type CategoryId, type Dataset, type Entry, SCHEMA_VERSION } from '../src/data/types';
import type { SearchClient } from '../src/search/client';
import { createEngine } from '../src/search/engine';
import gloves from './fixtures/gloves.json';

const entry = (cat: CategoryId, key: string, name: string, o: Partial<Entry> = {}): Entry => ({
  id: `${cat}:${key}`, cat, name, sub: '', search: '', facets: {}, ranges: {}, facts: [], sections: [], ...o,
});

export function uiDataset(): Dataset {
  const mods = convertMods(gloves);
  return {
    schemaVersion: SCHEMA_VERSION,
    gameVersion: '1.0',
    pools: mods.pools,
    entries: [
      ...convertBases(gloves, mods.poolByBase),
      entry('bases', 'boots', '가죽 장화', { facets: { class: ['장화'], attr: ['민첩'] }, ranges: { level: [10] }, icon: 'Art/boots.webp' }),
      ...mods.entries,
      ...Array.from({ length: 7 }, (_, i) => entry('gems', `g${i}`, `번개 ${i}`, { facets: { type: ['액티브'] } })),
      entry('gems', 'arc', '연쇄', {
        sections: [
          { type: 'text', title: '설명', lines: [[{ t: '적을 ' }, { t: '감전', k: 'Shock' }, { t: '시킵니다.' }]] },
          { type: 'levels', title: '레벨별 수치', levels: [{ level: 1, lines: [[{ t: '피해 1~5' }]] }, { level: 10, lines: [[{ t: '피해 8~146' }]] }] },
          { type: 'levels', title: '하나뿐인 수치', levels: [{ level: 1, lines: [[{ t: '반경 2' }]] }] },
        ],
      }),
      entry('keywords', 'Shock', '감전', { search: '번개 상태 이상', sections: [{ type: 'text', title: '정의', lines: [[{ t: '받는 피해가 증가합니다.' }]] }] }),
      entry('augments', 'a', '룬'),
      entry('passives', 'p', '힘'),
      entry('areas', 'z', '강둑'),
      entry('uniques', 'u', '나무손가락', { en: { names: ['Treefingers'], search: '' } }),
    ],
  };
}

/** 작업 스레드 없이 같은 검색 코드를 부른다. */
export function directClient(d: Dataset = uiDataset()): SearchClient {
  let engine = createEngine(d);
  return {
    load: async (next) => void (engine = createEngine(next)),
    convert: async () => d,
    global: async (q) => engine.global(q),
    category: async (c, q, f) => engine.category(c, q, f),
    options: async (c) => engine.options(c),
    counts: async () => engine.counts(),
    entry: async (id) => engine.entry(id),
    pool: async (id) => engine.pool(id),
  };
}
