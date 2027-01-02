import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fetchRaw, fetchVersion, RAW_FILES, type RawFiles } from '../src/data/sources';

const file = (dir: string, name: string) => `${dir}/${name.replaceAll('/', '__')}.json`;

/** 원본을 `.cache/raw/<버전>/`에 저장하고, 같은 버전이 있으면 다시 받지 않는다. */
export async function loadRaw(): Promise<{ version: string; raw: RawFiles }> {
  const version = await fetchVersion();
  const dir = `.cache/raw/${version}`;
  const dirs = [dir, `${dir}/en`];
  if (dirs.every((d) => RAW_FILES.every((n) => existsSync(file(d, n))))) {
    const [korean, en] = dirs.map((d) =>
      Object.fromEntries(RAW_FILES.map((n) => [n, JSON.parse(readFileSync(file(d, n), 'utf8'))])),
    );
    return { version, raw: { ...korean, en } };
  }
  const raw = await fetchRaw();
  if ((await fetchVersion()) !== version) throw new Error('받는 도중 원본 버전이 바뀌었습니다. 다시 실행해 주세요.');
  mkdirSync(dirs[1], { recursive: true });
  for (const n of RAW_FILES) {
    writeFileSync(file(dirs[0], n), JSON.stringify(raw[n]));
    writeFileSync(file(dirs[1], n), JSON.stringify(raw.en[n]));
  }
  return { version, raw };
}
