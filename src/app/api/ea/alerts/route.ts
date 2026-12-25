import { eaRoute, json, parseBody } from '@/lib/http';
import { Alert, Pair } from '@/lib/models';
import { alertBatchSchema, alertSchema } from '@/lib/schemas';

/** Idempotent: the unique alertId means retries never create duplicates. */
export const POST = eaRoute(async (request) => {
  const { alerts } = await parseBody(request, alertBatchSchema);
  await Alert.init();

  const valid = [];
  let rejected = 0;
  for (const raw of alerts) {
    const result = alertSchema.safeParse(raw);
    if (result.success) valid.push(result.data);
    else {
      rejected++;
      console.warn('Rejected alert', result.error.issues[0], raw);
    }
  }

  const pairs = await Pair.find({ _id: { $in: valid.map((a) => a.anchorId) } }).lean();
  const byId = new Map(pairs.map((p) => [String(p._id), p]));
  const receivedAt = new Date();

  let accepted = 0;
  let duplicates = 0;
  for (const a of valid) {
    const pair = byId.get(a.anchorId.toLowerCase());
    if (!pair) {
      rejected++;
      continue;
    }
    const { id, anchorId, candleTime, closedAt, ...rest } = a;
    const result = await Alert.updateOne(
      { alertId: id },
      {
        $setOnInsert: {
          ...rest,
          pairId: anchorId,
          symbol: pair.symbol,
          broker: pair.broker,
          digits: pair.digits,
          candleTime: new Date(candleTime * 1000),
          closedAt: new Date(closedAt * 1000),
          receivedAt,
          read: false,
          archived: pair.archived,
        },
      },
      { upsert: true },
    );
    if (result.upsertedCount) accepted++;
    else duplicates++;
  }
  return json({ accepted, duplicates, rejected });
});
