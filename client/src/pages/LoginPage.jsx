import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Clock, Lock, Moon, Sparkles, Sun } from 'lucide-react';
import { Logo } from '../components/Logo';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { isValidEmail } from '../utils/validation';

const SHOW_DEMO_LOGIN = import.meta.env.VITE_SHOW_DEMO_LOGIN === 'true';
const DEMO_EMAIL = 'demo@tempo.app';
const DEMO_PASSWORD = 'DemoPassword123!';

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
      setServerError(err.message || 'Invalid email or password. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFillDemo = () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setErrors({});
    setServerError('');
  };

  return (
    <main className="auth-centered-page">
      <button
        type="button"
        className="btn-icon auth-theme-toggle"
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      >
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="auth-centered-shell">
        <header className="auth-centered-head">
          <Logo size={32} />
          <h1 className="display-title auth-centered-title">Welcome back</h1>
          <p className="secondary auth-centered-sub">
            Sign in to continue to your personal workspace.
          </p>
        </header>

        <section className="card auth-centered-card" aria-label="Sign in form">
          <form onSubmit={handleSubmit} className="auth-form" noValidate>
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
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                }}
                placeholder="you@example.com"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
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
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                }}
                placeholder="Enter your password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
              />
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px 16px', marginTop: 4 }}
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          {SHOW_DEMO_LOGIN && (
            <>
              <div className="auth-demo-divider">or</div>
              <button
                type="button"
                className="btn btn-secondary"
                style={{ width: '100%', padding: '10px 16px' }}
                onClick={handleFillDemo}
                disabled={isSubmitting}
              >
                Try the demo account
              </button>
            </>
          )}
        </section>

        <div className="auth-chips" aria-label="Tempo highlights">
          <span className="auth-chip">
            <Sparkles size={12} aria-hidden="true" />
            Plain-English quick add
          </span>
          <span className="auth-chip">
            <Clock size={12} aria-hidden="true" />
            Live countdowns
          </span>
          <span className="auth-chip">
            <Lock size={12} aria-hidden="true" />
            Private by design
          </span>
        </div>

        <p className="auth-switch-link">
          New to Tempo?{' '}
          <Link to="/register">Create an account</Link>
        </p>
      </div>
    </main>
  );
}
