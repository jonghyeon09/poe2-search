import { EXCLUDED_ITEM_CLASSES, isUsableName } from './exclusions';

test.each(['', null, undefined, 'WIP', '곧 공개', '[DNT] Ship', '[DNT-UNUSED] 활', 'All Black'])(
  '%s은 이름으로 쓰지 않는다',
  (name) => expect(isUsableName(name)).toBe(false),
);

test('한글 이름은 사용한다', () => {
  expect(isUsableName('거대한 미트')).toBe(true);
  expect(isUsableName('살아 있는 번개 II')).toBe(true);
});

test('이전 게임에서 남은 종류는 제외하고 장비는 남긴다', () => {
  expect(EXCLUDED_ITEM_CLASSES.has('HeistContract')).toBe(true);
  expect(EXCLUDED_ITEM_CLASSES.has('SentinelDrone')).toBe(true);
  expect(EXCLUDED_ITEM_CLASSES.has('Gloves')).toBe(false);
});
