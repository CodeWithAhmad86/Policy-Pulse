# Policy Pulse AI

A Chrome extension (Manifest V3) that scans Terms of Service and Privacy Policies right on the page, flags high-risk consumer clauses, explains what they mean in plain English, and highlights the exact line in the document so you can verify it yourself.

---

## Features

- **Automatic Policy Detection**: Flags Terms of Service, Privacy Policies, EULAs, and legal pages with a subtle toolbar indicator (`!`) and quick-launch popup.
- **Full-Page & Section-Scoped Scanning**: Extracts visible and collapsed (`<details>`) policy text directly from the active page—no copying or scrolling needed. On long multi-section policies, you can scan either the active section or the full document.
- **5 Core Risk Categories**:
  - **Auto-Renewal & Billing** — Hidden renewals, strict cancellation windows, non-refundable terms, unilateral price increases.
  - **Third-Party Data Sharing** — Data selling, ad/broker sharing, cross-site tracking, AI training on user data.
  - **Arbitration & Waivers** — Mandatory binding arbitration, class-action waivers, restrictive venue/governing law.
  - **Content & IP Rights** — Perpetual, royalty-free, sublicensable licenses over user-uploaded content.
  - **Unilateral Changes** — Changing terms without notice or suspending accounts without cause.
- **In-Page Verification**: Clicking **Verify on Page** on any flagged insight smoothly scrolls to and highlights the exact clause (or paragraph block) directly on the webpage.
- **Paste Text Fallback**: Includes a paste-text analyzer in the side panel for PDFs or restricted pages.
- **Settings & Export**: Configure risk sensitivity (`Balanced`, `Strict Audit`, `High Only`), highlight style (`Exact Phrase` / `Full Paragraph`), auto-scroll, section auto-scoping, export reports (Markdown summary or JSON), and manage cached scans.
- **Privacy & Grounding**: Strips navigation/sidebars, redacts obvious personal PII (emails, SSNs, card numbers) before analysis, and verifies every AI citation against extracted paragraph IDs and verbatim quotes.

---

## Tech Stack

- **Chrome Extension Manifest V3** (`activeTab`, `tabs`, `scripting`, `storage`, `sidePanel`)
- **React 19 + TypeScript + Tailwind CSS v4**
- **Vite 6** (multi-entry build for Popup, Side Panel, Background Service Worker, and IIFE Content Script)
- **Vitest + jsdom** for DOM extraction, highlighting, and pipeline unit tests

---

## Project Structure

```text
PolicyPulse/
├── public/
│   ├── manifest.json          # MV3 extension manifest
│   └── icons/                 # Extension icons & logo
├── src/
│   ├── types/policy.ts        # Shared TypeScript interfaces & runtime message contracts
│   ├── content/
│   │   ├── detector.ts        # Policy page heuristic detector
│   │   ├── extractor.ts       # Sidebar-free DOM paragraph & section extractor
│   │   ├── highlighter.ts     # Inline Range & block clause highlighter
│   │   ├── styles.css         # In-page highlight & floating badge styles
│   │   └── index.ts           # Content script message & SPA navigation handlers
│   ├── background/
│   │   ├── chunker.ts         # Overlapping token-bounded policy chunker
│   │   ├── aggregator.ts      # Citation verification gate, dedup & Risk Pulse scoring
│   │   ├── cache.ts           # chrome.storage.local LRU scan cache
│   │   ├── pii.ts             # PII redaction before LLM calls
│   │   ├── orchestrator.ts    # Tab-scoped scan pipeline & session state
│   │   ├── llm/
│   │   │   ├── keyPool.ts     # Silent multi-key failover rotation
│   │   │   └── gemini.ts      # Gemini structured JSON provider
│   │   └── index.ts           # Service worker entry & listeners
│   └── ui/
│       ├── popup/             # Toolbar quick-launch popup
│       └── sidepanel/         # Verification side panel, filters & dedicated settings page
├── problemstatement.md
├── architecture.md
├── implementation-plan.md
└── edge-case.md
```

---

## Local Setup & Build

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Gemini API Environment Variables
At build time, `vite.config.ts` reads up to four Gemini API keys from your environment for silent background failover rotation:

```powershell
$env:GEMINI_AH411="your_key_1"
$env:GEMINI_AH80="your_key_2"
$env:GEMINI_AH8214="your_key_3"
$env:GEMINI_AHMC="your_key_4"
```

*(At least one key must be set before building.)*

### 3. Build the Extension
```bash
npm run build
```

This runs TypeScript typechecking (`tsc --noEmit`), builds the popup, side panel, and background service worker, and bundles `content.js` + `content.css` into `dist/`.

### 4. Load in Chrome
1. Open `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** and select the `dist/` folder

---

## Scripts

| Command | Description |
| :--- | :--- |
| `npm run build` | Typecheck and build the production extension into `dist/` |
| `npm test` | Run Vitest unit tests (`content` + `background` pipelines) |
| `npm run typecheck` | Run TypeScript compiler checks (`tsc --noEmit`) |

---

## Disclaimer

Policy Pulse AI generates informational summaries to help you spot common consumer risks faster. It is **not** legal advice—always verify highlighted clauses directly on the source page.
