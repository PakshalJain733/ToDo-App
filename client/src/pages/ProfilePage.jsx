import { useEffect, useState } from 'react';
import { Check, Lock, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { profileApi } from '../api/profile.api';
import { isValidEmail } from '../utils/validation';

export function ProfilePage() {
  const { user, setUser } = useAuth();

  // Basic details state
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [profileErrors, setProfileErrors] = useState({});
  const [profileMsg, setProfileMsg] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwErrors, setPwErrors] = useState({});
  const [pwMsg, setPwMsg] = useState(null);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
  }, [user]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (name.trim().length < 2) next.name = 'Name must be at least 2 characters.';
    if (!email.trim()) next.email = 'Email is required.';
    else if (!isValidEmail(email)) next.email = 'Enter a valid email address.';
    if (Object.keys(next).length > 0) {
      setProfileErrors(next);
      return;
    }

    setProfileErrors({});
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const res = await profileApi.update({ name: name.trim(), email: email.trim() });
      setUser(res.user);
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileMsg({ type: 'error', text: err.message || 'Could not update profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!currentPassword) next.currentPassword = 'Current password is required.';
    if (newPassword.length < 8) next.newPassword = 'New password must be at least 8 characters.';
    if (newPassword !== confirmPassword) next.confirmPassword = 'Passwords do not match.';
    if (Object.keys(next).length > 0) {
      setPwErrors(next);
      return;
    }

    setPwErrors({});
    setPwMsg(null);
    setSavingPw(true);
    try {
      await profileApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMsg({ type: 'success', text: 'Password changed successfully.' });
    } catch (err) {
      setPwMsg({ type: 'error', text: err.message || 'Could not change password.' });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div style={{ maxWidth: 640 }}>
      <header style={{ marginBottom: 24 }}>
        <h1 className="display-title">Profile &amp; Security</h1>
        <p className="today-meta">Manage your account details and password.</p>
      </header>

      <section className="card" style={{ padding: 24, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <User size={18} style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <h2 className="section-title">Account details</h2>
        </div>

        <form onSubmit={handleProfileSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }} noValidate>
          {profileMsg && (
            <div
              className={`alert ${profileMsg.type === 'success' ? 'alert-success' : 'alert-error'}`}
              role="status"
            >
              {profileMsg.type === 'success' && <Check size={16} />}
              {profileMsg.text}
            </div>
          )}

          <div className="field">
            <label htmlFor="profile-name" className="field-label">
              Full name
            </label>
            <input
              id="profile-name"
              type="text"
              className={`input ${profileErrors.name ? 'input-error' : ''}`}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {profileErrors.name && <span className="field-error">{profileErrors.name}</span>}
          </div>

          <div className="field">
            <label htmlFor="profile-email" className="field-label">
              Email address
            </label>
            <input
              id="profile-email"
              type="email"
              className={`input ${profileErrors.email ? 'input-error' : ''}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {profileErrors.email && <span className="field-error">{profileErrors.email}</span>}
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={savingProfile}>
              {savingProfile ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </section>

      <section className="card" style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
          <Lock size={18} style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <h2 className="section-title">Change password</h2>
        </div>

        <form onSubmit={handlePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 15 }} noValidate>
          {pwMsg && (
            <div
              className={`alert ${pwMsg.type === 'success' ? 'alert-success' : 'alert-error'}`}
              role="status"
            >
              {pwMsg.type === 'success' && <Check size={16} />}
              {pwMsg.text}
            </div>
          )}

          <div className="field">
            <label htmlFor="pw-current" className="field-label">
              Current password
            </label>
            <input
              id="pw-current"
              type="password"
              className={`input ${pwErrors.currentPassword ? 'input-error' : ''}`}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
            {pwErrors.currentPassword && (
              <span className="field-error">{pwErrors.currentPassword}</span>
            )}
          </div>

          <div className="field">
            <label htmlFor="pw-new" className="field-label">
              New password
            </label>
            <input
              id="pw-new"
              type="password"
              className={`input ${pwErrors.newPassword ? 'input-error' : ''}`}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />
            {pwErrors.newPassword && <span className="field-error">{pwErrors.newPassword}</span>}
          </div>

          <div className="field">
            <label htmlFor="pw-confirm" className="field-label">
              Confirm new password
            </label>
            <input
              id="pw-confirm"
              type="password"
              className={`input ${pwErrors.confirmPassword ? 'input-error' : ''}`}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
            {pwErrors.confirmPassword && (
              <span className="field-error">{pwErrors.confirmPassword}</span>
            )}
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={savingPw}>
              {savingPw ? 'Updating...' : 'Update password'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
