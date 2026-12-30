# Setup and user guide

Two parts: the web app (`mssd-web.zip`) and the EA (`MSSD_Scanner.mq5`).
Set up the web app first, because the EA needs its address and an API key.

## 1. Web app

Needs Node.js 20.9 or newer and a MongoDB Atlas cluster.

**Atlas:** create a cluster and a database user, then copy the connection string.
Put a database name in it, for example `...mongodb.net/mssd?retryWrites=true&w=majority`.
Under *Network Access*, allow your server's IP. Vercel has no fixed IP, so there you need `0.0.0.0/0` (use a strong database password).

**Deploy on Vercel:** push the unzipped folder to a Git repository, import it, add the single
environment variable `MONGODB_URL`, and deploy.

**Or run it yourself:**

    cp .env.example .env.local     # then edit MONGODB_URL
    npm install
    npm run build
    npm start

The EA needs HTTPS in production, so put a self-hosted copy behind a TLS proxy.

**First run (do this straight after deploying):**

1. Open the site. It shows *Create your account* and asks for a setup code.
2. Read the code from the server log (your terminal, or Vercel → project → Logs).
3. Create your account. You land on *Settings*.
4. Press **Create API key** and copy it. It is shown once.

Forgot the password? Delete the `users` collection in Atlas and run first-run setup again.

## 2. EA

1. In MT5: *File → Open Data Folder*, then copy `MSSD_Scanner.mq5` into `MQL5/Experts/`.
2. Open it in MetaEditor and press **F7** to compile.
3. *Tools → Options → Expert Advisors*: tick **Allow WebRequest for listed URL** and add your web app address, e.g. `https://my-app.vercel.app`.
4. *Tools → Options → Charts*: set **Max bars in chart** to **Unlimited**, then restart MT5. M5 history from point A needs it.
5. Open one chart, drag the EA onto it, and set the inputs `InpApiUrl` and `InpApiKey`.

## 3. Daily use

**Adding a pair**

1. Open that pair on the chart that runs the EA (change the chart's symbol).
2. Press **Select Daily Starting Point**. The chart switches to D1.
3. Click near the low or high of the candle for point A, then click the candle for point B.
4. Check the summary and press *Yes*.

Repeat for each pair. **One chart with the EA scans every saved pair.** You can then switch that
chart to whichever pair you want to look at. If you attach the EA to more charts, only one scans
and sends; the others just draw.

**What you see:** HH, HL, LH, LL, BOS (solid line) and MSS (dashed line) for the chart's
timeframe, and D1 and H4 zones on every timeframe. **Show historical zones** toggles faded
confirmed and invalidated zones. Colours, label size and per-timeframe switches are inputs.

**Dashboard:** *Pairs* (anchors, EA last seen, errors, reset, swing legs), *Zones*, *Alerts*.
Sound and browser notifications are the buttons at the top. They work while the site is open in a tab.

**Changing a starting point:** press *Reset anchor* on the Pairs page. Old zones and alerts are
archived. Within a minute the EA shows the select button again for that pair.

## 4. Test mode (Strategy Tester)

No web calls are made. Set `InpTestPointA` and `InpTestPointB` to two Daily candle dates, and
start the test after point B. Alerts are written to `MQL5/Files/MSSD/test_alerts_<symbol>.jsonl`
inside the **tester agent's** folder. The tester preloads only a limited amount of history, so if
it reports that history does not reach point A, choose a point A closer to the test start.

## 5. VPS setup

The EA runs only while MT5 is running.

1. Rent a Windows VPS (2 vCPU and 4 GB RAM is a sensible start), ideally near your broker's server.
2. Install your broker's MT5, log in with *Save password* ticked, and repeat section 2.
3. Leave the EA chart open and turn **Algo Trading** on. The EA never trades.
4. Put an MT5 shortcut in the Windows Startup folder (`Win+R`, `shell:startup`) and set up automatic Windows sign-in so it returns after a reboot.
5. When leaving Remote Desktop, **disconnect** (close the window). Do not sign out.
6. Check the *Pairs* page now and then: *EA last seen* should be under a minute or two.

## 6. Troubleshooting

| Message | Fix |
|---|---|
| Allow ... in WebRequest | Section 2, step 3. The address must match `InpApiUrl`. |
| API key rejected | Paste the current key into `InpApiKey`. |
| history does not reach point A | Max bars = Unlimited, open that pair on M5 and scroll back, wait a minute. |
| history does not contain point A's price | Broker history differs across timeframes. Download more history, or raise `InpPriceTolerance`. |
| No ... zone (Experts log) | No lower timeframe had two internal pairs. This is the rule in your brief. |

## 7. Editing zones from the app

| Request | Body |
|---|---|
| `POST /api/zones` | `pairId`, `level`, `direction`, `top`, `bottom`, optional `candleTime` (seconds) |
| `PATCH /api/zones/{id}` | any of `level`, `direction`, `top`, `bottom`, `status` |
| `DELETE /api/zones/{id}` | none |

All need a signed-in session and a same-origin `Origin` header. Added and edited zones are marked `manual`,
and deleted zones are kept hidden, so the EA's snapshot (`PUT /api/ea/zones`) does not undo them.
The EA itself does not know about these changes: its chart and its own alerts still follow its analysis.
