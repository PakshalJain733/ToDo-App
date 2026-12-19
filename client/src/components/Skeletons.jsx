export function TaskListSkeleton({ count = 4 }) {
  return (
    <div className="task-list" aria-busy="true" aria-label="Loading tasks">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="task-card"
          style={{ pointerEvents: 'none', padding: '16px' }}
        >
          <div className="skeleton" style={{ width: 22, height: 22, borderRadius: 7 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 9 }}>
            <div className="skeleton" style={{ width: `${55 + (i % 3) * 12}%`, height: 16 }} />
            <div className="skeleton" style={{ width: '38%', height: 12 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function InsightsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading insights">
      <div className="stats-grid">
        {[1, 2, 3].map((k) => (
          <div key={k} className="card stat-card">
            <div className="skeleton" style={{ width: '48%', height: 13 }} />
            <div className="skeleton" style={{ width: '36%', height: 34, marginTop: 10 }} />
            <div className="skeleton" style={{ width: '62%', height: 12, marginTop: 10 }} />
          </div>
        ))}
      </div>
      <div className="card" style={{ padding: 24, height: 300 }}>
        <div className="skeleton" style={{ width: '100%', height: '100%' }} />
      </div>
    </div>
  );
}
