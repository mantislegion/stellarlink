import { useState } from 'react';

export function AppLockScreen({ onUnlock, systemName }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  function submit(event) {
    event.preventDefault();
    if (onUnlock(pin.trim() || pin)) {
      setPin('');
      setError('');
    } else {
      setError('Incorrect PIN or password. Try again.');
      setPin('');
    }
  }
  return (
    <main className="welcome-screen">
      <form className="welcome-copy app-lock-card" onSubmit={submit}>
        <span className="brand-star" aria-hidden="true">
          ✦
        </span>
        <h1>{systemName}</h1>
        <p className="muted">
          Stellarlink is locked. Enter your PIN or password to continue.
        </p>
        <label className="app-lock-field">
          <span>PIN or password</span>
          <input
            type="password"
            autoComplete="current-password"
            autoFocus
            value={pin}
            onChange={(event) => setPin(event.target.value)}
            aria-label="App PIN or password"
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="primary-button" type="submit" disabled={!pin}>
          Unlock
        </button>
        <small className="welcome-foot">
          Your data is stored unencrypted on this device; device lock and
          filesystem protections apply.
        </small>
      </form>
    </main>
  );
}
