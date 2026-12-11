export type ToastType = "success" | "error" | "info" | "warning";

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  action?: { label: string; onClick: () => void };
}

interface ToastState {
  toasts: Toast[];
  add: (toast: Omit<Toast, "id">) => void;
  remove: (id: string) => void;
}

const TOASTS_KEY = "noted_toasts";

let listeners: Array<(state: ToastState) => void> = [];
let toasts: Toast[] = [];
let idCounter = 0;

const defaultDurations: Record<ToastType, number> = {
  success: 3000,
  error: 5000,
  info: 4000,
  warning: 4000,
};

function notify() {
  const state: ToastState = {
    toasts,
    add: addToast,
    remove: removeToast,
  };
  listeners.forEach((l) => l(state));
}

export function addToast(
  typeOrToast: ToastType | Omit<Toast, "id">,
  title?: string,
  message?: string,
) {
  let toast: Omit<Toast, "id">;

  if (typeof typeOrToast === "string") {
    toast = { type: typeOrToast, title: title || "", message };
  } else {
    toast = typeOrToast;
  }

  idCounter += 1;
  const id = `toast-${idCounter}-${Date.now()}`;
  const newToast: Toast = {
    ...toast,
    id,
    duration: toast.duration ?? defaultDurations[toast.type],
  };
  toasts = [newToast, ...toasts];
  notify();

  // Auto-remove after duration
  setTimeout(() => {
    removeToast(id);
  }, newToast.duration);

  return id;
}

export function removeToast(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  notify();
}

export function useToast() {
  return {
    toasts,
    add: addToast,
    remove: removeToast,
  };
}

export function subscribeToToasts(listener: (state: ToastState) => void) {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
}
