import { HttpError, json, userRoute } from '@/lib/http';
import { Leg, Pair } from '@/lib/models';
import { objectId } from '@/lib/schemas';

export const GET = userRoute<{ params: Promise<{ id: string }> }>(async (_request, { params }) => {
  const id = objectId.safeParse((await params).id);
  const pair = id.success ? await Pair.findById(id.data).lean() : null;
  if (!pair) throw new HttpError(404, 'Pair not found');
  const legs = await Leg.find({ pairId: pair._id }).sort({ startTime: -1 }).limit(200).lean();
  return json({ pair, legs });
});
