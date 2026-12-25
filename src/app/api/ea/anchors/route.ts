import { eaRoute, HttpError, parseBody, text } from '@/lib/http';
import { Pair } from '@/lib/models';
import { anchorSchema } from '@/lib/schemas';

export const POST = eaRoute(async (request) => {
  const body = await parseBody(request, anchorSchema);
  await Pair.init(); // the unique index must exist before the first insert
  const toPoint = (p: typeof body.a) => ({ time: new Date(p.time * 1000), serverTime: p.serverTime, price: p.price });
  try {
    const pair = await Pair.create({
      symbol: body.symbol,
      broker: body.broker,
      digits: body.digits,
      a: toPoint(body.a),
      b: toPoint(body.b),
      createdServerTime: body.createdServerTime,
    });
    return text(`OK|${pair._id}`, 201);
  } catch (err) {
    if ((err as { code?: number }).code === 11000) throw new HttpError(409, 'This pair already has a starting point');
    throw err;
  }
});
