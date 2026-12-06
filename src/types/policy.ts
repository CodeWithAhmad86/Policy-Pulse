export type RiskCategory =
  | 'auto_renewal'
  | 'data_sharing'
  | 'arbitration'
  | 'content_rights'
  | 'unilateral_changes'
  | 'other';

export type RiskSeverity = 'high' | 'medium' | 'low';

export interface PolicyParagraph {
  id: string;
  heading?: string;
  sectionId?: string;
  text: string;
}

export interface PolicySection {
  id: string;
  title: string;
  paragraphCount: number;
  wordCount: number;
}

export interface ExtractedPolicy {
  url: string;
  title: string;
  contentHash: string;
  wordCount: number;
  paragraphs: PolicyParagraph[];
  sections?: PolicySection[];
  activeSectionId?: string;
}

export interface RiskInsight {
  id: string;
  category: RiskCategory;
  severity: RiskSeverity;
  title: string;
  plainEnglish: string;
  paragraphId: string;
  verbatimQuote: string;
}

export interface ScanResult {
  url: string;
  contentHash: string;
  scannedAt: number;
  riskScore: number;
  riskLevel: 'low' | 'moderate' | 'high';
  summary: string;
  insights: RiskInsight[];
  source?: 'page' | 'selection' | 'paste';
  scannedSectionTitle?: string;
}

export interface PolicyDetectionResult {
  isPolicyPage: boolean;
  confidence: number;
  reasons: string[];
  sections?: PolicySection[];
  activeSectionId?: string;
}

export type ScanSensitivity = 'balanced' | 'strict' | 'high_only';
export type HighlightMode = 'inline' | 'block';

export interface ExtensionSettings {
  autoDetectBadge: boolean;
  scanSensitivity: ScanSensitivity;
  highlightMode: HighlightMode;
  autoScrollOnVerify: boolean;
  preferActiveSection: boolean;
}

export interface TabScanState {
  tabId: number;
  url?: string;
  title?: string;
  status: 'idle' | 'scanning' | 'complete' | 'error';
  progress?: { completedChunks: number; totalChunks: number };
  detection?: PolicyDetectionResult;
  result?: ScanResult;
  error?: string;
}

export type ExtensionMessage =
  | {
      type: 'POLICY_DETECTED';
      payload: PolicyDetectionResult & { url: string; title?: string };
    }
  | { type: 'PING_DETECTION' }
  | { type: 'EXTRACT_POLICY'; payload?: { sectionId?: string } }
  | { type: 'GET_SELECTED_TEXT' }
  | {
      type: 'HIGHLIGHT_CLAUSE';
      payload: {
        paragraphId: string;
        verbatimQuote: string;
        category: RiskCategory;
        severity: RiskSeverity;
        mode?: HighlightMode;
        autoScroll?: boolean;
      };
    }
  | { type: 'CLEAR_HIGHLIGHTS' }
  | {
      type: 'START_SCAN';
      payload: { tabId: number; forceRefresh?: boolean; sectionId?: string };
    }
  | {
      type: 'SCAN_RAW_TEXT';
      payload: { tabId: number; text: string; title?: string; url?: string };
    }
  | { type: 'ABORT_SCAN'; payload: { tabId: number } }
  | { type: 'GET_TAB_STATE'; payload: { tabId: number } }
  | { type: 'TAB_STATE_UPDATED'; payload: TabScanState }
  | { type: 'GET_SETTINGS' }
  | { type: 'UPDATE_SETTINGS'; payload: Partial<ExtensionSettings> }
  | { type: 'GET_CACHE_STATS' }
  | { type: 'CLEAR_CACHE' };
