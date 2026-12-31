import { createContext, useContext } from 'react';

export interface Actions {
  loadIcon(path: string): Promise<string | null>;
  openEntry(id: string): void;
  openTerm(key: string): void;
}

export const ActionsContext = createContext<Actions | null>(null);

export function useActions(): Actions {
  const actions = useContext(ActionsContext);
  if (!actions) throw new Error('ActionsContext가 없습니다');
  return actions;
}
