/** 작업 스레드에서 이름으로 부른 함수를 실행하고 결과를 돌려준다. */
export function serve(find: (name: string) => ((...args: any[]) => unknown) | undefined): void {
  self.onmessage = ({ data }: MessageEvent<{ n: number; name: string; args: unknown[] }>) => {
    try {
      const run = find(data.name);
      if (!run) throw new Error(`${data.name}: 데이터를 아직 읽지 않았습니다`);
      self.postMessage({ n: data.n, value: run(...data.args) });
    } catch (e) {
      self.postMessage({ n: data.n, error: e instanceof Error ? e.message : String(e) });
    }
  };
}

/** 작업 스레드의 함수를 부르고, 응답을 요청과 짝짓는다. */
export function connect(worker: Worker): (name: string, args: unknown[]) => Promise<any> {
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

  return (name, args) =>
    new Promise((resolve, reject) => {
      const n = next++;
      waiting.set(n, { resolve, reject });
      worker.postMessage({ n, name, args });
    });
}
