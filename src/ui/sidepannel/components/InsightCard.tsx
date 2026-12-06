import { useState } from 'react';
import { ChevronDown, ChevronUp, LocateFixed } from 'lucide-react';
import type { RiskInsight } from '../../../types/policy';
import { CATEGORY_META, SEVERITY_META } from './constants';

interface InsightCardProps {
  insight: RiskInsight;
  index: number;
  isActive: boolean;
  canHighlightOnPage: boolean;
  highlightNotice?: string;
  onVerify: (insight: RiskInsight) => void;
}

export function InsightCard({
  insight,
  index,
  isActive,
  canHighlightOnPage,
  highlightNotice,
  onVerify,
}: InsightCardProps) {
  const [quoteExpanded, setQuoteExpanded] = useState(false);
  const sev = SEVERITY_META[insight.severity];
  const cat = CATEGORY_META[insight.category];

  return (
    <article
      style={{ animationDelay: `${Math.min(index * 45, 280)}ms` }}
      className={`pp-animate-card flex flex-col gap-2.5 rounded-xl border border-l-[3px] bg-[#171a20] p-3 transition duration-150 ${sev.borderClass} ${
        isActive
          ? 'border-[#5d89b3]/70 bg-[#1b2029]'
          : 'border-[#262a34] hover:border-[#323846]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <span className={`rounded border px-2 py-0.5 text-[10px] font-medium ${cat.badgeClass}`}>
          {cat.label}
        </span>
        <span className={`rounded border px-2 py-0.5 text-[10px] font-medium ${sev.pillClass}`}>
          {sev.label}
        </span>
      </div>

      <h3 className="text-xs font-semibold leading-snug text-[#eceef2]">
        {insight.title}
      </h3>

      <p className="text-xs leading-relaxed text-[#b2b9c5]">{insight.plainEnglish}</p>

      <div className="rounded-lg border border-[#222630] bg-[#111317]/80 p-2.5">
        <button
          type="button"
          onClick={() => setQuoteExpanded((v) => !v)}
          className="flex w-full cursor-pointer items-center justify-between text-[11px] font-medium text-[#8d96a5] transition hover:text-[#eceef2]"
        >
          <span>Source Clause ({insight.paragraphId})</span>
          {quoteExpanded ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
        <p
          className={`mt-1.5 text-[11px] italic leading-relaxed text-[#8d96a5] ${
            quoteExpanded ? '' : 'line-clamp-2'
          }`}
        >
          &ldquo;{insight.verbatimQuote}&rdquo;
        </p>
      </div>

      {canHighlightOnPage && (
        <button
          type="button"
          onClick={() => onVerify(insight)}
          className={`flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition active:scale-[0.98] ${
            isActive
              ? 'bg-[#5d89b3] text-[#0d1014] hover:bg-[#6e99c2]'
              : 'border border-[#2a2f3a] bg-[#1e222b] text-[#eceef2] hover:border-[#5d89b3]/50 hover:bg-[#252a35]'
          }`}
        >
          <LocateFixed className="h-3.5 w-3.5" />
          {isActive ? 'Highlighted on Page' : 'Verify on Page'}
        </button>
      )}

      {highlightNotice && (
        <p className="text-[11px] text-[#e5af61]">{highlightNotice}</p>
      )}
    </article>
  );
}
