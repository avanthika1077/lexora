import { MessageSquare, Scale } from 'lucide-react';
import type { AgreementDocument } from '../../shared/types.ts';
import { ClauseEmptyState, TrustLabel } from './RiskUI.tsx';

interface FairnessPageProps {
  document: AgreementDocument | null;
  onNavigateUpload: () => void;
}

export function FairnessPage({ document, onNavigateUpload }: FairnessPageProps) {
  if (!document) {
    return (
      <ClauseEmptyState
        title="Select an agreement for Fairness Check"
        description="Upload or choose a rental agreement to inspect potentially one-sided clauses and questions to raise before signing."
        actionLabel="Upload Agreement"
        onAction={onNavigateUpload}
        icon={<Scale className="w-5 h-5" />}
      />
    );
  }

  const items = document.analysis.fairnessChecks;

  return (
    <div className="space-y-6 animate-soft-reveal">
      <div>
        <p className="text-xs font-medium text-[#6D28D9] mb-1">
          Fairness Check · {document.name}
        </p>
        <h1 className="font-display text-2xl font-bold text-[#0F1D3A] tracking-tight">
          Potential One-Sided Conditions
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Highlights terms that appear asymmetric or broad. Flagged clauses are discussion prompts—not declarations of illegality.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm text-slate-600">
            No strongly imbalanced conditions were flagged in this agreement.
          </p>
        </div>
      ) : (
        <div className="grid gap-5">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-amber-700 mb-1">
                    Potential imbalance · {item.imbalanceType}
                  </p>
                  <h2 className="text-lg font-semibold text-[#0F1D3A]">
                    {item.clauseTitle}
                  </h2>
                </div>
                <div className="flex items-center gap-3">
                  <TrustLabel status={item.trustStatus} />
                  <span className="font-mono text-xs text-slate-400 tabular-nums">
                    Page {item.page}
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">
                {item.explanation}
              </p>

              {item.sourceQuote && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs font-mono text-slate-600 italic leading-relaxed">
                  &ldquo;{item.sourceQuote}&rdquo;
                </div>
              )}

              <div className="pt-2 border-t border-slate-100">
                <p className="text-xs font-semibold text-[#0F1D3A] flex items-center gap-1.5 mb-2">
                  <MessageSquare className="w-3.5 h-3.5 text-[#6D28D9]" />
                  Questions to ask before signing
                </p>
                <ul className="space-y-1.5">
                  {item.questionsToAsk.map((q) => (
                    <li key={q} className="text-sm text-slate-600 flex items-start gap-2">
                      <span className="text-[#6D28D9] font-semibold">·</span>
                      <span>{q}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
