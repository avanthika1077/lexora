import {
  AlertTriangle,
  ArrowDown,
  GitBranch,
  HelpCircle,
  Loader2,
  Send,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type {
  AgreementDocument,
  SupportedLanguage,
  WhatIfResult,
} from '../../shared/types.ts';
import { api } from '../lib/api.ts';
import { ClauseEmptyState, TrustLabel } from './RiskUI.tsx';

interface WhatIfPageProps {
  document: AgreementDocument | null;
  history: WhatIfResult[];
  defaultLanguage: SupportedLanguage;
  onResultAdded: (result: WhatIfResult) => void;
  onNavigateUpload: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const EXAMPLE_QUESTIONS = [
  'What happens if I pay rent late?',
  'What happens if I leave before the agreement ends?',
  'What happens if the landlord refuses to return my deposit?',
  'What happens if I terminate without giving notice?',
];

export function WhatIfPage({
  document,
  history,
  defaultLanguage,
  onResultAdded,
  onNavigateUpload,
  onNotify,
}: WhatIfPageProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeResult, setActiveResult] = useState<WhatIfResult | null>(
    history[0] || null
  );
  const [error, setError] = useState('');

  if (!document) {
    return (
      <ClauseEmptyState
        title="Select an agreement for the What-If Simulator"
        description="Upload or open a rental agreement to test real-life tenant scenarios and trace contract consequences step by step."
        actionLabel="Upload Agreement"
        onAction={onNavigateUpload}
        icon={<GitBranch className="w-5 h-5" />}
      />
    );
  }

  const displayedResult = activeResult || history[0] || null;

  async function runScenario(prompt: string) {
    if (!document) return;
    const trimmed = prompt.trim();
    if (trimmed.length < 5) {
      setError('Please enter a scenario question.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const res = await api.runWhatIf(document.id, {
        question: trimmed,
        language: document.language || defaultLanguage,
      });
      setActiveResult(res.result);
      onResultAdded(res.result);
      onNotify('success', 'Scenario flowchart generated from your agreement.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Simulation failed.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    runScenario(question);
  }

  return (
    <div className="space-y-6 animate-soft-reveal">
      <div>
        <p className="text-xs font-medium text-[#6D28D9] mb-1">
          What-If Simulator · {document.name}
        </p>
        <h1 className="font-display text-2xl font-bold text-[#0F1D3A] tracking-tight">
          Interactive Scenario Simulator
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Ask what happens in a specific situation to trace applicable clauses, conditions, penalties, and missing details.
        </p>
      </div>

      {/* Question Input */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a scenario, e.g., What happens if I pay rent 10 days late?"
            className="flex-1 px-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-60 rounded-lg cursor-pointer whitespace-nowrap"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Simulate
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {EXAMPLE_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={loading}
              onClick={() => {
                setQuestion(q);
                runScenario(q);
              }}
              className="px-3 py-1.5 text-xs font-medium text-[#0F1D3A] bg-slate-100 hover:bg-[#F5F3FF] hover:text-[#6D28D9] rounded-md transition-colors cursor-pointer disabled:opacity-60"
            >
              {q}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      {loading && (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <Loader2 className="w-6 h-6 text-[#6D28D9] animate-spin mx-auto" />
          <p className="text-sm font-medium text-[#0F1D3A]">
            Searching relevant clauses and building your flowchart...
          </p>
        </div>
      )}

      {/* Active Flowchart Result */}
      {!loading && displayedResult && (
        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#0F1D3A]">
                  {displayedResult.question}
                </h2>
                <TrustLabel status={displayedResult.trustStatus} />
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {displayedResult.summary}
              </p>
              {displayedResult.applicableClauses.length > 0 && (
                <p className="text-xs text-slate-500">
                  <strong className="text-[#0F1D3A] font-medium">
                    Referenced clauses:
                  </strong>{' '}
                  {displayedResult.applicableClauses.join(' · ')}
                </p>
              )}
            </div>

            {/* Vertical Visual Flowchart */}
            <div className="flex flex-col items-center">
              {displayedResult.steps.map((step, idx) => {
                const isMissing = step.kind === 'missing';
                const isPenalty = step.kind === 'penalty';
                const boxStyle = isMissing
                  ? 'bg-slate-50 border-dashed border-slate-300'
                  : isPenalty
                    ? 'bg-red-50/40 border-red-200'
                    : 'bg-white border-slate-200';
                const labelTone = isMissing
                  ? 'text-slate-600'
                  : isPenalty
                    ? 'text-red-700'
                    : 'text-[#6D28D9]';

                return (
                  <div key={`${displayedResult.id}-step-${step.stepNumber}`} className="w-full flex flex-col items-center">
                    <div className={`w-full border rounded-xl p-5 ${boxStyle}`}>
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold capitalize ${labelTone}`}>
                          {isMissing ? (
                            <HelpCircle className="w-3.5 h-3.5" />
                          ) : isPenalty ? (
                            <AlertTriangle className="w-3.5 h-3.5" />
                          ) : (
                            <GitBranch className="w-3.5 h-3.5" />
                          )}
                          Step {step.stepNumber} · {step.kind}
                        </span>
                        <span className="font-mono text-xs text-slate-400 tabular-nums">
                          Page {step.page}
                        </span>
                      </div>
                      <h3 className="text-base font-semibold text-[#0F1D3A] mb-1">
                        {step.label}
                      </h3>
                      <p className="text-sm text-slate-600 leading-relaxed mb-2">
                        {step.detail}
                      </p>
                      {step.quote && (
                        <p className="text-xs italic text-slate-500 pt-2 border-t border-slate-200/70">
                          &ldquo;{step.quote}&rdquo;
                        </p>
                      )}
                    </div>
                    {idx < displayedResult.steps.length - 1 && (
                      <div className="py-2 text-slate-400">
                        <ArrowDown className="w-5 h-5" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-amber-900 mb-2">
                Missing / Unspecified Information
              </h3>
              <p className="text-xs sm:text-sm text-amber-800 leading-relaxed">
                {displayedResult.missingInformation}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <p className="text-xs text-slate-500 leading-relaxed">
                {displayedResult.disclaimer}
              </p>
            </div>

            {history.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200">
                  <h3 className="text-xs font-semibold text-[#0F1D3A]">
                    Saved Scenarios ({history.length})
                  </h3>
                </div>
                <div className="divide-y divide-slate-200 max-h-72 overflow-y-auto">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveResult(item)}
                      className={`w-full px-4 py-3 text-left hover:bg-slate-50 cursor-pointer ${
                        displayedResult.id === item.id ? 'bg-[#F5F3FF]' : ''
                      }`}
                    >
                      <p className="text-xs font-medium text-[#0F1D3A] line-clamp-2">
                        {item.question}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
