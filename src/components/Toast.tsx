import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)]"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? AlertTriangle
              : Info;
        const styles =
          toast.type === 'success'
            ? 'bg-white border-emerald-200 text-[#0F1D3A]'
            : toast.type === 'error'
              ? 'bg-white border-red-200 text-[#0F1D3A]'
              : 'bg-white border-slate-200 text-[#0F1D3A]';
        const iconColor =
          toast.type === 'success'
            ? 'text-emerald-700'
            : toast.type === 'error'
              ? 'text-red-700'
              : 'text-[#6D28D9]';

        return (
          <div
            key={toast.id}
            role="status"
            className={`animate-soft-reveal flex items-start gap-3 p-3.5 rounded-xl border shadow-lg ${styles}`}
          >
            <Icon className={`w-4.5 h-4.5 mt-0.5 shrink-0 ${iconColor}`} />
            <p className="text-sm leading-snug flex-1 text-slate-700">{toast.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="text-slate-400 hover:text-slate-700 p-0.5 rounded-md transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
