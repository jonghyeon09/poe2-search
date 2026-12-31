import type { CategoryId } from './types';

export interface FilterDef {
  key: string;
  label: string;
  kind: 'multi' | 'range';
}

export interface CategoryDef {
  id: CategoryId;
  label: string;
  filters: FilterDef[];
}

export const CATEGORIES: CategoryDef[] = [
  {
    id: 'bases',
    label: '아이템 베이스',
    filters: [
      { key: 'class', label: '종류', kind: 'multi' },
      { key: 'level', label: '요구 레벨', kind: 'range' },
      { key: 'attr', label: '요구 능력치', kind: 'multi' },
    ],
  },
  {
    id: 'mods',
    label: '아이템 옵션',
    filters: [
      { key: 'gen', label: '접두어·접미어', kind: 'multi' },
      { key: 'class', label: '붙는 부위', kind: 'multi' },
      { key: 'tag', label: '속성', kind: 'multi' },
      { key: 'level', label: '필요 레벨', kind: 'range' },
    ],
  },
  {
    id: 'gems',
    label: '스킬 젬',
    filters: [
      { key: 'type', label: '종류', kind: 'multi' },
      { key: 'color', label: '색상', kind: 'multi' },
      { key: 'tag', label: '태그', kind: 'multi' },
    ],
  },
  {
    id: 'augments',
    label: '증강 아이템',
    filters: [
      { key: 'type', label: '종류', kind: 'multi' },
      { key: 'slot', label: '장착 부위', kind: 'multi' },
      { key: 'level', label: '요구 레벨', kind: 'range' },
    ],
  },
  {
    id: 'passives',
    label: '패시브와 전직',
    filters: [
      { key: 'kind', label: '종류', kind: 'multi' },
      { key: 'ascendancy', label: '전직', kind: 'multi' },
    ],
  },
  {
    id: 'areas',
    label: '지역',
    filters: [
      { key: 'act', label: '막', kind: 'multi' },
      { key: 'level', label: '지역 레벨', kind: 'range' },
      { key: 'kind', label: '종류', kind: 'multi' },
    ],
  },
  { id: 'keywords', label: '용어 설명', filters: [] },
  { id: 'uniques', label: '고유 아이템', filters: [{ key: 'class', label: '종류', kind: 'multi' }] },
];
