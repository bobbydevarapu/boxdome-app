import React, { useEffect, useRef, useState } from 'react';
import { api } from './api';
import { Icon } from './Icon.jsx';

function PasswordField({ label, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const id = React.useId();

  return <div className="password-field">
    <label htmlFor={id}>{label}</label>
    <div className="password-control">
      <input {...inputProps} id={id} type={visible ? 'text' : 'password'} />
      <button type="button" className="password-toggle" aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-controls={id} onClick={() => setVisible(value => !value)}>
        <Icon name={visible ? 'hidden' : 'eye'} />
      </button>
    </div>
  </div>;
}

export function Dialog({ title, onClose, children, wide = false }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    const trigger = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus();
    };
  }, []);
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} className={wide ? 'dialog wide' : 'dialog'} aria-label={title}>
    <div className="dialog-inner">
      <div className="dialog-head"><h2>{title}</h2><button type="button" className="icon-button" aria-label="Close dialog" onClick={onClose}><Icon name="close" /></button></div>
      {children}
    </div>
  </dialog>;
}

export function AuthForm({ mode, setMode, onSession }) {
  const signup = mode === 'signup';
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const { confirmPassword, ...values } = Object.fromEntries(new FormData(event.currentTarget));
    if (signup && values.password !== confirmPassword) { setMessage('Passwords do not match.'); return; }
    setBusy(true);
    setMessage('');
    try {
      const data = await api(mode, { method: 'POST', body: { ...values, username: values.username.trim() } });
      if (!data.token) throw new Error('The server did not return a session.');
      onSession(data.token);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <form className="stack" onSubmit={submit}>
    <label>Username<input name="username" required autoComplete="username" autoFocus /></label>
    {signup && <label>Email<input type="email" name="email" autoComplete="email" required /></label>}
    <PasswordField label="Password" name="password" autoComplete={signup ? 'new-password' : 'current-password'} required minLength={signup ? 6 : undefined} />
    {signup && <PasswordField label="Confirm password" name="confirmPassword" autoComplete="new-password" required />}
    {message && <p role="alert" className="form-error">{message}</p>}
    <button className="button primary" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</button>
    <button className="text-button" type="button" disabled={busy} onClick={() => setMode(signup ? 'login' : 'signup')}>{signup ? 'Already have an account? Log in' : 'New to BoxDome? Create an account'}</button>
  </form>;
}

export function Profile({ token, user, onProfile }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [passwordVersion, setPasswordVersion] = useState(0);
  const [failedAvatar, setFailedAvatar] = useState('');
  async function update(path, body) {
    setBusy(true);
    setMessage('');
    try {
      const data = await api(path, { token, method: 'POST', body });
      if (path === 'update-profile-pic') onProfile({ ...user, profilePic: data.profilePic });
      else if (path !== 'change-password') onProfile(await api('user', { token }));
      setMessage(data.message || 'Saved.');
      return true;
    } catch (error) { setMessage(error.message); return false; }
    finally { setBusy(false); }
  }
  async function submit(event, path) {
    event.preventDefault();
    const form = event.currentTarget;
    const saved = await update(path, Object.fromEntries(new FormData(form)));
    if (saved && path === 'change-password') setPasswordVersion(version => version + 1);
  }
  if (!user) return <p role="status">Profile unavailable. Please try again shortly.</p>;
  return <div className="profile-layout">
    <form className="stack panel" onSubmit={event => submit(event, 'update-profile')}>
      <h2>Profile</h2>
      {user.profilePic && user.profilePic !== failedAvatar && <img className="profile-avatar" src={user.profilePic} alt="Your profile" onError={() => setFailedAvatar(user.profilePic)} />}
      <label>Profile picture<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {
        const file = event.target.files?.[0];
        if (!file) return;
        event.target.value = '';
        if (file.size > 1024 * 1024) { setMessage('Choose an image no larger than 1 MB.'); return; }
        const body = new FormData();
        body.set('profilePic', file);
        update('update-profile-pic', body);
      }} /><small>JPEG, PNG, or WebP up to 1 MB.</small></label>
      <label>Username<input name="username" autoComplete="username" defaultValue={user.username} required /></label>
      <label>Email<input type="email" name="email" autoComplete="email" defaultValue={user.email} required /></label>
      <button className="button primary" disabled={busy}>Save changes</button>
    </form>
    <form key={passwordVersion} className="stack panel" onSubmit={event => submit(event, 'change-password')}>
      <h2>Change password</h2>
      <PasswordField label="Current password" name="currentPassword" autoComplete="current-password" required />
      <PasswordField label="New password" name="newPassword" minLength={6} autoComplete="new-password" required />
      <button className="button quiet" disabled={busy}>Update password</button>
    </form>
    <p role="status">{message}</p>
  </div>;
}
