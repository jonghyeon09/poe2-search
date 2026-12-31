import { STATUS_TEXT, type UpdateStatus } from './status';

export function TopBar({ status, onApplyUpdate }: { status: UpdateStatus; onApplyUpdate(): void }) {
  return (
    <header className="top">
      <h1>POE2 정보 검색</h1>
      <div role="status">
        <span>게임 버전 {status.version}</span> <span>{STATUS_TEXT[status.kind]}</span>
      </div>
      {status.kind === 'ready' && (
        <button type="button" className="primary" onClick={onApplyUpdate}>
          새 데이터 적용
        </button>
      )}
    </header>
  );
}
