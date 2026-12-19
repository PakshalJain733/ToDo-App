import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '../components/Logo';

export function NotFoundPage() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        textAlign: 'center',
        gap: 14,
        background: 'var(--bg-canvas)',
      }}
    >
      <Logo size={36} />
      <span className="mono muted" style={{ fontSize: '0.82rem', letterSpacing: '0.08em' }}>
        404 · PAGE NOT FOUND
      </span>
      <h1 className="display-title">This page slipped off your list.</h1>
      <p className="secondary" style={{ maxWidth: 400 }}>
        Let&rsquo;s get you back to Today so you can stay focused on what matters.
      </p>
      <Link to="/" className="btn btn-primary" style={{ marginTop: 6 }}>
        <ArrowLeft size={16} />
        Back to Today
      </Link>
    </div>
  );
}
