import React, { useEffect, useState } from "react";
import { CheckCircle, AlertCircle, Info, AlertTriangle } from "lucide-react";
import { subscribeToToasts, Toast, ToastType } from "@/lib/toast";

const typeIcon: Record<ToastType, React.ElementType> = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

const typeColors: Record<ToastType, string> = {
  success: "text-emerald-600 dark:text-emerald-400",
  error: "text-red-500 dark:text-red-400",
  info: "text-blue-600 dark:text-blue-400",
  warning: "text-amber-500 dark:text-amber-400",
};

interface ToastItemProps {
  toast: Toast;
  onDismiss: () => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ toast, onDismiss }) => {
  const Icon = typeIcon[toast.type];
  const color = typeColors[toast.type];

  return (
    <div
      className={`flex items-start gap-3 rounded-xl p-3 border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-lg animate-fuse ${color}`}
    >
      <div className="flex-shrink-0 mt-0.5">
        <Icon size={18} strokeWidth={2.2} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-semibold text-[var(--text-primary)]">
          {toast.title}
        </div>
        {toast.message && (
          <div className="text-xs text-[var(--text-muted)] mt-0.5">
            {toast.message}
          </div>
        )}
      </div>
      <button
        onClick={onDismiss}
        className="flex-shrink-0 rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        aria-label="Dismiss"
      >
        <span className="sr-only">Dismiss</span>
      </button>
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const unsub = subscribeToToasts((state) => {
      setToasts(state.toasts);
    });
    return unsub;
  }, []);

  return (
    <div className="fixed top-4 right-4 z-[60] flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          onDismiss={() => {
            // Import dynamically to avoid circular issues
            import("@/lib/toast").then(({ removeToast }) => {
              removeToast(toast.id);
            });
          }}
        />
      ))}
    </div>
  );
};

ToastContainer.displayName = "ToastContainer";
