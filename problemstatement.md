# Policy Pulse AI — Problem Statement

## 1. Executive Summary
Everyday internet users routinely click **"I Agree"** on Terms of Service (ToS), Privacy Policies, End User License Agreements (EULAs), and subscription agreements without reading them. These documents are intentionally long, dense with legalese, and frequently updated. As a result, consumers unknowingly consent to hidden auto-renewals, broad third-party data sharing, mandatory arbitration clauses that waive class-action rights, and sweeping licenses over user-generated content.

**Policy Pulse AI** is a Chrome browser extension (Manifest V3) that scans Terms of Service and Privacy Policies in seconds, flags high-impact consumer risks, translates each flagged clause into plain English, and highlights the exact source paragraph directly on the webpage so users can verify every claim themselves.

---

## 2. The Core Problem
1. **Information Asymmetry & Cognitive Overload**
   - Average Terms of Service and Privacy Policies range from 3,000 to 25,000+ words.
   - Reading every agreement encountered during normal browsing, sign-ups, and checkouts would take dozens of hours per month.
2. **Opaque Legal Language ("Legalese")**
   - Clauses are phrased using nested cross-references, passive voice, and euphemisms (e.g., *"may share aggregated or partner-enriched identifiers with selected commercial affiliates"* instead of *"we sell or share your personal data with advertisers"*).
3. **Lack of Verifiability in Existing Summarizers**
   - Generic AI summarizers often hallucinate, omit subtle caveats, or give high-level summaries without pointing back to the exact sentence/paragraph in the document, leaving users unable to trust or audit the output.
4. **Late Discovery of Harm**
   - Users typically discover auto-renewal traps, non-refundable billing terms, forced arbitration, or IP grabs only *after* a dispute, unexpected charge, or data breach occurs.

---

## 3. Target Users & Personas
- **Everyday Consumers & Shoppers**: Signing up for SaaS trials, streaming services, e-commerce checkouts, and mobile/web apps; want quick red-flag alerts before clicking "Agree".
- **Privacy-Conscious Users**: Want to know immediately if a service sells personal data, trains AI models on user inputs, or shares data with data brokers/advertisers.
- **Creators & Freelancers**: Uploading artwork, code, writing, or videos to platforms; need to know whether the platform claims a perpetual, royalty-free, sublicensable license to their content.
- **Power Users / Researchers / Legal-Adjacent Reviewers**: Need fast triage with 1-click jump-to-source verification on the live page.

---

## 4. Core Risk Categories (MVP Scope)
Policy Pulse AI must detect, classify, score, and explain at least the following primary consumer risk categories:

| Category | Examples of What to Flag |
| :--- | :--- |
| **Hidden Auto-Renewals & Billing Traps** | Automatic subscription renewal without clear reminder, short cancellation windows, non-refundable fees, unilateral price increases, dark-pattern cancellation hurdles. |
| **Third-Party Data Sharing & Monetization** | Selling personal data, sharing with advertisers/data brokers, cross-site tracking, using user data/prompts for AI model training without opt-out. |
| **Arbitration Traps & Liability Waivers** | Mandatory binding arbitration, class-action waivers, short statutes of limitations, unfavorable governing law/venue, broad indemnification or total liability caps. |
| **Content Rights & IP Ownership** | Perpetual, irrevocable, worldwide, royalty-free, transferable/sublicensable licenses over user-uploaded content; moral rights waivers; right to commercialize user content. |
| **Unilateral Changes & Account Termination** | Company can modify terms at any time without notice; account suspension/termination without cause or appeal; loss of purchased digital goods/credits. |

---

## 5. Product Objectives & Success Criteria
### Functional Objectives
1. **Fast Detection & Scanning**: Automatically detect when the active tab is a ToS/Privacy Policy page (or allow manual 1-click scan on any page/selection) and return structured risk insights within **3–8 seconds** for typical documents.
2. **Plain-English Translation**: Every flagged item must include:
   - Risk Category & Severity (`High`, `Medium`, `Low` / `Info`)
   - Concise headline (e.g., *"Mandatory Arbitration & Class-Action Waiver"*)
   - Plain-English explanation of what it means for the user in practice
   - Exact verbatim quote / clause snippet from the page
3. **In-Page Verification (Anchor & Highlight)**:
   - Clicking an insight in the extension UI scrolls the active webpage smoothly to the exact paragraph and visually highlights it (with a clear outline/background and optional floating badge).
   - Users can verify the AI's interpretation against the raw legal text immediately.
4. **Overall Risk Pulse Score / Summary**:
   - A quick-glance verdict (e.g., Low / Moderate / High Risk) with counts per category so users can decide in seconds whether to proceed, opt out, or walk away.

### Non-Functional Objectives
- **Privacy-First**: Do not log or store users' browsing history; transmit only the extracted policy text (or relevant chunks) when the user initiates/enables a scan, and support local/BYOK (Bring Your Own Key) or secure proxy options.
- **Zero Page Breakage**: Content script DOM inspection and highlighting must never break page layout, forms, or scripts on the host website.
- **MV3 Compliance**: Strictly follow Chrome Extension Manifest V3 security rules (no remote code execution, minimal permissions, clean service worker lifecycle).

---

## 6. Out of Scope (for Initial Release)
- Full legal advice or legally binding compliance audits (must include a clear *"Informational only, not legal advice"* disclaimer).
- Multi-language legal translation beyond English (can be planned for a later phase).
- Automatic account deletion or automated opt-out form submission.
- Scanning behind authenticated paywalls or non-DOM rendered PDFs/images in Phase 1 (tracked in `edge-case.md` and later phases).
