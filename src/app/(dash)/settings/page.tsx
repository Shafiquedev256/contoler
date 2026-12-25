'use client';

import { useEffect, useState } from 'react';
import { api, usePolled } from '@/components/api';
import { ago } from '@/components/format';
import { PageHeader } from '@/components/ui';

export default function SettingsPage() {
  const { data, reload } = usePolled<{ hint: string | null; ea: { at: string; broker: string; version: string } | null }>(
    '/api/settings/api-key',
    30_000,
  );
  const [newKey, setNewKey] = useState('');
  const [message, setMessage] = useState('');
  const [origin, setOrigin] = useState('');
  useEffect(() => setOrigin(window.location.origin), []);

  async function generate() {
    if (data?.hint && !window.confirm('Create a new key? The EA stops working until you paste the new one.')) return;
    try {
      setNewKey((await api<{ key: string }>('/api/settings/api-key', 'POST')).key);
      reload();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  async function changePassword(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    try {
      await api('/api/auth/password', 'POST', Object.fromEntries(new FormData(form)));
      setMessage('Password changed.');
      form.reset();
    } catch (err) {
      setMessage((err as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="Settings" />
      <div className="space-y-4">
        <section className="card space-y-3">
          <h2 className="font-semibold">EA connection</h2>
          <ol className="list-decimal space-y-1 pl-5 text-sm">
            <li>
              In MT5 open Tools → Options → Expert Advisors, tick “Allow WebRequest”, and add{' '}
              <code className="font-mono">{origin}</code>
            </li>
            <li>
              Set the EA input <code className="font-mono">InpApiUrl</code> to <code className="font-mono">{origin}</code>
            </li>
            <li>
              Set <code className="font-mono">InpApiKey</code> to the key below.
            </li>
          </ol>
          <p className="muted">
            Current key: {data?.hint ?? 'none yet'} · EA last seen: {ago(data?.ea?.at)}
            {data?.ea ? ` (${data.ea.broker}, v${data.ea.version})` : ''}
          </p>
          {newKey && (
            <div className="rounded-lg bg-amber-50 p-3 text-sm dark:bg-amber-950">
              <p className="mb-1 font-medium">Copy this now. It is not shown again.</p>
              <code className="font-mono break-all select-all">{newKey}</code>
            </div>
          )}
          <button className="btn btn-primary" onClick={generate}>
            {data?.hint ? 'Replace API key' : 'Create API key'}
          </button>
        </section>
        <section className="card">
          <h2 className="mb-3 font-semibold">Change password</h2>
          <form onSubmit={changePassword} className="grid max-w-sm gap-2">
            <input className="field" type="password" name="current" placeholder="Current password" required autoComplete="current-password" />
            <input className="field" type="password" name="next" placeholder="New password (10+ characters)" required minLength={10} autoComplete="new-password" />
            <button className="btn">Change password</button>
          </form>
        </section>
        {message && <p className="card text-sm">{message}</p>}
      </div>
    </>
  );
}
