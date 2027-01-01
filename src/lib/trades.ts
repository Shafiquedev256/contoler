import 'server-only';
import { Performance, Trade } from './models';
import { performance } from './performance';

export async function savePerformance() {
  const closed = await Trade.find({ status: 'closed' }, { symbol: 1, profit: 1, result: 1 }).lean();
  const stats = performance(closed);
  await Performance.init();
  await Performance.updateOne({ key: 'all' }, { $set: stats }, { upsert: true });
  return stats;
}
