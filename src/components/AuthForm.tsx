'use client';

import { useState } from 'react';
import { api } from './api';

export function AuthForm({ mode }: { mode: 'login' | 'setup' }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const setup = mode === 'setup';

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api(`/api/auth/${mode}`, 'POST', Object.fromEntries(new FormData(event.currentTarget)));
      window.location.assign(setup ? '/settings' : '/pairs');
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto mt-16 max-w-sm px-4">
      <form onSubmit={submit} className="card space-y-3">
        <h1 className="text-lg font-semibold">{setup ? 'Create your account' : 'Sign in'}</h1>
        {setup && (
          <>
            <p className="muted">
              The setup code is printed in the server log (your terminal, or your host’s function logs). Refresh this
              page if you do not see it.
            </p>
            <input className="field" name="setupCode" placeholder="Setup code" required autoComplete="off" />
          </>
        )}
        <input className="field" name="username" placeholder="Username" required autoComplete="username" />
        <input
          className="field"
          name="password"
          type="password"
          placeholder={setup ? 'Password (10+ characters)' : 'Password'}
          required
          minLength={setup ? 10 : 1}
          autoComplete={setup ? 'new-password' : 'current-password'}
        />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>
          {setup ? 'Create account' : 'Sign in'}
        </button>
      </form>
    </main>
  );
}
