import { eaRoute, text } from '@/lib/http';
import { Pair } from '@/lib/models';

/**
 * Plain text keeps the MQL5 side simple:
 *   MSSD1
 *   anchorId|symbol|aServerTime|aPrice|bServerTime|bPrice|createdServerTime
 */
export const GET = eaRoute(async (request) => {
  const broker = new URL(request.url).searchParams.get('broker');
  // The EA asks for its own broker; the price server asks for every pair.
  const pairs = await Pair.find({ ...(broker && { broker }), archived: false }).sort({ symbol: 1 }).lean();
  const lines = pairs.map((p) =>
    [p._id, p.symbol, p.a.serverTime, p.a.price, p.b.serverTime, p.b.price, p.createdServerTime].join('|'),
  );
  return text(['MSSD1', ...lines].join('\n'));
});
