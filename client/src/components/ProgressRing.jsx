export function ProgressRing({ completed = 0, total = 0, size = 84, strokeWidth = 7 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = total > 0 ? Math.min(1, completed / total) : 0;
  const dashOffset = circumference * (1 - pct);
  const pctLabel = Math.round(pct * 100);

  return (
    <div
      style={{ display: 'flex', alignItems: 'center', gap: 14 }}
      aria-label={`${completed} of ${total} tasks completed (${pctLabel}%)`}
    >
      <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--ring-track)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 480ms cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span
            className="mono"
            style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--text-primary)' }}
          >
            {pctLabel}%
          </span>
        </div>
      </div>
      <div>
        <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
          {completed} of {total}
        </div>
        <div className="muted" style={{ fontSize: '0.8rem' }}>
          {total === 0 ? 'Nothing scheduled yet' : completed === total ? 'All done today' : 'completed today'}
        </div>
      </div>
    </div>
  );
}
