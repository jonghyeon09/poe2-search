import { CATEGORIES } from '../data/categories';
import { CATEGORY_LOOK } from './categoryLook';
import { CategoryGlyph } from './ItemIcon';
import type { View } from './useNavigation';

/** 화면 맨 아래에 고정된 카테고리 막대 */
export function CategoryBar({ place, onGo }: { place: View['place']; onGo(place: View['place']): void }) {
  const item = (id: View['place'], label: string, short: string) => (
    <button key={id} type="button" data-cat={id} aria-label={label} aria-current={place === id ? 'page' : undefined} onClick={() => onGo(id)}>
      <CategoryGlyph cat={id} />
      <span>{short}</span>
    </button>
  );
  return (
    <nav aria-label="카테고리">
      {item('global', '전체 검색', '전체')}
      {CATEGORIES.map((c) => item(c.id, c.label, CATEGORY_LOOK[c.id].short))}
    </nav>
  );
}
