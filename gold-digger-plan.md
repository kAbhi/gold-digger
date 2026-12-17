# Gold Digger — Implementation Plan

## Top-Level Overview

**Goal**: Build a personal web application that fetches gold prices from 5 Indian/international sources, normalises them to INR per gram across 4 purities (999/24K, 995, 916/22K, 750/18K), and displays them in a ranked comparison interface with per-source drill-down and price history charts.

**Stack**: Next.js (App Router) + Tailwind CSS, deployed to Vercel.

**Approach**: The Next.js API routes act as a server-side proxy and scraper layer — all third-party fetches happen server-side, eliminating CORS issues. Price history is stored in a JSON file (`data/prices-history.json`) committed to the GitHub repo via the GitHub Contents API on each refresh. The frontend is a single page with tabbed purity views.

**Scope boundaries**:
- 5 sources: IBJA, Bhima Gold, Kalyan Jewellers, Tanishq, Dubai City of Gold
- 4 purities per source: 999, 995, 916, 750 (missing ones derived mathematically)
- AED→INR conversion via Visa FX API
- Price history chart on drill-down (data points = each fetch committed to JSON)
- No authentication, no user accounts, no alerts/notifications

---

## Data Sources Reference

| Source | Method | URL |
|---|---|---|
| IBJA | Scrape/API | https://ibjarates.com/ |
| Bhima Gold | Scrape | https://www.bhimagold.com/gold-rates |
| Kalyan Jewellers | POST JSON API | https://www.kalyanjewellers.net/kalyan_gold_rates/ajax/get_rate |
| Tanishq | Scrape | https://www.tanishq.co.in/gold-rate.html |
| Dubai City of Gold | Scrape HTML table | https://dubaicityofgold.com/ |
| Visa FX | GET JSON API | https://www.visa.co.in/cmsapi/fx/rates?amount=1&fee=0&fromCurr=AED&toCurr=INR |

**Kalyan Jewellers POST body**: `countryId=1&stateId=8&cityId=40` (Bangalore)

**Visa FX key params**: `fromCurr=AED`, `toCurr=INR`, `amount=1`, `fee=0`, `exchangedate=MM/DD/YYYY`

---

## Purity Derivation Rules

When a source does not publish a specific purity, derive it from the base published price:
- `price_995 = price_999 × (995/999)`
- `price_916 = price_999 × (916/999)`
- `price_750 = price_999 × (750/999)`

All prices stored and displayed as **INR per gram**.

---

## Price History Storage

History is kept in `data/prices-history.json` in the repository. On each successful fetch:
1. Read the current file via GitHub Contents API (GET `/repos/{owner}/{repo}/contents/data/prices-history.json`)
2. Parse and append the new snapshot
3. Commit the updated file via GitHub Contents API (PUT with `sha` of current file)

**JSON schema**:
```
{
  "snapshots": [
    {
      "fetchedAt": "ISO8601 timestamp",
      "aedToInr": 23.45,
      "sources": {
        "ibja":    { "999": 7200, "995": 7171, "916": 6595, "750": 5401 },
        "bhima":   { "999": 7250, "995": 7221, "916": 6641, "750": 5438 },
        "kalyan":  { "999": 7300, ... },
        "tanishq": { "999": 7350, ... },
        "dubai":   { "999": 7100, ... }
      }
    }
  ]
}
```

**GitHub API auth**: A GitHub Personal Access Token (PAT) with `contents:write` scope is stored as a Vercel environment variable (`GITHUB_TOKEN`). The repo owner/name are also environment variables.

---

## Sub-Tasks

---

### Sub-Task 1 — Project Scaffolding

**Status**: `[x] done`

**Intent**: Bootstrap the Next.js project with Tailwind CSS, establish the folder structure, environment variable setup, and install all required dependencies.

**Expected Outcomes**:
- `npx create-next-app` project exists with App Router and Tailwind CSS configured
- `data/prices-history.json` file exists in the repo with an empty `{ "snapshots": [] }` structure
- `.env.local.example` documents all required environment variables
- `package.json` includes dependencies: `cheerio` (HTML scraping), `date-fns` (date formatting), `recharts` (history charts)

