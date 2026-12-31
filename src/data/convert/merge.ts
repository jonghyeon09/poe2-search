import type { Entry } from '../types';

/** 화면에 보이는 내용이 모두 같은 항목을 하나로 합친다. */
export function mergeIdentical(entries: Entry[]): { entries: Entry[]; redirects: Record<string, string> } {
  const seen = new Map<string, string>();
  const redirects: Record<string, string> = {};
  const kept = entries.filter(({ id, icon: _icon, ...visible }) => {
    const key = JSON.stringify(visible);
    const first = seen.get(key);
    if (first) redirects[id] = first;
    else seen.set(key, id);
    return !first;
  });
  return { entries: kept, redirects };
}
