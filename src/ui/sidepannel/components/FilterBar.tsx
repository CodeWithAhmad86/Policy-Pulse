import { Search } from 'lucide-react';
import type { RiskCategory, RiskInsight, RiskSeverity } from '../../../types/policy';
import { CATEGORY_META } from './constants';

interface FilterBarProps {
  insights: RiskInsight[];
  selectedCategory: RiskCategory | 'all';
  selectedSeverity: RiskSeverity | 'all';
  searchQuery: string;
  onCategoryChange: (cat: RiskCategory | 'all') => void;
  onSeverityChange: (sev: RiskSeverity | 'all') => void;
  onSearchChange: (q: string) => void;
}

const CATEGORIES: RiskCategory[] = [
  'auto_renewal',
  'data_sharing',
  'arbitration',
  'content_rights',
  'unilateral_changes',
  'other',
];

export function FilterBar({
  insights,
  selectedCategory,
  selectedSeverity,
  searchQuery,
  onCategoryChange,
  onSeverityChange,
  onSearchChange,
}: FilterBarProps) {
  const counts = new Map<RiskCategory, number>();
  for (const item of insights) {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1);
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute top-2.5 left-2.5 h-3.5 w-3.5 text-[#68707e]" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Filter flagged clauses..."
          className="w-full rounded-lg border border-[#262a34] bg-[#171a20] py-1.5 pr-3 pl-8 text-xs text-[#eceef2] placeholder:text-[#68707e] transition focus:border-[#5d89b3] focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => onCategoryChange('all')}
          className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
            selectedCategory === 'all'
              ? 'border-[#5d89b3]/50 bg-[#5d89b3]/20 text-[#9ec0e0]'
              : 'border-[#262a34] bg-[#171a20] text-[#8d96a5] hover:text-[#eceef2]'
          }`}
        >
          All ({insights.length})
        </button>
        {CATEGORIES.map((cat) => {
          const count = counts.get(cat) ?? 0;
          if (count === 0) return null;
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryChange(cat)}
              className={`cursor-pointer rounded-md border px-2 py-0.5 text-[11px] font-medium transition ${
                active
                  ? 'border-[#5d89b3]/50 bg-[#5d89b3]/20 text-[#9ec0e0]'
                  : 'border-[#262a34] bg-[#171a20] text-[#8d96a5] hover:text-[#eceef2]'
              }`}
            >
              {CATEGORY_META[cat].shortLabel} ({count})
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 text-[11px]">
        <span className="text-[#68707e]">Severity:</span>
        {(['all', 'high', 'medium', 'low'] as const).map((sev) => (
          <button
            key={sev}
            type="button"
            onClick={() => onSeverityChange(sev)}
            className={`cursor-pointer rounded px-2 py-0.5 capitalize transition ${
              selectedSeverity === sev
                ? 'bg-[#262a34] font-medium text-[#eceef2]'
                : 'text-[#8d96a5] hover:bg-[#171a20] hover:text-[#eceef2]'
            }`}
          >
            {sev}
          </button>
        ))}
      </div>
    </div>
  );
}
