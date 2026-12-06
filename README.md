# MIS 233 Grafana Panel Plugin

A Grafana panel plugin (`kamil-my-panel`) built for the MIS 233 final project, Fall 2026, by Kamil Postaağası.

The panel always shows the author banner **"Developed by Kamil Postaağası, Fall 2026"** at the top. Below it, it draws query data (or a live WebSocket stream) as bars or a line, with summary statistics, a forecast band, anomaly markers and a one-line insight, and it adapts its layout to the panel size.

- Repository: https://github.com/kpostaagasi/mis233-grafana-panel
- Demo video: _TODO: add the YouTube / video link here_

## Contents

- [Features](#features)
- [Run it](#run-it)
- [How it was built](#how-it-was-built)
- [Tests](#tests)
- [Bonuses claimed](#bonuses-claimed)

## Features

| Feature                        | What it does                                                                                                                                                                                                           |
| ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Author banner                  | The student name is shown at all times: with data, without data, in live mode and on the smallest panels.                                                                                                              |
| Real data                      | Reads `data.series` from the dashboard query and draws the first numeric field of the selected series (with its time field) as SVG bars or a line. Shows last, min, max and average.                                   |
| Panel options                  | Subtitle, accent color, font size, shape size, chart type, series number, grid, stats, series counter, forecast settings and live-mode settings (see below).                                                           |
| Interactivity                  | Hover a bar or point for a tooltip (value, time, anomaly info). Click to highlight it and show its details; click again to unselect. Switch between **Chart** and **Table** views.                                     |
| Responsive design              | Three layouts (regular, compact, tiny) chosen from the panel width and height. Fonts and the banner scale down, stats switch to a short form, and optional rows are dropped one by one until the chart has room.       |
| Forecast and anomaly detection | A trend model is fitted in the browser on the panel's own data. It draws a forecast band for the next N points, circles anomalous points in red, and writes a plain-English insight line (trend, anomalies, forecast). |
| WebSocket live data            | In live mode the panel connects to a WebSocket server, draws one new point per second, shows the connection status, and reconnects automatically with back-off.                                                        |
| Demo dashboard                 | Seven provisioned panels: bars, line, live WebSocket stream, a compact panel, two tiny panels and a "no data" panel.                                                                                                   |

### Panel options

| Group      | Option                                                                                                      | Default                        |
| ---------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------ |
| Appearance | Subtitle, accent color (color picker), font size (9–24), shape size (1–10)                                  | "Live query data", blue, 13, 6 |
| Chart      | Chart type (bars / line), series number, show grid, show summary stats, show series counter                 | bars, 1, on, on, off           |
| Forecast   | Forecast and anomaly detection, forecast horizon (1–30), anomaly threshold (1.5–5 sigma), show insight text | on, 10, 3, on                  |
| Live data  | Live WebSocket mode, WebSocket URL, points to keep (10–300)                                                 | off, `ws://localhost:8765`, 60 |

## Run it

Requirements: Node.js 24.5+ and Docker.

```bash
npm install
npm run dev          # build the plugin in watch mode (keep it running)
docker compose up -d # starts Grafana (port 3000) and the live metrics WebSocket server (port 8765)
```

Then open the dashboard: <http://localhost:3000/d/a538aeff-5a8a-42a5-901c-938d896fdd6f/provisioned-mypanel-dashboard> (anonymous admin access is enabled in the dev setup).

- Stop everything with `docker compose down`.
- Production build: `npm run build` (output in `dist/`).
- Run only the WebSocket server without Docker: `npm run live-server`.
- Use live mode on any panel: edit the panel, open **Live data**, turn on **Live WebSocket mode** and set the URL.

## How it was built

### Scaffold

The project was generated with `npx @grafana/create-plugin@latest` (panel plugin, no backend). It uses React and TypeScript, is bundled with the webpack setup in `.config/`, and runs Grafana 13 in Docker with the plugin folder mounted, so `npm run dev` changes show up after a browser refresh.

### Architecture

```
src/
  module.ts               panel options (the editor side panel)
  types.ts                options type and defaults
  utils.ts                extract points from data.series, summary stats, number formatting
  forecast.ts             trend model, forecast, anomaly detection, insight text
  layout.ts               responsive layout rules
  live.ts                 WebSocket message parsing, buffer and the useLiveData hook
  components/
    SimplePanel.tsx       the panel: banner, stats, toolbar, chart/table, insight, details
    Chart.tsx             SVG chart: bars or line, forecast band, anomaly markers, tooltip
ws-server/server.js       the live metrics WebSocket server
provisioning/             TestData data source and the demo dashboard
```

### Data flow

1. Grafana runs the panel query (TestData Random Walk in the demo) and passes the result to the panel as `data.series`.
2. `extractSeries` picks the selected series and its first numeric and time fields, skipping null values. In live mode, the points come from the WebSocket buffer instead.
3. `computeStats` calculates last, min, max and average. `analyzeSeries` fits the trend model and returns the forecast, the anomalies and the insight text.
4. `computeLayout` decides which rows fit in the current panel size.
5. `Chart` draws everything as plain SVG. Hover and click state lives in the panel component.

All calculations run in the browser. No external service or API key is used.

### Forecasting and anomaly detection

The panel fits **Holt's linear trend method** (double exponential smoothing) to the drawn series every time the data changes.

- **Model:** a level and a trend are updated point by point. The forecast for `h` steps ahead is `level + h * trend`.
- **Training:** the two smoothing factors (alpha for the level, beta for the trend) are chosen by a small grid search (9 x 6 values) that minimises the one-step-ahead squared error on the series itself. With 60 points this takes well under a millisecond, so it can re-train on every live update.
- **Uncertainty:** the spread of the one-step-ahead errors is measured with the median absolute deviation (MAD x 1.4826), which a few outliers cannot inflate. The 95% forecast band is `forecast +/- 1.96 * sigma * sqrt(h)`, so it widens with the horizon.
- **Anomalies:** a point is flagged when its one-step-ahead error is larger than the threshold (default 3 sigma). A second, robust pass clips each observation to the prediction +/- 3 sigma before updating the model, so one spike is flagged once instead of pulling the model with it and making the next points look anomalous too.
- **Insight line:** the trend is reported as rising, falling or flat (flat when the slope is under 0.1 sigma per point), followed by the number of anomalies with the latest one, and the forecast at the end of the horizon with its 95% range.

Why this method: Grafana series are short, ordered and often trending, and the panel has to re-train instantly in the browser. Holt's method handles trend, needs no training library or GPU, keeps the bundle small (plain TypeScript, no dependencies) and its numbers are easy to explain in the insight line.

Limitations: it does not model seasonality (a daily cycle shows up as a changing trend), it assumes roughly evenly spaced points, it needs at least 5 points, and the sqrt(h) band is an approximation, not an exact prediction interval.

### WebSocket live data

- `ws-server/server.js` is a small Node server using the `ws` package. Every second it sends `{"time": <epoch ms>, "value": <number>, "metric": "live_load"}` to all clients. The value is a slow sine wave plus a random walk, with an occasional spike so anomaly detection has something to find.
- `docker-compose.yaml` runs it as the `live-metrics` service (`node:24-alpine`) and maps port **8765** to `localhost`, so the browser can reach `ws://localhost:8765`.
- In the panel, `useLiveData` opens the socket, parses each message (`parseLiveMessage` accepts `time` or `timestamp`, or a bare number, and ignores invalid messages), keeps the last N points, and reconnects after 1, 2, 4, 8 and then every 10 seconds if the connection drops. The status (connecting, connected, reconnecting, error) is shown in the panel.

## Tests

```bash
npm run test:ci   # unit tests (Jest + React Testing Library)
npm run typecheck
npm run lint
```

| Test file                             | What it covers                                                                                                                                                                                                                        |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/utils.test.ts`                   | Data extraction from `data.series` and the stats calculation                                                                                                                                                                          |
| `src/forecast.test.ts`                | Trend fitting, forecast and interval width, anomaly detection (including the one-spike case) and the insight text                                                                                                                     |
| `src/live.test.ts`                    | WebSocket message parsing, buffer size and reconnect delays                                                                                                                                                                           |
| `src/layout.test.ts`                  | Size classes, row dropping and that every layout fits inside the panel                                                                                                                                                                |
| `src/components/SimplePanel.test.tsx` | The banner is always present, every option takes effect, hover/click/table interactions, forecast and anomaly rendering, responsive layouts, and live mode with a mock WebSocket (connect, stream, bad messages, reconnect, clean-up) |

## Bonuses claimed

- Config options
- Real data
- Interactivity
- Responsive design
- AI: client-side forecasting and anomaly detection on the panel's Grafana data
- WebSocket live data
- Additional panels (seven-panel demo dashboard)
- Unit tests (+1)
- Public GitHub repo (+1)
- Documentation (+1)
- Good code (typed, linted, small focused modules)
