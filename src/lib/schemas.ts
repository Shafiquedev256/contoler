import { z } from 'zod';
import { ALERT_TYPES, TIMEFRAMES, ZONE_LEVELS, ZONE_STATUSES } from './constants';

const id = z.string().min(1).max(200);
const price = z.number().finite().positive();
const epoch = z.number().int().min(0).max(4_102_444_800); // seconds, up to 2100
const symbol = z.string().min(1).max(32).regex(/^[^|\r\n]+$/);
const broker = z.string().min(1).max(100);
export const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid id');

const point = z.object({ time: epoch, serverTime: epoch.min(1), price });

export const anchorSchema = z
  .object({
    symbol,
    broker,
    digits: z.number().int().min(0).max(10),
    a: point,
    b: point,
    createdServerTime: epoch.min(1),
  })
  .refine((v) => v.b.serverTime > v.a.serverTime, { message: 'Point B must be later than point A' })
  .refine((v) => v.a.price !== v.b.price, { message: 'A and B need different prices' });

export const alertSchema = z.object({
  id,
  anchorId: objectId,
  timeframe: z.enum(TIMEFRAMES),
  type: z.enum(ALERT_TYPES),
  direction: z.enum(['bullish', 'bearish']),
  price: price.optional(),
  top: price.optional(),
  bottom: price.optional(),
  zoneId: id.optional(),
  candleTime: epoch,
  closedAt: epoch,
  late: z.boolean(),
});

/** Items are validated one by one so a single bad alert cannot block a batch. */
export const alertBatchSchema = z.object({ alerts: z.array(z.unknown()).max(200) });

export const zonesSchema = z.object({
  anchorId: objectId,
  zones: z
    .array(
      z.object({
        zoneId: id,
        level: z.enum(ZONE_LEVELS),
        sourceTf: z.enum(TIMEFRAMES),
        direction: z.enum(['demand', 'supply']),
        top: price,
        bottom: price,
        status: z.enum(ZONE_STATUSES),
        candleTime: epoch,
        createdAt: epoch,
        touchedAt: epoch,
        confirmedAt: epoch,
        invalidatedAt: epoch,
      }),
    )
    .max(5000),
});

const legEvent = z.object({
  kind: z.enum(['BOS', 'MSS']),
  dir: z.union([z.literal(1), z.literal(-1)]),
  level: z.number(),
  time: epoch,
});
const legTimeframe = z.object({
  bosUp: z.number().int(),
  bosDown: z.number().int(),
  mssUp: z.number().int(),
  mssDown: z.number().int(),
  swings: z.array(z.object({ label: z.enum(['HH', 'HL', 'LH', 'LL']), price, time: epoch })).max(100),
  events: z.array(legEvent).max(100),
});

export const legsSchema = z.object({
  anchorId: objectId,
  utcOffset: z.number().int().min(-86_400).max(86_400),
  legs: z
    .array(
      z.object({
        legId: id,
        direction: z.enum(['up', 'down']),
        impulsive: z.boolean(),
        open: z.boolean(),
        startTime: epoch,
        startPrice: price,
        endTime: epoch,
        endPrice: price,
        detail: z.partialRecord(z.enum(TIMEFRAMES), legTimeframe),
      }),
    )
    .max(2000),
});

export const heartbeatSchema = z.object({
  broker,
  version: z.string().max(20),
  pairs: z
    .array(z.object({ anchorId: objectId, status: z.enum(['ok', 'loading', 'error']), error: z.string().max(600) }))
    .max(500),
});

export const credentialsSchema = z.object({
  username: z.string().trim().min(3).max(64),
  password: z.string().min(10, 'Use at least 10 characters').max(200),
});

const colour = z.string().regex(/^#[0-9A-F]{6}$/i);

/** lines: [t1, p1, t2, p2, style, colour]; texts: [t, price, text, anchor, colour] */
export const drawingSchema = z.object({
  anchorId: objectId,
  timeframe: z.enum(TIMEFRAMES),
  lines: z.array(z.tuple([epoch, z.number(), epoch, z.number(), z.number().int(), colour])).max(2000),
  texts: z.array(z.tuple([epoch, z.number(), z.string().max(40), z.number().int(), colour])).max(2000),
});

const zoneFields = {
  level: z.enum(ZONE_LEVELS),
  direction: z.enum(['demand', 'supply']),
  top: price,
  bottom: price,
};

/** A zone added by hand. candleTime (seconds) is where it starts on the chart. */
export const zoneCreateSchema = z
  .object({ ...zoneFields, pairId: objectId, candleTime: epoch.min(1).optional() })
  .refine((v) => v.top > v.bottom, { message: 'Top must be above bottom' });

export const zoneUpdateSchema = z
  .object({ ...zoneFields, status: z.enum(ZONE_STATUSES) })
  .partial()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to change' });

const money = z.number().finite();

/** A trade as the phone sends it. Times are UTC seconds. */
export const tradeSchema = z
  .object({
    pairId: z.string().max(200),
    symbol,
    broker: z.string().max(100),
    digits: z.number().int().min(0).max(10),
    direction: z.enum(['long', 'short']),
    entry: price,
    stop: price,
    initialStop: price,
    target: price,
    lots: price,
    positions: z.number().int().min(1).max(1000),
    contractSize: price,
    risk: money.min(0),
    status: z.enum(['open', 'closed']),
    takenAt: epoch.min(1),
    closedAt: epoch.min(1).optional(),
    exit: price.optional(),
    profit: money.optional(),
    result: z.enum(['win', 'loss', 'breakeven']).optional(),
    note: z.string().max(2000),
  })
  .refine((v) => v.status === 'open' || (v.closedAt !== undefined && v.profit !== undefined && v.result !== undefined), {
    message: 'A closed trade needs closedAt, profit and result',
  });
