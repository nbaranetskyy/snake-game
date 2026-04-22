import { useState, useCallback, useEffect } from 'react';
import Game from './Game.jsx';
import Scoreboard from './Scoreboard.jsx';

export default function App() {
  const [scores, setScores] = useState([]);

  const fetchScores = useCallback(async () => {
    try {
      const res = await fetch('/api/scores');
      const data = await res.json();
      setScores(data);
    } catch {
      // server might not be up yet
    }
  }, []);

  useEffect(() => {
    fetchScores();
  }, [fetchScores]);

  const handleScoreSubmit = useCallback(async (name, score) => {
    try {
      const res = await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, score }),
      });
      const updated = await res.json();
      setScores(updated);
    } catch {
      fetchScores();
    }
  }, [fetchScores]);

  return (
    <div style={{
      display: 'flex',
      gap: '24px',
      padding: '24px',
      alignItems: 'flex-start',
      minHeight: '100vh',
      background: '#0f172a',
    }}>
      <Game onScoreSubmit={handleScoreSubmit} />
      <Scoreboard scores={scores} />
    </div>
  );
}
