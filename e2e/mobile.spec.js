import { test, expect } from './fixtures.js';

for (const view of ['plan', 'lectures/8.5', 'formulas', 'exercises/10.4', 'labs', 'practice', 'cards', 'grade']) {
  test(`phone: ${view} fits the screen`, async ({ page }) => {
    await page.goto('./#' + view);
    await page.waitForTimeout(800);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('phone: lecture picker switches lectures', async ({ page }) => {
  await page.goto('./#lectures/5.1');
  await page.selectOption('#lecPick', '10.2');
  await expect(page.locator('#lesson h2')).toHaveText('Infinite Series');
});
