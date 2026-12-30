import { json, userRoute } from '@/lib/http';
import { Pair, Zone } from '@/lib/models';

export const GET = userRoute(async (request) => {
  const archived = new URL(request.url).searchParams.get('archived') === 'true';
  const pairs = await Pair.find({ archived }).sort({ symbol: 1, createdAt: -1 }).lean();
  const counts = await Zone.aggregate<{ _id: unknown; active: number }>([
    { $match: { pairId: { $in: pairs.map((p) => p._id) }, status: { $in: ['fresh', 'touched'] }, deleted: { $ne: true } } },
    { $group: { _id: '$pairId', active: { $sum: 1 } } },
  ]);
  const active = new Map(counts.map((c) => [String(c._id), c.active]));
  return json({ pairs: pairs.map((p) => ({ ...p, activeZones: active.get(String(p._id)) ?? 0 })) });
});
