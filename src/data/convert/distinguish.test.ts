import type { Entry } from '../types';
import { distinguish } from './distinguish';

const base = (id: string, o: Partial<Entry> = {}): Entry => ({
  id, cat: 'bases', name: '성소 셉터', sub: '셉터', search: '', facets: {}, ranges: {}, facts: [{ label: '정신력', value: '100' }], sections: [], ...o,
});
const links = (label: string) => ({ type: 'links' as const, title: '부여하는 스킬', links: [{ id: 'x', label }] });

test('이름과 둘째 줄이 같으면 처음으로 다른 내용을 붙인다', () => {
  const list = distinguish([
    base('a', { sections: [links('규율')] }),
    base('b', { sections: [links('저주')] }),
    base('c', { name: '다른 셉터', sections: [links('규율')] }),
  ]);
  expect(list.map((e) => e.sub)).toEqual(['셉터 · 부여하는 스킬 규율', '셉터 · 부여하는 스킬 저주', '셉터']);
});

test('수치만 다른 줄과 한쪽에만 있는 줄도 쓴다', () => {
  const text = (...t: string[]) => [{ type: 'text' as const, title: '고정 옵션', lines: t.map((x) => [{ t: x }]) }];
  const list = distinguish([base('a', { sections: text('공통', '생명력 +1') }), base('b', { sections: text('공통', '생명력 +2') }), base('c', { sections: text('공통') })]);
  expect(list.map((e) => e.sub)).toEqual(['셉터 · 생명력 +1', '셉터 · 생명력 +2', '셉터']);
});
