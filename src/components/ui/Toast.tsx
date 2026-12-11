import React, { useEffect, useState } from "react";
import { CheckCircle, AlertCircle, Info, AlertTriangle } from "lucide-react";
import { subscribeToToasts, removeToast, type Toast, type ToastType } from "@/lib/toast";

const typeIcon: Record<ToastType, React.ElementType> = {
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
};

const typeColors: Record<ToastType, string> = {
  success: "text-emerald-500",
  error: "text-red-500",
  info: "text-blue-500",
  warning: "text-amber-500",
};

const ToastItem: React.FC<{ toast: Toast }> = ({ toast }) => {
  const Icon = typeIcon[toast.type];
  return (
    <div
      role={toast.type === "error" ? "alert" : "status"}
      className="liquid-glass-pill pointer-events-auto flex max-w-[min(92vw,420px)] items-center gap-3 rounded-full py-2 pl-3.5 pr-2 animate-fuse"
    >
      <Icon size={18} strokeWidth={2.2} className={`flex-shrink-0 ${typeColors[toast.type]}`} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold text-[var(--text-primary)]">{toast.title}</div>
        {toast.message && <div className="truncate text-[11px] text-[var(--text-muted)]">{toast.message}</div>}
      </div>
      {toast.action && (
        <button
          onClick={() => {
            toast.action?.onClick();
            removeToast(toast.id);
          }}
          className="press flex-shrink-0 rounded-full bg-[var(--accent)] px-3 py-1 text-[12px] font-semibold text-[var(--accent-contrast)] cursor-pointer"
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
};

export const ToastContainer: React.FC = () => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => subscribeToToasts((state) => setToasts(state.toasts)), []);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-[80] flex flex-col-reverse items-center gap-2 px-3"
      style={{ bottom: "calc(var(--safe-area-bottom) + 72px)" }}
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
};

ToastContainer.displayName = "ToastContainer";
