import type { Lang } from './sources';
import type { Rich } from './types';
import { parseRich } from './text';

interface Condition {
  min?: number;
  max?: number;
  negated?: boolean;
}
interface Wording {
  condition: Condition[];
  format: string[];
  index_handlers: string[][];
  string: string;
}
type Translation = { ids: string[] } & { [L in Lang]?: Wording[] };

function matches(c: Condition, value: number): boolean {
  const inside = (c.min == null || value >= c.min) && (c.max == null || value <= c.max);
  return inside !== !!c.negated;
}

/** 숫자를 게임에 표시되는 값으로 바꾼다. 바꿀 수 없으면 null이다. */
function display(value: number, names: string[], format: string, handlers: Record<string, any>): string | null {
  let n = value;
  let precision = 2;
  let fixed = false;
  for (const name of names) {
    const h = handlers[name];
    if (h?.type === 'noop') continue;
    if (h?.type === 'relational') return h.values?.[String(n)] ?? null;
    if (h?.type !== 'int') return null;
    n = (n * (h.multiplier ?? 1)) / (h.divisor ?? 1) + (h.addend ?? 0);
    if (h.precision != null) precision = h.precision;
    fixed ||= !!h.fixed;
  }
  const text = fixed ? n.toFixed(precision) : String(Number(n.toFixed(precision)));
  return format === '+#' && n >= 0 ? `+${text}` : text;
}

/** 효과 코드와 수치를 게임 문장으로 바꾸는 함수를 만든다. 앞에 있는 번역 파일을 먼저 쓴다. */
export function createStatRenderer(translations: Translation[][], handlers: Record<string, any>, lang: Lang = 'Korean') {
  const byId = new Map<string, Translation>();
  for (const t of translations.flat()) for (const id of t.ids) if (!byId.has(id)) byId.set(id, t);

  function sentence(t: Translation, stats: Record<string, number>): string | null {
    const values = t.ids.map((id) => stats[id] ?? 0);
    const wording = t[lang]?.find((w) => values.every((v, i) => matches(w.condition[i] ?? {}, v)));
    if (!wording) return null;
    const shown = values.map((v, i) =>
      wording.format[i] === 'ignore' ? '' : display(v, wording.index_handlers[i] ?? [], wording.format[i], handlers),
    );
    if (shown.includes(null)) return null;
    return wording.string.replace(/\{(\d+)\}/g, (_, i) => shown[Number(i)] ?? '');
  }

  return (stats: Record<string, number>): { lines: Rich[]; missing: string[] } => {
    const lines: Rich[] = [];
    const missing: string[] = [];
    const done = new Set<Translation>();
    for (const id of Object.keys(stats)) {
      const t = byId.get(id);
      if (t && done.has(t)) continue;
      if (t) done.add(t);
      const text = t ? sentence(t, stats) : null;
      if (text === null) missing.push(id);
      else for (const line of text.split(/\r?\n/)) if (line.trim()) lines.push(parseRich(line.trim()));
    }
    return { lines, missing };
  };
}
