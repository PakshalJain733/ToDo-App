import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Lock, Moon, Sparkles, Sun } from 'lucide-react';
import { Logo } from '../components/Logo';
import { PasswordInput } from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { isValidEmail } from '../utils/validation';
import { getPasswordStrength } from '../utils/passwordStrength';

export function RegisterPage() {
  const { register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const strength = useMemo(() => getPasswordStrength(password), [password]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (!email.trim()) next.email = 'Email is required.';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (password.length < 8) next.password = 'Password must be at least 8 characters.';
    if (!confirmPassword) next.confirmPassword = 'Please confirm your password.';
    else if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';
    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    setErrors({});
    setServerError('');
    setIsSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.message || 'Could not create account.');
    } finally {
      setIsSubmitting(false);
    }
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
          <h1 className="display-title auth-centered-title">Create your account</h1>
          <p className="secondary auth-centered-sub">
            Start organizing your day with calm focus.
          </p>
        </header>

        <section className="card auth-centered-card" aria-label="Registration form">
          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            {serverError && (
              <div className="alert alert-error" role="alert">
                {serverError}
              </div>
            )}

            <div className="field">
              <label htmlFor="reg-name" className="field-label">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                className={`input ${errors.name ? 'input-error' : ''}`}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                }}
                placeholder="Your name"
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>

            <div className="field">
              <label htmlFor="reg-email" className="field-label">
                Email
              </label>
              <input
                id="reg-email"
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
              <label htmlFor="reg-password" className="field-label">
                Password
              </label>
              <PasswordInput
                id="reg-password"
                className={errors.password ? 'input-error' : ''}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                }}
                placeholder="At least 8 characters"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby="reg-pw-strength"
              />
              {password ? (
                <div id="reg-pw-strength" className="pw-strength" aria-live="polite">
                  <div className="pw-strength-bars" aria-hidden="true">
                    {[1, 2, 3, 4].map((step) => (
                      <span
                        key={step}
                        className={`pw-strength-bar ${
                          step <= strength.score ? `filled ${strength.tone}` : ''
                        }`}
                      />
                    ))}
                  </div>
                  <div className="pw-strength-meta">
                    <span>{strength.hint}</span>
                    <span className={`pw-strength-label ${strength.tone}`}>{strength.label}</span>
                  </div>
                </div>
              ) : null}
              {errors.password && <span className="field-error">{errors.password}</span>}
            </div>

            <div className="field">
              <label htmlFor="reg-confirm-password" className="field-label">
                Confirm password
              </label>
              <PasswordInput
                id="reg-confirm-password"
                className={errors.confirmPassword ? 'input-error' : ''}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (errors.confirmPassword) {
                    setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                  }
                }}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                aria-invalid={Boolean(errors.confirmPassword)}
              />
              {errors.confirmPassword && (
                <span className="field-error">{errors.confirmPassword}</span>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '11px 16px', marginTop: 4 }}
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </button>
          </form>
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
          Already have an account?{' '}
          <Link to="/login">Sign in</Link>
        </p>
      </div>
    </main>
  );
}
