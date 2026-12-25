'use client';

import Link from 'next/link';
import { useState } from 'react';
import { api, usePolled } from '@/components/api';
import { ago, price, utc } from '@/components/format';
import type { PairDto } from '@/components/types';
import { Badge, Notice, PageHeader } from '@/components/ui';
import { EA_ONLINE_MS } from '@/lib/constants';

function status(p: PairDto) {
  if (p.archived) return <Badge>archived</Badge>;
  if (!p.eaLastSeen || Date.now() - new Date(p.eaLastSeen).getTime() > EA_ONLINE_MS)
    return <Badge tone="red">EA offline</Badge>;
  if (p.eaStatus === 'error') return <Badge tone="red">error</Badge>;
  if (p.eaStatus === 'loading') return <Badge tone="amber">loading history</Badge>;
  return <Badge tone="green">tracking</Badge>;
}

export default function PairsPage() {
  const [archived, setArchived] = useState(false);
  const [actionError, setActionError] = useState('');
  const { data, error, reload } = usePolled<{ pairs: PairDto[] }>(`/api/pairs?archived=${archived}`, 15_000);

  async function reset(p: PairDto) {
    const sure = window.confirm(
      `Reset the starting point for ${p.symbol}?\n\nIts zones and alerts are archived, and you will need to pick point A and B again on the chart.`,
    );
    if (!sure) return;
    try {
      await api(`/api/pairs/${p._id}/reset`, 'POST');
      setActionError('');
      reload();
    } catch (err) {
      setActionError((err as Error).message);
    }
  }

  return (
    <>
      <PageHeader title="Pairs">
        <label className="muted flex items-center gap-2">
          <input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} /> Archived
        </label>
      </PageHeader>
      <Notice
        error={actionError || error}
        loading={!data && !error}
        empty={
          data?.pairs.length === 0
            ? archived
              ? 'Nothing has been reset yet.'
              : 'No pairs yet. Attach the EA to a chart and select a Daily starting point.'
            : undefined
        }
      />
      <div className="grid gap-3 md:grid-cols-2">
        {data?.pairs.map((p) => (
          <article key={p._id} className="card space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Link href={`/pairs/${p._id}`} className="text-lg font-semibold hover:underline">
                {p.symbol}
              </Link>
              {status(p)}
            </div>
            <p className="muted">{p.broker}</p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-sm">
              <dt className="muted">Point A</dt>
              <dd>
                {price(p.a.price, p.digits)} · {p.a.time.slice(0, 10)}
              </dd>
              <dt className="muted">Point B</dt>
              <dd>
                {price(p.b.price, p.digits)} · {p.b.time.slice(0, 10)}
              </dd>
              <dt className="muted">Direction</dt>
              <dd>{p.b.price > p.a.price ? 'Up' : 'Down'} from A</dd>
              <dt className="muted">EA last seen</dt>
              <dd title={utc(p.eaLastSeen)}>{ago(p.eaLastSeen)}</dd>
              <dt className="muted">Active zones</dt>
              <dd>{p.activeZones}</dd>
            </dl>
            {p.eaError && !p.archived && <p className="text-sm text-rose-600">{p.eaError}</p>}
            <div className="flex gap-2 pt-1">
              <Link className="btn" href={`/pairs/${p._id}`}>
                Swing legs
              </Link>
              {!p.archived && (
                <button className="btn btn-danger" onClick={() => reset(p)}>
                  Reset anchor
                </button>
              )}
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
