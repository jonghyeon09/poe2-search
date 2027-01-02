import { expect, type Page, test } from '@playwright/test';

// 원본 사이트가 멈춰도 결과가 같도록 외부 요청을 막는다.
test.beforeEach(({ page }) => page.route('https://repoe-fork.github.io/**', (r) => r.abort()));

const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test('1080×1920 세로 모니터에서는 옵션 27종이 스크롤 없이 한 화면에 들어온다', async ({ page }) => {
  await page.setViewportSize({ width: 1080, height: 1920 });
  await page.goto('/');
  await page.getByRole('searchbox').fill('거대한 미트');
  await page.getByRole('region', { name: '아이템 베이스' }).getByRole('button', { name: /^거대한 미트/ }).click();
  await expect(page.getByText('17종')).toBeVisible();
  expect(await page.getByRole('article').evaluate((e) => e.scrollHeight <= e.clientHeight)).toBe(true);
});

for (const width of [1280, 480]) {
  test(`${width}px 창에서 거대한 미트의 옵션을 찾는다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await expect(page.getByText('인터넷에 연결되지 않아')).toBeVisible();
    await page.getByRole('searchbox').fill('거대한 미트');
    expect(await fits(page)).toBe(true);
    await page.getByRole('region', { name: '아이템 베이스' }).getByRole('button', { name: /^거대한 미트/ }).click();
    await expect(page.getByRole('heading', { name: '거대한 미트' })).toBeVisible();
    await expect(page.getByText('10종')).toBeVisible();
    await expect(page.getByText('17종')).toBeVisible();
    expect(await fits(page)).toBe(true);
    await page.screenshot({ path: `test-results/detail-${width}.png` });

    await page.getByRole('button', { name: /^화염 저항/ }).click();
    await expect(page.getByRole('cell', { name: '체오쉬' }).first()).toBeVisible();
    await page.getByRole('button', { name: '뒤로' }).click();
    await expect(page.getByRole('heading', { name: '거대한 미트' })).toBeVisible();
  });
}

test('검색어를 바꾸면 목록이 처음으로 돌아가고, 누른 뒤에도 방향키가 동작한다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button', { name: /^아이템 옵션/ }).click();
  await page.getByRole('searchbox').fill('피해');
  const list = page.getByRole('listbox');
  await expect(page.getByRole('option').first()).toBeVisible();
  await list.evaluate((e) => (e.scrollTop = 1000));
  await page.getByRole('searchbox').fill('저항');
  await expect.poll(() => list.evaluate((e) => e.scrollTop)).toBe(0);

  await page.getByRole('option').first().click();
  await expect(page.getByRole('option').first()).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true');
});

test('좁은 창에서 방향키로 연 뒤 뒤로 가면 검색 결과로 돌아온다', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 800 });
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button', { name: /^스킬 젬/ }).click();
  await page.getByRole('searchbox').fill('번개');
  await expect(page.getByRole('option', { name: /번개 화살/ })).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.getByRole('button', { name: '뒤로' }).click();
  await expect(page.getByRole('searchbox')).toHaveValue('번개');
  await expect(page.getByRole('option', { name: /번개 화살/ })).toBeVisible();
});

test('Escape로 상세 정보를 닫아도 검색어가 남고, 뒤로 한 번에 이전 화면으로 간다', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button', { name: /^스킬 젬/ }).click();
  await page.getByRole('searchbox').fill('번개');
  const detail = page.getByRole('article');
  for (let i = 0; i < 3; i++) {
    await page.getByRole('option', { name: /번개 화살/ }).first().click();
    await expect(detail).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(detail).toBeHidden();
    await expect(page.getByRole('searchbox')).toHaveValue('번개');
  }
  await page.getByRole('button', { name: '뒤로' }).click();
  await expect(page.getByRole('region', { name: '카테고리 고르기' })).toBeVisible();
});

test('영문 이름으로 찾아 상세 정보를 연다', async ({ page }) => {
  await page.setViewportSize({ width: 540, height: 960 });
  await page.goto('/');
  await page.getByRole('searchbox').fill('lightning arrow');
  await page.getByRole('region', { name: '스킬 젬' }).getByRole('button', { name: /^번개 화살 Lightning Arrow/ }).click();
  await expect(page.getByRole('article').getByText('Lightning Arrow', { exact: true })).toBeVisible();
  expect(await fits(page)).toBe(true);
});
