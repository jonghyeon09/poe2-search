import { CATEGORIES } from '../data/categories';
import type { CategoryId, Dataset, Entry, ModPool } from '../data/types';
import { countByCategory } from '../data/validate';

export interface Row {
  id: string;
  cat: CategoryId;
  name: string;
  sub: string;
  icon?: string;
}

export interface FilterState {
  multi: Record<string, string[]>;
  range: Record<string, { min?: number; max?: number }>;
}

export interface Group {
  cat: CategoryId;
  total: number;
  rows: Row[];
}

export interface SearchEngine {
  /** 카테고리마다 앞의 다섯 개만 돌려준다. */
  global(query: string): Group[];
  category(cat: CategoryId, query: string, filters: FilterState): { total: number; rows: Row[] };
  options(cat: CategoryId): Record<string, string[]>;
  counts(): Record<CategoryId, number>;
  entry(id: string): Entry | undefined;
  pool(id: string): ModPool | undefined;
}

const GROUP_SIZE = 5;
const collator = new Intl.Collator('ko', { numeric: true });

const normalize = (text: string) => text.normalize('NFC').toLowerCase().replace(/\s+/g, '');

/** 검색어를 단어로 나눈다. 아직 조합 중인 마지막 자모는 무시한다. */
export function tokens(query: string): string[] {
  const words = query.normalize('NFC').toLowerCase().split(/\s+/).filter(Boolean);
  const settled = [...words];
  const last = settled.pop()?.replace(/[ㄱ-ㅎㅏ-ㅣ]+$/, '');
  if (last) settled.push(last);
  return settled.length ? settled : words;
}

/** 영문은 단어의 시작을 찾을 수 있게 단어 사이를 빈칸 하나로 남긴다. */
const englishWords = (text: string) => ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, ' ')}`;

interface Indexed {
  entry: Entry;
  row: Row;
  names: string[];
  text: string;
  /** 영문 설명 */
  english: string;
}

/** 짧은 단어가 다른 단어의 중간과 맞지 않도록, 영문 설명은 단어의 시작부터 비교한다. */
function inEnglish(item: Indexed, word: string): boolean {
  const w = englishWords(word);
  return w.trim() !== '' && item.english.includes(w);
}

/** 작을수록 앞에 놓는다. 맞지 않으면 null이다. */
function rank(item: Indexed, words: string[]): number | null {
  const whole = words.join('');
  if (item.names.includes(whole)) return 0;
  if (item.names.some((n) => n.startsWith(whole))) return 1;
  if (item.names.some((n) => words.every((w) => n.includes(w)))) return 2;
  return words.every((w) => item.text.includes(w) || inEnglish(item, w)) ? 3 : null;
}

function passes(e: Entry, filters: FilterState): boolean {
  for (const [key, wanted] of Object.entries(filters.multi)) {
    if (wanted.length && !wanted.some((w) => e.facets[key]?.includes(w))) return false;
  }
  for (const [key, { min, max }] of Object.entries(filters.range)) {
    if (min === undefined && max === undefined) continue;
    const swapped = min !== undefined && max !== undefined && min > max;
    const low = (swapped ? max : min) ?? -Infinity;
    const high = (swapped ? min : max) ?? Infinity;
    if (!e.ranges[key]?.some((v) => v >= low && v <= high)) return false;
  }
  return true;
}

export function createEngine(d: Dataset): SearchEngine {
  const byId = new Map(d.entries.map((e) => [e.id, e]));
  const byCategory = new Map<CategoryId, Indexed[]>(CATEGORIES.map((c) => [c.id, []]));

  for (const entry of d.entries) {
    const { id, cat, name, sub, icon } = entry;
    const names = [name, ...(entry.alias ?? []), ...(entry.en?.names ?? [])].map(normalize);
    // 줄바꿈으로 이어 이름과 설명에 걸친 글자가 맞지 않게 한다.
    const text = [...names, ...entry.search.split('\n').map(normalize)].join('\n');
    byCategory.get(cat)!.push({ entry, row: { id, cat, name, sub, icon }, names, text, english: englishWords(entry.en?.search ?? '') });
  }

  const level = (i: Indexed) => i.entry.ranges.level?.[0] ?? -1;
  for (const list of byCategory.values()) {
    list.sort((a, b) => level(b) - level(a) || collator.compare(a.row.name, b.row.name));
  }

  function find(cat: CategoryId, words: string[], filters?: FilterState): Row[] {
    const list = byCategory.get(cat)!.filter((i) => !filters || passes(i.entry, filters));
    if (words.length === 0) return list.map((i) => i.row);
    // 영문으로 찾으면 어떤 이름이 맞았는지 알 수 있게 한다.
    const showEnglish = words.some((w) => /[a-z]/.test(w));
    return list
      .map((item) => ({ item, rank: rank(item, words) }))
      .filter((r): r is { item: Indexed; rank: number } => r.rank !== null)
      .sort(
        (a, b) =>
          a.rank - b.rank ||
          a.item.row.name.length - b.item.row.name.length ||
          collator.compare(a.item.row.name, b.item.row.name),
      )
      .map(({ item: { row, entry } }) => (showEnglish && entry.en ? { ...row, sub: [entry.en.names[0], row.sub].filter(Boolean).join(' · ') } : row));
  }

  return {
    global(query) {
      const words = tokens(query);
      if (words.length === 0) return [];
      return CATEGORIES.map(({ id }) => {
        const rows = find(id, words);
        return { cat: id, total: rows.length, rows: rows.slice(0, GROUP_SIZE) };
      }).filter((g) => g.total > 0);
    },
    category(cat, query, filters) {
      const rows = find(cat, tokens(query), filters);
      return { total: rows.length, rows };
    },
    options(cat) {
      const found: Record<string, Set<string>> = {};
      for (const { entry } of byCategory.get(cat)!) {
        for (const [key, values] of Object.entries(entry.facets)) {
          found[key] ??= new Set();
          for (const v of values) found[key].add(v);
        }
      }
      return Object.fromEntries(Object.entries(found).map(([k, v]) => [k, [...v].sort(collator.compare)]));
    },
    counts: () => countByCategory(d),
    entry: (id) => byId.get(id),
    pool: (id) => d.pools[id],
  };
}
