import { json, userRoute } from '@/lib/http';
import { Trade } from '@/lib/models';
import { performance } from '@/lib/performance';

const seconds = (date?: Date | null) => (date ? Math.floor(date.getTime() / 1000) : undefined);

export const GET = userRoute(async () => {
  const found = await Trade.find().sort({ takenAt: -1 }).limit(5000).lean();
  const trades = found.map(({ _id, __v, tradeId, takenAt, closedAt, createdAt, updatedAt, ...t }) => ({
    ...t,
    id: tradeId,
    takenAt: seconds(takenAt),
    closedAt: seconds(closedAt),
  }));
  return json({ trades, performance: performance(found.filter((t) => t.status === 'closed')) });
});
