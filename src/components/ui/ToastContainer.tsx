import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useStore();
  if (toasts.length === 0) return null;

  return (
    <div
      className="no-print fixed bottom-5 left-5 right-5 z-50 flex flex-col items-start gap-2 sm:left-5 sm:right-auto sm:max-w-sm"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneClasses =
          toast.tone === 'error'
            ? 'border-[#ecc4c4] bg-danger-bg text-danger'
            : toast.tone === 'info'
              ? 'border-[#c2dae8] bg-info-bg text-info'
              : 'border-[#bce0cc] bg-ok-bg text-ok';
        const Icon =
          toast.tone === 'error' ? AlertCircle : toast.tone === 'info' ? Info : CheckCircle2;

        return (
          <div
            key={toast.id}
            className={`animate-fade-rise flex w-full items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-lg ${toneClasses}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1 leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="rounded-lg p-0.5 opacity-70 hover:opacity-100"
              aria-label="إغلاق التنبيه"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
