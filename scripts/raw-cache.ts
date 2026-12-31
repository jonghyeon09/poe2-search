import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fetchRaw, fetchVersion, RAW_FILES, type RawFiles } from '../src/data/sources';

const file = (dir: string, name: string) => `${dir}/${name.replaceAll('/', '__')}.json`;

/** 원본을 `.cache/raw/<버전>/`에 저장하고, 같은 버전이 있으면 다시 받지 않는다. */
export async function loadRaw(): Promise<{ version: string; raw: RawFiles }> {
  const version = await fetchVersion();
  const dir = `.cache/raw/${version}`;
  if (RAW_FILES.every((n) => existsSync(file(dir, n)))) {
    const raw = Object.fromEntries(RAW_FILES.map((n) => [n, JSON.parse(readFileSync(file(dir, n), 'utf8'))]));
    return { version, raw };
  }
  const raw = await fetchRaw();
  if ((await fetchVersion()) !== version) throw new Error('받는 도중 원본 버전이 바뀌었습니다. 다시 실행해 주세요.');
  mkdirSync(dir, { recursive: true });
  for (const n of RAW_FILES) writeFileSync(file(dir, n), JSON.stringify(raw[n]));
  return { version, raw };
}
