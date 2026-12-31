import type { Rich } from '../data/types';
import { useActions } from './context';

export function RichText({ rich }: { rich: Rich }) {
  const { openTerm } = useActions();
  return rich.map((s, i) =>
    s.k ? (
      <button key={i} type="button" className="term" onClick={() => openTerm(s.k!)}>
        {s.t}
      </button>
    ) : (
      <span key={i}>{s.t}</span>
    ),
  );
}
