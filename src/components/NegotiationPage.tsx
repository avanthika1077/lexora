import { Check, Copy, MessageSquareText, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import type { AgreementDocument } from '../../shared/types.ts';
import { ClauseEmptyState } from './RiskUI.tsx';

interface NegotiationPageProps {
  document: AgreementDocument | null;
  onNavigateUpload: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function NegotiationPage({
  document,
  onNavigateUpload,
  onNotify,
}: NegotiationPageProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!document) {
    return (
      <ClauseEmptyState
        title="Select an agreement for Negotiation Helper"
        description="Upload or open a rental agreement to generate calm landlord questions and draft alternative wording for discussion."
        actionLabel="Upload Agreement"
        onAction={onNavigateUpload}
        icon={<MessageSquareText className="w-5 h-5" />}
      />
    );
  }

  async function handleCopy(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      onNotify('success', 'Copied draft message to clipboard.');
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      onNotify('info', 'Copy unavailable in this browser context.');
    }
  }

  const items = document.analysis.negotiationSuggestions;

  return (
    <div className="space-y-6 animate-soft-reveal">
      <div>
        <p className="text-xs font-medium text-[#6D28D9] mb-1">
          Negotiation Helper · {document.name}
        </p>
        <h1 className="font-display text-2xl font-bold text-[#0F1D3A] tracking-tight">
          Questions &amp; Draft Alternative Wording
        </h1>
      </div>

      <div className="bg-[#F5F3FF] border border-[#DDD6FE] rounded-xl p-4 flex items-start gap-3">
        <ShieldCheck className="w-5 h-5 text-[#6D28D9] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
          All suggested wording below is a <strong>draft for discussion only, not legal advice</strong>. Tailor each question politely to your situation and consult a qualified legal professional if needed.
        </p>
      </div>

      <div className="space-y-5">
        {items.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500 mb-1">
                  Draft for discussion · Page {item.page}
                </p>
                <h2 className="text-lg font-semibold text-[#0F1D3A]">
                  {item.topic}
                </h2>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    item.id,
                    `Question: ${item.questionToAsk}\n\nSuggested draft wording: "${item.suggestedWording}"`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1D3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
              >
                {copiedId === item.id ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedId === item.id ? 'Copied' : 'Copy Draft'}
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                <p className="text-xs font-semibold text-slate-500 mb-1.5">
                  Existing Wording (Page {item.page})
                </p>
                <p className="text-xs font-mono text-slate-700 leading-relaxed">
                  &ldquo;{item.existingWording}&rdquo;
                </p>
              </div>
              <div className="bg-emerald-50/45 border border-emerald-200 rounded-lg p-4">
                <p className="text-xs font-semibold text-emerald-800 mb-1.5">
                  Suggested Draft Wording (For Discussion)
                </p>
                <p className="text-xs font-mono text-emerald-950 leading-relaxed">
                  &ldquo;{item.suggestedWording}&rdquo;
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-sm">
              <div>
                <p className="text-xs font-semibold text-slate-500 mb-1">
                  Reason for Suggestion
                </p>
                <p className="text-slate-700 leading-relaxed">{item.reason}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-[#6D28D9] mb-1">
                  Question to Ask the Landlord
                </p>
                <p className="text-[#0F1D3A] font-medium leading-relaxed">
                  &ldquo;{item.questionToAsk}&rdquo;
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
