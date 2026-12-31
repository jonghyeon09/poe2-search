export interface Storage {
  /** 없으면 null이다. */
  readText(path: string): Promise<string | null>;
  /** 쓰다가 멈춰도 이전 내용이 남는다. */
  writeTextAtomic(path: string, text: string): Promise<void>;
  readBytes(path: string): Promise<Uint8Array | null>;
  writeBytes(path: string, bytes: Uint8Array): Promise<void>;
  remove(path: string): Promise<void>;
}

/** 시험과 브라우저에서 쓰는 저장소. 앱을 끄면 사라진다. */
export function createMemoryStorage(): Storage {
  const texts = new Map<string, string>();
  const bytes = new Map<string, Uint8Array>();
  return {
    readText: async (p) => texts.get(p) ?? null,
    writeTextAtomic: async (p, t) => void texts.set(p, t),
    readBytes: async (p) => bytes.get(p) ?? null,
    writeBytes: async (p, b) => void bytes.set(p, b),
    remove: async (p) => {
      texts.delete(p);
      bytes.delete(p);
    },
  };
}
