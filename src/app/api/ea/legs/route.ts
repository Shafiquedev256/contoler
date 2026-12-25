import { eaRoute, json, parseBody } from '@/lib/http';
import { Leg, Pair } from '@/lib/models';
import { legsSchema } from '@/lib/schemas';

/** Full snapshot of what the lower timeframes did inside each Daily swing leg. */
export const PUT = eaRoute(async (request) => {
  const { anchorId, utcOffset, legs } = await parseBody(request, legsSchema);
  const pair = await Pair.findById(anchorId).lean();
  if (!pair || pair.archived) return json({ ignored: true });
  await Leg.init();

  if (legs.length) {
    await Leg.bulkWrite(
      legs.map(({ legId, startTime, endTime, detail, ...rest }) => {
        // Event times arrive in broker time.
        for (const tf of Object.values(detail))
          for (const item of [...(tf?.events ?? []), ...(tf?.swings ?? [])]) item.time -= utcOffset;
        return {
          updateOne: {
            filter: { legId },
            update: {
              $set: {
                ...rest,
                detail,
                pairId: pair._id,
                startTime: new Date(startTime * 1000),
                endTime: new Date(endTime * 1000),
              },
            },
            upsert: true,
          },
        };
      }),
    );
  }
  await Leg.deleteMany({ pairId: pair._id, legId: { $nin: legs.map((l) => l.legId) } });
  return json({ saved: legs.length });
});
