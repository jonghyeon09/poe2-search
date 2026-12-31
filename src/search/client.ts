import type { RawFiles } from '../data/sources';
import type { Dataset } from '../data/types';
import type { SearchEngine } from './engine';
import { connect } from './rpc';

type Async<T> = { [K in keyof T]: T[K] extends (...a: infer A) => infer R ? (...a: A) => Promise<R> : never };

/** 검색은 화면과 분리된 작업 스레드에서 한다. */
export interface SearchClient extends Async<SearchEngine> {
  load(d: Dataset): Promise<void>;
  convert(raw: RawFiles, version: string): Promise<Dataset>;
}

const METHODS = ['load', 'global', 'category', 'options', 'counts', 'entry', 'pool'] as const;

export function createSearchClient(
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
  createConverter = () => new Worker(new URL('./convert-worker.ts', import.meta.url), { type: 'module' }),
): SearchClient {
  const call = connect(worker);
  return {
    ...Object.fromEntries(METHODS.map((m) => [m, (...args: unknown[]) => call(m, args)])),
    // 변환에는 몇 초가 걸리므로, 그동안 검색이 멈추지 않게 따로 만든 스레드에서 한다.
    async convert(raw, version) {
      const converter = createConverter();
      try {
        return await connect(converter)('convert', [raw, version]);
      } finally {
        converter.terminate();
      }
    },
  } as SearchClient;
}
