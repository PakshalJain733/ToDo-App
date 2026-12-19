export function Logo({ size = 28, light = false, showWordmark = true }) {
  const bg = light ? 'rgba(250, 249, 246, 0.16)' : 'var(--accent)';
  const stroke = light ? '#FAF9F6' : 'var(--text-inverse)';
  const textColor = light ? '#FAF9F6' : 'var(--text-primary)';

  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <rect width="36" height="36" rx="10" fill={bg} />
        <circle cx="18" cy="18" r="10.5" stroke={stroke} strokeWidth="2.2" strokeOpacity="0.32" />
        <path
          d="M18 7.5A10.5 10.5 0 0 1 28.5 18"
          stroke={stroke}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M18 12v6l4.2 2.4"
          stroke={stroke}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {showWordmark && (
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 600,
            fontSize: size >= 32 ? '1.35rem' : '1.2rem',
            letterSpacing: '-0.02em',
            color: textColor,
          }}
        >
          Tempo
        </span>
      )}
    </span>
  );
}
