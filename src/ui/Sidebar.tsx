import { CATEGORIES } from '../data/categories';
import type { CategoryId } from '../data/types';
import { STATUS_TEXT, type UpdateStatus } from './status';
import type { View } from './useNavigation';

interface Props {
  place: View['place'];
  counts?: Record<CategoryId, number>;
  status: UpdateStatus;
  onGo(place: View['place']): void;
  onApplyUpdate(): void;
}

export function Sidebar({ place, counts, status, onGo, onApplyUpdate }: Props) {
  const item = (id: View['place'], label: string, count?: number) => (
    <button key={id} type="button" aria-current={place === id ? 'page' : undefined} onClick={() => onGo(id)}>
      <span>{label}</span>
      {count !== undefined && <small>{count.toLocaleString('ko')}</small>}
    </button>
  );
  return (
    <div className="sidebar">
      <h1>POE2 정보 검색</h1>
      <nav aria-label="카테고리">
        {item('global', '전체 검색')}
        {CATEGORIES.map((c) => item(c.id, c.label, counts?.[c.id]))}
      </nav>
      <div className="status" role="status">
        <p>게임 버전 {status.version}</p>
        <p>{STATUS_TEXT[status.kind]}</p>
        {status.kind === 'ready' && (
          <button type="button" className="primary" onClick={onApplyUpdate}>
            새 데이터 적용
          </button>
        )}
      </div>
    </div>
  );
}
