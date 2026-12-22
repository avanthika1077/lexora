import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  AgreementDocument,
  AnalyzedClause,
  RiskLevel,
  SummaryField,
  WhatIfResult,
} from '../../shared/types.ts';
import { downloadAgreementPdfReport } from '../lib/pdfExport.ts';
import { ClauseEmptyState, RiskIndicator, TrustLabel } from './RiskUI.tsx';

interface RiskAnalysisPageProps {
  document: AgreementDocument | null;
  whatIfHistory: WhatIfResult[];
  anonymizeReports: boolean;
  onNavigateUpload: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function RiskAnalysisPage({
  document,
  whatIfHistory,
  anonymizeReports,
  onNavigateUpload,
  onNotify,
}: RiskAnalysisPageProps) {
  const [filter, setFilter] = useState<'ALL' | RiskLevel>('ALL');
  const [selectedClause, setSelectedClause] = useState<AnalyzedClause | null>(null);
  const [showFullSource, setShowFullSource] = useState(false);

  if (!document) {
    return (
      <ClauseEmptyState
        title="No agreement selected"
        description="Upload or choose a rental agreement from My Documents to review its Document Summary, Risk Heatmap, and Trust Meter citations."
        actionLabel="Upload Agreement"
        onAction={onNavigateUpload}
      />
    );
  }

  const s = document.analysis.summary;
  const summaryEntries: Array<{ label: string; field: SummaryField }> = [
    { label: 'Agreement Type', field: s.agreementType },
    { label: 'Tenant Name', field: s.tenantName },
    { label: 'Landlord Name', field: s.landlordName },
    { label: 'Property Address', field: s.propertyAddress },
    { label: 'Start Date', field: s.startDate },
    { label: 'End Date', field: s.endDate },
    { label: 'Monthly Rent', field: s.monthlyRent },
    { label: 'Security Deposit', field: s.securityDeposit },
  ];

  const redCount = document.analysis.clauses.filter((c) => c.riskLevel === 'RED').length;
  const orangeCount = document.analysis.clauses.filter((c) => c.riskLevel === 'ORANGE').length;
  const greenCount = document.analysis.clauses.filter((c) => c.riskLevel === 'GREEN').length;

  const visibleClauses = document.analysis.clauses.filter(
    (c) => filter === 'ALL' || c.riskLevel === filter
  );

  function handleDownloadPdf() {
    if (!document) return;
    downloadAgreementPdfReport(document, whatIfHistory, anonymizeReports);
    onNotify('success', 'PDF report downloaded with all 10 analysis sections.');
  }

  function handlePrint() {
    window.print();
  }

  return (
    <div className="space-y-6 animate-soft-reveal">
      {/* Header & Export Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6D28D9] mb-1">
            AI Analysis Results · {document.language} · {document.pageCount} page
            {document.pageCount === 1 ? '' : 's'}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0F1D3A] tracking-tight">
            {document.name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 no-print">
          <button
            type="button"
            onClick={() => setShowFullSource(true)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#0F1D3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-4 h-4" />
            Original Text
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-[#0F1D3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>
          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F1D3A] hover:bg-[#172A52] rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>
        </div>
      </div>

      {/* Informational Disclaimer */}
      <div className="bg-[#F5F3FF] border border-[#DDD6FE] rounded-xl p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#6D28D9] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          {document.analysis.disclaimer}
        </p>
      </div>

      {/* A. Document Summary + Trust Meter Grounding */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-base font-semibold text-[#0F1D3A]">
            A. Document Summary &amp; Trust Meter
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every extracted fact displays its supporting status, exact quote, and page reference. No overall confidence percentage is used.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-px bg-slate-200">
          {summaryEntries.map(({ label, field }) => (
            <div key={label} className="bg-white p-5 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500 mb-1">{label}</p>
                <p className="text-sm font-semibold text-[#0F1D3A] leading-snug">
                  {field.value || 'Not found in document'}
                </p>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between gap-2">
                  <TrustLabel status={field.trustStatus} />
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                    p. {field.page || 'N/A'}
                  </span>
                </div>
                {field.quote && (
                  <p className="text-[11px] text-slate-500 line-clamp-2 italic">
                    &ldquo;{field.quote}&rdquo;
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* B. Risk Heatmap */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#0F1D3A]">
              B. Risk Heatmap
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any clause card to inspect the original verbatim contract text and source citation.
            </p>
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto no-print">
            {(
              [
                ['ALL', `All (${document.analysis.clauses.length})`],
                ['RED', `High (${redCount})`],
                ['ORANGE', `Medium (${orangeCount})`],
                ['GREEN', `Low (${greenCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  filter === key
                    ? 'bg-white text-[#0F1D3A] shadow-sm'
                    : 'text-slate-600 hover:text-[#0F1D3A]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Summary Risk Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-3 gap-4 text-center">
          <div className="p-2 rounded-lg bg-red-50/70">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700">
              <AlertCircle className="w-3.5 h-3.5" />
              High Risk
            </div>
            <p className="font-mono text-2xl font-bold text-red-700 tabular-nums mt-1">
              {redCount}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-amber-50/70">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
              <AlertTriangle className="w-3.5 h-3.5" />
              Medium Risk
            </div>
            <p className="font-mono text-2xl font-bold text-amber-700 tabular-nums mt-1">
              {orangeCount}
            </p>
          </div>
          <div className="p-2 rounded-lg bg-emerald-50/70">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Low Apparent Risk
            </div>
            <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1">
              {greenCount}
            </p>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          {visibleClauses.map((clause) => {
            const borderTone =
              clause.riskLevel === 'RED'
                ? 'border-red-200 hover:border-red-300'
                : clause.riskLevel === 'ORANGE'
                  ? 'border-amber-200 hover:border-amber-300'
                  : 'border-emerald-200 hover:border-emerald-300';

            return (
              <button
                key={clause.id}
                type="button"
                onClick={() => setSelectedClause(clause)}
                className={`text-left bg-white border ${borderTone} rounded-xl p-5 transition-colors cursor-pointer flex flex-col justify-between gap-4`}
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-2">
                    <RiskIndicator level={clause.riskLevel} />
                    <span className="font-mono text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      Page {clause.page} · {clause.category}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-[#0F1D3A] mb-2">
                    {clause.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed mb-3">
                    {clause.explanation}
                  </p>
                  <p className="text-xs text-slate-500 leading-relaxed">
                    <strong className="text-[#0F1D3A] font-medium">Why it matters:</strong>{' '}
                    {clause.whyItMatters}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <TrustLabel status={clause.trustStatus} />
                  <span className="text-xs font-medium text-[#6D28D9] whitespace-nowrap">
                    View original clause
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Original Clause Modal */}
      {selectedClause && (
        <div
          className="fixed inset-0 z-50 bg-[#091224]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSelectedClause(null)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 shadow-xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-2">
                  <RiskIndicator level={selectedClause.riskLevel} />
                  <span className="text-xs text-slate-400">·</span>
                  <span className="text-xs text-slate-600">
                    {selectedClause.category} · Page {selectedClause.page}
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#0F1D3A]">
                  {selectedClause.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedClause(null)}
                aria-label="Close clause modal"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <p className="text-xs font-semibold text-slate-500 mb-1.5">
                Original Clause Text (Page {selectedClause.page})
              </p>
              <p className="text-sm font-mono text-[#0F1D3A] leading-relaxed whitespace-pre-wrap">
                {selectedClause.originalText}
              </p>
            </div>

            <div className="space-y-3 text-sm text-slate-700">
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">
                  Plain-Language Explanation
                </p>
                <p className="leading-relaxed">{selectedClause.explanation}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">
                  Why It Matters
                </p>
                <p className="leading-relaxed">{selectedClause.whyItMatters}</p>
              </div>
              <div className="pt-3 border-t border-slate-200 space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500">
                    Trust Meter Supporting Citation
                  </p>
                  <TrustLabel status={selectedClause.trustStatus} />
                </div>
                <p className="text-xs italic text-slate-600">
                  &ldquo;{selectedClause.sourceQuote || 'Not found verbatim.'}&rdquo;
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full Original Text Modal */}
      {showFullSource && (
        <div
          className="fixed inset-0 z-50 bg-[#091224]/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowFullSource(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[85vh] flex flex-col shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display font-bold text-[#0F1D3A]">
                Extracted Document Text — {document.name}
              </h3>
              <button
                type="button"
                onClick={() => setShowFullSource(false)}
                aria-label="Close source text"
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <pre className="p-6 overflow-y-auto text-xs font-mono text-slate-700 leading-relaxed whitespace-pre-wrap">
              {document.extractedText}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
