import { createStatRenderer } from './statText';
import { richToText } from './text';

// 앞의 두 정의는 실제 원본에서 그대로 옮겼다.
const translations = [
  { ids: ['maximum_life_+%'], Korean: [
    { condition: [{ min: 1 }], format: ['#'], index_handlers: [[]], string: '최대 생명력 {0}% 증가' },
    { condition: [{ max: -1 }], format: ['#'], index_handlers: [['negate']], string: '최대 생명력 {0}% 감소' },
  ] },
  { ids: ['base_tribute'], Korean: [{ condition: [{}], format: ['+#'], index_handlers: [[]], string: '공물 점수 {0}' }] },
  { ids: ['min_dmg', 'max_dmg'], Korean: [{ condition: [{}, {}], format: ['#', '#'], index_handlers: [[], []], string: '[Fire|화염] 피해 {0}~{1} 추가' }] },
  { ids: ['regen'], Korean: [{ condition: [{}], format: ['#'], index_handlers: [['per_minute']], string: '초당 {0} 재생' }] },
  { ids: ['fixed'], Korean: [{ condition: [{}], format: ['#'], index_handlers: [['sec_2dp']], string: '{0}초' }] },
  { ids: ['plus100'], Korean: [{ condition: [{}], format: ['#'], index_handlers: [['add']], string: '{0}%' }] },
  { ids: ['which'], Korean: [{ condition: [{}], format: ['#'], index_handlers: [['lookup']], string: '{0} 부여' }] },
  { ids: ['odd'], Korean: [{ condition: [{}], format: ['#'], index_handlers: [['markup']], string: '{0} 이상' }] },
  { ids: ['on', 'extra'], Korean: [
    { condition: [{}, { min: 0, max: 0, negated: true }], format: ['ignore', '#'], index_handlers: [[], []], string: '추가 {1}\n둘째 줄' },
    { condition: [{}, {}], format: ['ignore', 'ignore'], index_handlers: [[], []], string: '기본' },
  ] },
];
const handlers = {
  negate: { type: 'int', multiplier: -1 },
  per_minute: { type: 'int', divisor: 60, precision: 1 },
  sec_2dp: { type: 'int', divisor: 1000, precision: 2, fixed: true },
  add: { type: 'int', addend: 100 },
  lookup: { type: 'relational', values: { '7': '밤의 장막' } },
  markup: { type: 'string' },
};
test('영문 정의로도 문장을 만든다', () => {
  const english = [{ ids: ['life'], English: [{ condition: [{}], format: ['+#'], index_handlers: [[]], string: '{0} to maximum [Life]' }] }];
  const { lines } = createStatRenderer([english], {}, 'English')({ life: 5 });
  expect(lines.map(richToText)).toEqual(['+5 to maximum Life']);
});

const render = createStatRenderer([translations, [{ ids: ['base_tribute'], Korean: [{ condition: [{}], format: ['#'], index_handlers: [[]], string: '뒤쪽 파일' }] }]], handlers);
const lines = (stats: Record<string, number>) => render(stats).lines.map(richToText);

test('값의 범위에 맞는 문장을 고른다', () => {
  expect(lines({ 'maximum_life_+%': 5 })).toEqual(['최대 생명력 5% 증가']);
  expect(lines({ 'maximum_life_+%': -5 })).toEqual(['최대 생명력 5% 감소']);
});

test('앞쪽 번역 파일을 먼저 쓰고 부호를 붙인다', () => {
  expect(lines({ base_tribute: 3 })).toEqual(['공물 점수 +3']);
  expect(lines({ base_tribute: -3 })).toEqual(['공물 점수 -3']);
});

test('여러 코드가 이루는 문장은 한 번만 나오고 빠진 코드는 0으로 본다', () => {
  expect(lines({ min_dmg: 1, max_dmg: 5 })).toEqual(['화염 피해 1~5 추가']);
  expect(lines({ max_dmg: 5 })).toEqual(['화염 피해 0~5 추가']);
});

test('숫자를 표시 단위로 바꾼다', () => {
  expect(lines({ regen: 100 })).toEqual(['초당 1.7 재생']);
  expect(lines({ regen: 120 })).toEqual(['초당 2 재생']);
  expect(lines({ fixed: 1500 })).toEqual(['1.50초']);
  expect(lines({ plus100: 20 })).toEqual(['120%']);
});

test('이름 목록이 있으면 숫자를 이름으로 바꾼다', () => {
  expect(lines({ which: 7 })).toEqual(['밤의 장막 부여']);
  expect(render({ which: 8 })).toEqual({ lines: [], missing: ['which'] });
});

test('제외 조건을 지키고 줄바꿈은 줄로 나눈다', () => {
  expect(lines({ on: 1, extra: 4 })).toEqual(['추가 4', '둘째 줄']);
  expect(lines({ on: 1 })).toEqual(['기본']);
});

test('바꿀 수 없는 코드는 문장 대신 따로 알린다', () => {
  expect(render({ no_such_stat: 1, base_tribute: 1 })).toMatchObject({ missing: ['no_such_stat'] });
  expect(render({ odd: 1 })).toEqual({ lines: [], missing: ['odd'] });
});
