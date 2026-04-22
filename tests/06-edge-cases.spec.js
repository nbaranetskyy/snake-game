// TC-037, TC-038 — Edge Cases
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const API = 'http://localhost:3001';
const SCORES_FILE = path.join(process.cwd(), 'server', 'scores.json');

test.beforeEach(() => {
  fs.writeFileSync(SCORES_FILE, JSON.stringify([], null, 2));
});

test('TC-037 Name longer than 20 chars is capped in input', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Enter');

  // Trigger game over — move into wall
  await page.keyboard.press('ArrowUp');
  await page.waitForTimeout(4000);
  await expect(page.locator('text=GAME OVER')).toBeVisible({ timeout: 6000 });

  const input = page.locator('input[placeholder="your name..."]');
  await input.fill('ThisNameIsWayTooLongForTheGame');

  const value = await input.inputValue();
  expect(value.length).toBeLessThanOrEqual(20);
});

test('TC-038 Score of 0 can be submitted', async ({ request }) => {
  const res = await request.post(`${API}/api/scores`, {
    data: { name: 'ZeroPlayer', score: 0 },
  });

  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body[0].score).toBe(0);
  expect(body[0].name).toBe('ZeroPlayer');
});
