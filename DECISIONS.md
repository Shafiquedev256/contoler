# Rule decisions to check

Your brief asks for ambiguities to be raised. You asked me not to stop for questions, so this is
how each one was decided. Please compare these with your manual analysis.

## Structure
1. **Same candle confirms and breaks.** If one candle confirms a high and closes below the protected low, the high is labelled and the MSS fires on that candle.
2. **After an MSS**, the new protected level is the furthest point (wick included) reached since the old protected level.
3. **Which way a Daily leg is going inside a range:** the swing-confirmation rule is applied (a close beyond the far side of the extreme candle turns the leg), without labelling anything.

## Zones
4. **"Two HH/HL pairs"** means two internal BOS in the zone's direction inside the higher-timeframe leg. An internal reversal in between does not reset the count.
5. **"Final leg"** starts at the low of the last internal BOS before the higher-timeframe candle closed.
6. **Zone candle:** the last opposite-colour candle at or before that low (the low candle itself counts), looking back at most 30 candles.
7. Only **BOS** creates zones, not MSS. An H4 BOS must point the same way as the current Daily leg.
8. **Touch** = a closed M5 candle whose wick reaches the zone after it formed.
9. **Active** = fresh or touched. **Historical** = confirmed or invalidated.

## 15M confirmation
10. After the touch: reaction low, then a swing high (confirmed by the same rule as structure), then a pullback that holds above the low, then a 15M close above that high. A new low restarts the sequence.

## Alerts and data
11. Alerts are sent only for candles that close after the starting point was saved. "Late" means detected more than 15 minutes after the candle closed (`InpLateMinutes`).
12. Swing legs keep the newest 30 swings and 30 breaks per lower timeframe, for the newest 60 Daily legs.
13. One EA scans all pairs (your change to the brief). Pairs are kept per broker server name.

## Known limits
- **Not yet compiled in MetaEditor.** It was not available to me. If F7 reports errors, send me the error list.
- **Not yet checked against your charts.** Testing used synthetic price data, so the acceptance steps in your brief (markings and zones match your analysis; a demo account on several pairs) are still yours to run.
- **UTC and daylight saving:** today's broker offset is applied to all dates, so older times can be one hour off on brokers that change clocks.
- **Slow server:** MT5 web requests block the EA while they run (up to 7 seconds each). It sends at most one per second and backs off when the server is down.
- **One dashboard user.** After 100 sign-in attempts in 15 minutes, sign-in pauses for everyone.
