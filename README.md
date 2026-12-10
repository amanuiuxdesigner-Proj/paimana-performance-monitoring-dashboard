# PAIMANA Performance Monitoring: redesign prototype

A working prototype written in plain HTML, CSS and JS, with no build step. It uses the real indicator data from the live site (https://paimana-perf.mospi.gov.in/).

## Run it

```bash
cd redesign && python3 -m http.server 5173
```

Open http://localhost:5173. Open it through this server, not by double-clicking the file, because the sector data loads on demand.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page shell: government strip, accessibility controls, brand bar, sector nav and footer |
| `styles.css` | Design tokens taken from the live site's palette, plus every component |
| `app.js` | Hash router, home page, dashboard, search, value and trend parsing, accessibility preferences |
| `data.js` | Snapshot of `api.paimana-perf.mospi.gov.in/api/dashboard/<sector>` for all 6 sectors (159 indicators) |
| `charts.js` | Chart and table engine written in plain JS and SVG (no library) |
| `series/<sector>/<category>--<indicator>.json` | The data behind each indicator (every page group, with its filter fields), loaded only when that indicator is opened |
| `kpi-icons.js`, `assets/kpi-icons/*.svg` | Each indicator's metric icon, as on the live dashboard cards (icon names from the live CMS; SVGs from the open-source react-icons sets the live site uses) |
| `layout.js` | Page groups, tabs (Table / Line / Bar), opening view and filters of each live report |
| `tools/` | Scripts that refresh `series/` from the published Power BI reports |

To refresh the data, fetch `/api/dashboard/<slug>` for each sector and regenerate `data.js`. A production build should call the API directly, because the data shape is the same.

## What changed versus the live site

**Flow**
- Live: Home → Sector → Overview → "View Detailed Dashboard" → Dashboard.
- New: Home → Dashboard. The Overview step is gone. Its headline numbers are now the **Key indicators** strip at the top of each dashboard.
- A persistent **sector bar** (the live site's sky-blue band, now clickable) lets users switch sectors from anywhere without going back.
- Every indicator has its own deep link (`#/sector/power/power/plant-load-factor`), so a specific indicator can be shared or bookmarked.

**Finding things**
- A global search on the home page covers all 159 indicators. It supports the arrow keys, Enter and Esc, and you can press `/` to focus it.
- Each dashboard has a filter box for its indicator list and **dimension filter cards** (Access / Utilization / Quality / Fiscal Cost & Revenue / Affordability / Others) that show metric counts.
- Sub-sectors (Airport / Airline; Ports / Shipping / Inland Water Transport) use a segmented toggle, following the reference image.
- The horizontal KPI carousel is replaced by a grouped, scrollable indicator list, so all indicators are visible and none are hidden behind arrows.

**Reading the numbers**
- Values made of several parts, such as `69.5 (Thermal) / 79.1 (Nuclear)`, are split into labelled tiles, each with its own YoY change.
- YoY badges show an arrow and a sign as well as colour, so they are never colour-only. The colour reflects whether the change is an *improvement*: for losses, accidents, interruptions, waiting times and deficits, a fall is shown in green. Expenditure, prices and staffing are shown in neutral grey.
- The "About this indicator" panel splits the long description into a **Definition** and a collapsible **Why it matters**, then shows the data source, the reference period and the notes as a list.

**Inclusive design**
- A skip link, landmarks, a breadcrumb and `aria-current`/`aria-pressed` states on every selector.
- Text size controls (A− / A / A+) and a high-contrast mode, both remembered between visits.
- Visible focus rings, AA text contrast, support for `prefers-reduced-motion`, and a print stylesheet.
- On mobile, the indicator list turns into a native select, and the filters become a swipeable row.

## Notes
- The colours come from the live site: `#00007F` for the government strip, `#0D98D5` for the brand band, `#153B62` and `#102B4E` for the navy text and the selected state, `#22D3EE` for the PAIMANA cyan, and `#F0F9FF` for the sector tiles. The fonts are Poppins and Inter.
- The logos and the hero image are loaded from the live site's own URLs.

## Charts and tables (replacing Power BI)

The Power BI embeds are gone. Each indicator's numbers were read from the same Power BI reports the live site links to, using Power BI's public report API. 157 of 159 indicators have data. Two links are broken on the live site itself: *Operating Revenue per Passenger Km* returns 401, and *Ports: Major & Non-Major* is not a standard report.

`charts.js` decides how to plot each dataset automatically:
- **Time on the x-axis wherever possible.** Up to 4 financial years of monthly data are shown as Apr→Mar with one line per year, so years compare directly. Longer monthly data becomes one continuous timeline.
- **Breakdowns** (by state, airline, port, mode and so on) become the series. Above 8 series, the 6 largest show by default and a "Choose series" picker adds others. "All India" or "Total" always comes first.
- **Lists** (more than 3 extra breakdowns) are shown as a sortable, paginated table.

**Tabs and filters follow the live report exactly.** Each live Power BI report is a set of pages ("Access-Table", "Access-Line", "Access-Bar"), each with its own slicers. `layout.js` records, per indicator:
- which views the live report has (**Table**, **Line**, **Bar**) in its order, and which one it opens on (usually Table);
- the slicers on each view, with the live slicer title as the filter label. Slicers are matched to our data by their underlying Power BI field, so a title that differs from the column name (e.g. "Mode of Generation" vs the column "Mode of Genartion") still matches.

No views or filters are added beyond these: there is no Ranking view, no Measure picker (a chart with several measures plots them together, as the live chart does), and list tables have the live slicers instead of a search box.

**Page groups.** When the live report's buttons lead to several page groups (e.g. Registered Motor Vehicles by Category / Class / Fuel / State, or GR / ApGR / AGR / License Fee / SUC), they appear as buttons above the chart, with the live button labels. Pages the buttons don't reach (template leftovers) are ignored.

**Filters on real data, never computed totals.** Each group's chart data is read with every slicer field added as a column. For every combination of slicer fields the report is asked again without that field, so the "All" figure is always the report's own number (correct for averages, percentages and load factors). Rows not split by a field carry `"__ALL__"` in that column. Filters open on the live page's starting selection (e.g. Period = "Up to August").

Views:
- **Table** (sticky header, sortable columns, Indian number formatting), **Line** and **Bar**, as available on the live report.
- **Summary tiles:** latest value, change versus the previous period, the highest value, and average annual growth for yearly data. A total is only shown when it reproduces the published headline figure.
- **Tooltip** on hover, and on keyboard focus with ← → Home End, showing every series at that point and its change. The legend toggles series on and off. Each chart has a written summary for screen readers, and the table view is the full non-visual alternative.
- **Colours:** a colour-blind-safe categorical palette (max 8 series, never cycled). Green and red follow the indicator's direction, so a fall in losses is green.
- **Download CSV** of exactly what is on screen.

To refresh the data later:

```bash
cd redesign/tools && python3 pbi_extract_full.py && python3 build_full.py   # data + layout.js
```

`pbi_extract_full.py` is resumable (it saves after each report and skips finished ones); run it again if the Power BI service drops connections.

The longer-term fix is for the CMS to serve these series from its own API instead of Power BI. `charts.js` only needs `{cols:[{name,kind}], rows:[[...]]}` per indicator (kind = dim, val or slicer).
