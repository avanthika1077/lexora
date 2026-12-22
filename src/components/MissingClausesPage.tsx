import {
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Plus,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import type { AgreementDocument, ChecklistStatus } from '../../shared/types.ts';
import { ClauseEmptyState } from './RiskUI.tsx';

interface MissingClausesPageProps {
  document: AgreementDocument | null;
  onNavigateUpload: () => void;
}

export function MissingClausesPage({
  document,
  onNavigateUpload,
}: MissingClausesPageProps) {
  const [filter, setFilter] = useState<'ALL' | ChecklistStatus>('ALL');
  const [hiddenItems, setHiddenItems] = useState<string[]>([]);
  const [customChecklist, setCustomChecklist] = useState<string[]>([]);
  const [newItemText, setNewItemText] = useState('');

  if (!document) {
    return (
      <ClauseEmptyState
        title="Select an agreement to check missing clauses"
        description="Upload or choose a rental agreement to evaluate it against our practical 10-point rental checklist."
        actionLabel="Upload Agreement"
        onAction={onNavigateUpload}
      />
    );
  }

  const baseItems = document.analysis.missingClauses.filter(
    (item) => !hiddenItems.includes(item.item)
  );
  const filtered = baseItems.filter(
    (item) => filter === 'ALL' || item.status === filter
  );

  const presentCount = baseItems.filter((i) => i.status === 'Present').length;
  const unclearCount = baseItems.filter((i) => i.status === 'Unclear').length;
  const missingCount = baseItems.filter((i) => i.status === 'Missing').length;

  function handleAddCustomItem() {
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    if (!customChecklist.includes(trimmed)) {
      setCustomChecklist([...customChecklist, trimmed]);
    }
    setNewItemText('');
  }

  return (
    <div className="space-y-6 animate-soft-reveal">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6D28D9] mb-1">
            Missing Clause Detector · {document.name}
          </p>
          <h1 className="font-display text-2xl font-bold text-[#0F1D3A] tracking-tight">
            Configurable Agreement Checklist
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            This checklist is a practical review aid—not a universal legal requirement. Local rental rules vary by region.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto">
          {(
            [
              ['ALL', `All (${baseItems.length})`],
              ['Missing', `Missing (${missingCount})`],
              ['Unclear', `Unclear (${unclearCount})`],
              ['Present', `Present (${presentCount})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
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

      {/* Checklist Items */}
      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        {filtered.map((item) => {
          const isPresent = item.status === 'Present';
          const isMissing = item.status === 'Missing';
          const Icon = isPresent
            ? CheckCircle2
            : isMissing
              ? XCircle
              : AlertTriangle;
          const colorClass = isPresent
            ? 'text-emerald-700'
            : isMissing
              ? 'text-red-700'
              : 'text-amber-700';

          return (
            <div key={item.id} className="p-5 flex flex-col sm:flex-row sm:items-start gap-4">
              <div className={`inline-flex items-center gap-1.5 w-28 shrink-0 text-xs font-semibold pt-0.5 ${colorClass}`}>
                <Icon className="w-4 h-4 shrink-0" />
                {item.status}
              </div>

              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[#0F1D3A]">
                    {item.item}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setHiddenItems([...hiddenItems, item.item])}
                    className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer whitespace-nowrap"
                  >
                    Hide item
                  </button>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {item.explanation}
                </p>
                <p className="text-xs text-slate-500">
                  <strong className="text-[#0F1D3A] font-medium">Why it may matter:</strong>{' '}
                  {item.whyItMatters}
                </p>
                {item.sourceQuote && (
                  <p className="text-xs italic text-slate-500 pt-1">
                    Page {item.page}: &ldquo;{item.sourceQuote}&rdquo;
                  </p>
                )}
              </div>
            </div>
          );
        })}

        {customChecklist.map((label) => (
          <div key={label} className="p-5 flex items-start gap-4 bg-slate-50/50">
            <div className="inline-flex items-center gap-1.5 w-28 shrink-0 text-xs font-semibold text-slate-600 pt-0.5">
              <HelpCircle className="w-4 h-4 shrink-0" />
              Custom Check
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-semibold text-[#0F1D3A]">{label}</h3>
              <p className="text-xs text-slate-500 mt-1">
                Added to your personal review list — verify this item manually or run a What-If question.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setCustomChecklist(customChecklist.filter((x) => x !== label))
              }
              className="text-xs text-red-600 hover:underline cursor-pointer"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      {/* Add custom checklist item */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <input
          type="text"
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          placeholder="Add a custom checklist item (e.g., Parking space allocation, Painting clause)..."
          className="flex-1 px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6D28D9]/25 focus:border-[#6D28D9]"
        />
        <button
          type="button"
          onClick={handleAddCustomItem}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0F1D3A] bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Check
        </button>
        {hiddenItems.length > 0 && (
          <button
            type="button"
            onClick={() => setHiddenItems([])}
            className="text-xs font-medium text-[#6D28D9] hover:underline cursor-pointer whitespace-nowrap"
          >
            Restore hidden ({hiddenItems.length})
          </button>
        )}
      </div>
    </div>
  );
}
