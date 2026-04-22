const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3001;
const SCORES_FILE = path.join(__dirname, 'scores.json');

app.use(cors());
app.use(express.json());

function readScores() {
  if (!fs.existsSync(SCORES_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(SCORES_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeScores(scores) {
  fs.writeFileSync(SCORES_FILE, JSON.stringify(scores, null, 2));
}

app.get('/api/scores', (_req, res) => {
  res.json(readScores());
});

app.post('/api/scores', (req, res) => {
  const { name, score } = req.body;
  if (!name || score === undefined || score === null) {
    return res.status(400).json({ error: 'Name and score are required' });
  }

  const scores = readScores();
  scores.push({
    name: String(name).slice(0, 20),
    score: Math.floor(Number(score)),
    date: new Date().toISOString(),
  });
  scores.sort((a, b) => b.score - a.score);
  const top10 = scores.slice(0, 15);
  writeScores(top10);
  res.json(top10);
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
