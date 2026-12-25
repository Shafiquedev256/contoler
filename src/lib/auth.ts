import 'server-only';
import { cookies, headers } from 'next/headers';
import { randomToken, sha256 } from './crypto';
import { connectDb } from './db';
import { Session, Setting, Throttle, User } from './models';

export const SESSION_COOKIE = 'mssd_session';
const SESSION_DAYS = 14;

export async function createSession(userId: unknown): Promise<void> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await Session.create({ tokenHash: sha256(token), userId: userId as string, expiresAt });
  const proto = (await headers()).get('x-forwarded-proto');
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: proto?.split(',')[0] === 'https',
    path: '/',
    expires: expiresAt,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await connectDb();
    await Session.deleteOne({ tokenHash: sha256(token) });
  }
  jar.delete(SESSION_COOKIE);
}

export async function currentUser(): Promise<{ id: string; username: string } | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  await connectDb();
  const session = await Session.findOne({ tokenHash: sha256(token), expiresAt: { $gt: new Date() } }).lean();
  if (!session) return null;
  const user = await User.findById(session.userId).lean();
  return user ? { id: String(user._id), username: user.username } : null;
}

export async function hasOwner(): Promise<boolean> {
  await connectDb();
  return Boolean(await User.exists({}));
}

/**
 * One-time code that protects first-run setup, so a stranger who finds the URL
 * cannot claim the dashboard. It is only ever shown in the server log.
 */
export async function getSetupCode(): Promise<string> {
  await connectDb();
  const doc = await Setting.findOneAndUpdate(
    { key: 'setupCode' },
    { $setOnInsert: { value: randomToken(9) } },
    { upsert: true, returnDocument: 'after' },
  ).lean();
  console.log(`\n=== MSSD setup code: ${doc!.value} ===\n`);
  return doc!.value;
}

/** Returns false once `key` has used up its attempts inside the window. */
export async function allowAttempt(key: string, limit = 10, windowMs = 15 * 60_000): Promise<boolean> {
  await connectDb();
  await Throttle.deleteOne({ key, expiresAt: { $lte: new Date() } });
  const doc = await Throttle.findOneAndUpdate(
    { key },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date(Date.now() + windowMs) } },
    { upsert: true, returnDocument: 'after' },
  ).lean();
  return doc!.count <= limit;
}

export async function clearAttempts(key: string): Promise<void> {
  await Throttle.deleteOne({ key });
}
