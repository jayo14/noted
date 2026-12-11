/** Light tactile feedback on devices that support it (Android WebView, some browsers). No-op elsewhere. */
export function haptic(kind: "light" | "medium" | "success" = "light"): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(kind === "light" ? 8 : kind === "medium" ? 16 : [10, 40, 14]);
  } catch {
    /* ignore */
  }
}
