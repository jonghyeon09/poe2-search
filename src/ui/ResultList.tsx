import { useVirtualizer } from '@tanstack/react-virtual';
import { useEffect, useRef } from 'react';
import type { Row } from '../search/engine';
import { ItemIcon } from './ItemIcon';

const ROW_HEIGHT = 62;

export const optionId = (id: string) => `option-${id}`;

export function ResultList({ rows, selected, onSelect }: { rows: Row[]; selected?: string; onSelect(id: string): void }) {
  const scroller = useRef<HTMLDivElement>(null);
  const virtual = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ROW_HEIGHT,
    overscan: 6,
  });

  const index = rows.findIndex((r) => r.id === selected);
  useEffect(() => {
    if (index >= 0) virtual.scrollToIndex(index, { align: 'auto' });
  }, [index, virtual]);

  // 검색어나 조건이 바뀌면 가장 알맞은 결과부터 보여 준다.
  const first = useRef(rows);
  useEffect(() => {
    if (first.current === rows) return;
    first.current = rows;
    if (index < 0 && scroller.current) scroller.current.scrollTop = 0;
  }, [rows, index]);

  return (
    <div ref={scroller} className="list" role="listbox" id="results" aria-label="검색 결과">
      <div style={{ height: virtual.getTotalSize(), position: 'relative' }} role="presentation">
        {virtual.getVirtualItems().map((v) => {
          const r = rows[v.index];
          return (
            <div
              key={r.id}
              id={optionId(r.id)}
              role="option"
              aria-selected={r.id === selected}
              aria-posinset={v.index + 1}
              aria-setsize={rows.length}
              className="row"
              style={{ position: 'absolute', top: v.start, height: v.size, left: 0, right: 0 }}
              onClick={() => onSelect(r.id)}
            >
              <ItemIcon path={r.icon} cat={r.cat} />
              <span className="row-text">
                <b>{r.name}</b>
                <small>{r.sub}</small>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
