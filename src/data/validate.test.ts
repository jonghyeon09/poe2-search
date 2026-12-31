import { CATEGORIES } from './categories';
import { type CategoryId, type Dataset, SCHEMA_VERSION } from './types';
import { countByCategory, validateDataset } from './validate';

function dataset(counts: Partial<Record<CategoryId, number>> = {}): Dataset {
  const entries = CATEGORIES.flatMap(({ id }) =>
    Array.from({ length: counts[id] ?? 2 }, (_, i) => ({ id: `${id}:${i}`, cat: id, name: '이름', sub: '', search: '', facets: {}, ranges: {}, facts: [], sections: [] })),
  );
  return { schemaVersion: SCHEMA_VERSION, gameVersion: '1.0', entries, pools: {} };
}

test('카테고리별 항목 수를 센다', () => {
  expect(countByCategory(dataset({ gems: 7 }))).toMatchObject({ gems: 7, bases: 2 });
});

test('정상인 데이터에는 문제가 없다', () => {
  expect(validateDataset(dataset(), dataset())).toEqual([]);
});

test('항목이 이전의 절반 아래로 줄면 거부한다', () => {
  expect(validateDataset(dataset({ gems: 49 }), dataset({ gems: 100 }))).toHaveLength(1);
  expect(validateDataset(dataset({ gems: 50 }), dataset({ gems: 100 }))).toEqual([]);
});

test('비어 있는 카테고리와 다른 형식을 거부한다', () => {
  expect(validateDataset(dataset({ areas: 0 }))).toHaveLength(1);
  expect(validateDataset({ ...dataset(), schemaVersion: 0 })).toHaveLength(1);
});

test.each([null, 'x', {}, { schemaVersion: SCHEMA_VERSION, entries: 3 }, { ...dataset(), pools: null }])('데이터가 아닌 값 %j을 오류 없이 거부한다', (v) => {
  expect(validateDataset(v as unknown as Dataset).length).toBeGreaterThan(0);
});
