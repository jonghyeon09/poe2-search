import { fetchRaw, fetchVersion } from '../data/sources';
import type { Dataset } from '../data/types';
import { validateDataset } from '../data/validate';
import type { SearchClient } from '../search/client';
import type { UpdateStatus } from '../ui/status';
import type { Storage } from './storage';

const CURRENT = 'current.json';
const datasetPath = (version: string) => `datasets/${version}.json`;

export function compareVersions(a: string, b: string): number {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const diff = (x[i] ?? 0) - (y[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/** 받아 둔 데이터가 쓸 수 있고 더 새로우면 그것을, 아니면 앱에 든 데이터를 쓴다. */
export async function loadCurrent(s: Storage, bundled: Dataset): Promise<Dataset> {
  try {
    const version: unknown = JSON.parse((await s.readText(CURRENT)) ?? 'null')?.version;
    if (typeof version !== 'string' || !/^\d+(\.\d+)*$/.test(version)) return bundled;
    if (compareVersions(version, bundled.gameVersion) <= 0) return bundled;
    const saved: Dataset = JSON.parse((await s.readText(datasetPath(version))) ?? 'null');
    return validateDataset(saved).length === 0 ? saved : bundled;
  } catch (e) {
    console.warn('저장된 데이터를 읽지 못했습니다', e);
    return bundled;
  }
}

/** 데이터를 읽어 검색을 준비한다. 저장된 데이터의 내용이 손상되었으면 앱에 든 데이터를 쓴다. */
export async function openCurrent(s: Storage, bundled: Dataset, load: (d: Dataset) => Promise<void>): Promise<Dataset> {
  const current = await loadCurrent(s, bundled);
  if (current !== bundled) {
    try {
      await load(current);
      return current;
    } catch (e) {
      console.warn('저장된 데이터가 손상되어 기본 데이터를 사용합니다', e);
    }
  }
  await load(bundled);
  return bundled;
}

const isNetworkError = (e: unknown) => e instanceof TypeError || (e as Error)?.name === 'TimeoutError';

/** 새 데이터가 있으면 받아서 저장하고 돌려준다. 문제가 생기면 저장된 데이터를 그대로 둔다. */
export async function checkForUpdate({ storage, current, client, fetch, onStatus }: {
  storage: Storage;
  current: Dataset;
  client: Pick<SearchClient, 'convert'>;
  fetch: typeof globalThis.fetch;
  onStatus(s: UpdateStatus): void;
}): Promise<Dataset | null> {
  const version = current.gameVersion;
  onStatus({ kind: 'checking', version });
  try {
    const next = await fetchVersion(fetch);
    if (compareVersions(next, version) <= 0) {
      onStatus({ kind: 'latest', version });
      return null;
    }
    onStatus({ kind: 'downloading', version, next });
    const raw = await fetchRaw(fetch);
    if ((await fetchVersion(fetch)) !== next) throw new Error('받는 도중 원본 버전이 바뀌었습니다');

    const dataset = await client.convert(raw, next);
    const problems = validateDataset(dataset, current);
    if (problems.length) throw new Error(problems.join(', '));

    await storage.writeTextAtomic(datasetPath(next), JSON.stringify(dataset));
    await storage.writeTextAtomic(CURRENT, JSON.stringify({ version: next }));
    // 지우지 못해도 새 데이터를 쓰는 데에는 문제가 없다.
    await storage.remove(datasetPath(version)).catch(() => {});
    onStatus({ kind: 'ready', version, next });
    return dataset;
  } catch (e) {
    console.warn('새 데이터를 받지 못했습니다', e);
    onStatus({ kind: isNetworkError(e) ? 'offline' : 'failed', version });
    return null;
  }
}
