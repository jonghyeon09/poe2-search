import { isUsableName } from '../exclusions';
import type { RawFiles } from '../sources';
import { plain, richToText } from '../text';
import type { Entry } from '../types';
import { richLines } from './common';

export function convertKeywords(raw: RawFiles): Entry[] {
  return Object.entries<any>(raw.keywords).flatMap(([id, k]): Entry[] => {
    const lines = richLines(k.definition);
    if (!isUsableName(k.term, raw.lang) || lines.length === 0) return [];
    const texts = lines.map(richToText);
    return [
      {
        id: `keywords:${id}`,
        cat: 'keywords',
        name: plain(k.term).trim(),
        sub: texts[0],
        search: texts.join('\n'),
        facets: {},
        ranges: {},
        facts: [],
        sections: [{ type: 'text', title: '정의', lines }],
      },
    ];
  });
}
