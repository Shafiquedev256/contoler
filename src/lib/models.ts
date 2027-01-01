import 'server-only';
import mongoose, { Schema, type InferSchemaType, type Model } from 'mongoose';
import { ALERT_TYPES, TIMEFRAMES, ZONE_LEVELS, ZONE_STATUSES } from './constants';

const userSchema = new Schema(
  {
    // Fixed value + unique index: version 1 has exactly one dashboard user.
    singleton: { type: String, default: 'owner', unique: true },
    username: { type: String, required: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true },
);

const sessionSchema = new Schema({
  tokenHash: { type: String, required: true, unique: true },
  userId: { type: Schema.Types.ObjectId, required: true },
  expiresAt: { type: Date, required: true, expires: 0 },
});

const settingSchema = new Schema({
  key: { type: String, required: true, unique: true },
  value: { type: String, required: true },
});

const throttleSchema = new Schema({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 },
});

const pointSchema = new Schema(
  {
    time: { type: Date, required: true }, // UTC
    serverTime: { type: Number, required: true }, // broker time, used by the EA
    price: { type: Number, required: true },
  },
  { _id: false },
);

/** A tracked pair together with its anchor. Resetting archives the document. */
const pairSchema = new Schema(
  {
    symbol: { type: String, required: true },
    broker: { type: String, required: true },
    digits: { type: Number, default: 5 },
    a: { type: pointSchema, required: true },
    b: { type: pointSchema, required: true },
    createdServerTime: { type: Number, required: true },
    archived: { type: Boolean, default: false },
    archivedAt: Date,
    eaLastSeen: Date,
    eaStatus: { type: String, default: '' },
    eaError: { type: String, default: '' },
  },
  { timestamps: true },
);
pairSchema.index({ broker: 1, symbol: 1 }, { unique: true, partialFilterExpression: { archived: false } });

const zoneSchema = new Schema(
  {
    zoneId: { type: String, required: true, unique: true },
    pairId: { type: Schema.Types.ObjectId, required: true, index: true },
    symbol: { type: String, required: true },
    broker: { type: String, required: true },
    digits: { type: Number, default: 5 },
    level: { type: String, enum: ZONE_LEVELS, required: true },
    sourceTf: { type: String, enum: TIMEFRAMES, required: true },
    direction: { type: String, enum: ['demand', 'supply'], required: true },
    top: { type: Number, required: true },
    bottom: { type: Number, required: true },
    status: { type: String, enum: ZONE_STATUSES, required: true },
    candleTime: { type: Date, required: true },
    formedAt: { type: Date, required: true },
    touchedAt: Date,
    confirmedAt: Date,
    invalidatedAt: Date,
    archived: { type: Boolean, default: false },
    // Set from the app. The EA's snapshot never overwrites or restores these.
    manual: { type: Boolean, default: false },
    deleted: { type: Boolean, default: false },
  },
  { timestamps: true },
);
zoneSchema.index({ archived: 1, formedAt: -1 });

const alertSchema = new Schema({
  alertId: { type: String, required: true, unique: true },
  pairId: { type: Schema.Types.ObjectId, required: true, index: true },
  symbol: { type: String, required: true },
  broker: { type: String, required: true },
  digits: { type: Number, default: 5 },
  timeframe: { type: String, enum: TIMEFRAMES, required: true },
  type: { type: String, enum: ALERT_TYPES, required: true },
  direction: { type: String, enum: ['bullish', 'bearish'], required: true },
  price: Number,
  top: Number,
  bottom: Number,
  zoneId: String,
  candleTime: { type: Date, required: true },
  closedAt: { type: Date, required: true },
  late: { type: Boolean, default: false },
  receivedAt: { type: Date, required: true },
  read: { type: Boolean, default: false },
  archived: { type: Boolean, default: false },
});
alertSchema.index({ archived: 1, receivedAt: -1 });
alertSchema.index({ archived: 1, read: 1 });

const legSchema = new Schema(
  {
    legId: { type: String, required: true, unique: true },
    pairId: { type: Schema.Types.ObjectId, required: true, index: true },
    direction: { type: String, enum: ['up', 'down'], required: true },
    impulsive: Boolean,
    open: Boolean,
    startTime: { type: Date, required: true },
    startPrice: { type: Number, required: true },
    endTime: { type: Date, required: true },
    endPrice: { type: Number, required: true },
    detail: Schema.Types.Mixed,
    archived: { type: Boolean, default: false },
  },
  { timestamps: true },
);

function model<S extends Schema>(name: string, schema: S): Model<InferSchemaType<S>> {
  return (mongoose.models[name] as Model<InferSchemaType<S>>) ?? mongoose.model(name, schema);
}

export const User = model('User', userSchema);
export const Session = model('Session', sessionSchema);
export const Setting = model('Setting', settingSchema);
export const Throttle = model('Throttle', throttleSchema);
export const Pair = model('Pair', pairSchema);
export const Zone = model('Zone', zoneSchema);
export const Alert = model('Alert', alertSchema);
export const Leg = model('Leg', legSchema);

/** A trade taken on the phone. The phone is the editor; this is its stored copy. */
const tradeSchema = new Schema(
  {
    tradeId: { type: String, required: true, unique: true },
    pairId: { type: String, default: '' },
    symbol: { type: String, required: true },
    broker: { type: String, default: '' },
    digits: { type: Number, default: 5 },
    direction: { type: String, enum: ['long', 'short'], required: true },
    entry: { type: Number, required: true },
    stop: { type: Number, required: true },
    initialStop: { type: Number, required: true },
    target: { type: Number, required: true },
    lots: { type: Number, required: true },
    positions: { type: Number, required: true },
    contractSize: { type: Number, required: true },
    risk: { type: Number, required: true },
    status: { type: String, enum: ['open', 'closed'], required: true },
    takenAt: { type: Date, required: true },
    closedAt: Date,
    exit: Number,
    profit: Number,
    result: { type: String, enum: ['win', 'loss', 'breakeven'] },
    note: { type: String, default: '' },
  },
  { timestamps: true },
);
tradeSchema.index({ takenAt: -1 });
export const Trade = model('Trade', tradeSchema);

/** Totals over the closed trades, rewritten after every trade change. */
const performanceSchema = new Schema(
  {
    key: { type: String, required: true, unique: true },
    closed: Number,
    wins: Number,
    losses: Number,
    breakeven: Number,
    winRate: Number,
    lossRate: Number,
    profit: Number,
    pairs: { type: Schema.Types.Mixed, default: [] },
  },
  { timestamps: true },
);
export const Performance = model('Performance', performanceSchema);

/** The EA's chart objects for one pair and timeframe, stored as sent. */
const drawingSchema = new Schema({
  pairId: { type: Schema.Types.ObjectId, required: true },
  timeframe: { type: String, enum: TIMEFRAMES, required: true },
  lines: { type: Schema.Types.Mixed, default: [] },
  texts: { type: Schema.Types.Mixed, default: [] },
});
drawingSchema.index({ pairId: 1, timeframe: 1 }, { unique: true });
export const Drawing = model('Drawing', drawingSchema);
