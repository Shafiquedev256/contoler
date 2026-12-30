import { eaRoute, json, parseBody } from '@/lib/http';
import { Pair, Zone } from '@/lib/models';
import { zonesSchema } from '@/lib/schemas';

const date = (seconds: number) => (seconds > 0 ? new Date(seconds * 1000) : null);

/** Full snapshot of a pair's zones; zones no longer produced are removed. */
export const PUT = eaRoute(async (request) => {
  const { anchorId, zones } = await parseBody(request, zonesSchema);
  const pair = await Pair.findById(anchorId).lean();
  if (!pair || pair.archived) return json({ ignored: true });
  await Zone.init();

  // Zones edited or deleted in the app are left as the user set them.
  const locked = new Set<string>(
    await Zone.find({ pairId: pair._id, $or: [{ manual: true }, { deleted: true }] }).distinct('zoneId'),
  );
  const open = zones.filter((z) => !locked.has(z.zoneId));

  if (open.length) {
    await Zone.bulkWrite(
      open.map(({ zoneId, createdAt, candleTime, touchedAt, confirmedAt, invalidatedAt, ...rest }) => ({
        updateOne: {
          filter: { zoneId },
          update: {
            $set: {
              ...rest,
              pairId: pair._id,
              symbol: pair.symbol,
              broker: pair.broker,
              digits: pair.digits,
              candleTime: new Date(candleTime * 1000),
              formedAt: new Date(createdAt * 1000),
              touchedAt: date(touchedAt),
              confirmedAt: date(confirmedAt),
              invalidatedAt: date(invalidatedAt),
            },
          },
          upsert: true,
        },
      })),
    );
  }
  await Zone.deleteMany({
    pairId: pair._id,
    zoneId: { $nin: zones.map((z) => z.zoneId) },
    manual: { $ne: true },
    deleted: { $ne: true },
  });
  return json({ saved: open.length });
});
