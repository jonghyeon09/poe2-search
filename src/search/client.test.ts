import { createSearchClient } from './client';

class FakeWorker {
  onmessage: ((e: { data: any }) => void) | null = null;
  onerror: ((e: any) => void) | null = null;
  sent: any[] = [];
  postMessage(m: any) {
    this.sent.push(m);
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
