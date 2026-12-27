import { eaRoute, json, parseBody } from '@/lib/http';
import { Drawing, Pair } from '@/lib/models';
import { drawingSchema } from '@/lib/schemas';

export const PUT = eaRoute(async (request) => {
  const { anchorId, timeframe, lines, texts } = await parseBody(request, drawingSchema);
  const pair = await Pair.findById(anchorId).lean();
  if (!pair || pair.archived) return json({ ignored: true });
  await Drawing.init();
  await Drawing.updateOne({ pairId: pair._id, timeframe }, { $set: { lines, texts } }, { upsert: true });
  return json({ saved: lines.length + texts.length });
});
