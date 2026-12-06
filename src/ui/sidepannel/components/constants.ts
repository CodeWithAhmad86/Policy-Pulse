import type { RiskCategory, RiskSeverity } from '../../../types/policy';

export const CATEGORY_META: Record<
  RiskCategory,
  { label: string; shortLabel: string; badgeClass: string }
> = {
  auto_renewal: {
    label: 'Auto-Renewal & Billing',
    shortLabel: 'Auto-Renewal',
    badgeClass: 'bg-[#d4943a]/12 text-[#e0aa5d] border-[#d4943a]/30',
  },
  data_sharing: {
    label: 'Third-Party Data Sharing',
    shortLabel: 'Data Sharing',
    badgeClass: 'bg-[#5d89b3]/12 text-[#8cb3d9] border-[#5d89b3]/30',
  },
  arbitration: {
    label: 'Arbitration & Waivers',
    shortLabel: 'Arbitration',
    badgeClass: 'bg-[#c95d63]/12 text-[#df868b] border-[#c95d63]/30',
  },
  content_rights: {
    label: 'Content & IP Rights',
    shortLabel: 'Content Rights',
    badgeClass: 'bg-[#6fa87b]/12 text-[#91c49c] border-[#6fa87b]/30',
  },
  unilateral_changes: {
    label: 'Unilateral Changes',
    shortLabel: 'Changes',
    badgeClass: 'bg-[#b38b59]/12 text-[#cfb088] border-[#b38b59]/30',
  },
  other: {
    label: 'Other Risk',
    shortLabel: 'Other',
    badgeClass: 'bg-[#262a34] text-[#b2b9c5] border-[#343a46]',
  },
};

export const SEVERITY_META: Record<
  RiskSeverity,
  { label: string; pillClass: string; borderClass: string }
> = {
  high: {
    label: 'High Risk',
    pillClass: 'bg-[#c95d63]/15 text-[#e48d92] border-[#c95d63]/35',
    borderClass: 'border-l-[#c95d63]',
  },
  medium: {
    label: 'Medium',
    pillClass: 'bg-[#d4943a]/15 text-[#e5af61] border-[#d4943a]/35',
    borderClass: 'border-l-[#d4943a]',
  },
  low: {
    label: 'Low',
    pillClass: 'bg-[#5d89b3]/15 text-[#8cb3d9] border-[#5d89b3]/35',
    borderClass: 'border-l-[#5d89b3]',
  },
};
