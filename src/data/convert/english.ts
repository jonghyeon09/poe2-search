import type { Entry } from '../types';
import { unique } from './common';

/** ID가 같은 영문 항목의 이름과 설명을 붙인다. 합쳐져 사라진 항목의 것도 남은 항목에 모은다. */
export function attachEnglish(entries: Entry[], english: Entry[], resolve: (id: string) => string): Entry[] {
  const byId = new Map<string, Entry[]>();
  for (const e of english) {
    const id = resolve(e.id);
    const same = byId.get(id);
    // 남은 항목과 ID가 같은 이름을 화면에 보여 주도록 앞에 둔다.
    if (!same) byId.set(id, [e]);
    else if (e.id === id) same.unshift(e);
    else same.push(e);
  }
  return entries.map((e) => {
    const same = byId.get(e.id);
    if (!same) return e;
    const names = unique([...same.map((s) => s.name), ...same.flatMap((s) => s.alias ?? [])]);
    // 변환할 때 붙인 한국어 표제가 들어 있는 줄은 이미 한국어 쪽에 있다.
    const lines = unique(same.flatMap((s) => s.search.split('\n'))).filter((l) => l && !/[가-힣]/.test(l) && !names.includes(l));
    return { ...e, en: { names, search: lines.join('\n') } };
  });
}
