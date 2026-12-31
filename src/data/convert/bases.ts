import type { RawFiles } from '../sources';
import { richToText } from '../text';
import type { Entry, Section } from '../types';
import { className, iconPath, isUsableItem, richLines } from './common';

const ATTRIBUTES = [
  ['strength', '힘'],
  ['dexterity', '민첩'],
  ['intelligence', '지능'],
] as const;

const DEFENCES = [
  ['armour', '방어도'],
  ['evasion', '회피'],
  ['energy_shield', '에너지 보호막'],
  ['ward', '룬 수호'],
] as const;

const round = (n: number) => String(Math.round(n * 100) / 100);
const span = (min: number, max: number) => (min === max ? round(min) : `${round(min)}~${round(max)}`);

function itemFacts(p: Record<string, any>): Entry['facts'] {
  const facts: Entry['facts'] = [];
  const add = (label: string, value: string | false | undefined) => value && facts.push({ label, value });

  for (const [key, label] of DEFENCES) add(label, p[key]?.max > 0 && span(p[key].min, p[key].max));
  add('막기 확률', p.block > 0 && `${p.block}%`);
  add('이동 속도', !!p.movement_speed && `${round(p.movement_speed / 100)}%`);
  add('물리 피해', p.physical_damage_max > 0 && span(p.physical_damage_min, p.physical_damage_max));
  add('치명타 확률', p.critical_strike_chance > 0 && `${round(p.critical_strike_chance / 100)}%`);
  add('초당 공격 횟수', p.attack_time > 0 && round(1000 / p.attack_time));
  add('생명력 회복', p.life_per_use > 0 && round(p.life_per_use));
  add('마나 회복', p.mana_per_use > 0 && round(p.mana_per_use));
  add('지속시간', p.duration > 0 && `${round(p.duration / 10)}초`);
  add('충전', p.charges_max > 0 && `${p.charges_max} 중 ${p.charges_per_use} 사용`);
  add('최대 중첩', p.stack_size > 1 && round(p.stack_size));
  return facts;
}

export function convertBases(raw: RawFiles, poolByBase: Record<string, string>): Entry[] {
  return Object.entries<any>(raw.base_items)
    .filter(([id, b]) => isUsableItem(raw, id) && !(id in raw.augments) && !b.item_class.includes('Skill Gem'))
    .map(([id, b]): Entry => {
      const kind = className(raw, b.item_class)!;
      const p = b.properties ?? {};
      const req = b.requirements ?? {};
      const attrs = ATTRIBUTES.filter(([key]) => req[key] > 0);
      const main = itemFacts(p);
      const implicits = (b.implicits as string[]).flatMap((m) => richLines(raw.mods[m]?.text));
      const description = [...richLines(p.description), ...richLines(p.directions)];

      const sections: Section[] = [];
      if (implicits.length) sections.push({ type: 'text', title: '고정 옵션', lines: implicits });
      if (b.skills_granted?.length) {
        const links = (b.skills_granted as string[]).map((g) => ({ id: `gems:${g}`, label: raw.base_items[g]?.name ?? '' }));
        sections.push({ type: 'links', title: '부여하는 스킬', links });
      }
      if (description.length) sections.push({ type: 'text', title: '설명', lines: description });
      if (poolByBase[id]) sections.push({ type: 'modPool', poolId: poolByBase[id] });

      return {
        id: `bases:${id}`,
        cat: 'bases',
        name: b.name.trim(),
        sub: [kind, ...main.slice(0, 2).map((f) => `${f.label} ${f.value}`)].join(' · '),
        icon: iconPath(b.visual_identity?.dds_file),
        search: [...implicits, ...description].map(richToText).join('\n'),
        facets: { class: [kind], ...(attrs.length && { attr: attrs.map(([, label]) => label) }) },
        ranges: req.level > 0 ? { level: [req.level] } : {},
        facts: [
          ...main,
          ...(req.level > 0 ? [{ label: '요구 레벨', value: String(req.level) }] : []),
          ...attrs.map(([key, label]) => ({ label: `요구 ${label}`, value: String(req[key]) })),
        ],
        sections,
      };
    });
}
