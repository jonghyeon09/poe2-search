import { richToText } from '../text';
import type { Entry } from '../types';

/** 문구는 용어 연결과 상관없이 보이는 글자로만 비교한다. */
const asSeen = (_key: string, v: any) => (Array.isArray(v) && typeof v[0]?.t === 'string' ? richToText(v) : v);

/** 화면에 보이는 내용이 모두 같은 항목을 하나로 합친다. */
export function mergeIdentical(entries: Entry[]): { entries: Entry[]; redirects: Record<string, string> } {
  const seen = new Map<string, string>();
  const redirects: Record<string, string> = {};
  const kept = entries.filter(({ id, icon: _icon, ...visible }) => {
    const key = JSON.stringify(visible, asSeen);
    const first = seen.get(key);
    if (first) redirects[id] = first;
    else seen.set(key, id);
    return !first;
  });
  return { entries: kept, redirects };
}
