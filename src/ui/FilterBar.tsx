import { useEffect, useRef, useState } from 'react';
import type { FilterDef } from '../data/categories';
import type { FilterState } from '../search/engine';

export const NO_FILTERS: FilterState = { multi: {}, range: {} };

export const hasFilters = (f: FilterState) =>
  Object.values(f.multi).some((v) => v.length) ||
  Object.values(f.range).some((r) => r.min !== undefined || r.max !== undefined);

interface Props {
  filters: FilterDef[];
  options: Record<string, string[]>;
  value: FilterState;
  onChange(f: FilterState): void;
}

export function FilterBar({ filters, options, value, onChange }: Props) {
  if (filters.length === 0) return null;
  return (
    <div className="filters" role="group" aria-label="조건">
      {filters.map((f) =>
        f.kind === 'multi' ? (
          <MultiFilter
            key={f.key}
            label={f.label}
            options={options[f.key] ?? []}
            chosen={value.multi[f.key] ?? []}
            onChange={(v) => onChange({ ...value, multi: { ...value.multi, [f.key]: v } })}
          />
        ) : (
          <RangeFilter
            key={f.key}
            label={f.label}
            range={value.range[f.key] ?? {}}
            onChange={(r) => onChange({ ...value, range: { ...value.range, [f.key]: r } })}
          />
        ),
      )}
      {hasFilters(value) && (
        <button type="button" className="link" onClick={() => onChange(NO_FILTERS)}>
          조건 지우기
        </button>
      )}
    </div>
  );
}

function MultiFilter({ label, options, chosen, onChange }: {
  label: string;
  options: string[];
  chosen: string[];
  onChange(v: string[]): void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  const summary = chosen.length > 2 ? `${chosen[0]} 외 ${chosen.length - 1}개` : chosen.join(', ');
  return (
    <div
      ref={root}
      className="filter"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || !open) return;
        e.stopPropagation();
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button ref={button} type="button" className="chip" aria-expanded={open} onClick={() => setOpen(!open)}>
        {label} <b>{summary || '전체'}</b>
      </button>
      {open && (
        <div className="menu">
          {options.map((o) => (
            <label key={o}>
              <input
                type="checkbox"
                checked={chosen.includes(o)}
                onChange={(e) => onChange(e.target.checked ? [...chosen, o] : chosen.filter((c) => c !== o))}
              />
              {o}
            </label>
          ))}
        </div>
      )}
    </div>
  );
}

function RangeFilter({ label, range, onChange }: {
  label: string;
  range: { min?: number; max?: number };
  onChange(r: { min?: number; max?: number }): void;
}) {
  const input = (key: 'min' | 'max', name: string) => (
    <input
      type="number"
      min={0}
      max={100}
      aria-label={`${label} ${name}`}
      placeholder={name}
      value={range[key] ?? ''}
      onChange={(e) => onChange({ ...range, [key]: e.target.value === '' ? undefined : Number(e.target.value) })}
    />
  );
  return (
    <div className="chip range">
      {label} {input('min', '최소')} ~ {input('max', '최대')}
    </div>
  );
}
