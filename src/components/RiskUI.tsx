import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  HelpCircle,
  ShieldCheck,
} from 'lucide-react';
import type { ReactNode } from 'react';
import type { RiskLevel, TrustStatus } from '../../shared/types.ts';

export function RiskIndicator({ level }: { level: RiskLevel }) {
  if (level === 'RED') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap shrink-0">
        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
        High Risk
      </span>
    );
  }
  if (level === 'ORANGE') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
        Medium Risk
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
      Low Apparent Risk
    </span>
  );
}

export function TrustLabel({ status }: { status: TrustStatus }) {
  if (status === 'supported') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-800 whitespace-nowrap shrink-0">
        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
        Supported by document
      </span>
    );
  }
  if (status === 'partial') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 whitespace-nowrap shrink-0">
        <HelpCircle className="w-3.5 h-3.5 shrink-0" />
        Partially supported
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0">
      <FileSearch className="w-3.5 h-3.5 shrink-0" />
      Not found in document
    </span>
  );
}

export function ClauseEmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: ReactNode;
}) {
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-lg mx-auto my-8">
      <div className="w-11 h-11 rounded-lg bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center mx-auto mb-4">
        {icon || <FileSearch className="w-5 h-5" />}
      </div>
      <h3 className="text-base font-semibold text-[#0F1D3A] mb-2">{title}</h3>
      <p className="text-sm text-slate-600 leading-relaxed mb-6">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="px-4 py-2 text-sm font-medium text-white bg-[#0F1D3A] hover:bg-[#172A52] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
