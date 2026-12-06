# Policy Pulse AI — Edge Cases & Corner-Case Scenarios

> Reference checklist for testing, hardening, and debugging **Policy Pulse AI**. Every scenario below includes the failure mode, expected behavior, and mitigation strategy.

---

## 1. DOM Extraction & Page Structure Edge Cases

| ID | Scenario | Risk / Failure Mode | Expected Behavior & Mitigation |
| :--- | :--- | :--- | :--- |
| **DOM-01** | **Collapsible Accordions / `<details>` / "Read More" Toggles** | Policy sections are collapsed (`display: none` or `aria-expanded="false"`), causing the extractor to skip them or fail to scroll/highlight hidden text. | Extract text from closed `<details>` and `aria-expanded="false"` containers (distinguishing them from truly irrelevant hidden nav/modals). Before highlighting, auto-expand parent `<details>` or dispatch a click on collapsed accordion triggers if needed. |
| **DOM-02** | **Policy Embedded Inside an `<iframe>`** | Main page is just a wrapper/header; actual ToS lives in a same-origin or cross-origin `<iframe>` (e.g., Termly, Iubenda, Cookiebot). | Detect large `<iframe>` elements with legal keywords. Use `all_frames: true` (or `chrome.scripting.executeScript` with `allFrames: true`) for same-origin frames; for cross-origin frames, surface a clear prompt offering to open the iframe URL directly. |
| **DOM-03** | **Single-Page Applications (SPAs) & Client-Side Routing** | User navigates from `/` to `/terms` via React/Next.js router without a full page reload; `content.ts` never re-runs detection, or stale highlights remain. | Listen to `history.pushState`, `replaceState`, `popstate`, and `chrome.tabs.onUpdated` (`changeInfo.url`) to reset highlights, clear stale tab state, and re-run policy detection. |
| **DOM-04** | **Shadow DOM Encapsulation** | Legal text is rendered inside open Shadow Roots; standard `document.querySelectorAll` misses it completely. | Recursively traverse `element.shadowRoot` during DOM extraction and keep a direct node reference in the `Map<string, HTMLElement>` for highlighting. |
| **DOM-05** | **PDFs & Image-Only Policies** | URL ends in `.pdf` (Chrome's built-in PDF viewer) or policy is a scanned image; no standard HTML DOM exists. | Detect `document.contentType === 'application/pdf'` or `<embed type="application/pdf">`. Show a friendly message explaining PDF viewer limitations (or offer text-paste fallback in Side Panel). |
| **DOM-06** | **Sticky Headers & Fixed Footers** | `scrollIntoView({ block: 'center' })` still leaves the highlighted paragraph partially covered by a tall sticky navbar (`position: fixed`). | Use `block: 'center'` (not `'start'`) and apply CSS `scroll-margin-top: 96px` on highlighted targets so sticky headers never obscure the clause. |
| **DOM-07** | **Dynamic DOM Re-Renders (Hydration / Ad Scripts)** | Host page re-renders or mutates nodes *after* extraction, invalidating stored `HTMLElement` references. | Check `element.isConnected` before highlighting. If disconnected, fall back to searching the current DOM by normalized `verbatimQuote` text matching. |

---

## 2. In-Page Highlighting Edge Cases

| ID | Scenario | Risk / Failure Mode | Expected Behavior & Mitigation |
| :--- | :--- | :--- | :--- |
| **HLT-01** | **Quote Spans Multiple Inline Tags** | `verbatimQuote` crosses `<a>`, `<strong>`, `<em>`, or `<span>` boundaries (e.g., `"agree to <a>binding arbitration</a> and waive..."`). `Range.surroundContents()` throws `InvalidStateError`. | Never rely solely on `surroundContents()`. Either split the `Range` across individual text nodes or highlight the enclosing `PolicyParagraph` container block with a prominent left accent border + background tint. |
| **HLT-02** | **Duplicate Boilerplate Clauses on Same Page** | Identical phrase (e.g., *"We may update these terms at any time"*) appears in both a summary table and Section 12. | Anchor first by `paragraphId` (`Map<string, HTMLElement>`), and only use text search within that specific paragraph node before falling back to global search. |
| **HLT-03** | **Smart Quotes, Non-Breaking Spaces & Soft Hyphens** | Webpage uses `&nbsp;` (`\u00A0`), curly quotes (`“ ”`), or zero-width spaces (`\u200B`), while the LLM returns straight quotes/ASCII spaces. | Normalize whitespace, smart quotes, and zero-width characters in both the extractor and the highlighter's text-matching function. |
| **HLT-04** | **Dark Mode Host Websites** | Highlighting with a pale yellow background on a dark-mode site makes white text unreadable (zero contrast). | Use a semi-transparent accent highlight with explicit high-contrast text/outline rules, or style the block border + subtle backdrop-filter/outline (`outline: 2px solid ...`) that remains legible on both light and dark backgrounds. |

---

## 3. AI & Grounding Pipeline Edge Cases

| ID | Scenario | Risk / Failure Mode | Expected Behavior & Mitigation |
| :--- | :--- | :--- | :--- |
| **AI-01** | **Hallucinated `paragraphId` or Misquoted Text** | LLM invents `P999` or paraphrases `verbatimQuote` so it doesn't match the DOM. | Run a strict **Citation Verification Gate** in `aggregator.ts`. Drop or re-match any insight whose `paragraphId` is missing or whose quote similarity falls below threshold; never show broken "Verify on Page" links. |
| **AI-02** | **Mega-Policies (25,000+ Words / Multi-Product Terms)** | Exceeds single-request token limits, hits rate limits (HTTP 429), or exceeds the 8-second target. | Use bounded-concurrency chunking (e.g., 3 parallel requests), exponential backoff on 429s, and stream partial insights to the UI as each chunk completes. |
| **AI-03** | **Chunk Boundary Split** | A single arbitration clause spans the boundary between Chunk 1 (`P40`) and Chunk 2 (`P41`), causing duplicate or missed flags. | Include a 2-paragraph overlap between adjacent chunks and deduplicate findings in `aggregator.ts` by `(paragraphId, category)` or high quote overlap. |
| **AI-04** | **Malformed / Truncated JSON from LLM** | Network interruption or token limit cuts off JSON mid-stream, crashing `JSON.parse`. | Use structured JSON schema mode where supported, wrap parsing in `try/catch` with partial/repair fallback, and surface a per-chunk warning without discarding valid insights from other chunks. |
| **AI-05** | **Clean / Benign Policy (Zero High Risks)** | A short, consumer-friendly policy has no major traps; UI looks broken or empty if it shows nothing. | Explicitly display a **"Low Risk — No Major Red Flags Found"** state with a brief plain-English summary so the user knows the scan succeeded. |

---

## 4. Chrome Extension (MV3) & Lifecycle Edge Cases

| ID | Scenario | Risk / Failure Mode | Expected Behavior & Mitigation |
| :--- | :--- | :--- | :--- |
| **EXT-01** | **Service Worker Termination Mid-Scan** | Chrome suspends the MV3 background service worker after 30s of inactivity or during slow network calls. | Keep chunk requests bounded, stream progress over an active `chrome.runtime.connect` port (or persist intermediate state in `chrome.storage.session`), and handle port disconnects gracefully in the UI. |
| **EXT-02** | **Extension Installed While Target Tab Is Already Open** | Content script wasn't injected on already-open tabs; sending a message fails with `Could not establish connection. Receiving end does not exist`. | Catch the connection error and programmatically inject `content.js` + `styles.css` via `chrome.scripting.executeScript` / `insertCSS` (permitted by `activeTab` + `scripting`), then retry the message. |
| **EXT-03** | **User Switches Tabs or Closes Tab Mid-Scan** | Scan finishes for Tab A while user is now viewing Tab B; Side Panel shows Tab A's risks on Tab B or highlights the wrong tab. | Scope every scan, message, and Side Panel view explicitly by `tabId` and `url`. Abort in-flight `AbortController` requests if the user cancels or navigates away, and re-sync Side Panel state on `chrome.tabs.onActivated`. |
| **EXT-04** | **Restricted Chrome URLs (`chrome://`, Chrome Web Store)** | `chrome.scripting.executeScript` throws a permission error on `chrome://extensions`, `chromewebstore.google.com`, or `about:blank`. | Check `url.startsWith('http://') || url.startsWith('https://')` before attempting injection; show a clean "Cannot scan browser system pages" state in the UI. |
| **EXT-05** | **`chrome.storage.local` Quota Exceeded** | Caching many huge 25k-word policies fills extension storage. | Cache only the compact `ScanResult` (not the full raw `ExtractedPolicy` text), enforce a max cache entry count (e.g., 50 entries) with LRU eviction, and handle `QuotaExceededError` by pruning oldest entries. |

---

## 5. Privacy, Security & UX Edge Cases

| ID | Scenario | Risk / Failure Mode | Expected Behavior & Mitigation |
| :--- | :--- | :--- | :--- |
| **SEC-01** | **Sensitive PII / Auth Tokens on Non-Policy Pages** | User accidentally clicks "Scan" on a banking dashboard, email inbox, or checkout form containing credit card/account numbers. | Show a confirmation prompt if the page does *not* match policy heuristics (e.g., *"This doesn't look like a Terms or Privacy Policy page. Scan anyway?"*) and redact obvious patterns (emails, SSNs, card numbers) before sending text to an LLM. |
| **SEC-02** | **XSS via Malicious Page Content in Extension UI** | Webpage contains `<script>` or HTML tags inside a legal paragraph, and the Side Panel renders `verbatimQuote` unsafely. | Never use `dangerouslySetInnerHTML` or `innerHTML` for extracted text or LLM output; rely on React's default text escaping. |
| **SEC-03** | **Missing or Invalid API Key (BYOK Mode)** | User installs extension and clicks Scan before configuring an API key, or key is expired/rate-limited. | Detect missing/401/403 key errors immediately and show an inline CTA in the Side Panel to open Settings and enter/verify their key. |
| **UX-01** | **Non-English Policies** | User visits a Terms of Service page in Spanish, German, or Japanese. | For MVP, detect non-English `document.documentElement.lang` and inform the user if English-only mode is active (or allow LLM to output plain-English insights if supported). |
