'use client';

import { useParams } from 'next/navigation';
import { usePolled } from '@/components/api';
import { price, utc } from '@/components/format';
import type { LegDto, PairDto, Timeframe } from '@/components/types';
import { Badge, Notice, PageHeader } from '@/components/ui';

const LOWER: Timeframe[] = ['H4', 'H1', 'M30', 'M15', 'M5'];

/** Swing points and breaks in the order they happened. */
function sequence(d: NonNullable<LegDto['detail'][Timeframe]>, digits: number) {
  const when = (t: number) => utc(new Date(t * 1000).toISOString());
  return [
    ...(d.swings ?? []).map((s) => ({
      time: s.time,
      up: s.label === 'HH' || s.label === 'HL',
      text: s.label as string,
      title: `${when(s.time)} · ${price(s.price, digits)}`,
    })),
    ...d.events.map((e) => ({
      time: e.time,
      up: e.dir === 1,
      text: `${e.kind} ${e.dir === 1 ? '↑' : '↓'}`,
      title: `${when(e.time)} · level ${price(e.level, digits)}`,
    })),
  ].sort((a, b) => a.time - b.time);
}

export default function PairPage() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = usePolled<{ pair: PairDto; legs: LegDto[] }>(`/api/pairs/${id}`, 30_000);
  const digits = data?.pair.digits ?? 5;

  return (
    <>
      <PageHeader title={data ? `${data.pair.symbol} · Daily swing legs` : 'Daily swing legs'} />
      <Notice
        error={error}
        loading={!data && !error}
        empty={data && data.legs.length === 0 ? 'No legs received from the EA yet.' : undefined}
      />
      <div className="space-y-3">
        {data?.legs.map((leg) => (
          <details key={leg._id} className="card" open={leg.open}>
            <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm">
              <Badge tone={leg.direction === 'up' ? 'green' : 'red'}>{leg.direction === 'up' ? 'Up' : 'Down'} leg</Badge>
              <Badge tone="blue">{leg.impulsive ? 'impulsive' : 'corrective'}</Badge>
              {leg.open && <Badge tone="amber">in progress</Badge>}
              <span>
                {leg.startTime.slice(0, 10)} @ {price(leg.startPrice, digits)} → {leg.endTime.slice(0, 10)} @{' '}
                {price(leg.endPrice, digits)}
              </span>
            </summary>
            <div className="mt-3 space-y-3">
              {LOWER.map((tf) => {
                const d = leg.detail?.[tf];
                if (!d) return null;
                return (
                  <div key={tf}>
                    <p className="text-sm font-medium">
                      {tf}
                      <span className="muted ml-2">
                        BOS ↑{d.bosUp} ↓{d.bosDown} · MSS ↑{d.mssUp} ↓{d.mssDown}
                      </span>
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {sequence(d, digits).map((item, i) => (
                        <span key={i} title={item.title}>
                          <Badge tone={item.up ? 'green' : 'red'}>{item.text}</Badge>
                        </span>
                      ))}
                      {d.events.length === 0 && !d.swings?.length && (
                        <span className="muted">nothing confirmed inside this leg</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
