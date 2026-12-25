import { eaRoute, json, parseBody } from '@/lib/http';
import { Pair, Setting } from '@/lib/models';
import { heartbeatSchema } from '@/lib/schemas';

export const POST = eaRoute(async (request) => {
  const { broker, version, pairs } = await parseBody(request, heartbeatSchema);
  const now = new Date();
  if (pairs.length) {
    await Pair.bulkWrite(
      pairs.map((p) => ({
        updateOne: {
          filter: { _id: p.anchorId, broker, archived: false },
          update: { $set: { eaLastSeen: now, eaStatus: p.status, eaError: p.error } },
        },
      })),
    );
  }
  await Setting.updateOne(
    { key: 'eaLastSeen' },
    { $set: { value: JSON.stringify({ at: now.toISOString(), broker, version }) } },
    { upsert: true },
  );
  return json({ ok: true });
});
