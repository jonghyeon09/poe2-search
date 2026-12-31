export type UpdateStatus =
  | { kind: 'checking' | 'latest' | 'offline' | 'failed'; version: string }
  | { kind: 'downloading' | 'ready'; version: string; next: string };

export const STATUS_TEXT: Record<UpdateStatus['kind'], string> = {
  checking: '새 데이터를 확인하고 있습니다',
  latest: '최신 데이터입니다',
  offline: '인터넷에 연결되지 않아 저장된 데이터를 사용합니다',
  failed: '새 데이터를 받지 못해 기존 데이터를 사용합니다',
  downloading: '새 데이터를 받고 있습니다',
  ready: '새 데이터가 준비되었습니다',
};
