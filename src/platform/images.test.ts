import { createIconLoader } from './images';
import { createMemoryStorage } from './storage';

let urls: string[];
const image = (type = 'image/webp', status = 200) => (async (u: any) => {
  urls.push(String(u));
  return new Response(new Uint8Array([1, 2, 3]), { status, headers: { 'content-type': type } });
}) as typeof fetch;

beforeEach(() => {
  urls = [];
  let n = 0;
  URL.createObjectURL = () => `blob:${n++}`;
});

test('처음에만 내려받고 다음에 켤 때는 저장된 그림을 쓴다', async () => {
  const storage = createMemoryStorage();
  expect(await createIconLoader(storage, image())('Art/2DItems/a.webp')).toBe('blob:0');
  expect(await createIconLoader(storage, image())('Art/2DItems/a.webp')).toBe('blob:1');
  expect(urls).toEqual(['https://repoe-fork.github.io/poe2/Art/2DItems/a.webp']);
});

test('같은 그림을 동시에 요청해도 한 번만 받는다', async () => {
  const load = createIconLoader(createMemoryStorage(), image());
  expect(await Promise.all([load('Art/a.webp'), load('Art/a.webp')])).toEqual(['blob:0', 'blob:0']);
  expect(urls).toHaveLength(1);
});

test.each(['../secret.webp', 'Art/../../x.webp', 'https://x/y.webp', '/etc/a.webp', 'Art/a.exe', 'Art\\a.webp'])(
  '%s 같은 경로는 받지 않는다',
  async (path) => {
    expect(await createIconLoader(createMemoryStorage(), image())(path)).toBeNull();
    expect(urls).toEqual([]);
  },
);

test('그림이 아닌 응답은 저장하지 않는다', async () => {
  const storage = createMemoryStorage();
  expect(await createIconLoader(storage, image('text/html'))('Art/a.webp')).toBeNull();
  expect(await createIconLoader(storage, image('image/webp', 404))('Art/a.webp')).toBeNull();
  expect(await storage.readBytes('images/Art/a.webp')).toBeNull();
});

test('원본에 없는 그림은 앱을 켜 둔 동안 다시 요청하지 않는다', async () => {
  const load = createIconLoader(createMemoryStorage(), image('text/html', 404));
  expect([await load('Art/a.webp'), await load('Art/a.webp')]).toEqual([null, null]);
  expect(urls).toHaveLength(1);
});

test('인터넷에 다시 연결되면 실패했던 그림을 다시 받는다', async () => {
  let online = false;
  const f = image();
  const load = createIconLoader(createMemoryStorage(), ((u: any) => (online ? f(u) : Promise.reject(new TypeError('offline')))) as typeof fetch);
  expect(await load('Art/a.webp')).toBeNull();
  online = true;
  expect(await load('Art/a.webp')).toBe('blob:0');
});

test('저장하지 못해도 그림은 보여 준다', async () => {
  const storage = { ...createMemoryStorage(), writeBytes: () => Promise.reject(new Error('공간 부족')) };
  expect(await createIconLoader(storage, image())('Art/a.webp')).toBe('blob:0');
});
