import { convertAll } from '../data/convert';
import type { RawFiles } from '../data/sources';
import type { Dataset } from '../data/types';
import { createEngine, type SearchEngine } from './engine';

let engine: SearchEngine | undefined;

const actions: Record<string, (...args: any[]) => unknown> = {
  load(d: Dataset) {
    engine = createEngine(d);
  },
  convert: (raw: RawFiles, version: string) => convertAll(raw, version),
};

self.onmessage = ({ data }: MessageEvent<{ n: number; name: string; args: unknown[] }>) => {
  try {
    const run = actions[data.name] ?? engine?.[data.name as keyof SearchEngine];
    if (!run) throw new Error(`${data.name}: 데이터를 아직 읽지 않았습니다`);
    self.postMessage({ n: data.n, value: (run as (...a: unknown[]) => unknown)(...data.args) });
  } catch (e) {
    self.postMessage({ n: data.n, error: e instanceof Error ? e.message : String(e) });
  }
};
