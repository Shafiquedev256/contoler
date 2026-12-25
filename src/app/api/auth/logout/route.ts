import { destroySession } from '@/lib/auth';
import { json, userRoute } from '@/lib/http';

export const POST = userRoute(async () => {
  await destroySession();
  return json({ ok: true });
});
