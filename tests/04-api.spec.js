// TC-029, TC-030, TC-031, TC-032 — Scoreboard API
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

const API = 'http://localhost:3001';
const SCORES_FILE = path.join(process.cwd(), 'server', 'scores.json');

function resetScores(data = []) {
  fs.writeFileSync(SCORES_FILE, JSON.stringify(data, null, 2));
}

test.beforeEach(() => {
  resetScores([]);
});

test('TC-029 POST score saves to server', async ({ request }) => {
  const res = await request.post(`${API}/api/scores`, {
    data: { name: 'Alice', score: 10 },
  });

  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body).toHaveLength(1);
  expect(body[0].name).toBe('Alice');
  expect(body[0].score).toBe(10);

  // Verify it's in the file
  const file = JSON.parse(fs.readFileSync(SCORES_FILE, 'utf8'));
  expect(file[0].name).toBe('Alice');
});

test('TC-030 GET scores returns sorted list', async ({ request }) => {
  // Seed some scores out of order
  await request.post(`${API}/api/scores`, { data: { name: 'Bob', score: 5 } });
  await request.post(`${API}/api/scores`, { data: { name: 'Alice', score: 20 } });
  await request.post(`${API}/api/scores`, { data: { name: 'Charlie', score: 12 } });

  const res = await request.get(`${API}/api/scores`);
  expect(res.ok()).toBeTruthy();

  const body = await res.json();
  expect(body[0].name).toBe('Alice');   // highest
  expect(body[1].name).toBe('Charlie');
  expect(body[2].name).toBe('Bob');     // lowest
});

test('TC-031 Scores persist in file', async ({ request }) => {
  await request.post(`${API}/api/scores`, { data: { name: 'Persistent', score: 99 } });

  const file = JSON.parse(fs.readFileSync(SCORES_FILE, 'utf8'));
  expect(file[0].name).toBe('Persistent');
  expect(file[0].score).toBe(99);
});

test('TC-032 Only top 15 scores are kept', async ({ request }) => {
  // Post 16 scores
  for (let i = 1; i <= 16; i++) {
    await request.post(`${API}/api/scores`, { data: { name: `Player${i}`, score: i * 10 } });
  }

  const res = await request.get(`${API}/api/scores`);
  const body = await res.json();

  // Only 15 should be returned
  expect(body).toHaveLength(15);

  // Lowest score (10) should have been dropped — top score should be 160
  expect(body[0].score).toBe(160);
  expect(body[14].score).toBe(20); // score of 10 dropped
});
