// `npm run data`로 만든 실제 데이터를 확인한다.
import { readFileSync } from 'node:fs';
import type { Dataset, Entry, Rich, Section } from '../src/data/types';
import { validateDataset } from '../src/data/validate';

const d: Dataset = JSON.parse(readFileSync('public/data/dataset.json', 'utf8'));
const ids = new Set(d.entries.map((e) => e.id));

function richOf(s: Section): Rich[] {
  if (s.type === 'text') return s.lines;
  if (s.type === 'levels') return s.levels.flatMap((l) => l.lines);
  if (s.type === 'tiers') return s.tiers.map((t) => t.text);
  return [];
}
function visible(e: Entry): string {
  return [
    e.name,
    e.sub,
    ...(e.alias ?? []),
    ...Object.values(e.facets).flat(),
    ...e.facts.flatMap((f) => [f.label, f.value]),
    ...e.sections.flatMap((s) => ('title' in s ? [s.title] : [])),
    ...e.sections.flatMap((s) => (s.type === 'links' ? s.links.map((l) => l.label) : [])),
    ...e.sections.flatMap(richOf).map((r) => r.map((x) => x.t).join('')),
  ].join('\n');
}

test('화면에 나오는 글에 원본 표시와 개발용 이름이 없다', () => {
  const bad = d.entries.filter((e) => /[[\]|{}]|DNT|\bWIP\b|<rgb|undefined|NaN/.test(visible(e)));
  expect(bad.map((e) => `${e.id}: ${visible(e).match(/.{0,30}([[\]|{}]|DNT|\bWIP\b|<rgb|undefined|NaN).{0,30}/)?.[0]}`)).toEqual([]);
});

test('항목의 이름과 ID가 겹치거나 비지 않는다', () => {
  expect(ids.size).toBe(d.entries.length);
  expect(d.entries.filter((e) => !e.name.trim())).toEqual([]);
});

test('모든 연결의 대상이 있다', () => {
  const links = d.entries.flatMap((e) => e.sections.flatMap((s) => (s.type === 'links' ? s.links.map((l) => l.id) : [])));
  const terms = d.entries.flatMap((e) => e.sections.flatMap(richOf).flat()).flatMap((s) => (s.k ? [`keywords:${s.k}`] : []));
  const pools = d.entries.flatMap((e) => e.sections.flatMap((s) => (s.type === 'modPool' ? [s.poolId] : [])));
  const refs = Object.values(d.pools).flatMap((p) => [...p.prefix, ...p.suffix].map((r) => r.id));
  expect([...links, ...terms, ...refs].filter((id) => !ids.has(id))).toEqual([]);
  expect(pools.filter((id) => !(id in d.pools))).toEqual([]);
  expect(links.length).toBeGreaterThan(0);
  expect(terms.length).toBeGreaterThan(0);
});

test('검증을 통과하고 거대한 미트의 옵션 수가 맞는다', () => {
  expect(validateDataset(d)).toEqual([]);
  const mitt = d.entries.find((e) => e.name === '거대한 미트')!;
  const s = mitt.sections.find((x) => x.type === 'modPool')!;
  const pool = d.pools[(s as { poolId: string }).poolId];
  expect([pool.prefix.length, pool.suffix.length]).toEqual([10, 17]);
});

test('이름이 같은 항목은 둘째 줄로 구분된다', () => {
  const groups = new Map<string, string[]>();
  for (const e of d.entries) {
    const key = [e.cat, e.name, e.sub].join('|');
    groups.set(key, [...(groups.get(key) ?? []), e.id]);
  }
  expect([...groups].filter(([, same]) => same.length > 1)).toEqual([]);
});

test('거의 모든 항목을 영문 이름으로도 찾을 수 있다', () => {
  const named = d.entries.filter((e) => e.en?.names[0]);
  expect(named.length / d.entries.length).toBeGreaterThan(0.99);
  expect(d.entries.find((e) => e.name === '번개 화살')?.en?.names).toEqual(['Lightning Arrow']);
  const bad = named.filter((e) => /[[\]|{}가-힣]|DNT|undefined/.test([...e.en!.names, e.en!.search].join('\n')));
  expect(bad.map((e) => e.id)).toEqual([]);
});

test('핵심 정보가 비지 않는다', () => {
  const bow = d.entries.find((e) => e.cat === 'gems' && e.name === '번개 화살')!;
  expect(visible(bow)).toContain('공격 피해 기본의 153%');
  const empty = d.entries.filter((e) => e.cat === 'passives' && !e.sections.length && e.facts.every((f) => ['종류', '전직'].includes(f.label)));
  expect(empty.map((e) => e.name).filter((n) => !/주얼|홈/.test(n))).toEqual([]);
});
