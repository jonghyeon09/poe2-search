import { richToText } from '../text';
import type { Entry } from '../types';

/** 상세 정보에 보이는 내용을 위에서부터 한 줄씩 늘어놓는다. */
function details(e: Entry): string[] {
  return [
    ...e.sections.flatMap((s) => {
      if (s.type === 'text') return s.lines.map(richToText);
      if (s.type === 'links') return s.links.map((l) => `${s.title} ${l.label}`);
      if (s.type === 'levels') return s.levels.flatMap((l) => l.lines.map((r) => `레벨 ${l.level} ${richToText(r)}`));
      return [];
    }),
    ...e.facts.map((f) => `${f.label} ${f.value}`),
  ];
}

/** 이름과 둘째 줄이 같은 항목들의 둘째 줄에, 서로 다른 첫 내용을 붙인다. */
export function distinguish(entries: Entry[]): Entry[] {
  const groups = new Map<string, Entry[]>();
  for (const e of entries) {
    const key = JSON.stringify([e.cat, e.name, e.sub]);
    const group = groups.get(key);
    if (group) group.push(e);
    else groups.set(key, [e]);
  }
  const subs = new Map<Entry, string>();
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const lists = group.map(details);
    const count = new Map<string, number>();
    for (const line of lists.flatMap((l) => [...new Set(l)])) count.set(line, (count.get(line) ?? 0) + 1);
    group.forEach((e, i) => {
      const line = lists[i].find((l) => count.get(l) === 1) ?? lists[i].find((l) => count.get(l)! < group.length);
      if (line) subs.set(e, [e.sub, line].filter(Boolean).join(' · '));
    });
  }
  return entries.map((e) => (subs.has(e) ? { ...e, sub: subs.get(e)! } : e));
}
