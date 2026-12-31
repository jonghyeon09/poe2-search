import { CATEGORIES } from './categories';
import { type CategoryId, type Dataset, SCHEMA_VERSION } from './types';

export function countByCategory(d: Dataset): Record<CategoryId, number> {
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.id, 0])) as Record<CategoryId, number>;
  for (const e of d.entries) counts[e.cat]++;
  return counts;
}

/** 데이터를 써도 되는지 확인하고 문제를 설명하는 글을 돌려준다. */
export function validateDataset(next: Dataset, prev?: Dataset): string[] {
  if (next?.schemaVersion !== SCHEMA_VERSION) return ['데이터 형식의 버전이 다릅니다'];
  if (!Array.isArray(next.entries) || !next.pools || typeof next.pools !== 'object' || typeof next.gameVersion !== 'string') {
    return ['데이터의 구조가 올바르지 않습니다'];
  }
  const counts = countByCategory(next);
  const before = prev && countByCategory(prev);
  return CATEGORIES.flatMap(({ id, label }) => {
    if (counts[id] === 0) return [`${label} 항목이 없습니다`];
    if (before && counts[id] < before[id] / 2) return [`${label} 항목이 ${before[id]}개에서 ${counts[id]}개로 줄었습니다`];
    return [];
  });
}
