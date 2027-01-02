import type { CategoryId, Dataset, Entry } from '../data/types';
import { createEngine, type FilterState, tokens } from './engine';

const entry = (cat: CategoryId, name: string, o: Partial<Entry> = {}): Entry => ({
  id: `${cat}:${name}`, cat, name, sub: '', search: '', facets: {}, ranges: {}, facts: [], sections: [], ...o,
});
const base = (name: string, cls: string, attr: string[], level?: number) =>
  entry('bases', name, { facets: { class: [cls], attr }, ranges: level ? { level: [level] } : {} });

const d: Dataset = {
  schemaVersion: 1,
  gameVersion: '1',
  pools: { p0: { prefix: [], suffix: [] } },
  entries: [
    entry('gems', '설명에만 있는 항목', { search: '주변에 번개를 떨어뜨립니다.' }),
    entry('gems', '연쇄 번개'),
    entry('gems', '번개 화살', { search: 'Arc 효과' }),
    entry('gems', '번개'),
    entry('gems', '화살 비'),
    entry('gems', '구형 번개'),
    entry('gems', '번개 도관'),
    entry('keywords', '번개 피해'),
    entry('mods', '화염 저항 +(41-45)%', { alias: ['체오쉬'], facets: { gen: ['접미어'] }, ranges: { level: [82, 71, 1] } }),
    entry('mods', '생명력 +(1-2)', { facets: { gen: ['접두어'] }, ranges: { level: [60, 40] } }),
    base('판금 장갑', '장갑', ['힘'], 80),
    base('비단 장갑', '장갑', ['지능'], 70),
    base('판금 장화', '장화', ['힘', '민첩'], 65),
    base('판금 투구', '투구', ['힘'], 65),
    base('요구 레벨이 없는 장갑', '장갑', []),
    entry('areas', '숲', { facets: { act: ['10막'] } }),
    entry('areas', '늪', { facets: { act: ['2막'] } }),
  ],
};
const engine = createEngine(d);
const f = (multi: FilterState['multi'] = {}, level?: { min?: number; max?: number }): FilterState => ({ multi, range: level ? { level } : {} });
const names = (cat: CategoryId, q: string, filters = f()) => engine.category(cat, q, filters).rows.map((r) => r.name);

describe('검색어', () => {
  test('띄어쓰기와 영문 대소문자를 구분하지 않는다', () => {
    expect(names('gems', '연쇄번개')).toEqual(['연쇄 번개']);
    expect(names('gems', 'ARC')).toEqual(['번개 화살']);
  });

  test('여러 단어는 순서와 관계없이 모두 들어 있어야 한다', () => {
    expect(names('gems', '화살 번개')).toEqual(['번개 화살']);
  });

  test('이름 일치, 시작, 포함, 설명 포함 순서로 놓는다', () => {
    expect(names('gems', '번개')).toEqual(['번개', '번개 도관', '번개 화살', '구형 번개', '연쇄 번개', '설명에만 있는 항목']);
  });

  test('옵션의 단계 이름으로도 찾는다', () => {
    expect(names('mods', '체오쉬')).toEqual(['화염 저항 +(41-45)%']);
  });

  test('특수 문자를 글자 그대로 찾는다', () => {
    expect(names('mods', '+(41-45)%')).toEqual(['화염 저항 +(41-45)%']);
    expect(names('mods', '[(*\\')).toEqual([]);
  });

  test('분리된 자모로 저장된 글자도 같은 글자로 본다', () => {
    expect(names('gems', '연쇄'.normalize('NFD'))).toEqual(['연쇄 번개']);
  });

  test('조합 중인 마지막 자모는 무시한다', () => {
    expect(tokens('번ㄱ')).toEqual(['번']);
    expect(tokens('번개 ㅎ')).toEqual(['번개']);
    expect(tokens('ㄱ')).toEqual(['ㄱ']);
    expect(tokens('  ')).toEqual([]);
  });
});

