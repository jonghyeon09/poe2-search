import type { RawFiles } from '../data/sources';
import type { Dataset } from '../data/types';
import type { SearchEngine } from './engine';

type Async<T> = { [K in keyof T]: T[K] extends (...a: infer A) => infer R ? (...a: A) => Promise<R> : never };

/** 검색은 화면과 분리된 작업 스레드에서 한다. */
export interface SearchClient extends Async<SearchEngine> {
  load(d: Dataset): Promise<void>;
  convert(raw: RawFiles, version: string): Promise<Dataset>;
}

const METHODS = ['load', 'convert', 'global', 'category', 'options', 'counts', 'entry', 'pool'] as const;

export function createSearchClient(
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
): SearchClient {
  const waiting = new Map<number, { resolve(v: any): void; reject(e: Error): void }>();
  let next = 0;

  worker.onmessage = ({ data }) => {
    const call = waiting.get(data.n);
    waiting.delete(data.n);
    if ('error' in data) call?.reject(new Error(data.error));
    else call?.resolve(data.value);
  };
  worker.onerror = (e) => {
    for (const call of waiting.values()) call.reject(new Error(e.message));
    waiting.clear();
  };

  const send = (name: string) => (...args: unknown[]) =>
    new Promise((resolve, reject) => {
      const n = next++;
      waiting.set(n, { resolve, reject });
      worker.postMessage({ n, name, args });
    });
  return Object.fromEntries(METHODS.map((m) => [m, send(m)])) as unknown as SearchClient;
}
