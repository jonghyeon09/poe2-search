import type { Row } from '../search/engine';
import { ItemIcon } from './ItemIcon';

/** 목록 한 줄의 내용: 그림, 이름, 구분할 정보 */
export function RowBody({ row }: { row: Row }) {
  return (
    <>
      <ItemIcon path={row.icon} cat={row.cat} />
      <b>{row.name}</b>{' '}
      <small>
        {row.sub.split(' · ').map((part, i) => (
          <span key={i}>{part} </span>
        ))}
      </small>
    </>
  );
}
