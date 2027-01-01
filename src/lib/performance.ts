/** Totals over closed trades. Pure, so it can be checked on its own. */
export interface ClosedTrade {
  symbol: string;
  profit?: number | null;
  result?: string | null;
}

const round = (n: number) => Math.round(n * 100) / 100;

/** Breakeven trades count in neither rate. */
const rate = (part: number, wins: number, losses: number) => (wins + losses ? round((part / (wins + losses)) * 100) : 0);

function totals(trades: ClosedTrade[]) {
  const wins = trades.filter((t) => t.result === 'win').length;
  const losses = trades.filter((t) => t.result === 'loss').length;
  return {
    closed: trades.length,
    wins,
    losses,
    breakeven: trades.length - wins - losses,
    winRate: rate(wins, wins, losses),
    lossRate: rate(losses, wins, losses),
    profit: round(trades.reduce((sum, t) => sum + (t.profit ?? 0), 0)),
  };
}

export function performance(trades: ClosedTrade[]) {
  const bySymbol = new Map<string, ClosedTrade[]>();
  for (const t of trades) bySymbol.set(t.symbol, [...(bySymbol.get(t.symbol) ?? []), t]);
  const pairs = [...bySymbol]
    .map(([symbol, list]) => ({ symbol, ...totals(list) }))
    .sort((a, b) => b.profit - a.profit);
  return { ...totals(trades), pairs };
}
