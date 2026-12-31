import { DATA_HOST } from '../data/sources';
import type { Storage } from './storage';

const SAFE_PATH = /^Art\/(?!.*\.\.)[\w\-./ ()&']+\.webp$/;

/** 그림을 처음 볼 때 받아서 저장하고, 화면에 쓸 주소를 돌려준다. 받을 수 없으면 null이다. */
export function createIconLoader(s: Storage, f: typeof fetch): (path: string) => Promise<string | null> {
  const urls = new Map<string, Promise<string | null>>();

  /** 원본에 없다고 확인된 그림 */
  const missing = new Set<string>();

  async function load(path: string): Promise<string | null> {
    const file = `images/${path}`;
    let bytes = await s.readBytes(file).catch(() => null);
    if (!bytes) {
      const res = await f(DATA_HOST + path, { signal: AbortSignal.timeout(30_000) });
      if (res.status === 404) missing.add(path);
      if (!res.ok || !res.headers.get('content-type')?.startsWith('image/')) return null;
      bytes = new Uint8Array(await res.arrayBuffer());
      await s.writeBytes(file, bytes).catch((e) => console.warn('그림을 저장하지 못했습니다', e));
    }
    return URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'image/webp' }));
  }

  return (path) => {
    if (!SAFE_PATH.test(path)) return Promise.resolve(null);
    const known = urls.get(path);
    if (known) return known;
    const url = load(path).catch(() => null);
    urls.set(path, url);
    // 연결 실패는 기억하지 않아서, 다시 연결되면 받을 수 있다.
    void url.then((u) => u === null && !missing.has(path) && urls.delete(path));
    return url;
  };
}
