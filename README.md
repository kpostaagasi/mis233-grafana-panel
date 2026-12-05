# MIS 233 Grafana Panel Plugin

A Grafana panel plugin (`kamil-my-panel`) built for the MIS 233 final project, Fall 2026, by Kamil Postaağası.

The panel always shows the author banner **"Developed by Kamil Postaağası, Fall 2026"** at the top. Below it, it draws a real query result as a bar chart or a line chart, with summary statistics and interactive details.

## Features

- **Author banner**: the student name is shown at all times, with data or without.
- **Real data**: the panel reads `data.series` from the dashboard query. It draws the first numeric field of the selected series (with its time field) as SVG bars or a line, and shows the last, min, max and average values.
- **Panel options** (edit panel > options):
  - Subtitle text
  - Accent color (color picker)
  - Font size
  - Shape size (bar width / point radius)
  - Chart type (bars or line)
  - Series number (which query series to draw)
  - Show grid, show summary stats, show series counter
- **Interactivity**:
  - Hover a bar or point to see a tooltip with its value and time.
  - Click a bar or point to highlight it and show its details at the bottom; click again to unselect.
  - Switch between the **Chart** and **Table** views with the buttons above the chart.
- **Provisioned demo dashboard**: uses the built-in TestData data source (Random Walk), so it shows live changing data out of the box. It contains a bar panel, a line panel and a "no data" panel.

## Run it

Requirements: Node.js 24.5+ and Docker.

```bash
npm install
npm run dev          # build in watch mode (keep it running)
docker compose up -d # starts Grafana in Docker
```

Open <http://localhost:3000/d/a538aeff-5a8a-42a5-901c-938d896fdd6f/provisioned-mypanel-dashboard> (anonymous admin access is enabled in the dev setup).

Stop Grafana with `docker compose down`. Production build: `npm run build`.

## Tests

```bash
npm run test:ci   # unit tests (Jest + React Testing Library)
npm run typecheck
npm run lint
```

The unit tests cover the stats calculation and data extraction (`src/utils.test.ts`) and the panel rendering (`src/components/SimplePanel.test.tsx`): the name banner is always present, every option takes effect, and hover, click and view-toggle interactions work.

## Bonuses claimed

- Config options
- Real data
- Interactivity
- Unit tests (+1)
- Public GitHub repo (+1)

## Links

- Repository: https://github.com/kpostaagasi/mis233-grafana-panel
- Demo video: _TODO: add the YouTube / video link here_
