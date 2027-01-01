import { HttpError, json, parseBody, userRoute } from '@/lib/http';
import { Trade } from '@/lib/models';
import { tradeSchema } from '@/lib/schemas';
import { savePerformance } from '@/lib/trades';

type Context = { params: Promise<{ id: string }> };

async function tradeId(params: Context['params']) {
  const { id } = await params;
  if (!/^[A-Za-z0-9-]{8,64}$/.test(id)) throw new HttpError(400, 'Invalid id');
  return id;
}

/** Creates or replaces. The phone makes the id, so sending the same trade twice is harmless. */
export const PUT = userRoute<Context>(async (request, { params }) => {
  const id = await tradeId(params);
  const { takenAt, closedAt, ...body } = await parseBody(request, tradeSchema);
  await Trade.init();
  // A reopened trade must lose its old close details.
  const empty = Object.fromEntries(
    (['closedAt', 'exit', 'profit', 'result'] as const)
      .filter((field) => (field === 'closedAt' ? closedAt : body[field]) === undefined)
      .map((field) => [field, 1]),
  );
  await Trade.updateOne(
    { tradeId: id },
    {
      $set: {
        ...body,
        takenAt: new Date(takenAt * 1000),
        ...(closedAt ? { closedAt: new Date(closedAt * 1000) } : {}),
      },
      ...(Object.keys(empty).length ? { $unset: empty } : {}),
    },
    { upsert: true },
  );
  await savePerformance();
  return json({ ok: true });
});

export const DELETE = userRoute<Context>(async (_request, { params }) => {
  await Trade.deleteOne({ tradeId: await tradeId(params) });
  await savePerformance();
  return json({ ok: true });
});
