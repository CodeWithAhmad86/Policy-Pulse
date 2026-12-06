# Policy Pulse AI — Phase-Wise Implementation Plan

> Built from [problemstatement.md](file:///e:/downloads/PolicyPulse/problemstatement.md) and [architecture.md](file:///e:/downloads/PolicyPulse/architecture.md). Refer to [edge-case.md](file:///e:/downloads/PolicyPulse/edge-case.md) during each phase's testing and hardening gates.

---

## Phase 1: Project Scaffolding & Manifest V3 Foundation
**Goal**: Set up a clean TypeScript + React + Tailwind + Vite MV3 extension build that loads into Chrome with zero errors.

### Tasks
1. Initialize `package.json`, `tsconfig.json`, and `vite.config.ts` (with MV3 multi-entry bundling for `background`, `content`, `popup`, and `sidepanel`).
2. Create `public/manifest.json` (MV3) with `activeTab`, `scripting`, `storage`, and `sidePanel` permissions.
3. Define shared TypeScript contracts in `src/types/policy.ts` (`PolicyParagraph`, `ExtractedPolicy`, `RiskInsight`, `ScanResult`, and message types).
4. Create placeholder Popup and Side Panel shells and verify Chrome extension loading (`chrome://extensions` Developer Mode).

### Exit Criteria
- `npm run build` produces a valid `dist/` directory.
- Extension loads cleanly in Chrome; clicking the extension icon opens the Popup and can launch the Side Panel.

---

## Phase 2: Content Script — Policy Detection, DOM Extraction & Highlighting
**Goal**: Reliably extract indexed paragraphs from any live webpage and highlight/scroll to exact clauses without breaking the host page.

### Tasks
1. **Policy Detector (`src/content/detector.ts`)**:
   - Implement URL + heading + word-count heuristics to detect ToS/Privacy Policy pages.
   - Notify the background worker to update the extension badge when a policy page is detected.
2. **DOM Extractor (`src/content/extractor.ts`)**:
   - Locate main content container; strip `nav`, `footer`, `aside`, hidden nodes, and scripts.
   - Segment into indexed `PolicyParagraph` blocks (`P0..Pn`) with nearest preceding heading context.
   - Compute SHA-256 `contentHash` via `crypto.subtle.digest`.
3. **In-Page Highlighter (`src/content/highlighter.ts` & `styles.css`)**:
   - Implement `highlightClause(paragraphId, verbatimQuote, severity)` with exact `Range` matching and block-level fallback.
   - Smooth-scroll to the highlighted element, apply a temporary pulse animation, and support `clearHighlights()`.
4. **Unit Tests**: Test extractor & highlighter against saved HTML fixtures (simple, nested inline tags, hidden accordions).

### Exit Criteria
- On real ToS/Privacy Policy pages, extractor produces clean, ordered `P0..Pn` blocks.
- Triggering a mock highlight from DevTools/UI scrolls to and highlights the exact paragraph cleanly.

---

## Phase 3: Background Orchestrator, Chunking & AI Grounding Pipeline
**Goal**: Analyze arbitrarily long policies in 3–8 seconds with grounded citations, deduplication, and local caching.

### Tasks
1. **Chunker (`src/background/chunker.ts`)**:
   - Group `PolicyParagraph[]` into token-bounded chunks (~3,500 tokens) with 2-paragraph overlap and section heading preservation.
2. **LLM Provider Abstraction (`src/background/llm/`)**:
   - Implement `LLMProvider` interface with structured JSON schema prompts targeting the 5 core risk categories from `problemstatement.md`.
   - Implement initial provider(s) (e.g., Gemini / OpenAI BYOK) with `AbortController` support for cancellations.
3. **Citation Verification & Aggregator (`src/background/aggregator.ts`)**:
   - Verify every returned `paragraphId` and `verbatimQuote` against `ExtractedPolicy`.
   - Deduplicate overlapping boundary insights and compute the 0–100 Risk Pulse Score.
4. **Cache Layer (`src/background/cache.ts`)**:
   - Store and retrieve `ScanResult` in `chrome.storage.local` keyed by `(url + contentHash)` with TTL & LRU eviction.
5. **Streaming Progress**: Emit `SCAN_PROGRESS` events so the Side Panel updates progressively.

### Exit Criteria
- Scanning a 10,000-word policy completes in < 8 seconds with valid, grounded `RiskInsight[]`.
- Re-scanning the same unchanged page returns cached results in < 100ms.

---

## Phase 4: Side Panel & Popup UI + End-to-End Verification Loop
**Goal**: Deliver an intuitive, fast, verifiable UI that connects risk insights directly to in-page highlights.

### Tasks
1. **Popup UI (`src/ui/popup/`)**:
   - Display current tab policy detection status, quick **"Scan & Open Side Panel"** button, and cached score preview if already scanned.
2. **Side Panel UI (`src/ui/sidepanel/`)**:
   - **Risk Pulse Header**: Overall score gauge, risk level badge, and category counts.
   - **Filter & Search Bar**: Filter by category (`Auto-Renewal`, `Data Sharing`, `Arbitration`, `Content Rights`, `Unilateral Changes`) and severity.
   - **Insight Cards**: Plain-English summary, expandable verbatim quote, and **"Verify on Page"** button that invokes the content script highlighter.
   - **Settings Drawer**: Configure AI provider/API key (BYOK), toggle auto-detect badge, clear cache, and view legal disclaimer.
3. **Selection Scan**: Add context-menu or UI option to scan user-highlighted text on non-standard pages.

### Exit Criteria
- Clicking any insight card in the Side Panel highlights and scrolls to the exact paragraph on the live tab.
- Empty states, loading states, and error states (missing API key, network error, non-policy page) are handled gracefully.

---

## Phase 5: Edge-Case Hardening, QA & Chrome Web Store Readiness
**Goal**: Validate against all scenarios in [edge-case.md](file:///e:/downloads/PolicyPulse/edge-case.md) and prepare for release.

### Tasks
1. Test against diverse real-world sites: SPAs (React/Next.js), Shadow DOM pages, collapsible accordions, mega-policies (25k+ words), and multi-frame/iframe legal embeds.
2. Audit MV3 compliance: verify zero remote code execution, minimal permissions, no sensitive data leaks in console logs, and clean service-worker restart recovery.
3. Performance & accessibility pass: keyboard navigation in Side Panel, contrast checks on highlight colors, and bundle size audit.
4. Package production `.zip` and prepare store listing assets (screenshots, privacy policy disclosure).

### Exit Criteria
- All P0/P1 scenarios in `edge-case.md` pass without crashes or broken highlights.
- Production build passes automated unit/integration tests and manual Chrome smoke tests.
