import { expect, type Page, test } from '@playwright/test';

// 원본 사이트가 멈춰도 결과가 같도록 외부 요청을 막는다.
test.beforeEach(({ page }) => page.route('https://repoe-fork.github.io/**', (r) => r.abort()));

const fits = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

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
