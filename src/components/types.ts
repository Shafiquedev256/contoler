import type { ALERT_TYPES, TIMEFRAMES, ZONE_LEVELS, ZONE_STATUSES } from '@/lib/constants';

export type Timeframe = (typeof TIMEFRAMES)[number];

export interface PairDto {
  _id: string;
  symbol: string;
  broker: string;
  digits: number;
  a: { time: string; price: number };
  b: { time: string; price: number };
  createdAt: string;
  archivedAt?: string;
  eaLastSeen?: string;
  eaStatus: string;
  eaError: string;
  archived: boolean;
  activeZones?: number;
}

export interface ZoneDto {
  _id: string;
  symbol: string;
  digits: number;
  level: (typeof ZONE_LEVELS)[number];
  sourceTf: Timeframe;
  direction: 'demand' | 'supply';
  top: number;
  bottom: number;
  status: (typeof ZONE_STATUSES)[number];
  candleTime: string;
  formedAt: string;
  touchedAt?: string;
  confirmedAt?: string;
  invalidatedAt?: string;
}

export interface AlertDto {
  _id: string;
  symbol: string;
  broker: string;
  digits: number;
  timeframe: Timeframe;
  type: (typeof ALERT_TYPES)[number];
  direction: 'bullish' | 'bearish';
  price?: number;
  top?: number;
  bottom?: number;
  candleTime: string;
  receivedAt: string;
  late: boolean;
  read: boolean;
}

export interface LegDto {
  _id: string;
  direction: 'up' | 'down';
  impulsive: boolean;
  open: boolean;
  startTime: string;
  startPrice: number;
  endTime: string;
  endPrice: number;
  detail: Partial<
    Record<
      Timeframe,
      {
        bosUp: number;
        bosDown: number;
        mssUp: number;
        mssDown: number;
        swings: { label: 'HH' | 'HL' | 'LH' | 'LL'; price: number; time: number }[];
        events: { kind: 'BOS' | 'MSS'; dir: 1 | -1; level: number; time: number }[];
      }
    >
  >;
}
