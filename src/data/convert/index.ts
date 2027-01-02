import type { RawFiles } from '../sources';
import { type Dataset, type Entry, type ModPool, type Rich, SCHEMA_VERSION, type Section } from '../types';
import { convertAreas } from './areas';
import { convertAugments } from './augments';
import { convertBases } from './bases';
import { distinguish } from './distinguish';
import { convertGems } from './gems';
import { convertKeywords } from './keywords';
import { attachEnglish } from './english';
import { mergeIdentical } from './merge';
import { convertMods } from './mods';
import { convertPassives } from './passives';
import { convertUniques } from './uniques';

function convertEntries(raw: RawFiles) {
  const mods = convertMods(raw);
  const entries = [
    ...convertBases(raw, mods.poolByBase),
    ...mods.entries,
    ...convertGems(raw),
    ...convertAugments(raw),
    ...convertPassives(raw),
    ...convertAreas(raw),
    ...convertKeywords(raw),
    ...convertUniques(raw),
  ];
  return { entries, pools: mods.pools };
}

/** 한국어 원본을 변환한다. `raw.en`에 영문 원본이 있으면 영문 이름과 설명도 연결한다. */
export function convertAll(raw: RawFiles, gameVersion: string): Dataset {
  const korean = convertEntries(raw);
  let { entries, redirects } = mergeIdentical(korean.entries);
  let byId = new Map(entries.map((e) => [e.id, e]));
  const resolve = (id: string): string => (id in redirects ? resolve(redirects[id]) : id);

  /** 설명이 있는 용어만 누를 수 있게 남긴다. */
  const rich = (r: Rich): Rich =>
    r.map(({ t, k }) => {
      const id = k && resolve(`keywords:${k}`);
      return id && byId.has(id) ? { t, k: id.slice('keywords:'.length) } : { t };
    });

  const section = (s: Section): Section[] => {
    switch (s.type) {
      case 'text':
        return [{ ...s, lines: s.lines.map(rich) }];
      case 'levels':
        return [{ ...s, levels: s.levels.map((l) => ({ ...l, lines: l.lines.map(rich) })) }];
      case 'tiers':
        return [{ ...s, tiers: s.tiers.map((t) => ({ ...t, text: rich(t.text) })) }];
      case 'links': {
        const ids = new Set(s.links.map((l) => resolve(l.id)).filter((id) => byId.has(id)));
        return ids.size ? [{ ...s, links: [...ids].map((id) => ({ id, label: byId.get(id)!.name })) }] : [];
      }
      case 'modPool':
        return [s];
    }
  };

  // 연결 대상이 합쳐지면서 내용이 같아진 항목이 더 없을 때까지 합친다.
  for (;;) {
    const merged = mergeIdentical(entries.map((e): Entry => ({ ...e, sections: e.sections.flatMap(section) })));
    const done = merged.entries.length === entries.length;
    entries = merged.entries;
    byId = new Map(entries.map((e) => [e.id, e]));
    redirects = { ...redirects, ...merged.redirects };
    if (done) break;
  }

  const pools: Record<string, ModPool> = {};
  for (const [id, pool] of Object.entries(korean.pools)) {
    const refs = (list: ModPool['prefix']) => list.map((r) => ({ ...r, id: resolve(r.id), text: rich(r.text) }));
    pools[id] = { prefix: refs(pool.prefix), suffix: refs(pool.suffix) };
  }

  const english = raw.en ? convertEntries({ ...raw.en, lang: 'English' }).entries : [];
  return {
    schemaVersion: SCHEMA_VERSION,
    gameVersion,
    entries: attachEnglish(distinguish(entries), english, resolve),
    pools,
  };
}
