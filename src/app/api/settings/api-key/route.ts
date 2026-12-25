import { randomToken, sha256 } from '@/lib/crypto';
import { json, userRoute } from '@/lib/http';
import { Setting } from '@/lib/models';

const save = (key: string, value: string) => Setting.updateOne({ key }, { $set: { value } }, { upsert: true });

export const GET = userRoute(async () => {
  const hint = await Setting.findOne({ key: 'apiKeyHint' }).lean();
  const seen = await Setting.findOne({ key: 'eaLastSeen' }).lean();
  return json({ hint: hint?.value ?? null, ea: seen ? JSON.parse(seen.value) : null });
});

/** Creates a new key (the old one stops working). It is shown only once. */
export const POST = userRoute(async () => {
  const key = `mssd_${randomToken(24)}`;
  await save('apiKeyHash', sha256(key));
  await save('apiKeyHint', `mssd_…${key.slice(-4)}`);
  return json({ key }, 201);
});
