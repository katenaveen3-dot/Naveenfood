import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useFoodLoop } from '../context/FoodLoopContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useFoodLoop();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#176B45] shrink-0" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-[#F4A340] shrink-0" />
          );

        return (
          <div
            key={toast.id}
            className="pointer-events-auto bg-white border border-[#202A25]/12 rounded-xl px-4 py-3 shadow-lg flex items-start gap-3 text-sm text-[#202A25]"
          >
            <div className="mt-0.5">{icon}</div>
            <div className="flex-1 min-w-0">
              <p className="font-medium leading-snug">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#202A25]/40 hover:text-[#202A25] p-0.5"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
