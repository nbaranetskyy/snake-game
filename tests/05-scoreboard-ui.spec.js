// TC-033, TC-034, TC-035, TC-036 — Scoreboard UI
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const API = 'http://localhost:3001';
const SCORES_FILE = path.join(process.cwd(), 'server', 'scores.json');

test.beforeEach(() => {
  fs.writeFileSync(SCORES_FILE, JSON.stringify([], null, 2));
});

test('TC-033 Scores are displayed in the right panel', async ({ page, request }) => {
  await request.post(`${API}/api/scores`, { data: { name: 'Alice', score: 50 } });
  await request.post(`${API}/api/scores`, { data: { name: 'Bob', score: 30 } });

  await page.goto('/');

  await expect(page.locator('text=Alice')).toBeVisible();
  await expect(page.locator('text=Bob')).toBeVisible();
});

test('TC-034 Scores are sorted highest to lowest', async ({ page, request }) => {
  await request.post(`${API}/api/scores`, { data: { name: 'Low', score: 5 } });
  await request.post(`${API}/api/scores`, { data: { name: 'High', score: 100 } });
  await request.post(`${API}/api/scores`, { data: { name: 'Mid', score: 50 } });

  await page.goto('/');

  const items = page.locator('ol li');
  await expect(items).toHaveCount(3);

  // First item should be High (100)
  await expect(items.nth(0)).toContainText('High');
  await expect(items.nth(0)).toContainText('100');

  // Last item should be Low (5)
  await expect(items.nth(2)).toContainText('Low');
});

test('TC-035 Top 3 entries have colored left border accents', async ({ page, request }) => {
  await request.post(`${API}/api/scores`, { data: { name: 'Gold', score: 100 } });
  await request.post(`${API}/api/scores`, { data: { name: 'Silver', score: 80 } });
  await request.post(`${API}/api/scores`, { data: { name: 'Bronze', score: 60 } });
  await request.post(`${API}/api/scores`, { data: { name: 'Plain', score: 40 } });

  await page.goto('/');

  const items = page.locator('ol li');

  // Rank 1 — gold border
  const rank1Border = await items.nth(0).evaluate(el => getComputedStyle(el).borderLeftColor);
  expect(rank1Border).toBe('rgb(251, 191, 36)'); // #fbbf24

  // Rank 2 — silver border
  const rank2Border = await items.nth(1).evaluate(el => getComputedStyle(el).borderLeftColor);
  expect(rank2Border).toBe('rgb(148, 163, 184)'); // #94a3b8

  // Rank 3 — bronze border
  const rank3Border = await items.nth(2).evaluate(el => getComputedStyle(el).borderLeftColor);
  expect(rank3Border).toBe('rgb(180, 83, 9)'); // #b45309

  // Rank 4 — no accent (transparent)
  const rank4Border = await items.nth(3).evaluate(el => getComputedStyle(el).borderLeftColor);
  expect(rank4Border).toBe('rgba(0, 0, 0, 0)');
});

test('TC-036 Empty scoreboard shows placeholder text', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('text=no scores yet')).toBeVisible();
});
