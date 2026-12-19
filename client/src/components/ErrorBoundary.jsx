import React from 'react';
import { Logo } from './Logo';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(_error) {
    // Kept quiet in production UI
  }

  render() {
    if (this.state.hasError) {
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
            color: 'var(--text-primary)',
          }}
        >
          <Logo size={36} />
          <h1 className="display-title" style={{ fontSize: '1.65rem' }}>
            Something went wrong
          </h1>
          <p className="secondary" style={{ maxWidth: 420 }}>
            {this.state.message}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => window.location.reload()}
          >
            Reload Tempo
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
