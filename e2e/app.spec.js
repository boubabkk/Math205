import { test, expect } from './fixtures.js';

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.goto('./');
});

test('opens on the plan with the side menu', async ({ page }) => {
  await expect(page.locator('.nav-link')).toHaveCount(8);
  await expect(page.locator('.week')).toHaveCount(12);
  await expect(page.locator('#plan')).toBeVisible();
});

test('every view opens from the menu and renders its math', async ({ page }) => {
  for (const v of ['lectures', 'formulas', 'exercises', 'labs', 'practice', 'cards', 'grade', 'plan']) {
    await page.click(`.nav-link[data-view="${v}"]`);
    await expect(page.locator('#' + v)).toBeVisible();
  }
  await page.click('.nav-link[data-view="formulas"]');
  await expect(page.locator('#formulas mjx-container').first()).toBeVisible();
  await expect(page.locator('#formulas mjx-merror')).toHaveCount(0);
});

test('textbook problem squares show their numbers and toggle', async ({ page }) => {
  const sq = page.locator('.prob').first();
  await expect(sq).toHaveText('1');
  await sq.click();
  await expect(sq).toHaveAttribute('aria-pressed', 'true');
});

test('lecture: start box, step-by-step example, mark as read', async ({ page }) => {
  await page.goto('./#lectures/8.2');
  await expect(page.locator('#lesson h2')).toHaveText('Integration by Parts');
  await expect(page.locator('#lesson .start')).toContainText('Remember this one thing');
  const sol = page.locator('#lesson .lsol').first();
  await sol.getByRole('button', { name: 'Show the solution step by step' }).click();
  await expect(sol.locator('li:not([hidden])')).toHaveCount(1);
  await sol.getByRole('button', { name: /Next step/ }).click();
  await expect(sol.locator('li:not([hidden])')).toHaveCount(2);
  await page.click('#readBtn');
  await expect(page.locator('#progText')).toHaveText('1 of 24 lectures read');
  await expect(page.locator('#lesson mjx-container').first()).toBeVisible();
});

test('every lecture renders without math errors', async ({ page }) => {
  await page.goto('./#lectures/5.1');
  const ids = await page.locator('#lecList [data-lid]').evaluateAll((els) => els.map((e) => e.dataset.lid));
  expect(ids).toHaveLength(24);
  for (const id of ids) {
    await page.click(`#lecList [data-lid="${id}"]`);
    await expect(page.locator('#lesson .start')).toBeVisible();
    await expect(page.locator('#lesson mjx-container').first()).toBeVisible();
    await expect(page.locator('#lesson mjx-merror')).toHaveCount(0);
  }
});

test('exercise: wrong answer, hints, steps, then correct answer is saved', async ({ page }) => {
  await page.goto('./#exercises/8.2');
  const card = page.locator('.exc').first();
  await card.locator('input').fill('xe^x');
  await card.getByRole('button', { name: 'Check' }).click();
  await expect(card.locator('.fb')).toContainText('Not yet');
  await card.getByRole('button', { name: /Hint 1 of 3/ }).click();
  await card.getByRole('button', { name: /Next hint/ }).click();
  await expect(card.locator('.hint')).toHaveCount(2);
  await card.getByRole('button', { name: 'Show the solution step by step' }).click();
  await expect(card.locator('.sol-steps li')).toHaveCount(1);
  await card.getByRole('button', { name: 'Show all steps' }).click();
  await expect(card.locator('.sol-steps li')).toHaveCount(5);
  await card.locator('input').fill('xe^x - e^x + 3');
  await card.getByRole('button', { name: 'Check' }).click();
  await expect(card.locator('.fb')).toContainText('Correct');
  await page.reload();
  await expect(page.locator('#exTotal')).toHaveText('1 of 262 solved');
});

test('exercise multiple choice', async ({ page }) => {
  await page.goto('./#exercises/10.3');
  const card = page.locator('.exc').first();
  await card.getByRole('button', { name: 'Converges' }).click();
  await expect(card.locator('.fb')).toContainText('Correct');
});

test('practice: random problem, wrong answer, hint and solution', async ({ page }) => {
  await page.click('.nav-link[data-view="practice"]');
  await page.click('[data-t="basic"]');
  await page.fill('#ans', '123456');
  await page.click('#ansForm button[type=submit]');
  await expect(page.locator('#fbx')).toContainText('Not yet');
  await page.click('#hintBtn');
  await page.click('#solBtn');
  await expect(page.locator('.steps li').first()).toBeVisible();
  await page.click('#nextBtn');
  await expect(page.locator('#fbx')).toHaveCount(0);
});

test('labs: sliders change the graph readouts', async ({ page }) => {
  await page.click('.nav-link[data-view="labs"]');
  for (const lab of ['riemann', 'ftc', 'between', 'volume', 'improper', 'series', 'taylor']) {
    await page.click(`[data-l="${lab}"]`);
    const before = (await page.locator('#lread .reads').textContent());
    const slider = page.locator('#labArea input[type=range]').first();
    await slider.fill(await slider.getAttribute('max'));
    await expect(page.locator('#lsvg')).not.toBeEmpty();
    if (lab !== 'volume' && lab !== 'between') await expect(page.locator('#lread .reads')).not.toHaveText(before);
    await expect(page.locator('#lread mjx-container').first()).toBeVisible();
  }
});

test('formula sheet filter', async ({ page }) => {
  await page.click('.nav-link[data-view="formulas"]');
  await page.fill('#fsSearch', 'series');
  await expect(page.locator('#formulas .fs:visible')).toHaveCount(5);
  await page.fill('#fsSearch', '');
  await expect(page.locator('#formulas .fs:visible')).toHaveCount(17);
});

test('flashcards flip and track', async ({ page }) => {
  await page.click('.nav-link[data-view="cards"]');
  await page.click('#fc');
  await expect(page.locator('#fc')).toHaveClass(/back/);
  await page.click('#fcGood');
  await expect(page.locator('#fcStat')).toContainText('1 of 24');
});

test('grade calculator', async ({ page }) => {
  await page.click('.nav-link[data-view="grade"]');
  await page.fill('#gM', '50');
  await page.fill('#gF', '90');
  await expect(page.locator('#gradeA')).toHaveText('78.0%');
  await expect(page.locator('#gradeB')).toHaveText('86.0%');
  await expect(page.locator('#need')).toContainText('88.8%');
});
