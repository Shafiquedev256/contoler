'use client';

import { useState } from 'react';
import { usePolled } from '@/components/api';
import { price, utc } from '@/components/format';
import type { PairDto, ZoneDto } from '@/components/types';
import { Badge, Notice, PageHeader, Select } from '@/components/ui';

const TONE = { fresh: 'green', touched: 'amber', confirmed: 'blue', invalidated: 'gray' } as const;

export default function ZonesPage() {
  const [pair, setPair] = useState('');
  const [level, setLevel] = useState('');
  const [status, setStatus] = useState('');
  const [state, setState] = useState('active');
  const [archived, setArchived] = useState(false);

  const query = new URLSearchParams({ pair, level, status, state, archived: String(archived) });
  const { data, error } = usePolled<{ zones: ZoneDto[] }>(`/api/zones?${query}`);
  const pairs = usePolled<{ pairs: PairDto[] }>(`/api/pairs?archived=${archived}`, 60_000);

  return (
    <>
      <PageHeader title="Zones">
        <Select
          label="Pair"
          value={pair}
          onChange={setPair}
          options={[['', 'All pairs'], ...(pairs.data?.pairs ?? []).map((p): [string, string] => [p._id, p.symbol])]}
        />
        <Select label="Timeframe" value={level} onChange={setLevel} options={[['', 'D1 + H4'], ['D1', 'Daily'], ['H4', 'H4']]} />
        <Select
          label="Active or historical"
          value={state}
          onChange={(v) => {
            setState(v);
            setStatus('');
          }}
          options={[['active', 'Active'], ['historical', 'Historical'], ['all', 'All']]}
        />
        <Select
          label="Status"
          value={status}
          onChange={setStatus}
          options={[
            ['', 'Any status'],
            ['fresh', 'Fresh'],
            ['touched', 'Touched'],
            ['confirmed', 'Confirmed'],
            ['invalidated', 'Invalidated'],
          ]}
        />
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
      </PageHeader>
      <Notice error={error} loading={!data && !error} empty={data?.zones.length === 0 ? 'No zones match.' : undefined} />
      {data && data.zones.length > 0 && (
        <div className="card overflow-x-auto p-0">
          <table className="w-full">
            <thead>
              <tr>
                {['Pair', 'Zone', 'Top', 'Bottom', 'Status', 'From', 'Formed', 'Touched', 'Confirmed', 'Invalidated'].map(
                  (h) => (
                    <th key={h} className="th">
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {data.zones.map((z) => (
                <tr key={z._id}>
                  <td className="td font-medium">{z.symbol}</td>
                  <td className="td">
                    <Badge tone={z.direction === 'demand' ? 'green' : 'red'}>
                      {z.level} {z.direction}
                    </Badge>
                  </td>
                  <td className="td">{price(z.top, z.digits)}</td>
                  <td className="td">{price(z.bottom, z.digits)}</td>
                  <td className="td">
                    <Badge tone={TONE[z.status]}>{z.status}</Badge>
                  </td>
                  <td className="td">
                    {z.sourceTf} · {utc(z.candleTime)}
                  </td>
                  <td className="td">{utc(z.formedAt)}</td>
                  <td className="td">{utc(z.touchedAt)}</td>
                  <td className="td">{utc(z.confirmedAt)}</td>
                  <td className="td">{utc(z.invalidatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
