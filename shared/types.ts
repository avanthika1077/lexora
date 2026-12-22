export type SupportedLanguage = 'English' | 'Hindi' | 'Telugu';

export type RiskLevel = 'RED' | 'ORANGE' | 'GREEN';

export type TrustStatus = 'supported' | 'partial' | 'not_found';

export type ChecklistStatus = 'Present' | 'Missing' | 'Unclear';

export interface SummaryField {
  value: string;
  trustStatus: TrustStatus;
  quote: string;
  page: string;
}

export interface DocumentSummary {
  agreementType: SummaryField;
  tenantName: SummaryField;
  landlordName: SummaryField;
  propertyAddress: SummaryField;
  startDate: SummaryField;
  endDate: SummaryField;
  monthlyRent: SummaryField;
  securityDeposit: SummaryField;
}

export interface AnalyzedClause {
  id: string;
  title: string;
  category: string;
  originalText: string;
  riskLevel: RiskLevel;
  explanation: string;
  whyItMatters: string;
  page: string;
  sourceQuote: string;
  trustStatus: TrustStatus;
}

export interface DeadlineItem {
  id: string;
  title: string;
  type:
    | 'start_date'
    | 'end_date'
    | 'rent_due'
    | 'notice_period'
    | 'renewal'
    | 'cancellation'
    | 'deposit_refund'
    | 'other';
  date: string; // YYYY-MM-DD when explicit, or empty string if recurring/relative
  displayDate: string;
  relativeRule: string;
  isPast: boolean;
  sourceQuote: string;
  page: string;
  trustStatus: TrustStatus;
}

export interface MissingClauseItem {
  id: string;
  item: string;
  status: ChecklistStatus;
  explanation: string;
  whyItMatters: string;
  sourceQuote: string;
  page: string;
}

export interface FairnessObservation {
  id: string;
  clauseTitle: string;
  imbalanceType: string;
  explanation: string;
  questionsToAsk: string[];
  sourceQuote: string;
  page: string;
  trustStatus: TrustStatus;
}

export interface NegotiationSuggestion {
  id: string;
  topic: string;
  existingWording: string;
  suggestedWording: string;
  reason: string;
  questionToAsk: string;
  page: string;
  sourceQuote: string;
}

export interface AnalysisResult {
  summary: DocumentSummary;
  clauses: AnalyzedClause[];
  deadlines: DeadlineItem[];
  missingClauses: MissingClauseItem[];
  fairnessChecks: FairnessObservation[];
  negotiationSuggestions: NegotiationSuggestion[];
  disclaimer: string;
}

export interface AgreementDocument {
  id: string;
  userId: string;
  name: string;
  originalFileName: string;
  fileType: string;
  language: SupportedLanguage;
  status: 'analyzed' | 'demo';
  pageCount: number;
  extractedText: string;
  analysis: AnalysisResult;
  createdAt: string;
  updatedAt: string;
  isDemoSample?: boolean;
}

export interface ReminderItem {
  id: string;
  userId: string;
  documentId: string;
  documentName: string;
  title: string;
  dueDate: string;
  note: string;
  completed: boolean;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  userId: string;
  action: string;
  detail: string;
  documentId?: string;
  createdAt: string;
}

export interface WhatIfStep {
  stepNumber: number;
  label: string;
  detail: string;
  kind: 'trigger' | 'condition' | 'penalty' | 'consequence' | 'missing';
  quote: string;
  page: string;
}

export interface WhatIfResult {
  id: string;
  documentId: string;
  question: string;
  summary: string;
  applicableClauses: string[];
  steps: WhatIfStep[];
  missingInformation: string;
  trustStatus: TrustStatus;
  disclaimer: string;
  createdAt: string;
}

export interface VersionDiffChange {
  category: 'added' | 'removed' | 'modified' | 'rent' | 'deposit' | 'notice' | 'penalty';
  title: string;
  oldText: string;
  newText: string;
  tenantImpact: string;
  severity: RiskLevel;
}

export interface VersionComparisonResult {
  id: string;
  userId: string;
  oldTitle: string;
  newTitle: string;
  summary: string;
  keyChanges: {
    rentChange: string;
    depositChange: string;
    noticePeriodChange: string;
    penaltyChange: string;
  };
  changes: VersionDiffChange[];
  disclaimer: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  preferredLanguage: SupportedLanguage;
  notifications: {
    deadlineReminders: boolean;
    riskAlerts: boolean;
    weeklySummary: boolean;
  };
  privacy: {
    autoDeleteDays: number;
    anonymizeReports: boolean;
  };
  createdAt: string;
}
