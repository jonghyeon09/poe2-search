import { CATEGORIES } from '../data/categories';
import type { CategoryId } from '../data/types';
import type { Row } from '../search/engine';
import { CATEGORY_LOOK } from './categoryLook';
import { ItemIcon } from './ItemIcon';

interface Props {
  counts?: Record<CategoryId, number>;
  /** 카테고리마다 예로 보여 줄 항목 */
  samples?: Partial<Record<CategoryId, Row[]>>;
  onOpen(cat: CategoryId): void;
}

/** 검색하기 전의 첫 화면. 카테고리를 화면 높이에 나누어 소개한다. */
export function Home({ counts, samples, onOpen }: Props) {
  return (
    <section className="home" aria-label="카테고리 고르기">
      {CATEGORIES.map(({ id, label }) => (
        <button key={id} type="button" data-cat={id} onClick={() => onOpen(id)}>
          <span className="home-text">
            <b>{label}</b>{' '}
            <span>{CATEGORY_LOOK[id].intro}</span>{' '}
            {counts && <small>{counts[id].toLocaleString('ko')}개</small>}
          </span>
          <Samples rows={samples?.[id] ?? []} />
        </button>
      ))}
    </section>
  );
}

/** 그림이 있으면 그림을, 없으면 이름을 보여 준다. */
function Samples({ rows }: { rows: Row[] }) {
  if (rows.some((r) => r.icon)) {
    return (
      <span className="home-art" aria-hidden="true">
        {rows.map((r) => <ItemIcon key={r.id} path={r.icon} cat={r.cat} />)}
      </span>
    );
  }
  return (
    <small className="home-names" aria-hidden="true">
      {rows.map((r) => <span key={r.id}>{r.name}</span>)}
    </small>
  );
}
