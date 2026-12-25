import { z } from 'zod';
import { createSession, currentUser } from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/crypto';
import { HttpError, json, parseBody, userRoute } from '@/lib/http';
import { Session, User } from '@/lib/models';
import { credentialsSchema } from '@/lib/schemas';

const schema = z.object({ current: z.string().min(1).max(200), next: credentialsSchema.shape.password });

export const POST = userRoute(async (request) => {
  const body = await parseBody(request, schema);
  const me = await currentUser();
  const user = await User.findById(me!.id);
  if (!user || !(await verifyPassword(body.current, user.passwordHash)))
    throw new HttpError(403, 'Current password is wrong');
  user.passwordHash = await hashPassword(body.next);
  await user.save();
  await Session.deleteMany({ userId: user._id }); // signs out every other device
  await createSession(user._id);
  return json({ ok: true });
});
