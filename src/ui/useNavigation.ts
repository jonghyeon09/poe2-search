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
  return { view: stack[stack.length - 1], go, replace, back, canGoBack: stack.length > 1 };
}
