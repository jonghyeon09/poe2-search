import { EXCLUDED_ITEM_CLASSES, isLegacyItem, isPlaceholder, isUsableName } from '../exclusions';
import type { RawFiles } from '../sources';
import { parseRich, plain } from '../text';
import type { Rich } from '../types';

export function iconPath(dds: string | null | undefined): string | undefined {
  return dds?.endsWith('.dds') ? dds.replace(/\.dds$/, '.webp') : undefined;
}

/** 문구를 줄마다 나누고 빈 줄과 개발용 줄은 버린다. */
export function richLines(raw: string | null | undefined): Rich[] {
  return (raw ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => !isPlaceholder(l))
    .map(parseRich)
    .filter((l) => l.length > 0);
}

/** 아이템 종류의 한국어 이름. 보여 줄 수 없는 종류면 undefined다. */
export function className(raw: RawFiles, itemClass: string): string | undefined {
  if (EXCLUDED_ITEM_CLASSES.has(itemClass)) return undefined;
  const name = raw.item_classes[itemClass]?.name;
  return name ? plain(name) : undefined;
}

export function isUsableItem(raw: RawFiles, id: string): boolean {
  const item = raw.base_items[id];
  return !!item && !isLegacyItem(id) && isUsableName(item.name, raw.lang) && className(raw, item.item_class) !== undefined;
}

export const unique = <T>(list: Iterable<T>): T[] => [...new Set(list)];
