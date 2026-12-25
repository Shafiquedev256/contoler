import 'server-only';
import { NextResponse } from 'next/server';
import type { ZodType } from 'zod';
import { currentUser } from './auth';
import { safeEqual, sha256 } from './crypto';
import { connectDb } from './db';
import { Setting } from './models';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

export const text = (body: string, status = 200) =>
  new NextResponse(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });

function toResponse(err: unknown) {
  if (err instanceof HttpError) return json({ error: err.message }, err.status);
  console.error(err);
  return json({ error: 'Server error' }, 500);
}

export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    throw new HttpError(400, 'Body is not valid JSON');
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new HttpError(400, `${issue.path.join('.') || 'body'}: ${issue.message}`);
  }
  return result.data;
}

/** Blocks cross-site form posts and fetches against cookie-authenticated routes. */
export function assertSameOrigin(request: Request): void {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (!origin || !host || new URL(origin).host !== host) throw new HttpError(403, 'Cross-origin request refused');
}

type Handler<C> = (request: Request, context: C) => Promise<Response>;

/** Public route with shared error handling. */
export function route<C = unknown>(handler: Handler<C>): Handler<C> {
  return async (request, context) => {
    try {
      await connectDb();
      return await handler(request, context);
    } catch (err) {
      return toResponse(err);
    }
  };
}

/** Dashboard route: requires a session, and same origin for anything that writes. */
export function userRoute<C = unknown>(handler: Handler<C>): Handler<C> {
  return route<C>(async (request, context) => {
    if (request.method !== 'GET') assertSameOrigin(request);
    if (!(await currentUser())) throw new HttpError(401, 'Sign in required');
    return handler(request, context);
  });
}

/** EA route: requires the X-API-Key header. */
export function eaRoute<C = unknown>(handler: Handler<C>): Handler<C> {
  return route<C>(async (request, context) => {
    const key = request.headers.get('x-api-key') ?? '';
    const stored = await Setting.findOne({ key: 'apiKeyHash' }).lean();
    if (!key || !stored || !safeEqual(sha256(key), stored.value)) throw new HttpError(401, 'Invalid API key');
    return handler(request, context);
  });
}
