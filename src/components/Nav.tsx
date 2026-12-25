'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ALERT_LABELS } from '@/lib/constants';
import { api } from './api';
import type { AlertDto } from './types';

const LINKS = [
  ['/pairs', 'Pairs'],
  ['/zones', 'Zones'],
  ['/alerts', 'Alerts'],
  ['/settings', 'Settings'],
] as const;

const read = (key: string) => {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};
const write = (key: string, on: boolean) => {
  try {
    localStorage.setItem(key, on ? '1' : '0');
  } catch {
    /* storage blocked: the setting lasts until reload */
  }
};

export function Nav() {
  const path = usePathname();
  const [unread, setUnread] = useState(0);
  const [sound, setSound] = useState(false);
  const [notify, setNotify] = useState(false);
  const audio = useRef<AudioContext | null>(null);
  const prefs = useRef({ sound: false, notify: false });
  prefs.current = { sound, notify };

  const beep = () => {
    const ctx = (audio.current ??= new AudioContext());
    ctx.resume();
    for (const [at, freq] of [
      [0, 880],
      [0.18, 1175],
    ]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.2, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + 0.17);
    }
  };

  useEffect(() => {
    setSound(read('mssd.sound'));
    setNotify(read('mssd.notify') && 'Notification' in window && Notification.permission === 'granted');
  }, []);

  // Browsers keep audio suspended after a reload until the page is clicked.
  useEffect(() => {
    const unlock = () => {
      if (prefs.current.sound) (audio.current ??= new AudioContext()).resume();
    };
    window.addEventListener('pointerdown', unlock);
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  useEffect(() => {
    let newest: string | null = null;
    let first = true;
    let busy = false;
    const seen = new Set<string>();
    const poll = async () => {
      if (busy) return;
      busy = true;
      try {
        const since: string = newest ? `&since=${encodeURIComponent(newest)}` : '';
        const data = await api<{ alerts: AlertDto[]; unread: number }>(`/api/alerts?limit=20${since}`);
        setUnread(data.unread);
        const unseen = data.alerts.filter((a) => !seen.has(a._id));
        for (const a of unseen) seen.add(a._id);
        const fresh = first ? [] : unseen;
        if (data.alerts.length) newest = data.alerts[0].receivedAt;
        else if (first) newest = new Date(0).toISOString();
        first = false;
        if (fresh.length && prefs.current.sound) beep();
        if (prefs.current.notify)
          for (const a of fresh.slice(0, 5))
            new Notification(`${a.symbol} ${a.timeframe} · ${ALERT_LABELS[a.type]}`, {
              body: `${a.direction}${a.late ? ' (late)' : ''}`,
              tag: a._id,
            });
      } catch {
        /* the page itself reports errors */
      } finally {
        busy = false;
      }
    };
    poll();
    const timer = setInterval(poll, 6000);
    return () => clearInterval(timer);
  }, []);

  async function toggleNotify() {
    if (!('Notification' in window)) return alert('This browser does not support notifications.');
    const on = !notify && (await Notification.requestPermission()) === 'granted';
    setNotify(on);
    write('mssd.notify', on);
  }

  function toggleSound() {
    setSound(!sound);
    write('mssd.sound', !sound);
    if (!sound) beep(); // also unlocks audio, which needs a click
  }

  return (
    <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <nav className="flex gap-1">
          {LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${path.startsWith(href) ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : ''}`}
            >
              {label}
              {href === '/alerts' && unread > 0 && (
                <span className="ml-1.5 rounded-full bg-rose-600 px-1.5 text-xs text-white">{unread}</span>
              )}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex gap-2">
          <button className="btn" onClick={toggleSound}>
            Sound {sound ? 'on' : 'off'}
          </button>
          <button className="btn" onClick={toggleNotify}>
            Notify {notify ? 'on' : 'off'}
          </button>
          <button
            className="btn"
            onClick={() => api('/api/auth/logout', 'POST').then(() => window.location.assign('/login'))}
          >
            Sign out
          </button>
        </div>
      </div>
    </header>
  );
}
