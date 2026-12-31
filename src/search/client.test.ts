import { createSearchClient } from './client';

class FakeWorker {
  onmessage: ((e: { data: any }) => void) | null = null;
  onerror: ((e: any) => void) | null = null;
  terminated = false;
  sent: any[] = [];
  postMessage(m: any) {
    this.sent.push(m);
  }
  terminate() {
    this.terminated = true;
  }
  reply(data: any) {
    this.onmessage?.({ data });
  }
}

test('늦게 도착한 응답도 자기 요청과 짝짓는다', async () => {
  const w = new FakeWorker();
  const client = createSearchClient(w as unknown as Worker);
  const a = client.global('가');
  const b = client.global('나');
  w.reply({ n: w.sent[1].n, value: ['나'] });
  w.reply({ n: w.sent[0].n, value: ['가'] });
  expect([await a, await b]).toEqual([['가'], ['나']]);
  expect(w.sent[0]).toMatchObject({ name: 'global', args: ['가'] });
});

test('작업 오류를 요청한 쪽에 알린다', async () => {
  const w = new FakeWorker();
  const client = createSearchClient(w as unknown as Worker);
  const a = client.entry('x');
  w.reply({ n: w.sent[0].n, error: '문제' });
  await expect(a).rejects.toThrow('문제');
  const b = client.entry('y');
  w.onerror?.({ message: '중단' });
  await expect(b).rejects.toThrow('중단');
});

test.each([
  ['성공하면', { value: '새 데이터' }],
  ['실패하면', { error: '문제' }],
])('변환은 검색과 다른 스레드에서 하고, %s 그 스레드를 끝낸다', async (_, answer) => {
  const [search, converter] = [new FakeWorker(), new FakeWorker()];
  const client = createSearchClient(search as unknown as Worker, () => converter as unknown as Worker);
  const done = client.convert({}, '1.0').catch((e: Error) => e.message);
  expect(search.sent).toEqual([]);
  converter.reply({ n: converter.sent[0].n, ...answer });
  expect(await done).toBe(Object.values(answer)[0]);
  expect(converter.terminated).toBe(true);
});
