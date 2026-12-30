# SportyBet vFootball Correct Score Analyzer (PWA)

A mobile-first, offline-capable Progressive Web App (React + TypeScript + Tailwind CSS + Tesseract.js) that filters SportyBet Virtual Football (**3 Way & O/U**) match boards against your exact, zero-tolerance Correct Score profiles.

Everything runs **100% locally in your browser** — no backend, no login, and no external prediction APIs.

> **Disclaimer:** For research/analytics only. Virtual football is RNG-based; no tool can guarantee outcomes.

---

## Features

- **Screenshot OCR Upload (Tesseract.js)** — Extracts match rows (`Time | Home | Away | 1 | X | 2 | Line | Over | Under`) directly from uploaded SportyBet screenshots with dark-theme auto-invert and high-contrast preprocessing.
- **Inline Row Editor** — Edit or delete any OCR-extracted cell before trusting the result. Results update live as you type.
- **Manual Entry & Bulk CSV Paste** — Quick single-row form plus bulk paste (comma, tab, semicolon, pipe, or space-separated).
- **Zero-Tolerance Rule Engine** — Exact inclusive range checks (`src/utils/matcher.ts`) using integer scaling to prevent floating-point drift. Rejects near-misses as `NO GAME`, skips incomplete rows, and flags conflicting multi-profile hits as `AMBIGUOUS — skip`.
- **Built-in Sample Board** — One-click England Virtual batch (12 rows) containing exact **P1** (`FCA vs SGE` → `2-1`), **P5** (`SVW vs MAI` → `1-1`), and **P4** (`TSG vs SCF` → `1-2`) hits, 8 deliberate near-misses, and 1 incomplete row.
- **History & Stats (`localStorage`)** — Save analyzed boards with timestamps and leagues, mark picks as **Won / Lost / Pending**, and view running hit rate and win % per profile.
- **Installable PWA** — Works in mobile Chrome, installs to your home screen, and caches app assets (plus OCR files once loaded) via a service worker (`vite-plugin-pwa`).

---

## Running Locally

### Prerequisites
- Node.js 18+ (20+ recommended)
- npm

### Commands

```bash
cd sportybet-cs-analyzer
npm install
npm run dev
```

Open the local URL printed in the terminal (usually `http://localhost:5173`).

### Production Build & Preview

```bash
npm run build
npm run preview
```

The deployable static site is generated inside `dist/` and can be hosted on any HTTPS static host (Vercel, Netlify, Cloudflare Pages, GitHub Pages). HTTPS is required for PWA install & service worker registration in mobile Chrome.

---

## Installing on Mobile Chrome (PWA)

