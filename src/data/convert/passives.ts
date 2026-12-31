import { isUsableName } from '../exclusions';
import type { RawFiles } from '../sources';
import { createStatRenderer } from '../statText';
import { plain, richToText } from '../text';
import type { Entry, Section } from '../types';
import { iconPath, richLines } from './common';

export function convertPassives(raw: RawFiles): Entry[] {
  const render = createStatRenderer(
    [raw['stat_translations/passive_skill_stat_descriptions'], raw['stat_translations/stat_descriptions']],
    raw.stat_value_handlers,
  );
  const ascendancyName = (id: string): string | undefined => {
    const name = raw.ascendancies[id]?.name;
    return isUsableName(name) ? plain(name) : undefined;
  };

  const passives = Object.entries<any>(raw['passive_skill_trees/Default'].passives)
    .filter(([, p]) => isUsableName(p.name) && !p.is_icon_only && (!p.ascendancy || ascendancyName(p.ascendancy)))
    .map(([id, p]): Entry => {
      const kind = p.is_keystone ? '핵심' : p.is_notable ? '주요' : '일반';
      const ascendancy = p.ascendancy && ascendancyName(p.ascendancy);
      const { lines } = render(p.stats);
      const flavour = richLines(p.flavour_text);
      const granted = p.granted_skill && raw.base_items[p.granted_skill]?.name;

      const sections: Section[] = [];
      if (lines.length) sections.push({ type: 'text', title: '효과', lines });
      if (granted) {
        sections.push({ type: 'links', title: '부여하는 스킬', links: [{ id: `gems:${p.granted_skill}`, label: granted }] });
      }
      if (flavour.length) sections.push({ type: 'text', title: '이야기', lines: flavour });

      return {
        id: `passives:${id}`,
        cat: 'passives',
        name: plain(p.name),
        sub: [kind, ascendancy, lines[0] && richToText(lines[0])].filter(Boolean).join(' · '),
        icon: iconPath(p.icon),
        search: lines.map(richToText).join('\n'),
        facets: { kind: [kind], ...(ascendancy && { ascendancy: [ascendancy] }) },
        ranges: {},
        facts: [
          { label: '종류', value: kind },
          ...(ascendancy ? [{ label: '전직', value: ascendancy }] : []),
        ],
        sections,
      };
    });

  const ascendancies = Object.entries<any>(raw.ascendancies)
    .filter(([id]) => ascendancyName(id))
    .map(([id, a]): Entry => {
      const name = ascendancyName(id)!;
      const lines = richLines(a.flavour_text);
      const character: string | undefined = a.character?.[1];
      return {
        id: `passives:asc:${id}`,
        cat: 'passives',
        name,
        sub: ['전직', character].filter(Boolean).join(' · '),
        search: [character, ...lines.map(richToText)].filter(Boolean).join('\n'),
        facets: { kind: ['전직'], ascendancy: [name] },
        ranges: {},
        facts: [{ label: '종류', value: '전직' }, ...(character ? [{ label: '직업', value: character }] : [])],
        sections: lines.length ? [{ type: 'text', title: '소개', lines }] : [],
      };
    });

  return [...passives, ...ascendancies];
}