**Todo List**:
1. Run `npx create-next-app@latest gold-digger --typescript --tailwind --app --src-dir --import-alias "@/*"` (or equivalent)
2. Install additional dependencies: `cheerio`, `date-fns`, `recharts`
3. Create `data/prices-history.json` with `{ "snapshots": [] }`
4. Create `.env.local.example` with: `GITHUB_TOKEN`, `GITHUB_REPO_OWNER`, `GITHUB_REPO_NAME`, `GITHUB_FILE_PATH` (default: `data/prices-history.json`)
5. Set up basic folder structure: `src/app/`, `src/components/`, `src/lib/`, `src/types/`
6. Verify `npm run dev` starts without errors

**Relevant Context**: Root of the repo at `/Users/aditisrivastava/IdeaProjects/gold-digger`

---

### Sub-Task 2 — Type Definitions and Shared Data Model

**Status**: `[x] done`

**Intent**: Define the shared TypeScript types used across the entire application so all layers (fetchers, API routes, frontend components) speak the same language.

**Expected Outcomes**:
- `src/types/index.ts` exported with all core types
- No `any` types used anywhere

**Todo List**:
1. Define `Purity` type: `"999" | "995" | "916" | "750"`
2. Define `SourceId` type: `"ibja" | "bhima" | "kalyan" | "tanishq" | "dubai"`
3. Define `SourcePrices` type: `Record<Purity, number>`
4. Define `PriceSnapshot` type: `{ fetchedAt: string; aedToInr: number; sources: Record<SourceId, SourcePrices> }`
5. Define `PriceHistory` type: `{ snapshots: PriceSnapshot[] }`
6. Define `SourceMeta` type: `{ id: SourceId; name: string; url: string }`
7. Define `ComparisonRow` type for UI: `{ source: SourceMeta; prices: SourcePrices; diffFromCheapest: Record<Purity, number>; pctDiffFromCheapest: Record<Purity, number> }`

**Relevant Context**: `src/types/index.ts` (new file)

---

### Sub-Task 3 — Backend: Individual Source Fetchers

**Status**: `[x] done`

**Intent**: Implement one fetcher module per source in `src/lib/fetchers/`. Each fetcher is a pure async function that returns `SourcePrices` (prices in INR per gram for all 4 purities). This is the scraping/API-calling layer.

**Expected Outcomes**:
- 5 fetcher files: `ibja.ts`, `bhima.ts`, `kalyan.ts`, `tanishq.ts`, `dubai.ts`
- 1 forex fetcher: `visa-fx.ts` returning the AED→INR rate as a number
- Each fetcher handles derivation of missing purities using the purity derivation rules
- Each fetcher exports a single named async function, e.g. `fetchIbja(): Promise<SourcePrices>`

**Todo List**:
1. Create `src/lib/fetchers/visa-fx.ts` — calls Visa FX API, returns `aedToInr: number`. Params: `fromCurr=AED`, `toCurr=INR`, `amount=1`, `fee=0`, date dynamically set to today.
2. Create `src/lib/fetchers/ibja.ts` — fetch and parse `ibjarates.com`, extract 999 and 995 price (INR/gram), derive 916 and 750.
3. Create `src/lib/fetchers/bhima.ts` — fetch and parse `bhimagold.com/gold-rates`, extract published purities, derive rest.
4. Create `src/lib/fetchers/kalyan.ts` — POST to Kalyan JSON endpoint with body `countryId=1&stateId=8&cityId=40`, parse JSON response, extract/derive all 4 purities.
5. Create `src/lib/fetchers/tanishq.ts` — fetch `tanishq.co.in/gold-rate.html`, use `cheerio` to parse the gold rate table, extract/derive all 4 purities.
6. Create `src/lib/fetchers/dubai.ts` — fetch `dubaicityofgold.com`, use `cheerio` to parse "Today's gold rate" table, extract AED/gram prices, multiply by `aedToInr` rate, derive/return all 4 purities in INR.
7. Create `src/lib/purity-utils.ts` — export `derivePurities(basePurity: Purity, basePrice: number): SourcePrices` helper implementing the derivation formula.

**Relevant Context**:
- Kalyan curl in README: POST to `https://www.kalyanjewellers.net/kalyan_gold_rates/ajax/get_rate` with `content-type: application/x-www-form-urlencoded`
- Visa FX curl in README: GET `https://www.visa.co.in/cmsapi/fx/rates?amount=1&fee=0&fromCurr=AED&toCurr=INR&exchangedate=MM/DD/YYYY`
- Dubai prices are in AED/gram, must multiply by `aedToInr` before storing
- `src/lib/purity-utils.ts` (new), `src/lib/fetchers/` (new directory)

---

### Sub-Task 4 — Backend: GitHub Storage Module

**Status**: `[x] done`

