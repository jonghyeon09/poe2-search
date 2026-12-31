import { CATEGORIES } from '../data/categories';
import type { CategoryId } from '../data/types';
import type { Group } from '../search/engine';
import { RowBody } from './RowBody';

interface Props {
  groups?: Group[];
  onOpenCategory(cat: CategoryId): void;
  onOpenRow(cat: CategoryId, id: string): void;
}

const labelOf = (id: CategoryId) => CATEGORIES.find((c) => c.id === id)!.label;

export function GlobalSearch({ groups, onOpenCategory, onOpenRow }: Props) {
  if (!groups) return null;
  if (groups.length === 0) return <NoResult />;
  return (
    <div className="groups">
      {groups.map((g) => (
        <section key={g.cat} data-cat={g.cat} aria-label={labelOf(g.cat)}>
          <h2>
            <button type="button" onClick={() => onOpenCategory(g.cat)}>
              {labelOf(g.cat)} <small>{g.total.toLocaleString('ko')}개</small>
            </button>
          </h2>
          <ul>
            {g.rows.map((r) => (
              <li key={r.id}>
                <button type="button" className="row" onClick={() => onOpenRow(r.cat, r.id)}>
                  <RowBody row={r} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function NoResult() {
  return <p className="empty">조건에 맞는 항목이 없습니다. 검색어나 조건을 바꿔 보세요.</p>;
}
