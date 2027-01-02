import { fetchRaw, fetchVersion, RAW_FILES } from './sources';

const reply = (body: string, status = 200) => async () => new Response(body, { status });

test('버전 문자열을 읽는다', async () => {
  expect(await fetchVersion(reply('1.0.1.2.3\n'))).toBe('1.0.1.2.3');
});

test('로그인 화면 같은 HTML은 버전으로 받아들이지 않는다', async () => {
  await expect(fetchVersion(reply('<html>로그인</html>'))).rejects.toThrow();
  await expect(fetchVersion(reply('1.0.1', 500))).rejects.toThrow();
});

test('모든 원본 파일을 압축된 주소에서 받는다', async () => {
  const urls: string[] = [];
  const { en, ...raw } = await fetchRaw(async (u) => {
    urls.push(String(u));
    return new Response('{"a":1}');
  });
  expect(Object.keys(raw).sort()).toEqual([...RAW_FILES].sort());
  expect(Object.keys(en).sort()).toEqual([...RAW_FILES].sort());
  expect(urls).toContain('https://repoe-fork.github.io/poe2/passive_skill_trees/Default.min.json');
  expect(urls).toContain('https://repoe-fork.github.io/poe2/Korean/passive_skill_trees/Default.min.json');
});

test('파일 하나라도 받지 못하거나 JSON이 아니면 실패한다', async () => {
  const bad = (body: string, status: number) => async (u: any) =>
    String(u).includes('uniques') ? new Response(body, { status }) : new Response('{}');
  await expect(fetchRaw(bad('', 404))).rejects.toThrow(/uniques/);
  await expect(fetchRaw(bad('<html>', 200))).rejects.toThrow();
});