1. Open the deployed HTTPS URL in **Chrome for Android** (or Safari on iOS).
2. Tap the **Install** button in the top bar (or open Chrome's **⋮** menu → **Add to Home screen / Install app**).
3. Launch it from your home screen — it opens full-screen and works offline after the first load.

> **Offline OCR Note:** The first time you run OCR, Tesseract.js downloads its English language data (`eng.traineddata`). The service worker caches it automatically so subsequent OCR scans work offline too.

---

## How to Use Screenshot OCR

1. Take a screenshot of the SportyBet vFootball **"3 Way & O/U"** board (England, Germany, France, Spain, or Italy Virtual).
2. **Crop tightly** around the match rows so navigation bars, banners, and promo badges don't confuse OCR.
3. Under **Screenshot OCR**, tap **Choose Screenshot** (or drag & drop on desktop).
4. Keep **High-contrast boost** and **Auto-invert dark theme** checked for dark-mode SportyBet screenshots (uncheck if a screenshot already has crisp dark text on white and reads better without boost).
5. Expand **Raw OCR** if you want to inspect the raw text Tesseract extracted.

---

## How to Edit OCR Rows

OCR can occasionally misread a digit (e.g., `1.74` as `1.71`, or missing a decimal dot).

1. After scanning, review the **Verify & Edit Match Rows** table directly below the uploader.
2. Rows or cells flagged with an amber border need attention (missing team name or missing required odd/line).
3. Tap/click any cell (`Time`, `Home`, `Away`, `1`, `X`, `2`, `Line`, `Over`, `Under`) to edit it directly.
4. Use the trash icon to remove noise rows, **Add** to insert a blank row, or **Clear** to start over.
5. The **Exact Score Results** table updates immediately on every edit.

---

## Bulk CSV Paste Format

Switch to **Manual / CSV → Bulk Paste CSV** and paste rows in this order:

```csv
Time,Home,Away,1,X,2,Line,Over,Under
14:00,FCA,SGE,2.25,3.66,3.19,2.5,2.02,1.80
14:00,SVW,MAI,2.42,3.54,2.99,2.5,2.13,1.71
14:00,TSG,SCF,2.88,3.67,2.44,2.5,1.98,1.84
```

- Header row is optional.
- Time column is optional (8-column rows starting with `Home,Away,...` are also accepted).
- Supports comma (`,`), tab (from Excel/Sheets), semicolon (`;`), pipe (`|`), or space-separated rows.

---

## How to Edit or Add New Profiles

All profile thresholds live in **one single editable config file**:

```
src/config/profiles.ts
```

You never need to touch the matching engine or UI components. To add a new profile (e.g., `P7`):

1. Open `src/config/profiles.ts`.
2. Add a new object to the `PROFILES` array:

```ts
{
  id: 'P7',
  name: 'P7 — Home 2-0 (2.5 line)',
  scriptLabel: 'Example script',
  description: 'Short explanation shown in the collapsible legend.',
  correctScore: '2-0',
  homeRange: { min: 1.95, max: 2.05 },
  drawRange: { min: 3.40, max: 3.55 },
  awayRange: { min: 3.60, max: 3.80 },
  goalLine: 2.5,
  overRange: null, // null = unconstrained ("—")
  underRange: { min: 1.75, max: 1.80 },
}
```

3. Save and rebuild (`npm run build`). The matcher, legend, and Stats & Profiles tabs update automatically.

### Matching Rules Summary

| Outcome | Condition |
| --- | --- |
| **Exact Score** (e.g. `2-1`) | Matches exactly 1 profile, OR multiple profiles that all predict the exact same scoreline. |
| **NO GAME** | Matches 0 profiles (near-misses are never suggested). |
| **AMBIGUOUS — skip** | Matches 2+ profiles with **different** correct scores. |
| **SKIPPED** | Missing required fields (team name, `1`, `X`, `2`, `Line`, or missing both `Over`/`Under` on a line that requires them). |

---

## Project Structure

```text
sportybet-cs-analyzer/
├── public/
│   ├── apple-touch-icon.png
│   ├── favicon.svg
│   ├── pwa-192x192.png
│   └── pwa-512x512.png
├── src/
│   ├── components/
│   │   ├── Header.tsx               # App bar, league selector, PWA install, mobile nav
│   │   ├── HistoryView.tsx          # Saved boards + Won/Lost/Pending toggles
│   │   ├── ManualEntryForm.tsx      # Single-row form + bulk CSV/TSV paste
│   │   ├── OcrUploader.tsx          # Tesseract.js screenshot upload + preprocessing
│   │   ├── ResultsTable.tsx         # Counters, NO EXACT MATCH banner, results & legend
│   │   ├── StagedRowsEditor.tsx     # Responsive inline editor for OCR/manual rows
│   │   └── StatsAndProfilesView.tsx # Hit rate, win % per profile, active rules table
│   ├── config/
│   │   └── profiles.ts              # ← Single editable config file (P1–P6)
│   ├── types/
│   │   └── match.ts                 # TypeScript interfaces
│   ├── utils/
│   │   ├── matcher.ts               # Pure zero-tolerance rule engine
│   │   ├── ocrParser.ts             # Image preprocessing, OCR & CSV row parsers
│   │   ├── sampleData.ts            # Built-in 12-row England Virtual sample board
│   │   └── storage.ts               # localStorage persistence helpers
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts                   # Tailwind v4 + VitePWA service worker config
```
