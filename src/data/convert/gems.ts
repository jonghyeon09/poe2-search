import { isUsableName } from '../exclusions';
import type { RawFiles } from '../sources';
import { plain, richToText } from '../text';
import type { Entry, LevelLines, Rich, Section } from '../types';
import { iconPath, richLines, unique } from './common';

const TYPES: Record<string, string> = { active: '액티브', support: '보조', spirit: '정신력' };
const COLORS: Record<string, string> = { r: '빨강', g: '초록', b: '파랑', w: '흰색' };
const COSTS: Record<string, string> = {
  Mana: '마나 소모',
  ManaPerMinute: '초당 마나 소모',
  Life: '생명력 소모',
  LifePerMinute: '초당 생명력 소모',
  ES: '에너지 보호막 소모',
  Ward: '룬 수호 소모',
  WardPerMinute: '초당 룬 수호 소모',
};

const round = (n: number) => String(Math.round(n * 100) / 100);
const line = (t: string): Rich => [{ t }];

/** 소모값, 점유, 재사용 대기시간, 공격 속도 */
function costLines(level: any): Rich[] {
  const lines: Rich[] = [];
  for (const [key, value] of Object.entries<number>(level?.costs ?? {})) {
    const perSecond = key.endsWith('PerMinute');
    if (COSTS[key] && value > 0) lines.push(line(`${COSTS[key]} ${round(perSecond ? value / 60 : value)}`));
  }
  if (level?.reservations?.spirit > 0) lines.push(line(`정신력 점유 ${level.reservations.spirit}`));
  if (level?.cooldown > 0) lines.push(line(`재사용 대기시간 ${round(level.cooldown / 1000)}초`));
  if (level?.attack_speed_multiplier) lines.push(line(`공격 속도 기본의 ${100 + level.attack_speed_multiplier}%`));
  return lines;
}

/** 피해 배율과 치명타 확률, 효과 문구 */
function statLines(part: any): Rich[] {
  const lines: Rich[] = [];
  if (part?.damage_multiplier > 0) lines.push(line(`공격 피해 기본의 ${round(part.damage_multiplier)}%`));
  if (part?.crit_chance > 0) lines.push(line(`치명타 확률 ${round(part.crit_chance / 100)}%`));
  return [...lines, ...Object.values<string>(part?.stat_text ?? {}).flatMap(richLines)];
}

/** 모든 레벨에 같은 문구가 있으면 레벨을 나누지 않는다. */
function levelSection(title: string, perLevel: Record<string, any>, toLines: (v: any) => Rich[]): Section[] {
  const levels: LevelLines[] = Object.entries(perLevel ?? {})
    .map(([level, v]) => ({ level: Number(level), lines: toLines(v) }))
    .filter((l) => l.lines.length > 0)
    .sort((a, b) => a.level - b.level);
  return levels.length ? [{ type: 'levels', title, levels }] : [];
}

function skillSections(skill: any): Section[] {
  const out: Section[] = [];
  const sets: any[] = (skill.stat_sets ?? []).filter((s: any) => s.label?.[2] !== false);
  // 이름 없는 첫 묶음의 레벨별 수치는 소모값과 함께 보여 준다.
  const main = sets.find((s) => !s.label);
  const levels = unique([...Object.keys(skill.per_level ?? {}), ...Object.keys(main?.per_level ?? {})]);
  const fixedCosts = costLines(skill.static);
  const fixed = [...fixedCosts, ...statLines(main?.static)];
  if (fixed.length) out.push({ type: 'text', title: '효과', lines: fixed });
  out.push(
    ...levelSection('레벨별 수치', Object.fromEntries(levels.map((l) => [l, l])), (l) => [
      ...costLines(skill.per_level?.[l]),
      ...statLines(main?.per_level?.[l]),
    ]),
  );
  for (const set of sets) {
    if (set === main) continue;
    const title = set.label ? plain(set.label[1]) : '추가 효과';
    const lines = statLines(set.static);
    if (lines.length) out.push({ type: 'text', title, lines });
    out.push(...levelSection(`${title} 레벨별 수치`, set.per_level, statLines));
  }
  return out;
}

export function convertGems(raw: RawFiles): Entry[] {
  return Object.entries<any>(raw.skill_gems)
    .filter(([, g]) => isUsableName(g.base_item?.display_name, raw.lang))
    .map(([id, g]): Entry => {
      const type = TYPES[g.gem_type] ?? '액티브';
      const color = COLORS[g.color];
      const tags = unique((g.tags as string[]).map((t) => plain(raw.gem_tags[t] ?? '')).filter(Boolean));
      const skills: any[] = (g.grants_skills as string[]).map((s) => raw.skills[s]).filter(Boolean);
      const description = richLines(
        g.support_text || skills.map((s) => s.active_skill?.description).find(Boolean),
      );
      const multiplier = skills.map((s) => s.static?.cost_multiplier).find((m) => m > 0 && m !== 100);
      const castTime = g.gem_type !== 'support' && skills[0]?.cast_time;

      const sections: Section[] = [];
      if (description.length) sections.push({ type: 'text', title: '설명', lines: description });
      for (const skill of skills) sections.push(...skillSections(skill));
      const supports: string[] = g.recommended_supports ?? [];
      if (supports.length) {
        const links = supports.map((s) => ({ id: `gems:${s}`, label: raw.skill_gems[s]?.base_item?.display_name ?? '' }));
        sections.push({ type: 'links', title: '추천 보조 젬', links });
      }

      return {
        id: `gems:${id}`,
        cat: 'gems',
        name: plain(g.base_item.display_name),
        sub: [type, description[0] && richToText(description[0])].filter(Boolean).join(' · '),
        icon: iconPath(g.icon_dds_file),
        search: unique(
          sections.flatMap((s) => (s.type === 'text' ? s.lines : s.type === 'levels' ? s.levels[0].lines : [])).map(richToText),
        ).join('\n'),
        facets: { type: [type], ...(color && { color: [color] }), tag: tags },
        ranges: {},
        facts: [
          { label: '종류', value: type },
          ...(color ? [{ label: '색상', value: color }] : []),
          ...(castTime > 0 && !skills[0].active_skill?.types?.includes('Attack')
            ? [{ label: '시전 시간', value: `${round(castTime / 1000)}초` }]
            : []),
          ...(multiplier ? [{ label: '소모 배율', value: `${multiplier}%` }] : []),
          ...(tags.length ? [{ label: '태그', value: tags.join(', ') }] : []),
        ],
        sections,
      };
    });
}
