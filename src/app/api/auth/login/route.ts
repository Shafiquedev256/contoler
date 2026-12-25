import { z } from 'zod';
import { allowAttempt, clearAttempts, createSession } from '@/lib/auth';
import { verifyPassword } from '@/lib/crypto';
import { assertSameOrigin, HttpError, json, parseBody, route } from '@/lib/http';
import { User } from '@/lib/models';

const schema = z.object({ username: z.string().trim().min(1).max(64), password: z.string().min(1).max(200) });

export const POST = route(async (request) => {
  assertSameOrigin(request);
  const { username, password } = await parseBody(request, schema);
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  const key = `login:${ip}`;
  // The second, IP-independent limit holds even if x-forwarded-for is forged.
  if (!(await allowAttempt(key)) || !(await allowAttempt('login:all', 100))) throw new HttpError(429, 'Too many attempts. Try again in 15 minutes.');
  const user = await User.findOne({ username }).lean();
  if (!user || !(await verifyPassword(password, user.passwordHash)))
    throw new HttpError(401, 'Wrong username or password');
  await clearAttempts(key);
  await createSession(user._id);
  return json({ ok: true });
});
