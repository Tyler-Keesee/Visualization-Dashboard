# Visualization Dashboard

A small, offline-first CSV visualization tool. Originally a planning-only repository, this first implementation provides import, search, sorting, summary statistics, grouped positive/negative charts, and filtered CSV export. It is not a full business-intelligence system.

## Clone and run

No build, server, API key, or runtime package installation is required. Install Git and run:

```sh
git clone https://github.com/Tyler-Keesee/Visualization-Dashboard.git
cd Visualization-Dashboard
```

Open `index.html` in a modern browser. Start with the included sample, or import a UTF-8 CSV with the exact two-column header `label,value`.

```csv
label,value
North,120
South,-30
"East, Inc.",85
```

Rows are processed in browser memory, not transmitted or stored; reload discards imported data. Values are finite decimal or scientific-notation numbers within ±1 trillion, up to 5,000 rows and a 1 MiB file. Charts show the 20 largest absolute category totals; the table and export include all matching rows. Calculations use JavaScript floating-point arithmetic, not financial-grade decimal accounting. Export prefixes formula-like text labels to mitigate spreadsheet formula injection; such labels may be intentionally altered in the exported file.

## Developer verification

With Node.js 22 or newer:

```sh
node --check dashboard.js
node --test tests/dashboard.test.cjs
npm install --no-save --package-lock=false playwright@1.66.0
npx playwright install chromium
node tests/browser-smoke.cjs
```

The runtime does not need Playwright or Node; these are test-only tools. On Linux the Playwright browser may require system dependencies. GitHub CI tests the actual file-URL browser workflow. Mobile browser emulation is not physical-device certification.
