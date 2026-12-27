import { TIMEFRAMES } from '@/lib/constants';
import { HttpError, json, userRoute } from '@/lib/http';
import { Drawing } from '@/lib/models';
import { objectId } from '@/lib/schemas';

export const GET = userRoute<{ params: Promise<{ id: string }> }>(async (request, { params }) => {
  const id = objectId.safeParse((await params).id);
  const timeframe = TIMEFRAMES.find((t) => t === new URL(request.url).searchParams.get('tf'));
  if (!id.success || !timeframe) throw new HttpError(400, 'A pair id and timeframe are required');
  const drawing = await Drawing.findOne({ pairId: id.data, timeframe }).lean();
  return json({ lines: drawing?.lines ?? [], texts: drawing?.texts ?? [] });
});
