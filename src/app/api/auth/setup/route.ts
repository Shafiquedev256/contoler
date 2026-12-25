import { z } from 'zod';
import { allowAttempt, createSession, getSetupCode, hasOwner } from '@/lib/auth';
import { hashPassword, safeEqual } from '@/lib/crypto';
import { assertSameOrigin, HttpError, json, parseBody, route } from '@/lib/http';
import { Setting, User } from '@/lib/models';
import { credentialsSchema } from '@/lib/schemas';

const schema = credentialsSchema.extend({ setupCode: z.string().trim().min(1) });

export const POST = route(async (request) => {
  assertSameOrigin(request);
  if (await hasOwner()) throw new HttpError(409, 'Setup is already complete');
  if (!(await allowAttempt('setup', 20))) throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.');
  const { username, password, setupCode } = await parseBody(request, schema);
  if (!safeEqual(setupCode, await getSetupCode())) throw new HttpError(403, 'Wrong setup code');
  await User.init();
  try {
    const user = await User.create({ username, passwordHash: await hashPassword(password) });
    await Setting.deleteOne({ key: 'setupCode' });
    await createSession(user._id);
  } catch (err) {
    if ((err as { code?: number }).code === 11000) throw new HttpError(409, 'Setup is already complete');
    throw err;
  }
  return json({ ok: true }, 201);
});
