import type { RawFiles } from '../sources';
import { parseRich, plain, richToText } from '../text';
import type { Entry, ModPool, ModRef, Rich, Tier } from '../types';
import { className, isUsableItem, unique } from './common';

const GENERATIONS = [
  ['prefix', '접두어'],
  ['suffix', '접미어'],
] as const;

interface Family {
  label: string;
  /** 아이템 종류 → 그 종류에 붙는 옵션 ID → 필요 레벨 */
  byClass: Map<string, Map<string, number>>;
}

const oneLine = (text: string): Rich => parseRich(text.trim().replace(/\s*\r?\n\s*/g, ' / '));

export function convertMods(raw: RawFiles): {
  entries: Entry[];
  pools: Record<string, ModPool>;
  poolByBase: Record<string, string>;
} {
  const families = new Map<string, Family>();
  const pools: Record<string, ModPool> = {};
  const poolIds = new Map<string, string>();
  const poolByBase: Record<string, string> = {};

  const toTiers = (levels: Iterable<[string, number]>): Tier[] =>
    [...levels]
      .filter(([id]) => raw.mods[id]?.text)
      .map(([id, level]) => ({
        name: plain(raw.mods[id].name ?? '').replace(/^-\s*/, ''),
        text: oneLine(raw.mods[id].text),
        level,
      }))
      .sort((a, b) => b.level - a.level);

  for (const groups of Object.values<any>(raw.mods_by_base)) {
    for (const group of Object.values<any>(groups)) {
      const bases: string[] = group.bases.filter((id: string) => isUsableItem(raw, id));
      if (bases.length === 0) continue;
      const classes = unique(bases.map((id) => className(raw, raw.base_items[id].item_class)!));
      const pool: ModPool = { prefix: [], suffix: [] };

      for (const [gen, label] of GENERATIONS) {
        for (const [name, mods] of Object.entries<Record<string, number>>(group.mods[gen] ?? {})) {
          const tiers = toTiers(Object.entries(mods));
          if (tiers.length === 0) continue;
          const id = `mods:${gen}:${name}`;
          pool[gen].push({ id, text: tiers[0].text, tiers: tiers.length, level: tiers[0].level } satisfies ModRef);

          const family = families.get(id) ?? { label, byClass: new Map() };
          families.set(id, family);
          for (const c of classes) {
            const known = family.byClass.get(c) ?? new Map<string, number>();
            for (const [modId, level] of Object.entries(mods)) known.set(modId, level);
            family.byClass.set(c, known);
          }
        }
      }

      if (pool.prefix.length + pool.suffix.length === 0) continue;
      const key = JSON.stringify(pool);
      const poolId = poolIds.get(key) ?? `p${poolIds.size}`;
      poolIds.set(key, poolId);
      pools[poolId] = pool;
      for (const base of bases) poolByBase[base] = poolId;
    }
  }

  const entries = [...families].map(([id, family]) => toEntry(id, family, toTiers, raw));
  return { entries, pools, poolByBase };
}

function toEntry(
  id: string,
  family: Family,
  toTiers: (levels: Iterable<[string, number]>) => Tier[],
  raw: RawFiles,
): Entry {
  const allMods = new Map([...family.byClass.values()].flatMap((m) => [...m]));
  const all = toTiers(allMods);

  // 단계 구성이 같은 아이템 종류끼리 묶는다.
  const variants = new Map<string, { classes: string[]; tiers: Tier[] }>();
  for (const [name, mods] of family.byClass) {
    const tiers = toTiers(mods);
    const key = JSON.stringify(tiers);
    const same = variants.get(key);
    if (same) same.classes.push(name);
    else variants.set(key, { classes: [name], tiers });
  }

  const classes = [...family.byClass.keys()];
  const tags = unique(
    [...allMods.keys()]
      .flatMap((m) => raw.mods[m]?.implicit_tags ?? [])
      .map((t: string) => plain(raw.tag_details[t]?.name ?? ''))
      .filter(Boolean),
  );

  return {
    id,
    cat: 'mods',
    name: richToText(all[0].text),
    sub: `${family.label} · ${classes.length > 1 ? `${classes[0]} 외 ${classes.length - 1}종` : classes[0]}`,
    alias: unique(all.map((t) => t.name).filter(Boolean)),
    search: unique(all.map((t) => richToText(t.text))).join('\n'),
    facets: { gen: [family.label], class: classes, tag: tags },
    ranges: { level: unique(all.map((t) => t.level)) },
    facts: [
      { label: '분류', value: family.label },
      ...(tags.length ? [{ label: '속성', value: tags.join(', ') }] : []),
    ],
    sections: [...variants.values()].map((v) => ({ type: 'tiers', title: v.classes.join(', '), tiers: v.tiers })),
  };
}
