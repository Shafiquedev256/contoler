import { ACTIVE_ZONE_STATUSES, ZONE_LEVELS, ZONE_STATUSES } from '@/lib/constants';
import { json, userRoute } from '@/lib/http';
import { Zone } from '@/lib/models';
import { objectId } from '@/lib/schemas';

export const GET = userRoute(async (request) => {
  const q = new URL(request.url).searchParams;
  const filter: Record<string, unknown> = { archived: q.get('archived') === 'true' };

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
