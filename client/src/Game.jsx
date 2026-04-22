import { useEffect, useRef, useState } from 'react';

const CELL = 20;
const COLS = 40;
const ROWS = 40;
const SIZE = 800;

const SPEEDS = [
  { label: 'SLOW',   ms: 220 },
  { label: 'NORMAL', ms: 150 },
  { label: 'FAST',   ms: 80  },
];

function randomPos(snake) {
  let p;
  do {
    p = {
      x: Math.floor(Math.random() * COLS),
      y: Math.floor(Math.random() * ROWS),
    };
  } while (snake.some((s) => s.x === p.x && s.y === p.y));
  return p;
}

const INIT_SNAKE = () => [
  { x: 22, y: 20 },
  { x: 21, y: 20 },
  { x: 20, y: 20 },
];

export default function Game({ onScoreSubmit }) {
  const canvasRef = useRef(null);
  const intervalRef = useRef(null);

  // All mutable game state lives in a ref so closures never go stale
  const gs = useRef({
    phase: 'idle',
    snake: INIT_SNAKE(),
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    food: { x: 30, y: 20 },
    score: 0,
  });

  // React state — only for rendering UI overlays
  const [phase, setPhase] = useState('idle');
  const [score, setScore] = useState(0);
  const [name, setName] = useState('');
  const [speedIndex, setSpeedIndex] = useState(1); // default NORMAL
  const speedIndexRef = useRef(1);

  // Keep a ref to onScoreSubmit so async callbacks don't go stale
  const onScoreSubmitRef = useRef(onScoreSubmit);
  useEffect(() => { onScoreSubmitRef.current = onScoreSubmit; }, [onScoreSubmit]);

  function draw() {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { snake, food } = gs.current;

    // Background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, SIZE, SIZE);

    // Grid lines
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= COLS; i++) {
      ctx.beginPath(); ctx.moveTo(i * CELL, 0); ctx.lineTo(i * CELL, SIZE); ctx.stroke();
    }
    for (let j = 0; j <= ROWS; j++) {
      ctx.beginPath(); ctx.moveTo(0, j * CELL); ctx.lineTo(SIZE, j * CELL); ctx.stroke();
    }

    // Food — bright red square with a small inset
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(food.x * CELL + 3, food.y * CELL + 3, CELL - 6, CELL - 6);

    // Snake — head is cyan, body is green
    snake.forEach((seg, i) => {
      ctx.fillStyle = i === 0 ? '#22d3ee' : '#22c55e';
      ctx.fillRect(seg.x * CELL + 1, seg.y * CELL + 1, CELL - 2, CELL - 2);
      // Draw eyes on head
      if (i === 0) {
        ctx.fillStyle = '#0f172a';
        const { x, y } = gs.current.dir;
        // Position eyes based on direction
        const ex = seg.x * CELL + CELL / 2 + (y !== 0 ? -4 : x * 4);
        const ey = seg.y * CELL + CELL / 2 + (x !== 0 ? -4 : y * 4);
        ctx.fillRect(ex - 2, ey - 2, 4, 4);
        const ex2 = seg.x * CELL + CELL / 2 + (y !== 0 ? 4 : x * 4);
        const ey2 = seg.y * CELL + CELL / 2 + (x !== 0 ? 4 : y * 4);
        ctx.fillRect(ex2 - 2, ey2 - 2, 4, 4);
      }
    });
  }

  function stopLoop() {
    clearTimeout(intervalRef.current);
    intervalRef.current = null;
  }

  function scheduleTick(ms) {
    intervalRef.current = setTimeout(tick, ms);
  }

  function startGame() {
    const g = gs.current;
    g.snake = INIT_SNAKE();
    g.dir = { x: 1, y: 0 };
    g.nextDir = { x: 1, y: 0 };
    g.food = randomPos(g.snake);
    g.score = 0;
    g.phase = 'playing';

    setScore(0);
    setName('');
    setPhase('playing');

    stopLoop();
    scheduleTick(SPEEDS[speedIndexRef.current].ms);
    draw();
  }

  function tick() {
    const g = gs.current;
    if (g.phase !== 'playing') return;

    g.dir = g.nextDir;
    const head = { x: g.snake[0].x + g.dir.x, y: g.snake[0].y + g.dir.y };

    // Wall or self collision
    if (
      head.x < 0 || head.x >= COLS ||
      head.y < 0 || head.y >= ROWS ||
      g.snake.some((s) => s.x === head.x && s.y === head.y)
    ) {
      g.phase = 'gameover';
      stopLoop();
      setScore(g.score);
      setPhase('gameover');
      draw();
      return;
    }

    g.snake.unshift(head);
    if (head.x === g.food.x && head.y === g.food.y) {
      g.score++;
      setScore(g.score);
      g.food = randomPos(g.snake);
    } else {
      g.snake.pop();
    }

    draw();
    scheduleTick(SPEEDS[speedIndexRef.current].ms);
  }

  async function submitScore() {
    const n = name.trim();
    const finalScore = gs.current.score;
    startGame();
    if (n) {
      await onScoreSubmitRef.current(n, finalScore);
    }
  }

  // Keyboard controls
  useEffect(() => {
    function onKey(e) {
      const g = gs.current;

      if (e.key === 'Enter') {
        if (g.phase === 'idle') startGame();
        return;
      }

      if (g.phase !== 'playing') return;

      const dirMap = {
        ArrowUp: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
      };
      const d = dirMap[e.key];
      if (!d) return;

      e.preventDefault();
      // Prevent 180-degree reversal
      if (d.x !== -g.dir.x || d.y !== -g.dir.y) {
        g.nextDir = d;
      }
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []); // stable: only uses gs ref and startGame (also ref-only)

  // Cleanup on unmount
  useEffect(() => () => stopLoop(), []);

  // Initial canvas draw
  useEffect(() => { draw(); }, []); // eslint-disable-line

  return (
    <div style={{ position: 'relative', display: 'inline-block', lineHeight: 0 }}>
      <canvas
        ref={canvasRef}
        width={SIZE}
        height={SIZE}
        style={{ display: 'block', border: '2px solid #334155' }}
      />

      {/* Score badge — visible only during gameplay, sits on canvas corner */}
      {phase === 'playing' && (
        <div style={{
          position: 'absolute',
          top: 10,
          left: 10,
          zIndex: 1,
          color: '#22d3ee',
          fontFamily: 'monospace',
          fontSize: 16,
          fontWeight: 'bold',
          background: 'rgba(0,0,0,0.55)',
          padding: '3px 10px',
          borderRadius: 4,
          pointerEvents: 'none',
        }}>
          Score: {score}
        </div>
      )}

        {/* Idle overlay */}
        {phase === 'idle' && (
          <Overlay>
            <AsciiSnake />
            <div style={{ height: 24 }} />
            <BigText>SNAKE</BigText>
            <div style={{ height: 32 }} />
            <SpeedSelector selected={speedIndex} onChange={(i) => { speedIndexRef.current = i; setSpeedIndex(i); }} />
            <div style={{ height: 24 }} />
            <Hint>[ Enter ] <span style={{ color: '#22c55e', fontWeight: 'bold' }}>START</span></Hint>
          </Overlay>
        )}

        {/* Game Over overlay */}
        {phase === 'gameover' && (
          <Overlay justify="space-evenly">
            {/* Title — upper section */}
            <div style={{ textAlign: 'center' }}>
              <BigText color="#ef4444">GAME OVER</BigText>
            </div>

            {/* Form — lower section */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <ScoreText>Score: {score}</ScoreText>
              <div style={{ height: 24 }} />
              <Hint>Enter your name:</Hint>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') submitScore(); }}
                placeholder="your name..."
                maxLength={20}
                style={{
                  background: '#1e293b',
                  border: '1px solid #475569',
                  color: '#f1f5f9',
                  padding: '8px 14px',
                  fontFamily: 'monospace',
                  fontSize: 16,
                  borderRadius: 4,
                  width: 220,
                  outline: 'none',
                  textAlign: 'center',
                }}
              />
              <button
                onClick={submitScore}
                style={{
                  background: '#22d3ee',
                  color: '#0f172a',
                  border: 'none',
                  padding: '10px 28px',
                  fontFamily: 'monospace',
                  fontSize: 15,
                  fontWeight: 'bold',
                  borderRadius: 4,
                  cursor: 'pointer',
                  letterSpacing: 1,
                }}
              >
                SUBMIT &amp; PLAY AGAIN
              </button>
              <Hint style={{ fontSize: 13, color: '#64748b' }}>(or press Enter)</Hint>
            </div>
          </Overlay>
        )}
    </div>
  );
}

function Overlay({ children, justify = 'center' }) {
  return (
    <div style={{
      position: 'absolute',
      inset: 0,
      background: 'rgba(0,0,0,0.82)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: justify,
      padding: '80px 0',
      lineHeight: 'normal',
    }}>
      {children}
    </div>
  );
}

function BigText({ children, color = '#22d3ee' }) {
  return (
    <div style={{
      color,
      fontFamily: 'monospace',
      fontSize: 52,
      fontWeight: 'bold',
      letterSpacing: 6,
    }}>
      {children}
    </div>
  );
}

function ScoreText({ children }) {
  return (
    <div style={{ color: '#f1f5f9', fontFamily: 'monospace', fontSize: 24, marginTop: 4 }}>
      {children}
    </div>
  );
}

function Hint({ children, style }) {
  return (
    <div style={{ color: '#94a3b8', fontFamily: 'monospace', fontSize: 16, marginTop: 10, ...style }}>
      {children}
    </div>
  );
}

function AsciiSnake() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const S = 16; // cell size

    // Snake body cells [col, row] — S-curve shape
    const body = [
      [7,1],[6,1],[5,1],[4,1],[3,1],[2,1], // top row →
      [1,1],[1,2],[1,3],                    // down left side
      [2,3],[3,3],[4,3],[5,3],[6,3],[7,3],  // bottom row →
    ];

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    body.forEach(([c, r], i) => {
      ctx.fillStyle = i === 0 ? '#22d3ee' : '#22c55e';
      ctx.fillRect(c * S + 1, r * S + 1, S - 2, S - 2);
    });

    // Eyes on head (facing right)
    const [hc, hr] = body[0];
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(hc * S + 10, hr * S + 3, 3, 3);
    ctx.fillRect(hc * S + 10, hr * S + 10, 3, 3);

    // Food dot
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(7 * S + 4, 3 * S + 4, S - 8, S - 8);
  }, []);

  return <canvas ref={ref} width={144} height={80} style={{ imageRendering: 'pixelated' }} />;
}

function SpeedSelector({ selected, onChange }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
      <div style={{ color: '#64748b', fontFamily: 'monospace', fontSize: 13, letterSpacing: 2 }}>SPEED</div>
      <div style={{ display: 'flex', gap: 8 }}>
        {SPEEDS.map((s, i) => (
          <button
            key={s.label}
            onClick={() => onChange(i)}
            style={{
              background: selected === i ? '#22d3ee' : 'transparent',
              color: selected === i ? '#0f172a' : '#64748b',
              border: `1px solid ${selected === i ? '#22d3ee' : '#334155'}`,
              padding: '6px 16px',
              fontFamily: 'monospace',
              fontSize: 13,
              fontWeight: 'bold',
              borderRadius: 4,
              cursor: 'pointer',
              letterSpacing: 1,
            }}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
