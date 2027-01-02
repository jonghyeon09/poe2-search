export type CategoryId =
  | 'bases'
  | 'mods'
  | 'gems'
  | 'augments'
  | 'passives'
  | 'areas'
  | 'keywords'
  | 'uniques';

/** 문구 조각. `k`는 이 글자가 가리키는 용어의 원본 키다. */
export interface Segment {
  t: string;
  k?: string;
}
export type Rich = Segment[];

export interface EntryLink {
  id: string;
  label: string;
}

export interface Tier {
  name: string;
  text: Rich;
  level: number;
}

export interface LevelLines {
  level: number;
  lines: Rich[];
}

export type Section =
  | { type: 'text'; title: string; lines: Rich[] }
  | { type: 'links'; title: string; links: EntryLink[] }
  /** 높은 단계부터 놓는다. */
  | { type: 'tiers'; title: string; tiers: Tier[] }
  | { type: 'levels'; title: string; levels: LevelLines[] }
  | { type: 'modPool'; poolId: string };

export interface Entry {
  /** `${cat}:${원본 키}` */
  id: string;
  cat: CategoryId;
  name: string;
  /** 목록의 둘째 줄 */
  sub: string;
  /** `Art/....webp` */
  icon?: string;
  /** 이름처럼 검색되는 다른 이름 */
  alias?: string[];
  /** 설명 검색에 쓰는 일반 글자 */
  search: string;
  /** 영문 검색에 쓰는 이름과 설명. 첫 이름을 화면에 보여 준다. */
  en?: { names: string[]; search: string };
  facets: Record<string, string[]>;
  ranges: Record<string, number[]>;
  facts: { label: string; value: string }[];
  sections: Section[];
}

export interface ModRef {
  id: string;
  text: Rich;
  tiers: number;
  level: number;
}

export interface ModPool {
  prefix: ModRef[];
  suffix: ModRef[];
}

/** 형식뿐 아니라 변환 결과가 달라질 때에도 올린다. 그래야 이전 앱이 변환해 저장한 데이터를 쓰지 않는다. */
export const SCHEMA_VERSION = 2;

export interface Dataset {
  schemaVersion: number;
  gameVersion: string;
  entries: Entry[];
  pools: Record<string, ModPool>;
}
