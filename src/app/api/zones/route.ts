import { randomUUID } from 'node:crypto';
import { ACTIVE_ZONE_STATUSES, ZONE_LEVELS, ZONE_STATUSES } from '@/lib/constants';
import { HttpError, json, parseBody, userRoute } from '@/lib/http';
import { Pair, Zone } from '@/lib/models';
import { objectId, zoneCreateSchema } from '@/lib/schemas';

export const GET = userRoute(async (request) => {
  const q = new URL(request.url).searchParams;
  const filter: Record<string, unknown> = {
    archived: q.get('archived') === 'true',
    deleted: { $ne: true },
  };

  const pair = objectId.safeParse(q.get('pair'));
  if (pair.success) filter.pairId = pair.data;
  const level = ZONE_LEVELS.find((l) => l === q.get('level'));
  if (level) filter.level = level;

  const status = ZONE_STATUSES.find((s) => s === q.get('status'));
  if (status) filter.status = status;
  else if (q.get('state') === 'active') filter.status = { $in: ACTIVE_ZONE_STATUSES };
  else if (q.get('state') === 'historical') filter.status = { $nin: ACTIVE_ZONE_STATUSES };

  // One pair's chart needs all of its zones.
  const limit = pair.success ? 5000 : 500;
  const zones = await Zone.find(filter).sort({ formedAt: -1 }).limit(limit).lean();
  return json({ zones });
});

export const POST = userRoute(async (request) => {
  const { pairId, candleTime, ...body } = await parseBody(request, zoneCreateSchema);
  const pair = await Pair.findOne({ _id: pairId, archived: false }).lean();
  if (!pair) throw new HttpError(404, 'Active pair not found');
  await Zone.init();
  const now = new Date();
  const zone = await Zone.create({
    ...body,
    zoneId: `manual-${randomUUID()}`,
    pairId: pair._id,
    symbol: pair.symbol,
    broker: pair.broker,
    digits: pair.digits,
    sourceTf: body.level,
    status: 'fresh',
    candleTime: candleTime ? new Date(candleTime * 1000) : now,
    formedAt: now,
    manual: true,
  });
  return json({ zone }, 201);
});
