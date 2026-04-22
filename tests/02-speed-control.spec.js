// TC-004, TC-005, TC-006 — Speed Control
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('TC-004 Select SLOW speed highlights button', async ({ page }) => {
  const slowBtn = page.locator('button', { hasText: 'SLOW' });
  await slowBtn.click();

  const bg = await slowBtn.evaluate(el => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgb(34, 211, 238)');
});

test('TC-005 Select FAST speed highlights button', async ({ page }) => {
  const fastBtn = page.locator('button', { hasText: 'FAST' });
  await fastBtn.click();

  const bg = await fastBtn.evaluate(el => getComputedStyle(el).backgroundColor);
  expect(bg).toBe('rgb(34, 211, 238)');
});

test('TC-006 Speed selection persists and game starts after selecting FAST', async ({ page }) => {
  await page.locator('button', { hasText: 'FAST' }).click();
  await page.keyboard.press('Enter');

  // Game should have started — idle overlay gone, score badge visible
  await expect(page.locator('text=START')).not.toBeVisible();
  await expect(page.locator('text=Score: 0')).toBeVisible();
});
