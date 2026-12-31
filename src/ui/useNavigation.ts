import { useCallback, useState } from 'react';
import type { CategoryId } from '../data/types';

export interface View {
  place: 'global' | CategoryId;
  query: string;
  selected?: string;
}

const HISTORY_LIMIT = 100;

/** 화면 이동 기록. `go`는 뒤로 갈 수 있는 이동이고, `replace`는 지금 화면을 고친다. */
export function useNavigation() {
  const [stack, setStack] = useState<View[]>([{ place: 'global', query: '' }]);
  const go = useCallback((v: Partial<View>) => {
    setStack((s) => [...s, { ...s[s.length - 1], ...v }].slice(-HISTORY_LIMIT));
  }, []);
  const replace = useCallback((v: Partial<View>) => {
    setStack((s) => [...s.slice(0, -1), { ...s[s.length - 1], ...v }]);
  }, []);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  /** 선택을 푼다. 바로 앞이 같은 목록이면 그 기록으로 돌아가서, 같은 화면이 기록에 쌓이지 않게 한다. */
  const deselect = useCallback(() => {
    setStack((s) => {
      const now = s[s.length - 1];
      const before = s[s.length - 2];
      if (!now.selected) return s;
      if (before && !before.selected && before.place === now.place && before.query === now.query) return s.slice(0, -1);
      return [...s.slice(0, -1), { ...now, selected: undefined }];
    });
  }, []);
  return { view: stack[stack.length - 1], go, replace, deselect, back, canGoBack: stack.length > 1 };
}
