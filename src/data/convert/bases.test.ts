import gloves from '../../../tests/fixtures/gloves.json';
import { richToText } from '../text';
import type { Entry } from '../types';
import { convertBases } from './bases';
import { mergeIdentical } from './merge';

const mittId = Object.keys(gloves.base_items)[0];

test('거대한 미트의 수치와 요구 사항을 옮긴다', () => {
  const [mitt] = convertBases(gloves, { [mittId]: 'p0' });
  expect(mitt).toMatchObject({
    id: `bases:${mittId}`,
    name: '거대한 미트',
    facets: { class: ['장갑'], attr: ['힘'] },
    ranges: { level: [80] },
    icon: 'Art/2DItems/Armours/Gloves/Basetypes/GlovesStr06.webp',
  });
  expect(mitt.facts).toContainEqual({ label: '방어도', value: '187' });
  expect(mitt.facts).toContainEqual({ label: '요구 레벨', value: '80' });
  expect(mitt.facts).toContainEqual({ label: '요구 힘', value: '101' });
  expect(mitt.facts.some((f) => f.value === '0')).toBe(false);
  expect(mitt.sections).toContainEqual({ type: 'modPool', poolId: 'p0' });
});

const raw = (items: Record<string, any>, more = {}) => ({
  base_items: items,
  item_classes: {
    Bow: { name: '활' },
    StackableCurrency: { name: '화폐' },
    LifeFlask: { name: '생명력 플라스크' },
    HeistContract: { name: '계약' },
    'Active Skill Gem': { name: '스킬 젬' },
    Any: {},
  },
  mods: { I: { text: '[Critical|치명타] 확률 +5%' } },
  augments: {},
  ...more,
});
const item = (o: object) => ({ name: '시험 활', item_class: 'Bow', implicits: [], properties: {}, ...o });

test('무기 수치를 읽기 쉬운 단위로 바꾼다', () => {
  const [bow] = convertBases(
    raw({ b: item({ implicits: ['I'], properties: { attack_time: 833, critical_strike_chance: 500, physical_damage_min: 6, physical_damage_max: 9 } }) }),
    {},
  );
  expect(bow.facts).toEqual([
    { label: '물리 피해', value: '6~9' },
    { label: '치명타 확률', value: '5%' },
    { label: '초당 공격 횟수', value: '1.2' },
  ]);
  expect(bow.ranges).toEqual({});
  expect(bow.sections[0]).toMatchObject({ type: 'text', title: '고정 옵션' });
  expect(bow.search).toContain('치명타 확률 +5%');
});

test('플라스크의 회복량과 충전을 보여 준다', () => {
  const [f] = convertBases(
    raw({ f: item({ name: '플라스크', item_class: 'LifeFlask', properties: { life_per_use: 50, duration: 30, charges_max: 60, charges_per_use: 10 } }) }),
    {},
  );
  expect(f.facts).toEqual([
    { label: '생명력 회복', value: '50' },
    { label: '지속시간', value: '3초' },
    { label: '충전', value: '60 중 10 사용' },
  ]);
});

test('설명을 줄 단위로 나눈다', () => {
  const [c] = convertBases(raw({ c: item({ item_class: 'StackableCurrency', properties: { description: '첫 줄\n둘째 줄', directions: '사용법', stack_size: 20 } }) }), {});
  const text = c.sections.find((s) => s.type === 'text')!;
  expect(text.type === 'text' && text.lines.map(richToText)).toEqual(['첫 줄', '둘째 줄', '사용법']);
});

test('다른 카테고리나 제외 대상인 항목은 넣지 않는다', () => {
  const items = {
    aug: item({}),
    gem: item({ item_class: 'Active Skill Gem' }),
    heist: item({ item_class: 'HeistContract' }),
    wip: item({ name: 'WIP' }),
    noClass: item({ item_class: 'Any' }),
    ok: item({}),
  };
  expect(convertBases(raw(items, { augments: { aug: {} } }), {}).map((e) => e.id)).toEqual(['bases:ok']);
});

describe('같은 항목 합치기', () => {
  const a: Entry = { id: 'bases:a', cat: 'bases', name: '활', sub: '', search: '', facets: {}, ranges: {}, facts: [], sections: [] };

  test('보이는 내용이 같으면 하나로 합치고 옮길 곳을 알려 준다', () => {
    expect(mergeIdentical([a, { ...a, id: 'bases:copy', icon: 'Art/x.webp' }])).toEqual({ entries: [a], redirects: { 'bases:copy': 'bases:a' } });
  });

  test('보이는 내용이 다르면 따로 둔다', () => {
    expect(mergeIdentical([a, { ...a, id: 'bases:b', sub: '방어도 1' }]).entries).toHaveLength(2);
  });
});
