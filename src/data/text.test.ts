import { parseRich, plain } from './text';

test('용어 표시를 표시 이름과 용어 키로 나눈다', () => {
  expect(parseRich('[Resistances|화염] 저항 +(41-45)%')).toEqual([
    { t: '화염', k: 'Resistances' },
    { t: ' 저항 +(41-45)%' },
  ]);
});

test('표시 이름이 없는 용어는 키를 그대로 보여 준다', () => {
  expect(parseRich('[Spell] 피해')).toEqual([{ t: 'Spell', k: 'Spell' }, { t: ' 피해' }]);
  expect(plain('[Spell] 피해')).toBe('Spell 피해');
});

test('서식 표시를 지우고 글자만 남긴다', () => {
  expect(plain('<<ExpedRuneLightning>><rgb(219,217,206)>{번개 룬}')).toBe('번개 룬');
  expect(plain("<font:'fontin'>{<italic>{안쪽}}")).toBe('안쪽');
  expect(plain('<rgb(1,2,3)>{[Lightning|번개] 룬} 뒤')).toBe('번개 룬 뒤');
});

test('부등호가 서식이 아니면 남긴다', () => {
  expect(plain('생명력 < 50%')).toBe('생명력 < 50%');
});

test('줄바꿈을 한 가지로 맞춘다', () => {
  expect(plain('첫 줄\r\n둘째 줄')).toBe('첫 줄\n둘째 줄');
});

test('짝이 맞지 않는 기호는 화면에 남기지 않는다', () => {
  expect(plain('닫히지 않은 [괄호')).toBe('닫히지 않은 괄호');
  expect(plain('남은} 것]')).toBe('남은 것');
});
