export default function Scoreboard({ scores }) {
  const medals = ['#fbbf24', '#94a3b8', '#b45309'];

  return (
    <div style={{
      width: 220,
      fontFamily: 'monospace',
      color: '#94a3b8',
      paddingTop: 2,
    }}>
      {/* Header */}
      <div style={{
        color: '#22d3ee',
        fontSize: 13,
        fontWeight: 'bold',
        letterSpacing: 2,
        borderBottom: '1px solid #334155',
        paddingBottom: 8,
        marginBottom: 10,
        textAlign: 'center',
      }}>
        TOP 10 SCORES
      </div>

      {scores.length === 0 ? (
        <div style={{ color: '#334155', fontSize: 13, textAlign: 'center', marginTop: 20 }}>
          no scores yet
        </div>
      ) : (
        <ol style={{ listStyle: 'none', padding: 0, margin: 0 }}>
          {scores.map((entry, i) => (
            <li
              key={i}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '5px 6px',
                borderRadius: 3,
                background: i === 0 ? 'rgba(34,211,238,0.06)' : 'transparent',
                borderLeft: i < 3 ? `2px solid ${medals[i]}` : '2px solid transparent',
                marginBottom: 3,
              }}
            >
              <span style={{ color: i < 3 ? medals[i] : '#64748b', fontSize: 12, width: 20 }}>
                {i + 1}.
              </span>
              <span style={{
                flex: 1,
                fontSize: 13,
                color: i === 0 ? '#f1f5f9' : '#94a3b8',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                marginLeft: 4,
              }}>
                {entry.name}
              </span>
              <span style={{
                color: i === 0 ? '#22d3ee' : '#64748b',
                fontSize: 13,
                fontWeight: i === 0 ? 'bold' : 'normal',
                marginLeft: 8,
              }}>
                {entry.score}
              </span>
            </li>
          ))}
        </ol>
      )}

    </div>
  );
}
