import { useEffect, useState } from 'react';
import type { CategoryId } from '../data/types';
import { useActions } from './context';
import type { View } from './useNavigation';

/** 카테고리를 나타내는 그림. 아이템 그림을 받을 수 없을 때에도 쓴다. (24×24) */
const GLYPH: Record<View['place'], string> = {
  global: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5',
  bases: 'M12 3 5 6v5c0 5 3 8 7 10 4-2 7-5 7-10V6z',
  mods: 'M4 7h10M18 7h2M4 12h2M10 12h10M4 17h8M16 17h4M14 5v4M6 10v4M12 15v4',
  gems: 'M8 4h8l4 5-8 11L4 9zM4 9h16M8 4l4 16 4-16',
  augments: 'M12 3l7 4v10l-7 4-7-4V7zM9 9l6 6M15 9l-6 6',
  passives: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 9V4M12 20v-5M9.5 13.5 5 16M14.5 10.5 19 8',
  areas: 'M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14',
  keywords: 'M6 4h12v16H6zM9 8h6M9 12h6M9 16h3',
  uniques: 'M12 3l2.6 5.6 6 .7-4.4 4.2 1.2 6L12 16.4 6.6 19.5l1.2-6L3.4 9.3l6-.7z',
};

export const CategoryGlyph = ({ cat }: { cat: View['place'] }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={GLYPH[cat]} />
  </svg>
);

export function ItemIcon({ path, cat }: { path?: string; cat: CategoryId }) {
  const { loadIcon } = useActions();
  const [loaded, setLoaded] = useState<{ path: string; url: string | null }>();

  useEffect(() => {
    if (!path) return;
    let current = true;
    loadIcon(path).then(
      (url) => current && setLoaded({ path, url }),
      () => current && setLoaded({ path, url: null }),
    );
    return () => {
      current = false;
    };
  }, [path, loadIcon]);

  const url = loaded?.path === path ? loaded?.url : undefined;
  return (
    <span className="icon">
      {url ? (
        <img src={url} alt="" />
      ) : (
        <CategoryGlyph cat={cat} />
      )}
    </span>
  );
}
