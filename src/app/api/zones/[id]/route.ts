import { HttpError, json, parseBody, userRoute } from '@/lib/http';
import { Zone } from '@/lib/models';
import { objectId, zoneUpdateSchema } from '@/lib/schemas';

type Context = { params: Promise<{ id: string }> };

async function find(params: Context['params']) {
  const id = objectId.safeParse((await params).id);
  const zone = id.success ? await Zone.findOne({ _id: id.data, archived: false, deleted: { $ne: true } }) : null;
  if (!zone) throw new HttpError(404, 'Zone not found');
  return zone;
}

/** Any edit marks the zone manual, so the EA stops updating it. */
export const PATCH = userRoute<Context>(async (request, { params }) => {
  const body = await parseBody(request, zoneUpdateSchema);
  const zone = await find(params);
  const statusChanged = body.status !== undefined && body.status !== zone.status;
  zone.set({ ...body, manual: true });
  if (zone.top <= zone.bottom) throw new HttpError(400, 'Top must be above bottom');
  if (body.level && zone.zoneId.startsWith('manual-')) zone.sourceTf = body.level;
  if (statusChanged) {
    const now = new Date();
    zone.set({
      touchedAt: body.status === 'fresh' ? null : (zone.touchedAt ?? (body.status === 'touched' ? now : null)),
      confirmedAt: body.status === 'confirmed' ? now : null,
      invalidatedAt: body.status === 'invalidated' ? now : null,
    });
  }
  await zone.save();
  return json({ zone });
});

/** Kept as a hidden marker, so the EA's next snapshot cannot bring the zone back. */
export const DELETE = userRoute<Context>(async (_request, { params }) => {
  const zone = await find(params);
  zone.deleted = true;
  await zone.save();
  return json({ ok: true });
});
