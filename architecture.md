# Policy Pulse AI — System Architecture

> Derived from [problemstatement.md](file:///e:/downloads/PolicyPulse/problemstatement.md). This document defines the technical architecture, component boundaries, data contracts, and AI grounding pipeline for the **Policy Pulse AI** Chrome Extension (Manifest V3).

---

## 1. High-Level Architecture Overview

Policy Pulse AI follows a **Manifest V3 (MV3)** split architecture consisting of three isolated execution contexts plus an external (or BYOK) LLM inference layer:

```mermaid
flowchart LR
    subgraph Tab["Active Browser Tab (Webpage)"]
        DOM["Webpage DOM"]
        CS["Content Script\n(Extractor + Highlighter)"]
        DOM <--> CS
    end

    subgraph Ext["Chrome Extension (MV3)"]
        BG["Background Service Worker\n(Orchestrator, Chunker, Cache)"]
        UI["Side Panel / Popup UI\n(React / Vite / Tailwind)"]
        STORE["chrome.storage.local\n(Cache & Settings)"]
        BG <--> STORE
        UI <--> BG
    end

    subgraph AI["AI Inference Layer"]
        LLM["LLM API / Proxy\n(Structured JSON Output)"]
    end

    CS <-->|"chrome.tabs / runtime messaging"| BG
    BG -->|"Indexed Text Chunks"| LLM
    LLM -->|"Grounded Risk Insights JSON"| BG
```

### Architectural Principles
1. **Side Panel First (with Popup Fallback)**: Using Chrome's `sidePanel` API allows the risk report to remain open alongside the webpage while the user clicks insights to scroll and verify highlighted paragraphs on the live DOM.
2. **Paragraph-Indexed Grounding**: Every extracted DOM block is assigned a deterministic ID (`P0`, `P1`, ..., `Pn`). The LLM must cite both `paragraphId` and a `verbatimQuote` substring, eliminating hallucinated citations and enabling exact DOM highlighting.
3. **Zero Host-Page Pollution**: All injected highlights and floating badges use isolated CSS custom classes or a Shadow DOM overlay so host page styles and scripts never break.
4. **Stateless Service Worker**: MV3 service workers can terminate when idle; all in-flight scan state, cached results, and user settings are persisted in `chrome.storage.local` / `chrome.storage.session`.

---

## 2. Extension Components & Responsibilities

### 2.1 `manifest.json` (Manifest V3)
- **Permissions**:
  - `activeTab`: Access the current tab only when the user invokes the extension (or grants access).
  - `scripting`: Programmatically inject content scripts if not already present (e.g., tabs open before extension install).
  - `storage`: Persist user settings, API configuration, and content-hashed scan caches.
  - `sidePanel`: Render the persistent verification dashboard alongside the page.
- **Content Security Policy (CSP)**: Strict MV3 default (`script-src 'self'; object-src 'self'`). No `eval`, no remote scripts.

---

### 2.2 Content Script (`src/content/`)
Runs in an isolated world on the active webpage. Divided into three modules:

1. **Policy Detector (`detector.ts`)**
   - Lightweight heuristic check on page load / navigation:
     - URL patterns (`/terms`, `/tos`, `/privacy`, `/legal`, `/eula`, `/billing-terms`).
     - Document title & `<h1>`/`<h2>` keyword scoring.
     - Word count threshold (e.g., > 400 words) to avoid false positives on short nav pages.
   - Sends `POLICY_DETECTED` signal to the Background Service Worker to update the extension badge (e.g., subtle dot or `"!"`).

2. **DOM Extractor & Segmenter (`extractor.ts`)**
   - Clones or traverses visible semantic containers (`main`, `article`, `[role="main"]`, or fallback `body`), stripping boilerplate (`nav`, `header`, `footer`, `aside`, `script`, `style`, `noscript`, hidden elements).
   - Splits content into logical **Paragraph Blocks** (`p`, `li`, `dd`, `blockquote`, `div` leaf-text blocks, `h1`-`h6` section headers).
   - Assigns each block a sequential ID (`P0`, `P1`, ...) and stores an in-memory `Map<string, HTMLElement>` plus a fallback CSS/XPath descriptor and normalized text.
   - Computes a fast **SHA-256 content hash** of the normalized text for cache lookup.

3. **In-Page Highlighter & Verifier (`highlighter.ts`)**
   - Receives `{ paragraphId, verbatimQuote, category, severity }` from the UI/Background.
   - Locates the target `HTMLElement` via `paragraphId` (and falls back to fuzzy text-quote search across blocks if the DOM shifted).
   - Wraps the exact matched text range using the `Range` API (`<mark class="policypulse-highlight policypulse-severity-high">`)—or highlights the full block if the quote spans inline tags (`<a>`, `<strong>`, `<span>`).
   - Scrolls smoothly into view (`scrollIntoView({ behavior: 'smooth', block: 'center' })`) and triggers a brief pulse animation + non-intrusive floating verification pill.
   - Provides a `clearHighlights()` method to restore the DOM cleanly.

---

### 2.3 Background Service Worker (`src/background/`)
Acts as the central coordinator:

1. **Scan Orchestrator (`orchestrator.ts`)**
   - Receives `START_SCAN` from Side Panel/Popup.
   - Checks `chrome.storage.local` cache using `(normalizedUrl + contentHash)`. On cache hit, returns results immediately (< 100ms).
   - If not cached, chunks the indexed paragraphs into token-safe batches (e.g., ~3,000–4,500 tokens per chunk with 2-paragraph overlap and preceding section heading context).
   - Dispatches chunk analysis requests concurrently (bounded concurrency, e.g., 3 at a time) to stay within rate limits and hit the 3–8 second latency target.
   - Streams partial results back to the UI (`SCAN_PROGRESS` / `INSIGHT_FOUND`) so users see risks appear progressively rather than waiting for the entire document.

2. **Result Aggregator & Scorer (`aggregator.ts`)**
   - Deduplicates overlapping findings from chunk boundaries (matching by `paragraphId` + `category`).
   - Computes an overall **Risk Pulse Score (0–100)** and verdict (`Low Risk`, `Moderate Risk`, `High Risk`) weighted by severity (`High = 25`, `Medium = 10`, `Low = 3`, capped/normalized).
   - Caches the final `ScanResult` with a TTL (e.g., 7 days) and LRU eviction to respect `chrome.storage.local` quotas.

---

### 2.4 Extension UI (`src/sidepanel/` & `src/popup/`)
Built with **React + TypeScript + Tailwind CSS** (bundled via Vite + CRXJS or custom Rollup/Vite MV3 config):

- **Popup (`popup.html`)**: Quick-launch entry point. Shows page detection status, a **"Scan This Policy"** CTA, and a button to **"Open Verification Side Panel"** (or triggers scan and opens side panel directly).
- **Side Panel (`sidepanel.html`)**:
  - **Header**: Page domain, Risk Pulse Score gauge, total flags count, re-scan button, and settings gear.
  - **Category Filter Bar**: `All`, `Auto-Renewal`, `Data Sharing`, `Arbitration`, `Content Rights`, `Other`.
  - **Insight Feed**: List of risk cards sorted by severity. Each card displays:
    - Severity pill (`High` / `Medium` / `Low`) & Category tag
    - Plain-English title & 2–3 sentence explanation ("What this actually means")
    - Collapsible/preview verbatim quote
    - **"Highlight on Page"** action button (scrolls & highlights the exact DOM paragraph)
  - **Legal Disclaimer Footer**: Clear notice that insights are AI-generated informational summaries, not legal advice.

---

## 3. Data Contracts

### 3.1 Extracted Document Payload
```typescript
export interface PolicyParagraph {
  id: string;           // e.g., "P0", "P1"
  heading?: string;     // Nearest preceding heading (e.g., "7. Billing & Renewal")
  text: string;         // Normalized plain text
}

export interface ExtractedPolicy {
  url: string;
  title: string;
  contentHash: string;
  wordCount: number;
  paragraphs: PolicyParagraph[];
}
```

### 3.2 Risk Insight Schema (LLM Output & UI Model)
```typescript
export type RiskCategory =
  | 'auto_renewal'
  | 'data_sharing'
  | 'arbitration'
  | 'content_rights'
  | 'unilateral_changes'
  | 'other';

export type RiskSeverity = 'high' | 'medium' | 'low';

export interface RiskInsight {
  id: string;
  category: RiskCategory;
  severity: RiskSeverity;
  title: string;              // Short, scannable headline
  plainEnglish: string;       // Clear explanation of real-world impact
  paragraphId: string;        // Grounded reference, e.g. "P42"
  verbatimQuote: string;      // Exact substring from P42 for verification
}

export interface ScanResult {
  url: string;
  contentHash: string;
  scannedAt: number;
  riskScore: number;          // 0 - 100
  riskLevel: 'low' | 'moderate' | 'high';
  summary: string;
  insights: RiskInsight[];
}
```

---

## 4. AI Analysis & Grounding Pipeline

1. **Prompt & Structured Output**:
   - System prompt instructs the model to act as a consumer-protection analyst, avoid legal jargon in explanations, and **only** report risks explicitly supported by the provided `[P#]` paragraphs.
   - Enforces JSON Schema output (`insights: RiskInsight[]`) so parsing is deterministic.
2. **Citation Verification Gate (Post-LLM)**:
   - Before displaying an insight, the background worker verifies that `paragraphId` exists in `ExtractedPolicy.paragraphs` and that `verbatimQuote` (normalized for whitespace) matches or has high overlap with that paragraph's text.
   - Any ungrounded/hallucinated citation is discarded or flagged for fallback fuzzy matching rather than shown with a broken link.
3. **Provider Flexibility**:
   - Abstracted behind an `LLMProvider` interface (`analyzeChunk(chunk, signal)`), supporting:
     - **BYOK (Bring Your Own Key)**: OpenAI / Gemini / Anthropic direct HTTPS calls from the background worker.
     - **Managed Backend Proxy** (optional future/production mode): Protects API keys and enables server-side caching/rate-limiting.

---

## 5. Proposed Repository Structure

```text
PolicyPulse/
├── problemstatement.md
├── architecture.md
├── implementation-plan.md
├── edge-case.md
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   ├── manifest.json
│   └── icons/
└── src/
    ├── types/
    │   └── policy.ts
    ├── content/
    │   ├── detector.ts
    │   ├── extractor.ts
    │   ├── highlighter.ts
    │   ├── styles.css
    │   └── index.ts
    ├── background/
    │   ├── orchestrator.ts
    │   ├── chunker.ts
    │   ├── aggregator.ts
    │   ├── cache.ts
    │   ├── llm/
    │   │   ├── provider.ts
    │   │   ├── gemini.ts
    │   │   └── openai.ts
    │   └── index.ts
    └── ui/
        ├── sidepanel/
        │   ├── main.tsx
        │   ├── App.tsx
        │   └── components/
        └── popup/
            ├── main.tsx
            └── App.tsx
```