describe('영문 검색', () => {
  const gem = (name: string, en: string, search = '') => entry('gems', name, { sub: '액티브', en: { names: [en], search } });
  const e = createEngine({
    ...d,
    entries: [
      gem('연쇄 번개', 'Arc', 'Lightning leaps between enemies'),
      gem('비전 폭풍', 'Arcane Surge'),
      gem('함성', 'War Cry', 'A search for power'),
      gem('번개 화살', 'Lightning Arrow', 'Fires a charged arrow. Chance to Shock'),
      entry('mods', '생명력 +(1-2)', { en: { names: ['+(1-2) to maximum Life', 'Hale'], search: '' } }),
      entry('gems', '이름뿐인 항목'),
    ],
  });
  const found = (cat: CategoryId, q: string) => e.category(cat, q, f()).rows.map((r) => r.name);

  test('영문 이름을 대소문자와 띄어쓰기에 관계없이 찾고, 이름이 같은 항목을 앞에 놓는다', () => {
    expect(found('gems', 'arc')[0]).toBe('연쇄 번개');
    expect(found('gems', 'warcry')).toEqual(['함성']);
    expect(found('gems', 'Arrow lightning')).toEqual(['번개 화살']);
    expect(found('mods', 'maximum life')).toEqual(['생명력 +(1-2)']);
    expect(found('mods', 'hale')).toEqual(['생명력 +(1-2)']);
  });

  test('영문 설명은 단어의 시작이 같을 때만 찾는다', () => {
    expect(found('gems', 'shock')).toEqual(['번개 화살']);
    expect(found('gems', 'enem')).toEqual(['연쇄 번개']);
    // 'search'와 'charged'에 들어 있는 글자는 결과에 섞이지 않는다.
    expect(found('gems', 'arc')).not.toContain('번개 화살');
    expect(found('gems', 'earch')).toEqual([]);
  });

  test('영문과 한국어를 섞어 찾는다', () => {
    expect(found('gems', '번개 arrow')).toEqual(['번개 화살']);
  });

  test('영문으로 찾을 때에는 둘째 줄에 영문 이름을 보여 준다', () => {
    expect(e.global('arrow')[0].rows[0].sub).toBe('Lightning Arrow · 액티브');
    expect(e.global('화살')[0].rows[0].sub).toBe('액티브');
  });
});

describe('전체 검색', () => {
  test('카테고리별로 묶고 다섯 개까지만 보여 준다', () => {
    const groups = engine.global('번개');
    expect(groups.map((g) => [g.cat, g.total, g.rows.length])).toEqual([['gems', 6, 5], ['keywords', 1, 1]]);
  });

  test('빈 검색어에는 결과가 없다', () => {
    expect(engine.global('   ')).toEqual([]);
  });
});

describe('조건', () => {
  test('조건 안에서는 하나만, 조건 사이에서는 모두 만족해야 한다', () => {
    expect(names('bases', '', f({ class: ['장갑', '장화'], attr: ['힘'] }))).toEqual(['판금 장갑', '판금 장화']);
    expect(names('bases', '', f({ class: [] }))).toHaveLength(5);
  });

  test('검색어와 조건을 함께 적용한다', () => {
    expect(names('bases', '판금', f({ class: ['장갑'] }))).toEqual(['판금 장갑']);
  });

  test('범위 안에 드는 단계가 하나라도 있으면 만족한다', () => {
    expect(names('mods', '', f({}, { min: 80, max: 82 }))).toEqual(['화염 저항 +(41-45)%']);
    expect(names('mods', '', f({}, { max: 50 }))).toEqual(['화염 저항 +(41-45)%', '생명력 +(1-2)']);
  });

  test('범위의 앞뒤가 바뀌어도 같은 결과를 준다', () => {
    expect(names('bases', '', f({}, { min: 80, max: 70 }))).toEqual(['판금 장갑', '비단 장갑']);
  });

  test('레벨 조건이 있으면 레벨이 없는 항목은 뺀다', () => {
    expect(names('bases', '', f({}, { min: 1 }))).not.toContain('요구 레벨이 없는 장갑');
    expect(names('bases', '', f({}, {}))).toContain('요구 레벨이 없는 장갑');
  });

  test('검색어가 없으면 레벨이 높은 항목부터 놓는다', () => {
    expect(names('bases', '')).toEqual(['판금 장갑', '비단 장갑', '판금 장화', '판금 투구', '요구 레벨이 없는 장갑']);
    expect(names('areas', '')).toEqual(['늪', '숲']);
  });

  test('선택지를 숫자까지 고려해 정렬한다', () => {
    expect(engine.options('areas')).toEqual({ act: ['2막', '10막'] });
    expect(engine.options('bases').class).toEqual(['장갑', '장화', '투구']);
  });
});

test('항목과 옵션 묶음, 카테고리별 개수를 돌려준다', () => {
  expect(engine.entry('gems:번개')?.name).toBe('번개');
  expect(engine.entry('gems:없음')).toBeUndefined();
  expect(engine.pool('p0')).toEqual({ prefix: [], suffix: [] });
  expect(engine.counts()).toMatchObject({ gems: 7, bases: 5, uniques: 0 });
});
