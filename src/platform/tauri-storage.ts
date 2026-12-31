import {
  BaseDirectory, exists, mkdir, readFile, readTextFile, remove, rename, writeFile, writeTextFile,
} from '@tauri-apps/plugin-fs';
import type { Storage } from './storage';

/** 데이터는 앱 데이터 폴더에, 다시 받을 수 있는 그림은 캐시 폴더에 둔다. */
const where = (path: string) => ({ baseDir: path.startsWith('images/') ? BaseDirectory.AppCache : BaseDirectory.AppData });

async function prepare(path: string): Promise<void> {
  // 하위 폴더가 없는 파일도 앱 폴더 자체는 있어야 한다.
  await mkdir(path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '', { ...where(path), recursive: true });
}

export function createTauriStorage(): Storage {
  return {
    readText: async (p) => ((await exists(p, where(p))) ? readTextFile(p, where(p)) : null),
    async writeTextAtomic(p, text) {
      await prepare(p);
      const temp = `${p}.tmp`;
      const { baseDir } = where(p);
      await writeTextFile(temp, text, { baseDir });
      await rename(temp, p, { oldPathBaseDir: baseDir, newPathBaseDir: baseDir });
    },
    readBytes: async (p) => ((await exists(p, where(p))) ? readFile(p, where(p)) : null),
    async writeBytes(p, bytes) {
      await prepare(p);
      await writeFile(p, bytes, where(p));
    },
    remove: async (p) => {
      if (await exists(p, where(p))) await remove(p, where(p));
    },
  };
}
