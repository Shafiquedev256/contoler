'use client';

import { useState } from 'react';
import { api, usePolled } from '@/components/api';
import { price, utc } from '@/components/format';
import type { AlertDto, PairDto } from '@/components/types';
import { Badge, Notice, PageHeader, Select } from '@/components/ui';
import { ALERT_LABELS, ALERT_TYPES, TIMEFRAMES } from '@/lib/constants';

export default function AlertsPage() {
  const [pair, setPair] = useState('');
  const [type, setType] = useState('');
  const [timeframe, setTimeframe] = useState('');
  const [unread, setUnread] = useState(false);
  const [archived, setArchived] = useState(false);
  const [actionError, setActionError] = useState('');

  const query = new URLSearchParams({ pair, type, timeframe, unread: String(unread), archived: String(archived) });
  const { data, error, reload } = usePolled<{ alerts: AlertDto[] }>(`/api/alerts?${query}`, 5_000);
  const pairs = usePolled<{ pairs: PairDto[] }>(`/api/pairs?archived=${archived}`, 60_000);

  const mark = async (body: unknown) => {
    try {
      await api('/api/alerts', 'PATCH', body);
      setActionError('');
      reload();
    } catch (err) {
      setActionError((err as Error).message);
    }
  };

  return (
    <>
      <PageHeader title="Alerts">
        <Select
          label="Pair"
          value={pair}
          onChange={setPair}
          options={[['', 'All pairs'], ...(pairs.data?.pairs ?? []).map((p): [string, string] => [p._id, p.symbol])]}
        />
        <Select
          label="Type"
          value={type}
          onChange={setType}
          options={[['', 'All types'], ...ALERT_TYPES.map((t): [string, string] => [t, ALERT_LABELS[t]])]}
        />
        <Select
          label="Timeframe"
          value={timeframe}
          onChange={setTimeframe}
          options={[['', 'All timeframes'], ...TIMEFRAMES.slice(0, 2).map((t): [string, string] => [t, t])]}
        />
        <label className="muted flex items-center gap-2">
          <input type="checkbox" checked={unread} onChange={(e) => setUnread(e.target.checked)} /> Unread
        </label>
        <label className="muted flex items-center gap-2">
          <input
            type="checkbox"
            checked={archived}
            onChange={(e) => {
              setArchived(e.target.checked);
              setPair('');
            }}
          />
          Archived
        </label>
        <button className="btn" onClick={() => mark({ all: true })}>
          Mark all read
        </button>
      </PageHeader>
      <Notice
        error={actionError || error}
        loading={!data && !error}
        empty={data?.alerts.length === 0 ? 'No alerts match.' : undefined}
      />
      <ul className="space-y-2">
        {data?.alerts.map((a) => (
          <li key={a._id} className={`card flex flex-wrap items-center gap-2 py-3 ${a.read ? 'opacity-60' : 'border-l-4 border-l-emerald-500'}`}>
            <span className="font-semibold">{a.symbol}</span>
            <Badge>{a.timeframe}</Badge>
            <Badge tone={a.direction === 'bullish' ? 'green' : 'red'}>{a.direction}</Badge>
            <span className="text-sm font-medium">{ALERT_LABELS[a.type]}</span>
            <span className="text-sm">
              {a.top !== undefined
                ? `${price(a.bottom, a.digits)} – ${price(a.top, a.digits)}`
                : price(a.price, a.digits)}
            </span>
            {a.late && <Badge tone="amber">late</Badge>}
            <span className="muted ml-auto" title={`Received ${utc(a.receivedAt)}`}>
              candle {utc(a.candleTime)}
            </span>
            <button className="btn" onClick={() => mark({ ids: [a._id], read: !a.read })}>
              Mark {a.read ? 'unread' : 'read'}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
