import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { Logo } from '../components/Logo';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { isValidEmail } from '../utils/validation';

export function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!email.trim()) next.email = 'Email is required.';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setErrors({});
    setServerError('');
    setIsSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err.message || 'Invalid email or password');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-aside" aria-hidden="true">
        <Logo size={32} light />
        <div>
          <h1>Calm focus, built around time.</h1>
          <p>
            Capture tasks in plain English, move through your day in quiet rhythm, and keep every
            note completely private to your account.
          </p>
        </div>
        <div style={{ fontSize: '0.84rem', opacity: 0.78 }}>
          Morning · Afternoon · Evening · Strictly yours
        </div>
      </aside>

      <main className="auth-form-side">
        <button
          type="button"
          className="btn-icon auth-theme-toggle"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="auth-card">
          <div style={{ marginBottom: 28 }}>
            <h2 className="display-title" style={{ marginBottom: 6 }}>
              Welcome back
            </h2>
            <p className="secondary">Sign in to continue to your personal workspace.</p>
          </div>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }} noValidate>
            {serverError && (
              <div className="alert alert-error" role="alert">
                {serverError}
              </div>
            )}

            <div className="field">
              <label htmlFor="login-email" className="field-label">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                className={`input ${errors.email ? 'input-error' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
              />
              {errors.email && <span className="field-error">{errors.email}</span>}
            </div>

            <div className="field">
              <label htmlFor="login-password" className="field-label">
                Password
              </label>
              <PasswordInput
                id="login-password"
                className={errors.password ? 'input-error' : ''}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="current-password"
              />
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px 16px', marginTop: 4 }}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="secondary" style={{ marginTop: 22, textAlign: 'center', fontSize: '0.9rem' }}>
            New to Tempo?{' '}
            <Link to="/register" style={{ color: 'var(--accent-text)', fontWeight: 600 }}>
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
