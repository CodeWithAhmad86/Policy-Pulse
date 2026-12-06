import { Check, Eraser, RefreshCw, Settings } from 'lucide-react';
import type { ScanResult } from '../../../types/policy';

interface RiskHeaderProps {
  domain: string;
  isScanning: boolean;
  canScan: boolean;
  highlightsClearedFeedback: boolean;
  result?: ScanResult;
  onRescan: () => void;
  onClearHighlights: () => void;
  onOpenSettings: () => void;
}

export function RiskHeader({
  domain,
  isScanning,
  canScan,
  highlightsClearedFeedback,
  result,
  onRescan,
  onClearHighlights,
  onOpenSettings,
}: RiskHeaderProps) {
  const scoreSurface =
    !result
      ? 'border-[#262a34] bg-[#171a20] text-[#eceef2]'
      : result.riskLevel === 'high'
        ? 'border-[#c95d63]/35 bg-[#c95d63]/10 text-[#eceef2]'
        : result.riskLevel === 'moderate'
          ? 'border-[#d4943a]/35 bg-[#d4943a]/10 text-[#eceef2]'
          : 'border-[#6fa87b]/35 bg-[#6fa87b]/10 text-[#eceef2]';

  const levelTextColor =
    !result
      ? 'text-[#b2b9c5]'
      : result.riskLevel === 'high'
        ? 'text-[#e48d92]'
        : result.riskLevel === 'moderate'
          ? 'text-[#e5af61]'
          : 'text-[#91c49c]';

  return (
    <header className="flex flex-col gap-3 border-b border-[#222630] pb-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src="/icons/logo.png"
            alt="Policy Pulse AI"
            className="h-8 w-8 shrink-0 rounded-lg border border-[#262a34] object-cover"
          />
          <div className="min-w-0">
            <h1 className="text-sm font-semibold tracking-tight text-[#eceef2]">
              Policy Pulse AI
            </h1>
            <p className="truncate text-[11px] text-[#8d96a5]" title={domain}>
              {domain}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {canScan && result && (
            <button
              type="button"
              onClick={onClearHighlights}
              title="Clear all highlighted clauses on the webpage"
              className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-medium transition active:scale-[0.97] ${
                highlightsClearedFeedback
                  ? 'border-[#6fa87b]/40 bg-[#6fa87b]/15 text-[#91c49c]'
                  : 'border-[#262a34] bg-[#171a20] text-[#b2b9c5] hover:border-[#343a46] hover:text-[#eceef2]'
              }`}
            >
              {highlightsClearedFeedback ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Cleared</span>
                </>
              ) : (
                <>
                  <Eraser className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </>
              )}
            </button>
          )}
          {canScan && (
            <button
              type="button"
              onClick={onRescan}
              disabled={isScanning}
              title="Re-scan current scope"
              className="cursor-pointer rounded-lg border border-[#262a34] bg-[#171a20] p-1.5 text-[#b2b9c5] transition hover:border-[#343a46] hover:text-[#eceef2] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isScanning ? 'animate-spin' : ''}`} />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSettings}
            title="Open Settings"
            className="cursor-pointer rounded-lg border border-[#262a34] bg-[#171a20] p-1.5 text-[#b2b9c5] transition hover:border-[#343a46] hover:text-[#eceef2] active:scale-[0.97]"
          >
            <Settings className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {result && (
        <div
          className={`pp-animate-card flex items-center justify-between gap-3 rounded-xl border p-3 ${scoreSurface}`}
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`text-[11px] font-semibold uppercase tracking-wider ${levelTextColor}`}>
                {result.riskLevel === 'high'
                  ? 'High Consumer Risk'
                  : result.riskLevel === 'moderate'
                    ? 'Moderate Risk'
                    : 'Low Risk'}
              </span>
              {result.scannedSectionTitle && (
                <span className="max-w-[160px] truncate rounded border border-[#2c313d] bg-[#1e222b] px-1.5 py-0.5 text-[10px] text-[#9ba3b0]">
                  {result.scannedSectionTitle}
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] leading-snug text-[#c5cbd5]">
              {result.summary}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-center rounded-lg border border-[#2a2f3a] bg-[#111317]/80 px-2.5 py-1.5">
            <span className="text-base font-bold leading-none text-[#eceef2]">
              {result.riskScore}
            </span>
            <span className="mt-0.5 text-[9px] uppercase tracking-wider text-[#8d96a5]">
              / 100
            </span>
          </div>
        </div>
      )}
    </header>
  );
}
