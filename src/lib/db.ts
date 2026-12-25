import 'server-only';
import mongoose from 'mongoose';

type Cache = { promise: Promise<typeof mongoose> | null };
const globalForDb = globalThis as unknown as { mssdDb?: Cache };
const cache: Cache = (globalForDb.mssdDb ??= { promise: null });

/** Connects once per server instance. MONGODB_URL is the only env variable used. */
export async function connectDb(): Promise<typeof mongoose> {
  if (!cache.promise) {
    const url = process.env.MONGODB_URL;
    if (!url) throw new Error('MONGODB_URL is not set. Add it to .env.local or your host settings.');
    cache.promise = mongoose.connect(url, { serverSelectionTimeoutMS: 8000 }).catch((err) => {
      cache.promise = null;
      throw err;
    });
  }
  return cache.promise;
}