**Intent**: Implement a module that reads from and writes to `data/prices-history.json` in the GitHub repo via the GitHub Contents API. This is the persistence layer.

**Expected Outcomes**:
- `src/lib/github-storage.ts` with two exported functions: `readHistory()` and `appendSnapshot(snapshot: PriceSnapshot)`
- Read uses GET `/repos/{owner}/{repo}/contents/{path}`
- Write uses PUT with the file's current `sha`, base64-encoded updated content
- Works correctly when the file is empty `{ "snapshots": [] }`

**Todo List**:
1. Create `src/lib/github-storage.ts`
2. Implement `readHistory(): Promise<PriceHistory>` — GET the file, decode base64 content, parse JSON, return typed `PriceHistory`
3. Implement `appendSnapshot(snapshot: PriceSnapshot): Promise<void>` — read current history + sha, push new snapshot, PUT updated file with commit message `"chore: append price snapshot [timestamp]"`
4. Use `GITHUB_TOKEN`, `GITHUB_REPO_OWNER`, `GITHUB_REPO_NAME`, `GITHUB_FILE_PATH` env vars
5. Add error handling: if GET fails with 404, treat as empty history (first run)

**Relevant Context**: `src/lib/github-storage.ts` (new file), `src/types/index.ts`

---

### Sub-Task 5 — Backend: API Routes

**Status**: `[x] done`

**Intent**: Wire up the fetchers and storage module into two Next.js API route handlers that the frontend calls.

**Expected Outcomes**:
- `GET /api/prices` — triggers all 5 fetchers + Visa FX in parallel, assembles a `PriceSnapshot`, appends to GitHub storage, returns the snapshot + full history
- `GET /api/history` — reads and returns `PriceHistory` from GitHub storage without triggering a fresh fetch
- Both routes return typed JSON; errors return `{ error: string }` with appropriate HTTP status

