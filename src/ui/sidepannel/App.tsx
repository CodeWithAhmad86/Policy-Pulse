import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ClipboardPaste,
  FileSearch,
  FileText,
  Layers,
  Loader2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  ExtensionMessage,
  ExtensionSettings,
  RiskCategory,
  RiskInsight,
  RiskSeverity,
  TabScanState,
} from '../../types/policy';
import { FilterBar } from './components/FilterBar';
import { InsightCard } from './components/InsightCard';
import { RiskHeader } from './components/RiskHeader';
import { SettingsPage } from './components/SettingsDrawer';

const DEFAULT_SETTINGS: ExtensionSettings = {
  autoDetectBadge: true,
  scanSensitivity: 'balanced',
  highlightMode: 'inline',
  autoScrollOnVerify: true,
  preferActiveSection: true,
};

function isHttpUrl(url?: string): boolean {
  return Boolean(url && (url.startsWith('http://') || url.startsWith('https://')));
}

function getDomainLabel(url?: string): string {
  if (!url) return 'Active Tab';
  try {
    return new URL(url).hostname || url;
  } catch {
    return url;
  }
}

export default function App() {
  const [activeTabId, setActiveTabId] = useState<number | undefined>();
  const [activeTabUrl, setActiveTabUrl] = useState<string | undefined>();
  const [tabState, setTabState] = useState<TabScanState | null>(null);
  const [settings, setSettings] = useState<ExtensionSettings>(DEFAULT_SETTINGS);

  const [view, setView] = useState<'scanner' | 'settings'>('scanner');
  const [selectedSectionId, setSelectedSectionId] = useState<string>('full');

  const [selectedCategory, setSelectedCategory] = useState<RiskCategory | 'all'>('all');
  const [selectedSeverity, setSelectedSeverity] = useState<RiskSeverity | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeInsightId, setActiveInsightId] = useState<string | null>(null);
  const [highlightNotices, setHighlightNotices] = useState<Record<string, string>>({});
  const [highlightsClearedFeedback, setHighlightsClearedFeedback] = useState(false);

  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const applyDefaultSectionChoice = useCallback(
    (state: TabScanState | null, currentSettings: ExtensionSettings) => {
      const sections = state?.detection?.sections ?? [];
      if (
        currentSettings.preferActiveSection &&
        sections.length >= 3 &&
        state?.detection?.activeSectionId
      ) {
        setSelectedSectionId(state.detection.activeSectionId);
      } else {
        setSelectedSectionId('full');
      }
    },
    []
  );

  const syncActiveTab = useCallback(async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) return;
    setActiveTabId(tab.id);
    setActiveTabUrl(tab.url);
    setActiveInsightId(null);
    setHighlightNotices({});
    setActionNotice(null);

    try {
      const res = (await chrome.runtime.sendMessage({
        type: 'GET_TAB_STATE',
        payload: { tabId: tab.id },
      } satisfies ExtensionMessage)) as { ok?: boolean; state?: TabScanState };
      if (res?.ok && res.state) {
        setTabState(res.state);
        if (isHttpUrl(res.state.url)) {
          setActiveTabUrl(res.state.url);
        }
        applyDefaultSectionChoice(res.state, settings);
      } else {
        setTabState({ tabId: tab.id, url: tab.url, status: 'idle' });
      }
    } catch {
      setTabState({ tabId: tab.id, url: tab.url, status: 'idle' });
    }
  }, [applyDefaultSectionChoice, settings]);

  useEffect(() => {
    chrome.runtime
      .sendMessage({ type: 'GET_SETTINGS' } satisfies ExtensionMessage)
      .then((res: { ok?: boolean; settings?: ExtensionSettings }) => {
        if (res?.ok && res.settings) {
          setSettings(res.settings);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    syncActiveTab();

    const onMessage = (message: ExtensionMessage) => {
      if (message.type === 'TAB_STATE_UPDATED') {
        setActiveTabId((currentId) => {
          if (currentId !== undefined && message.payload.tabId === currentId) {
            setTabState(message.payload);
            if (isHttpUrl(message.payload.url)) {
              setActiveTabUrl(message.payload.url);
            }
          }
          return currentId;
        });
      }
    };

    const onTabActivated = () => {
      syncActiveTab();
    };

    const onTabUpdated = (
      tabId: number,
      changeInfo: { url?: string; status?: string }
    ) => {
      if (changeInfo.url || changeInfo.status === 'complete') {
        setActiveTabId((currentId) => {
          if (currentId === tabId) {
            syncActiveTab();
          }
          return currentId;
        });
      }
    };

    chrome.runtime.onMessage.addListener(onMessage);
    chrome.tabs.onActivated.addListener(onTabActivated);
    chrome.tabs.onUpdated.addListener(onTabUpdated);

    return () => {
      chrome.runtime.onMessage.removeListener(onMessage);
      chrome.tabs.onActivated.removeListener(onTabActivated);
      chrome.tabs.onUpdated.removeListener(onTabUpdated);
    };
  }, [syncActiveTab]);

  const startScan = async (forceRefresh = false) => {
    if (activeTabId === undefined) return;
    setActionNotice(null);
    setActiveInsightId(null);
    setHighlightNotices({});
    await chrome.runtime
      .sendMessage({
        type: 'START_SCAN',
        payload: {
          tabId: activeTabId,
          forceRefresh,
          sectionId: selectedSectionId !== 'full' ? selectedSectionId : undefined,
        },
      } satisfies ExtensionMessage)
      .catch(() => {});
  };

  const abortScan = async () => {
    if (activeTabId === undefined) return;
    await chrome.runtime
      .sendMessage({
        type: 'ABORT_SCAN',
        payload: { tabId: activeTabId },
      } satisfies ExtensionMessage)
      .catch(() => {});
  };

  const scanPastedText = async () => {
    if (activeTabId === undefined) return;
    if (pastedText.trim().split(/\s+/).length < 15) {
      setActionNotice('Please paste at least 15 words of policy text to scan.');
      return;
    }
    setActionNotice(null);
    setShowPasteBox(false);
    setActiveInsightId(null);

    await chrome.runtime.sendMessage({
      type: 'SCAN_RAW_TEXT',
      payload: {
        tabId: activeTabId,
        text: pastedText,
        title: 'Pasted Policy Text',
        url: activeTabUrl,
      },
    } satisfies ExtensionMessage);
  };

  const verifyOnPage = async (insight: RiskInsight) => {
    if (activeTabId === undefined) return;

    const payload: ExtensionMessage = {
      type: 'HIGHLIGHT_CLAUSE',
      payload: {
        paragraphId: insight.paragraphId,
        verbatimQuote: insight.verbatimQuote,
        category: insight.category,
        severity: insight.severity,
        mode: settings.highlightMode,
        autoScroll: settings.autoScrollOnVerify,
      },
    };

    let res: { ok?: boolean; mode?: string } | undefined;
    try {
      res = (await chrome.tabs.sendMessage(activeTabId, payload)) as {
        ok?: boolean;
        mode?: string;
      };
    } catch {
      try {
        await chrome.scripting.insertCSS({
          target: { tabId: activeTabId },
          files: ['content.css'],
        });
        await chrome.scripting.executeScript({
          target: { tabId: activeTabId },
          files: ['content.js'],
        });
        res = (await chrome.tabs.sendMessage(activeTabId, payload)) as {
          ok?: boolean;
          mode?: string;
        };
      } catch {
        res = { ok: false };
      }
    }

    if (res?.ok) {
      setActiveInsightId(insight.id);
      setHighlightNotices((prev) => {
        const next = { ...prev };
        delete next[insight.id];
        return next;
      });
    } else {
      setHighlightNotices((prev) => ({
        ...prev,
        [insight.id]:
          'Could not locate this exact clause on the current view.',
      }));
    }
  };

  const clearPageHighlights = async () => {
    if (activeTabId === undefined) return;
    setActiveInsightId(null);
    setHighlightNotices({});

    try {
      await chrome.tabs.sendMessage(activeTabId, {
        type: 'CLEAR_HIGHLIGHTS',
      } satisfies ExtensionMessage);
    } catch {
      try {
        await chrome.scripting.executeScript({
          target: { tabId: activeTabId },
          func: () => {
            document.querySelectorAll('mark.policypulse-mark').forEach((mark) => {
              const parent = mark.parentNode;
              if (!parent) return;
              while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
              parent.removeChild(mark);
              parent.normalize();
            });
            document
              .querySelectorAll('.policypulse-block-highlight')
              .forEach((el) =>
                el.classList.remove(
                  'policypulse-block-highlight',
                  'policypulse-pulse',
                  'policypulse-severity-high',
                  'policypulse-severity-medium',
                  'policypulse-severity-low'
                )
              );
            document.getElementById('policypulse-floating-badge')?.remove();
          },
        });
      } catch {
        // Restricted tab or unavailable
      }
    }

    setHighlightsClearedFeedback(true);
    window.setTimeout(() => setHighlightsClearedFeedback(false), 1800);
  };

  const updateSettings = async (patch: Partial<ExtensionSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    await chrome.runtime
      .sendMessage({
        type: 'UPDATE_SETTINGS',
        payload: patch,
      } satisfies ExtensionMessage)
      .catch(() => {});
  };

  const handleClearCache = async () => {
    setActiveInsightId(null);
    setHighlightNotices({});
    await chrome.runtime
      .sendMessage({ type: 'CLEAR_CACHE' } satisfies ExtensionMessage)
      .catch(() => {});
    if (activeTabId !== undefined) {
      setTabState((prev) =>
        prev
          ? { ...prev, status: 'idle', result: undefined, error: undefined }
          : null
      );
    }
  };

  const result = tabState?.result;
  const isScanning = tabState?.status === 'scanning';
  const canScanPage = isHttpUrl(activeTabUrl);
  const isCustomResult = result?.source === 'paste';
  const looksLikePolicy = tabState?.detection?.isPolicyPage ?? false;
  const sections = tabState?.detection?.sections ?? [];

  const filteredInsights = useMemo(() => {
    if (!result) return [];
    const q = searchQuery.trim().toLowerCase();
    return result.insights.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (selectedSeverity !== 'all' && item.severity !== selectedSeverity) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.plainEnglish.toLowerCase().includes(q) ||
        item.verbatimQuote.toLowerCase().includes(q)
      );
    });
  }, [result, selectedCategory, selectedSeverity, searchQuery]);

  const progressPercent =
    tabState?.progress && tabState.progress.totalChunks > 0
      ? Math.round(
          (tabState.progress.completedChunks / tabState.progress.totalChunks) * 100
        )
      : 0;

  if (view === 'settings') {
    return (
      <SettingsPage
        settings={settings}
        currentResult={result}
        onBack={() => setView('scanner')}
        onUpdateSettings={updateSettings}
        onClearCache={handleClearCache}
        onClearHighlights={clearPageHighlights}
      />
    );
  }

  return (
    <div className="pp-animate-page flex min-h-screen flex-col justify-between gap-4 p-4">
      <div className="flex flex-col gap-3.5">
        <RiskHeader
          domain={getDomainLabel(activeTabUrl)}
          isScanning={isScanning}
          canScan={canScanPage}
          highlightsClearedFeedback={highlightsClearedFeedback}
          result={result}
          onRescan={() => startScan(true)}
          onClearHighlights={clearPageHighlights}
          onOpenSettings={() => setView('settings')}
        />

        {actionNotice && (
          <div className="pp-animate-card flex items-start gap-2 rounded-lg border border-[#d4943a]/35 bg-[#d4943a]/10 p-2.5 text-xs text-[#e5af61]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{actionNotice}</span>
          </div>
        )}

        {isScanning && (
          <section className="pp-animate-card flex flex-col gap-3 rounded-xl border border-[#262a34] bg-[#171a20] p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#9ec0e0]">
                <Loader2 className="h-4 w-4 animate-spin text-[#5d89b3]" />
                <span>Scanning policy clauses...</span>
              </div>
              <button
                type="button"
                onClick={abortScan}
                className="flex cursor-pointer items-center gap-1 text-[11px] text-[#8d96a5] transition hover:text-[#e48d92]"
              >
                <XCircle className="h-3.5 w-3.5" />
                Cancel
              </button>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#222630]">
              <div
                className="pp-shimmer-bar h-full rounded-full bg-[#5d89b3] transition-all duration-300"
                style={{ width: `${Math.max(12, progressPercent)}%` }}
              />
            </div>
            {tabState?.progress && (
              <p className="text-[11px] text-[#8d96a5]">
                Analyzed {tabState.progress.completedChunks} of{' '}
                {tabState.progress.totalChunks} section
                {tabState.progress.totalChunks === 1 ? '' : 's'}
              </p>
            )}
          </section>
        )}

        {tabState?.status === 'error' && !isScanning && (
          <section className="pp-animate-card flex flex-col gap-2.5 rounded-xl border border-[#c95d63]/35 bg-[#c95d63]/10 p-3.5">
            <div className="flex items-start gap-2 text-xs text-[#e48d92]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{tabState.error || 'Unable to complete scan.'}</span>
            </div>
            {canScanPage && (
              <button
                type="button"
                onClick={() => startScan(true)}
                className="w-fit cursor-pointer rounded-lg border border-[#c95d63]/40 bg-[#c95d63]/15 px-3 py-1.5 text-xs font-medium text-[#eceef2] transition hover:bg-[#c95d63]/25"
              >
                Try Again
              </button>
            )}
          </section>
        )}

        {!isScanning && !result && (
          <section className="pp-animate-card flex flex-col gap-3 rounded-xl border border-[#262a34] bg-[#171a20] p-4">
            {!canScanPage ? (
              <p className="text-xs leading-relaxed text-[#9ba3b0]">
                This tab is a browser system or local restricted page. Open a policy webpage or paste policy text below.
              </p>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#eceef2]">
                    <FileText className="h-4 w-4 text-[#5d89b3]" />
                    <span>
                      {looksLikePolicy ? 'Policy Page Detected' : 'Ready to Scan Page'}
                    </span>
                  </div>
                  {looksLikePolicy && (
                    <span className="rounded border border-[#6fa87b]/35 bg-[#6fa87b]/15 px-2 py-0.5 text-[10px] font-medium text-[#91c49c]">
                      Verified Legal Page
                    </span>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-[#9ba3b0]">
                  {looksLikePolicy
                    ? 'Policy Pulse AI will read this page automatically—no copying or scrolling required.'
                    : 'Scan the full page automatically to check for hidden Terms of Service or Privacy clauses.'}
                </p>

                {sections.length >= 2 && (
                  <div className="flex flex-col gap-1.5 rounded-lg border border-[#222630] bg-[#111317]/80 p-2.5">
                    <label className="flex items-center gap-1.5 text-[11px] font-medium text-[#8d96a5]">
                      <Layers className="h-3.5 w-3.5 text-[#5d89b3]" />
                      <span>Scan Scope ({sections.length} sections found)</span>
                    </label>
                    <select
                      value={selectedSectionId}
                      onChange={(e) => setSelectedSectionId(e.target.value)}
                      className="w-full cursor-pointer rounded-md border border-[#2a2f3a] bg-[#171a20] px-2 py-1.5 text-xs text-[#eceef2] focus:border-[#5d89b3] focus:outline-none"
                    >
                      <option value="full">Full Policy Page (All {sections.length} sections)</option>
                      {sections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          {sec.id === tabState?.detection?.activeSectionId
                            ? `Active Section: ${sec.title}`
                            : sec.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => startScan(false)}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#5d89b3] px-3 py-2 text-xs font-semibold text-[#0d1014] transition hover:bg-[#6e99c2] active:scale-[0.98]"
                >
                  <FileSearch className="h-4 w-4" />
                  {selectedSectionId !== 'full' ? 'Scan Selected Section' : 'Scan This Page'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#2a2f3a] bg-[#111317] px-3 py-2 text-xs font-medium text-[#b2b9c5] transition hover:bg-[#1e222b] hover:text-[#eceef2] active:scale-[0.98]"
            >
              <ClipboardPaste className="h-3.5 w-3.5 text-[#8d96a5]" />
              Paste Policy Text
            </button>
          </section>
        )}

        {showPasteBox && (
          <section className="pp-animate-card flex flex-col gap-2.5 rounded-xl border border-[#262a34] bg-[#171a20] p-3.5">
            <label className="text-[11px] font-medium text-[#b2b9c5]">
              Paste Terms of Service or Privacy Policy text (useful for PDFs or custom clauses):
            </label>
            <textarea
              rows={5}
              value={pastedText}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Paste legal clauses here..."
              className="w-full rounded-lg border border-[#262a34] bg-[#111317] p-2.5 text-xs text-[#eceef2] placeholder:text-[#68707e] focus:border-[#5d89b3] focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasteBox(false)}
                className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs text-[#8d96a5] hover:text-[#eceef2]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={scanPastedText}
                className="cursor-pointer rounded-lg bg-[#5d89b3] px-3 py-1.5 text-xs font-semibold text-[#0d1014] transition hover:bg-[#6e99c2] active:scale-[0.98]"
              >
                Analyze Text
              </button>
            </div>
          </section>
        )}

        {result && !isScanning && (
          <>
            {sections.length >= 2 && canScanPage && (
              <div className="flex items-center gap-2 rounded-lg border border-[#222630] bg-[#171a20] px-2.5 py-1.5">
                <Layers className="h-3.5 w-3.5 shrink-0 text-[#5d89b3]" />
                <select
                  value={selectedSectionId}
                  onChange={(e) => setSelectedSectionId(e.target.value)}
                  className="min-w-0 flex-1 cursor-pointer bg-transparent text-[11px] text-[#b2b9c5] focus:outline-none"
                >
                  <option className="bg-[#171a20]" value="full">
                    Scope: Full Policy Page ({sections.length} sections)
                  </option>
                  {sections.map((sec) => (
                    <option className="bg-[#171a20]" key={sec.id} value={sec.id}>
                      Section: {sec.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => startScan(false)}
                  className="cursor-pointer rounded bg-[#222630] px-2 py-0.5 text-[11px] font-medium text-[#eceef2] transition hover:bg-[#2c313d]"
                >
                  Scan
                </button>
              </div>
            )}

            {result.insights.length === 0 ? (
              <section className="pp-animate-card flex items-start gap-3 rounded-xl border border-[#6fa87b]/35 bg-[#6fa87b]/10 p-4">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#6fa87b]" />
                <div>
                  <h2 className="text-xs font-semibold text-[#eceef2]">
                    No Major Red Flags Detected
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#b2b9c5]">
                    Policy Pulse AI did not find high-impact traps like hidden auto-renewals, forced arbitration, or aggressive data selling in this scope.
                  </p>
                </div>
              </section>
            ) : (
              <>
                <FilterBar
                  insights={result.insights}
                  selectedCategory={selectedCategory}
                  selectedSeverity={selectedSeverity}
                  searchQuery={searchQuery}
                  onCategoryChange={setSelectedCategory}
                  onSeverityChange={setSelectedSeverity}
                  onSearchChange={setSearchQuery}
                />

                {filteredInsights.length === 0 ? (
                  <p className="rounded-xl border border-[#262a34] bg-[#171a20] p-4 text-center text-xs text-[#8d96a5]">
                    No insights match your current filter.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {filteredInsights.map((insight, idx) => (
                      <InsightCard
                        key={insight.id}
                        index={idx}
                        insight={insight}
                        isActive={activeInsightId === insight.id}
                        canHighlightOnPage={canScanPage && !isCustomResult}
                        highlightNotice={highlightNotices[insight.id]}
                        onVerify={verifyOnPage}
                      />
                    ))}
                  </div>
                )}
              </>
            )}

            <div className="grid grid-cols-2 gap-2 pt-1">
              {canScanPage && (
                <button
                  type="button"
                  onClick={() => startScan(true)}
                  className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#2a2f3a] bg-[#171a20] px-2.5 py-2 text-[11px] font-medium text-[#eceef2] transition hover:bg-[#1e222b] active:scale-[0.98]"
                >
                  <FileSearch className="h-3.5 w-3.5 text-[#5d89b3]" />
                  Scan Page
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowPasteBox((v) => !v)}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#2a2f3a] bg-[#171a20] px-2.5 py-2 text-[11px] font-medium text-[#b2b9c5] transition hover:bg-[#1e222b] hover:text-[#eceef2] active:scale-[0.98] ${
                  canScanPage ? '' : 'col-span-2'
                }`}
              >
                <ClipboardPaste className="h-3.5 w-3.5 text-[#8d96a5]" />
                Paste Text
              </button>
            </div>
          </>
        )}
      </div>

      <footer className="border-t border-[#222630] pt-3 text-[11px] text-[#68707e]">
        Informational AI summaries only — not legal advice. Verify highlighted clauses directly on the page.
      </footer>
    </div>
  );
}
