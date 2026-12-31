export const DATA_HOST = 'https://repoe-fork.github.io/poe2/';

/** 변환에 필요한 원본 파일 (`Korean/` 아래의 경로) */
export const RAW_FILES: readonly string[] = [
  'base_items',
  'item_classes',
  'mods',
  'mods_by_base',
  'tag_details',
  'skill_gems',
  'skills',
  'gem_tags',
  'augments',
  'ascendancies',
  'world_areas',
  'keywords',
  'uniques',
  'stat_value_handlers',
  'passive_skill_trees/Default',
  'stat_translations/passive_skill_stat_descriptions',
  'stat_translations/stat_descriptions',
];

// 원본 JSON은 형식이 고정되어 있지 않다.
export type RawFiles = Record<string, any>;

const TIMEOUT_MS = 60_000;

async function get(path: string, f: typeof fetch): Promise<Response> {
  const res = await f(DATA_HOST + path, { cache: 'no-cache', signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  return res;
}

export async function fetchVersion(f: typeof fetch = fetch): Promise<string> {
  const text = (await (await get('version.txt', f)).text()).trim();
  if (!/^\d+(\.\d+)+$/.test(text)) throw new Error('version.txt: 버전 형식이 아닙니다');
  return text;
}

export async function fetchRaw(f: typeof fetch = fetch): Promise<RawFiles> {
  const pairs = await Promise.all(
    RAW_FILES.map(async (name) => [name, await (await get(`Korean/${name}.min.json`, f)).json()] as const),
  );
  return Object.fromEntries(pairs);
}
