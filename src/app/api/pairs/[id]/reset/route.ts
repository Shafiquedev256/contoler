import { HttpError, json, userRoute } from '@/lib/http';
import { Alert, Leg, Pair, Zone } from '@/lib/models';
import { objectId } from '@/lib/schemas';

/** Resetting an anchor archives everything produced by the old analysis. */
export const POST = userRoute<{ params: Promise<{ id: string }> }>(async (_request, { params }) => {
  const id = objectId.safeParse((await params).id);
  const pair = id.success
    ? await Pair.findOneAndUpdate(
        { _id: id.data, archived: false },
        { $set: { archived: true, archivedAt: new Date() } },
      ).lean()
    : null;
  if (!pair) throw new HttpError(404, 'Active pair not found');
  await Promise.all(
    [Zone, Alert, Leg].map((m) => (m as typeof Zone).updateMany({ pairId: pair._id }, { $set: { archived: true } })),
  );
  return json({ ok: true });
});
