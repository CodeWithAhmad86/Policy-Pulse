import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Eraser,
  Trash2,
} from 'lucide-react';
import type {
  ExtensionMessage,
  ExtensionSettings,
  HighlightMode,
  ScanResult,
  ScanSensitivity,
} from '../../../types/policy';

interface SettingsPageProps {
  settings: ExtensionSettings;
  currentResult?: ScanResult;
  onBack: () => void;
  onUpdateSettings: (patch: Partial<ExtensionSettings>) => void;
  onClearCache: () => Promise<void>;
  onClearHighlights: () => Promise<void>;
}

export function SettingsPage({
  settings,
  currentResult,
  onBack,
  onUpdateSettings,
  onClearCache,
  onClearHighlights,
}: SettingsPageProps) {
  const [cacheCount, setCacheCount] = useState<number | null>(null);
  const [cacheCleared, setCacheCleared] = useState(false);
  const [highlightsCleared, setHighlightsCleared] = useState(false);
  const [copiedMarkdown, setCopiedMarkdown] = useState(false);

  useEffect(() => {
    chrome.runtime
      .sendMessage({ type: 'GET_CACHE_STATS' } satisfies ExtensionMessage)
      .then((res: { ok?: boolean; stats?: { count: number } }) => {
        if (res?.ok && res.stats) {
          setCacheCount(res.stats.count);
        }
      })
      .catch(() => {});
  }, []);

  const handleClearCache = async () => {
    await onClearCache();
    setCacheCount(0);
    setCacheCleared(true);
    window.setTimeout(() => setCacheCleared(false), 2500);
  };

  const handleClearHighlights = async () => {
    await onClearHighlights();
    setHighlightsCleared(true);
    window.setTimeout(() => setHighlightsCleared(false), 2000);
  };

  const buildMarkdownReport = (res: ScanResult): string => {
    const lines = [
      `# Policy Pulse AI Report`,
      `- **URL**: ${res.url}`,
      res.scannedSectionTitle ? `- **Section**: ${res.scannedSectionTitle}` : null,
      `- **Risk Score**: ${res.riskScore}/100 (${res.riskLevel.toUpperCase()})`,
      `- **Summary**: ${res.summary}`,
      '',
      '## Flagged Clauses',
      ...res.insights.map(
        (i, idx) =>
          `### ${idx + 1}. [${i.severity.toUpperCase()}] ${i.title}\n- **Category**: ${i.category}\n- **Meaning**: ${i.plainEnglish}\n- **Quote (${i.paragraphId})**: "${i.verbatimQuote}"\n`
      ),
    ].filter((l) => l !== null);
    return lines.join('\n');
  };

  const handleCopyMarkdown = async () => {
    if (!currentResult) return;
    await navigator.clipboard.writeText(buildMarkdownReport(currentResult));
    setCopiedMarkdown(true);
    window.setTimeout(() => setCopiedMarkdown(false), 2000);
  };

  const handleDownloadJson = () => {
    if (!currentResult) return;
    const blob = new Blob([JSON.stringify(currentResult, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `policypulse-report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="pp-animate-page flex min-h-screen flex-col justify-between gap-5 p-4">
      <div className="flex flex-col gap-4">
        <header className="flex items-center gap-2.5 border-b border-[#222630] pb-3">
          <button
            type="button"
            onClick={onBack}
            className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#262a34] bg-[#171a20] px-2.5 py-1.5 text-xs font-medium text-[#eceef2] transition hover:bg-[#1e222b] active:scale-[0.97]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <div>
            <h1 className="text-sm font-semibold text-[#eceef2]">Settings</h1>
            <p className="text-[11px] text-[#8d96a5]">Scanner, highlighting &amp; data</p>
          </div>
        </header>

        {/* Scanner Behavior */}
        <section className="flex flex-col gap-2.5 rounded-xl border border-[#262a34] bg-[#171a20] p-3.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#8d96a5]">
            Scanner Behavior
          </h2>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-[#eceef2]">
              Risk Sensitivity
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'balanced', label: 'Balanced' },
                  { id: 'strict', label: 'Strict Audit' },
                  { id: 'high_only', label: 'High Only' },
                ] as Array<{ id: ScanSensitivity; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateSettings({ scanSensitivity: opt.id })}
                  className={`cursor-pointer rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                    settings.scanSensitivity === opt.id
                      ? 'border-[#5d89b3] bg-[#5d89b3]/20 text-[#9ec0e0]'
                      : 'border-[#262a34] bg-[#111317] text-[#8d96a5] hover:text-[#eceef2]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#222630] bg-[#111317]/70 p-2.5">
            <div>
              <div className="text-xs font-medium text-[#eceef2]">
                Auto-Scope Long Multi-Section Docs
              </div>
              <div className="text-[11px] text-[#8d96a5]">
                Focus on the active section on large policy hubs by default
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.preferActiveSection}
              onChange={(e) => onUpdateSettings({ preferActiveSection: e.target.checked })}
              className="h-4 w-4 accent-[#5d89b3]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#222630] bg-[#111317]/70 p-2.5">
            <div>
              <div className="text-xs font-medium text-[#eceef2]">
                Toolbar Policy Badge (&ldquo;!&rdquo;)
              </div>
              <div className="text-[11px] text-[#8d96a5]">
                Show indicator on extension icon when a policy page is detected
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoDetectBadge}
              onChange={(e) => onUpdateSettings({ autoDetectBadge: e.target.checked })}
              className="h-4 w-4 accent-[#5d89b3]"
            />
          </label>
        </section>

        {/* Highlighting & Verification */}
        <section className="flex flex-col gap-2.5 rounded-xl border border-[#262a34] bg-[#171a20] p-3.5">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#8d96a5]">
            In-Page Highlighting
          </h2>

          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'inline', label: 'Exact Phrase' },
                { id: 'block', label: 'Full Paragraph' },
              ] as Array<{ id: HighlightMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ highlightMode: opt.id })}
                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                  settings.highlightMode === opt.id
                    ? 'border-[#5d89b3] bg-[#5d89b3]/20 text-[#9ec0e0]'
                    : 'border-[#262a34] bg-[#111317] text-[#8d96a5] hover:text-[#eceef2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#222630] bg-[#111317]/70 p-2.5">
            <div>
              <div className="text-xs font-medium text-[#eceef2]">
                Auto-Scroll on Verify
              </div>
              <div className="text-[11px] text-[#8d96a5]">
                Smoothly center the highlighted clause in the viewport
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoScrollOnVerify}
              onChange={(e) => onUpdateSettings({ autoScrollOnVerify: e.target.checked })}
              className="h-4 w-4 accent-[#5d89b3]"
            />
          </label>

          <button
            type="button"
            onClick={handleClearHighlights}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#2a2f3a] bg-[#1e222b] px-3 py-2 text-xs font-medium text-[#eceef2] transition hover:bg-[#262b36] active:scale-[0.98]"
          >
            {highlightsCleared ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#6fa87b]" />
                <span className="text-[#91c49c]">Page Highlights Cleared</span>
              </>
            ) : (
              <>
                <Eraser className="h-3.5 w-3.5 text-[#b2b9c5]" />
                <span>Clear Highlights on Active Tab</span>
              </>
            )}
          </button>
        </section>

        {/* Export & Cache */}
        <section className="flex flex-col gap-2.5 rounded-xl border border-[#262a34] bg-[#171a20] p-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#8d96a5]">
              Export &amp; Cache
            </h2>
            {cacheCount !== null && (
              <span className="text-[11px] text-[#8d96a5]">
                {cacheCount} cached {cacheCount === 1 ? 'policy' : 'policies'}
              </span>
            )}
          </div>

          {currentResult && (
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#2a2f3a] bg-[#111317] px-2.5 py-1.5 text-[11px] font-medium text-[#eceef2] transition hover:bg-[#1e222b]"
              >
                {copiedMarkdown ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#6fa87b]" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 text-[#8d96a5]" />
                    <span>Copy Summary</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#2a2f3a] bg-[#111317] px-2.5 py-1.5 text-[11px] font-medium text-[#eceef2] transition hover:bg-[#1e222b]"
              >
                <Download className="h-3.5 w-3.5 text-[#8d96a5]" />
                <span>Export JSON</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleClearCache}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#c95d63]/35 bg-[#c95d63]/10 px-3 py-2 text-xs font-medium text-[#e48d92] transition hover:bg-[#c95d63]/20 active:scale-[0.98]"
          >
            {cacheCleared ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#91c49c]" />
                <span className="text-[#91c49c]">All Cached Results Cleared</span>
              </>
            ) : (
              <>
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear All Cached Scan Results</span>
              </>
            )}
          </button>
        </section>
      </div>

      <footer className="border-t border-[#222630] pt-3 text-[11px] leading-relaxed text-[#68707e]">
        Policy Pulse AI v0.1.0 • Informational AI summaries only, not legal advice.
      </footer>
    </div>
  );
}
