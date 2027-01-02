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
    raw.lang,
  );
  const ascendancyName = (id: string): string | undefined => {
    const name = raw.ascendancies[id]?.name;
    return isUsableName(name, raw.lang) ? plain(name) : undefined;
  };

  const nodes = raw['passive_skill_trees/Default'].passives;
  /** 직업의 시작 지점처럼 이름만 있고 보여 줄 정보가 없는 자리 */
  const options = new Set(Object.values<any>(nodes).flatMap((p) => (p.variants ?? []).map(String)));
  const isEmpty = (id: string, p: any) =>
    !options.has(id) && !Object.keys(p.stats ?? {}).length && !p.variants?.length && !p.granted_skill && !p.is_jewel_socket && !(p.skill_points > 0) && !(p.weapon_set_points > 0);

  const passives = Object.entries<any>(nodes)
    .filter(([id, p]) => isUsableName(p.name, raw.lang) && !p.is_icon_only && !p.is_ascendancy_starting_node && !isEmpty(id, p) && (!p.ascendancy || ascendancyName(p.ascendancy)))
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
      if (p.variants?.length) {
        const links = (p.variants as number[]).map((v) => ({ id: `passives:${v}`, label: plain(nodes[v]?.name ?? '') }));
        sections.push({ type: 'links', title: '선택지', links });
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
          ...(p.skill_points > 0 ? [{ label: '패시브 포인트', value: `+${p.skill_points}` }] : []),
          ...(p.weapon_set_points > 0 ? [{ label: '무기 세트 패시브 포인트', value: `+${p.weapon_set_points}` }] : []),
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
