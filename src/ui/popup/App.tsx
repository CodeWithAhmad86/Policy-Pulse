import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  FileSearch,
  PanelRightOpen,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { ExtensionMessage, TabScanState } from '../../types/policy';

function getDomainLabel(url?: string): string {
  if (!url) return 'Current tab';
  try {
    return new URL(url).hostname || url;
  } catch {
    return url;
  }
}

function isHttpUrl(url?: string): boolean {
  return Boolean(url && (url.startsWith('http://') || url.startsWith('https://')));
}

export default function App() {
  const [tabInfo, setTabInfo] = useState<{ id?: number; url?: string; title?: string }>({});
  const [tabState, setTabState] = useState<TabScanState | null>(null);

  useEffect(() => {
    let active = true;
    chrome.tabs.query({ active: true, currentWindow: true }).then(([tab]) => {
      if (!active || !tab) return;
      setTabInfo({ id: tab.id, url: tab.url, title: tab.title });
      if (tab.id !== undefined) {
        chrome.runtime
          .sendMessage({
            type: 'GET_TAB_STATE',
            payload: { tabId: tab.id },
          } satisfies ExtensionMessage)
          .then((res: { ok?: boolean; state?: TabScanState }) => {
            if (active && res?.ok && res.state) {
              setTabState(res.state);
            }
          })
          .catch(() => {});
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const openSidePanel = async (triggerScan: boolean) => {
    if (tabInfo.id === undefined) return;
    if (triggerScan) {
      chrome.runtime
        .sendMessage({
          type: 'START_SCAN',
          payload: { tabId: tabInfo.id },
        } satisfies ExtensionMessage)
        .catch(() => {});
    }
    await chrome.sidePanel.open({ tabId: tabInfo.id });
    window.close();
  };

  const canScan = isHttpUrl(tabInfo.url);
  const isPolicyDetected = tabState?.detection?.isPolicyPage;
  const result = tabState?.result;

  return (
    <main className="pp-animate-card flex flex-col gap-3.5 p-4">
      <header className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <img
            src="/icons/logo.png"
            alt="Policy Pulse AI"
            className="h-8 w-8 rounded-lg border border-[#262a34] object-cover"
          />
          <div>
            <h1 className="text-sm font-semibold tracking-tight text-[#eceef2]">
              Policy Pulse AI
            </h1>
            <p className="max-w-[175px] truncate text-[11px] text-[#8d96a5]">
              {getDomainLabel(tabInfo.url)}
            </p>
          </div>
        </div>
        {isPolicyDetected && (
          <span className="rounded-md border border-[#5d89b3]/35 bg-[#5d89b3]/15 px-2 py-0.5 text-[10px] font-medium text-[#9ec0e0]">
            Policy Page
          </span>
        )}
      </header>

      {!canScan ? (
        <div className="rounded-lg border border-[#262a34] bg-[#171a20] p-3 text-xs leading-relaxed text-[#9ba3b0]">
          Browser system pages cannot be scanned directly. Open a policy webpage or paste text in the side panel.
        </div>
      ) : result ? (
        <div className="flex flex-col gap-2 rounded-lg border border-[#262a34] bg-[#171a20] p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#eceef2]">
              {result.riskLevel === 'high' ? (
                <AlertTriangle className="h-4 w-4 text-[#c95d63]" />
              ) : result.riskLevel === 'moderate' ? (
                <ShieldAlert className="h-4 w-4 text-[#d4943a]" />
              ) : (
                <ShieldCheck className="h-4 w-4 text-[#6fa87b]" />
              )}
              <span>
                {result.riskLevel === 'high'
                  ? 'High Risk'
                  : result.riskLevel === 'moderate'
                    ? 'Moderate Risk'
                    : 'Low Risk'}
              </span>
            </div>
            <span className="rounded border border-[#2a2f3a] bg-[#1e222b] px-2 py-0.5 text-xs font-semibold text-[#eceef2]">
              {result.riskScore} / 100
            </span>
          </div>
          <p className="text-[11px] leading-relaxed text-[#9ba3b0]">
            {result.insights.length} consumer risk flag{result.insights.length === 1 ? '' : 's'} detected. Open the verification panel to inspect and highlight clauses.
          </p>
        </div>
      ) : (
        <div className="rounded-lg border border-[#262a34] bg-[#171a20] p-3 text-xs leading-relaxed text-[#b2b9c5]">
          {isPolicyDetected
            ? 'Legal terms detected on this page. Scan now to summarize hidden consumer risks and verify clauses inline.'
            : 'Open the verification panel to scan this page automatically or analyze pasted policy text.'}
        </div>
      )}

      <div className="flex flex-col gap-2">
        {canScan && !result && (
          <button
            type="button"
            onClick={() => openSidePanel(true)}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#5d89b3] px-3 py-2 text-xs font-semibold text-[#0d1014] transition hover:bg-[#6e99c2] active:scale-[0.98]"
          >
            <FileSearch className="h-4 w-4" />
            Scan Page &amp; Open Panel
          </button>
        )}

        <button
          type="button"
          onClick={() => openSidePanel(false)}
          className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition active:scale-[0.98] ${
            result
              ? 'bg-[#5d89b3] text-[#0d1014] hover:bg-[#6e99c2]'
              : 'border border-[#2a2f3a] bg-[#171a20] text-[#eceef2] hover:bg-[#1e222b]'
          }`}
        >
          <PanelRightOpen className="h-4 w-4" />
          {result ? 'Open Verification Panel' : 'Open Side Panel'}
        </button>
      </div>
    </main>
  );
}
