// TC-001, TC-002, TC-003 — Game Start
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('TC-001 Idle screen displays correctly', async ({ page }) => {
  // SNAKE title visible
  await expect(page.locator('text=SNAKE').first()).toBeVisible();

  // Enter START hint visible
  await expect(page.locator('text=START')).toBeVisible();

  // Main game canvas present
  await expect(page.locator('canvas').first()).toBeVisible();
});

test('TC-002 Speed selector defaults to NORMAL', async ({ page }) => {
  const normalBtn = page.locator('button', { hasText: 'NORMAL' });
  await expect(normalBtn).toBeVisible();

  // NORMAL button should have the active cyan background
  const bg = await normalBtn.evaluate(el => getComputedStyle(el).backgroundColor);
  // cyan = rgb(34, 211, 238)
  expect(bg).toBe('rgb(34, 211, 238)');
});

test('TC-003 Press Enter starts the game', async ({ page }) => {
  await page.keyboard.press('Enter');

  // Idle overlay should disappear
  await expect(page.locator('text=START')).not.toBeVisible();

  // Score badge should appear
  await expect(page.locator('text=Score: 0')).toBeVisible();
});
