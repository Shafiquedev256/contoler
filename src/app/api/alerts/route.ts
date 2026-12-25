import { z } from 'zod';
import { ALERT_TYPES, TIMEFRAMES } from '@/lib/constants';
import { json, parseBody, userRoute } from '@/lib/http';
import { Alert } from '@/lib/models';
import { objectId } from '@/lib/schemas';

export const GET = userRoute(async (request) => {
  const q = new URL(request.url).searchParams;
  const archived = q.get('archived') === 'true';
  const filter: Record<string, unknown> = { archived };

  const pair = objectId.safeParse(q.get('pair'));
  if (pair.success) filter.pairId = pair.data;
  const type = ALERT_TYPES.find((t) => t === q.get('type'));
  if (type) filter.type = type;
  const timeframe = TIMEFRAMES.find((t) => t === q.get('timeframe'));
  if (timeframe) filter.timeframe = timeframe;
  if (q.get('unread') === 'true') filter.read = false;
  const since = new Date(q.get('since') ?? '');
  // $gte because a batch shares one timestamp; the caller drops repeats by id.
  if (!Number.isNaN(since.getTime())) filter.receivedAt = { $gte: since };

  const limit = Math.min(Math.max(Number(q.get('limit')) || 100, 1), 500);
  const [alerts, unread] = await Promise.all([
    Alert.find(filter).sort({ receivedAt: -1, closedAt: -1 }).limit(limit).lean(),
    Alert.countDocuments({ archived: false, read: false }),
  ]);
  return json({ alerts, unread });
});

const patch = z.union([
  z.object({ all: z.literal(true) }),
  z.object({ ids: z.array(objectId).min(1).max(500), read: z.boolean() }),
]);

export const PATCH = userRoute(async (request) => {
  const body = await parseBody(request, patch);
  if ('all' in body) await Alert.updateMany({ read: false, archived: false }, { $set: { read: true } });
  else await Alert.updateMany({ _id: { $in: body.ids } }, { $set: { read: body.read } });
  return json({ ok: true });
});
