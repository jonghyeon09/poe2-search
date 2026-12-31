import { useCallback, useEffect, useRef, useState } from 'react';
import type { Dataset } from '../data/types';
import type { Storage } from '../platform/storage';
import { checkForUpdate } from '../platform/updater';
import type { SearchClient } from '../search/client';
import { App } from './App';
import type { UpdateStatus } from './status';

interface Props {
  client: SearchClient;
  storage: Storage;
  /** client에 이미 읽어 둔 데이터 */
  initial: Dataset;
  loadIcon(path: string): Promise<string | null>;
  fetch: typeof globalThis.fetch;
}

/** 데이터 갱신 상태를 화면에 연결한다. */
export function Root({ client, storage, initial, loadIcon, fetch }: Props) {
  const [status, setStatus] = useState<UpdateStatus>({ kind: 'checking', version: initial.gameVersion });
  const [revision, setRevision] = useState(0);
  const next = useRef<Dataset | null>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void checkForUpdate({ storage, current: initial, client, fetch, onStatus: setStatus }).then((d) => {
      next.current = d;
    });
  }, [client, storage, initial, fetch]);

  const apply = useCallback(async () => {
    const d = next.current;
    if (!d) return;
    try {
      await client.load(d);
    } catch (e) {
      console.warn('새 데이터를 적용하지 못했습니다', e);
      setStatus((s) => ({ kind: 'failed', version: s.version }));
      return;
    }
    next.current = null;
    setRevision((r) => r + 1);
    setStatus({ kind: 'latest', version: d.gameVersion });
  }, [client]);

  return <App client={client} loadIcon={loadIcon} status={status} revision={revision} onApplyUpdate={() => void apply()} />;
}
