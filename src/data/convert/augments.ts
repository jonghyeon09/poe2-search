import { isUsableName } from '../exclusions';
import type { RawFiles } from '../sources';
import { plain, richToText } from '../text';
import type { Entry, Section } from '../types';
import { iconPath, richLines, unique } from './common';

export function convertAugments(raw: RawFiles): Entry[] {
  return Object.entries<any>(raw.augments)
    .filter(([id]) => isUsableName(raw.base_items[id]?.name, raw.lang))
    .map(([id, a]): Entry => {
      const item = raw.base_items[id];
      const type = plain(a.type_name ?? '');
      const slots: string[] = [];
      const sections: Section[] = [];

      for (const c of Object.values<any>(a.categories)) {
        const targets = [c.target ?? []].flat().map((t: string) => plain(t));
        slots.push(...targets);
        const title = targets.join(', ') || '효과';
        const lines = (c.stat_text ?? []).flatMap(richLines);
        const bonded = (c.bonded_stat_text ?? []).flatMap(richLines);
        if (lines.length) sections.push({ type: 'text', title, lines });
        if (bonded.length) sections.push({ type: 'text', title: `${title} 결속 효과`, lines: bonded });
      }

      const effects = sections.flatMap((s) => (s.type === 'text' ? s.lines.map(richToText) : []));
      return {
        id: `augments:${id}`,
        cat: 'augments',
        name: plain(item.name),
        sub: [type, effects[0]].filter(Boolean).join(' · '),
        icon: iconPath(item.visual_identity?.dds_file),
        search: unique(effects).join('\n'),
        facets: { ...(type && { type: [type] }), slot: unique(slots) },
        ranges: a.required_level > 0 ? { level: [a.required_level] } : {},
        facts: [
          ...(type ? [{ label: '종류', value: type }] : []),
          ...(a.required_level > 0 ? [{ label: '요구 레벨', value: String(a.required_level) }] : []),
          ...(a.limit ? [{ label: '장착 제한', value: plain(a.limit) }] : []),
        ],
        sections,
      };
    });
}
