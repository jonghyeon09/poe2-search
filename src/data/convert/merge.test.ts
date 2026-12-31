import type { Entry } from '../types';
import { mergeIdentical } from './merge';

test('연결 표시만 다르고 보이는 글이 같으면 합친다', () => {
  const entry = (id: string, line: object[]): Entry => ({
    id, cat: 'keywords', name: '멸망', sub: '', search: '', facets: {}, ranges: {}, facts: [],
    sections: [{ type: 'text', title: '정의', lines: [line as { t: string }[]] }],
  });
  const { entries, redirects } = mergeIdentical([
    entry('a', [{ t: '저주 지연' }]),
    entry('b', [{ t: '저주', k: 'Curse' }, { t: ' 지연' }]),
    entry('c', [{ t: '다른 글' }]),
  ]);
  expect(entries.map((e) => e.id)).toEqual(['a', 'c']);
  expect(redirects).toEqual({ b: 'a' });
});
