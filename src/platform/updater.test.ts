import { CATEGORIES } from '../data/categories';
import { type Dataset, SCHEMA_VERSION } from '../data/types';
import type { UpdateStatus } from '../ui/status';
import { createMemoryStorage, type Storage } from './storage';
import { checkForUpdate, compareVersions, loadCurrent, openCurrent } from './updater';

const dataset = (gameVersion: string, size = 2, schemaVersion = SCHEMA_VERSION): Dataset => ({
  schemaVersion,
  gameVersion,
  pools: {},
  entries: CATEGORIES.flatMap(({ id }) =>
    Array.from({ length: size }, (_, i) => ({ id: `${id}:${i}`, cat: id, name: '이름', sub: '', search: '', facets: {}, ranges: {}, facts: [], sections: [] })),
  ),
});

const bundled = dataset('1.0.9');

test('버전의 각 자리를 숫자로 비교한다', () => {
  expect(compareVersions('1.0.10', '1.0.9')).toBeGreaterThan(0);
  expect(compareVersions('1.0', '1.0.1')).toBeLessThan(0);
  expect(compareVersions('1.0', '1.0.0')).toBe(0);
});

async function stored(d: Dataset): Promise<Storage> {
  const s = createMemoryStorage();
  await s.writeTextAtomic(`datasets/${d.gameVersion}.json`, JSON.stringify(d));
  await s.writeTextAtomic('current.json', JSON.stringify({ version: d.gameVersion }));
  return s;
}

describe('저장된 데이터 읽기', () => {
  test('받아 둔 새 데이터를 사용한다', async () => {
    expect((await loadCurrent(await stored(dataset('1.0.10')), bundled)).gameVersion).toBe('1.0.10');
  });

  test('저장된 것이 없으면 앱에 든 데이터를 사용한다', async () => {
    expect(await loadCurrent(createMemoryStorage(), bundled)).toBe(bundled);
  });

  test('앱에 든 데이터가 더 새로우면 그것을 사용한다', async () => {
    expect(await loadCurrent(await stored(dataset('1.0.8')), bundled)).toBe(bundled);
  });

  test('이전 앱의 형식이면 앱에 든 데이터를 사용한다', async () => {
    expect(await loadCurrent(await stored(dataset('1.0.10', 2, SCHEMA_VERSION - 1)), bundled)).toBe(bundled);
  });

  test.each([
    ['current.json', '{"vers'],
    ['current.json', 'null'],
    ['current.json', '{"version":"../../x"}'],
    ['datasets/1.0.10.json', '{"schemaVersion":1,"entr'],
  ])('%s의 내용이 %s이면 앱에 든 데이터를 사용한다', async (path, text) => {
    const s = await stored(dataset('1.0.10'));
    await s.writeTextAtomic(path, text);
    expect(await loadCurrent(s, bundled)).toBe(bundled);
  });

  test('저장소를 읽을 수 없어도 켜진다', async () => {
    const s = { ...createMemoryStorage(), readText: () => Promise.reject(new Error('권한 없음')) };
    expect(await loadCurrent(s, bundled)).toBe(bundled);
  });
});

test('저장된 데이터로 검색을 준비하지 못하면 앱에 든 데이터로 켠다', async () => {
  const loaded: string[] = [];
  const load = async (d: Dataset) => {
    loaded.push(d.gameVersion);
    if (d !== bundled) throw new Error('항목이 손상됨');
  };
  expect(await openCurrent(await stored(dataset('1.0.10')), bundled, load)).toBe(bundled);
  expect(loaded).toEqual(['1.0.10', '1.0.9']);
});

test('앱에 든 데이터도 읽지 못하면 오류를 알린다', async () => {
  await expect(openCurrent(createMemoryStorage(), bundled, () => Promise.reject(new Error('손상')))).rejects.toThrow('손상');
});

describe('새 데이터 확인', () => {
  const current = dataset('1.0.10');

  function server(versions: string[], raw: (url: string) => Response = () => new Response('{}')) {
    const urls: string[] = [];
    const f = async (u: any) => {
      urls.push(String(u));
      return String(u).endsWith('version.txt') ? new Response(versions.length > 1 ? versions.shift() : versions[0]) : raw(String(u));
    };
    return { f: f as typeof fetch, urls };
  }
  async function run(f: typeof fetch, o: { converted?: Dataset; storage?: Storage; current?: Dataset } = {}) {
    const storage = o.storage ?? (await stored(current));
    const kinds: UpdateStatus['kind'][] = [];
    const next = await checkForUpdate({
      storage,
      current: o.current ?? current,
      client: { convert: async (_, v) => o.converted ?? dataset(v) },
      fetch: f,
      onStatus: (s) => kinds.push(s.kind),
    });
    return { next, kinds, storage };
  }
  const keepsOld = async (s: Storage) => expect((await loadCurrent(s, bundled)).gameVersion).toBe('1.0.10');

  test('버전이 같으면 원본을 받지 않는다', async () => {
    const { f, urls } = server(['1.0.10']);
    const { next, kinds } = await run(f);
    expect(next).toBeNull();
    expect(kinds).toEqual(['checking', 'latest']);
    expect(urls).toHaveLength(1);
  });

  test('새 버전을 받아 저장하고 다음에도 사용한다', async () => {
    const { next, kinds, storage } = await run(server(['1.0.11']).f);
    expect(next?.gameVersion).toBe('1.0.11');
    expect(kinds).toEqual(['checking', 'downloading', 'ready']);
    expect((await loadCurrent(storage, bundled)).gameVersion).toBe('1.0.11');
    expect(await storage.readText('datasets/1.0.10.json')).toBeNull();
  });

  test('인터넷에 연결되지 않으면 기존 데이터를 유지한다', async () => {
    const { next, kinds, storage } = await run(async () => Promise.reject(new TypeError('Failed to fetch')));
    expect([next, kinds.at(-1)]).toEqual([null, 'offline']);
    await keepsOld(storage);
  });

  test.each([
    ['버전 주소가 로그인 화면을 돌려줄 때', server(['<html>']).f, {}],
    ['원본 하나가 HTML일 때', server(['1.0.11'], (u) => new Response(u.includes('uniques') ? '<html>' : '{}')).f, {}],
    ['받는 도중 원본 버전이 바뀔 때', server(['1.0.11', '1.0.12']).f, {}],
    ['새 데이터가 검증을 통과하지 못할 때', server(['1.0.11']).f, { converted: dataset('1.0.11', 0) }],
  ])('%s 새 데이터를 버린다', async (_, f, o) => {
    const { next, kinds, storage } = await run(f, o);
    expect([next, kinds.at(-1)]).toEqual([null, 'failed']);
    await keepsOld(storage);
  });

  test.each(['datasets/1.0.11.json', 'current.json'])('%s을 저장하지 못하면 기존 데이터를 유지한다', async (broken) => {
    const real = await stored(current);
    const storage: Storage = {
      ...real,
      writeTextAtomic: (p, t) => (p === broken ? Promise.reject(new Error('공간 부족')) : real.writeTextAtomic(p, t)),
    };
    const { next, kinds } = await run(server(['1.0.11']).f, { storage });
    expect([next, kinds.at(-1)]).toEqual([null, 'failed']);
    await keepsOld(storage);
  });

  test('이전 파일을 지우지 못해도 새 데이터를 사용한다', async () => {
    const storage = { ...(await stored(current)), remove: () => Promise.reject(new Error('사용 중')) };
    const { next } = await run(server(['1.0.11']).f, { storage });
    expect(next?.gameVersion).toBe('1.0.11');
  });
});
