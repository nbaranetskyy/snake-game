// TC-016, TC-024, TC-025, TC-026, TC-027, TC-028 — Game Over
import { test, expect } from '@playwright/test';

// Helper: start game and crash snake into left wall
async function triggerGameOver(page) {
  await page.goto('/');
  await page.keyboard.press('Enter');

  // Move left immediately — snake starts moving right so this is a 180° block.
  // Move up first, then left to hit the top-left corner
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(4000); // snake at y:20 needs ~3000ms to reach top wall at 150ms/tick
}

test('TC-016 Wall collision shows game over overlay', async ({ page }) => {
  await triggerGameOver(page);
  await expect(page.locator('text=GAME OVER')).toBeVisible({ timeout: 6000 });
});

test('TC-024 Game over overlay shows score', async ({ page }) => {
  await triggerGameOver(page);
  await expect(page.locator('text=GAME OVER')).toBeVisible({ timeout: 6000 });
  // Score text is visible (format "Score: N")
  await expect(page.locator('text=/Score: \\d+/')).toBeVisible();
});

test('TC-025 Name input accepts text', async ({ page }) => {
  await triggerGameOver(page);
  await expect(page.locator('text=GAME OVER')).toBeVisible({ timeout: 6000 });

  const input = page.locator('input[placeholder="your name..."]');
  await input.fill('TestPlayer');
  await expect(input).toHaveValue('TestPlayer');
});

test('TC-026 Submit with name restarts game', async ({ page }) => {
  await triggerGameOver(page);
  await expect(page.locator('text=GAME OVER')).toBeVisible({ timeout: 6000 });

  await page.locator('input[placeholder="your name..."]').fill('TestPlayer');
  await page.locator('button', { hasText: 'SUBMIT' }).click();

  // Game over overlay should disappear and game should restart (score badge visible)
  await expect(page.locator('text=GAME OVER')).not.toBeVisible({ timeout: 5000 });
  await expect(page.locator('text=Score: 0')).toBeVisible({ timeout: 5000 });
});

test('TC-027 Press Enter on game over submits and restarts', async ({ page }) => {
  await triggerGameOver(page);
  await expect(page.locator('text=GAME OVER')).toBeVisible({ timeout: 6000 });

  await page.locator('input[placeholder="your name..."]').fill('TestPlayer');
  await page.keyboard.press('Enter');

  await expect(page.locator('text=GAME OVER')).not.toBeVisible({ timeout: 5000 });
  await expect(page.locator('text=Score: 0')).toBeVisible({ timeout: 5000 });
});

test('TC-028 Submit with blank name still restarts', async ({ page }) => {
  await triggerGameOver(page);
  await expect(page.locator('text=GAME OVER')).toBeVisible({ timeout: 8000 });

  await page.locator('button', { hasText: 'SUBMIT' }).click();

  await expect(page.locator('text=GAME OVER')).not.toBeVisible({ timeout: 5000 });
  await expect(page.locator('text=Score: 0')).toBeVisible({ timeout: 5000 });
});