**Todo List**:
1. Create `src/app/api/prices/route.ts` implementing `GET`:
   - Call `fetchVisaFx()` first to get `aedToInr`
   - Call all 5 source fetchers in parallel with `Promise.allSettled` (so one failure doesn't block others)
   - Assemble `PriceSnapshot` with `fetchedAt: new Date().toISOString()`
   - Call `appendSnapshot()` to persist
   - Return snapshot + history as JSON
2. Create `src/app/api/history/route.ts` implementing `GET`:
   - Call `readHistory()` and return as JSON
3. Add appropriate `cache: 'no-store'` fetch options inside fetchers to prevent Next.js caching third-party responses
4. For failed individual sources in `Promise.allSettled`, log the error and exclude that source from the snapshot (don't return partial prices)

**Relevant Context**: `src/app/api/prices/route.ts` (new), `src/app/api/history/route.ts` (new), `src/lib/fetchers/`, `src/lib/github-storage.ts`

---

### Sub-Task 6 — Frontend: Comparison Table (Main View)

**Status**: `[x] done`

**Intent**: Build the main page UI — tabs for each purity, each tab showing all sources ranked by price (cheapest first) with absolute and percentage differences from the cheapest source.

**Expected Outcomes**:
- `src/app/page.tsx` renders the full comparison interface
- 4 tabs: 24K (999), 22K (916), 995, 18K (750)
- Each tab shows a table/list: Rank | Source | Price (INR/g) | Diff from cheapest (₹) | Diff % | Last updated
- Cheapest row is visually highlighted (green badge or highlight)
- "Refresh Prices" button triggers `GET /api/prices` and re-renders
- Loading state while fetching, error state if all sources fail
- Responsive: table on desktop, stacked cards on mobile

**Todo List**:
1. Create `src/components/PurityTabs.tsx` — tab bar component for switching between purities
2. Create `src/components/SourceRankTable.tsx` — renders the ranked list for a given purity; accepts `ComparisonRow[]` as prop
3. Create `src/components/RefreshButton.tsx` — button with loading spinner state
4. Create `src/lib/comparison-utils.ts` — `buildComparisonRows(snapshot: PriceSnapshot, purity: Purity): ComparisonRow[]` that sorts by price and computes diffs
5. Wire up `src/app/page.tsx`:
   - On mount, call `GET /api/prices` (triggers fresh fetch)
   - Store snapshot + history in state
   - Render `PurityTabs` + `SourceRankTable`
   - Render `RefreshButton` that re-calls `GET /api/prices`
6. Add Tailwind responsive styles: `hidden md:table` for table, `md:hidden` for card layout
7. Display "Last refreshed: [time]" below the tab bar

**Relevant Context**: `src/app/page.tsx`, `src/components/` (new), `src/lib/comparison-utils.ts` (new)

---

### Sub-Task 7 — Frontend: Source Detail Drill-Down

**Status**: `[x] done`

**Intent**: Build the drill-down view for a single source, showing all purities for that source, a price history chart, and a link to the source website.

**Expected Outcomes**:
- Clicking a source row navigates to `/source/[id]` (e.g. `/source/ibja`)
- Detail page shows: source name + link, all 4 purity prices for the latest snapshot, a line chart of price history (one line per purity) using `recharts`
- History chart x-axis is date/time, y-axis is INR/gram
- If only one data point exists, show a message "Not enough history yet"
- Back navigation returns to the main comparison page

**Todo List**:
1. Create `src/app/source/[id]/page.tsx` — dynamic route for source detail
2. Create `src/components/PriceHistoryChart.tsx` — `recharts` LineChart, accepts `{ snapshots: PriceSnapshot[], sourceId: SourceId }` props, renders one line per purity
3. Create `src/components/AllPuritiesTable.tsx` — simple table of purity → current price for the selected source
4. In `src/app/source/[id]/page.tsx`, call `GET /api/history` to get full history (no fresh fetch needed on drill-down)
5. Add a `<Link href="/">← Back</Link>` navigation element
6. Display source URL as a clickable external link
7. Handle unknown source `id` params with a 404 or redirect

**Relevant Context**: `src/app/source/[id]/page.tsx` (new), `src/components/PriceHistoryChart.tsx` (new), `recharts` library

---

### Sub-Task 8 — Integration Testing and Bug Fixes

**Status**: `[x] done`

**Intent**: End-to-end verification that the full flow works — all 5 scrapers fetch real data, the Visa FX conversion works, history is committed to GitHub, and the UI renders correctly on mobile and desktop.

**Expected Outcomes**:
- All 5 source fetchers return valid non-zero prices when tested against live sites
- AED→INR conversion produces a sensible rate (approximately 22–24 INR per AED)
- Clicking "Refresh Prices" appends a new snapshot to `data/prices-history.json` in the repo
- History chart renders after 2+ snapshots
- No layout breakage on mobile (375px viewport) or desktop (1280px)
- All purity tabs show correct ranked order

**Todo List**:
1. Test each fetcher individually by calling `/api/prices` and inspecting the response JSON — verify each source returns prices in expected INR/gram range (roughly 6000–8000 for 999)
2. Confirm Visa FX rate is fetched and stored in snapshot `aedToInr` field
3. Check GitHub repo after a refresh — verify `data/prices-history.json` has a new snapshot appended
4. Navigate to each source detail page — verify history chart renders
5. Test on mobile viewport — verify card layout renders without horizontal scroll
6. Fix any scraper parsing bugs found (HTML structure may differ from assumptions — adjust `cheerio` selectors as needed)
7. Fix any TypeScript errors flagged by `npm run build`
8. Verify `npm run build` completes successfully before marking done

**Relevant Context**: All files created in sub-tasks 1–7

---

## Environment Variables Summary

| Variable | Description |
|---|---|
| `GITHUB_TOKEN` | GitHub PAT with `contents:write` scope |
| `GITHUB_REPO_OWNER` | GitHub username/org owning the repo |
| `GITHUB_REPO_NAME` | Repository name (e.g. `gold-digger`) |
| `GITHUB_FILE_PATH` | Path to history file (default: `data/prices-history.json`) |

---

## Key Technical Risks

1. **Scraper brittleness** — IBJA, Bhima, Tanishq, and Dubai pages may change their HTML structure. The cheerio selectors will need to be verified against the live pages at implementation time.
2. **Kalyan session cookies** — The Kalyan curl uses session cookies. The API may work without them or may require a valid session. Test without cookies first; if it returns 403/empty, a session bootstrapping step will be needed.
3. **Visa FX date param** — The API uses `exchangedate=MM/DD/YYYY`. This must be dynamically set to today's date in the fetcher.
4. **GitHub API rate limits** — Each refresh = 1 GET + 1 PUT = 2 GitHub API calls. The free tier allows 5000 calls/hour for authenticated requests — not a concern for personal use.
5. **Vercel function timeout** — All 5 fetchers + Visa FX run in parallel but Vercel free tier has a 10s timeout. If any source is slow, it may time out. Use `Promise.allSettled` and set a per-fetch timeout of 8s.
