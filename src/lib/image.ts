const MAX_EDGE = 1600;
const QUALITY = 0.82;

/** Scale (w,h) down so the longest edge is at most `max`. Never upscales. */
export function fitWithin(w: number, h: number, max = MAX_EDGE): { width: number; height: number } {
  const longest = Math.max(w, h);
  if (longest <= max) return { width: w, height: h };
  const ratio = max / longest;
  return { width: Math.round(w * ratio), height: Math.round(h * ratio) };
}

function readAsDataURL(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

/**
 * Downscale and re-encode a pasted/dropped image before it is embedded in a
 * note, so a 12 MB screenshot does not become a 16 MB string in SQLite/sync.
 * GIF/SVG are left untouched (re-encoding would break animation/vectors).
 * Falls back to the original bytes if anything goes wrong.
 */
export async function imageFileToCompactDataURL(file: File): Promise<string> {
  const original = () => readAsDataURL(file);
  if (!file.type.startsWith("image/") || /gif|svg/.test(file.type)) return original();
  if (typeof createImageBitmap === "undefined" || typeof document === "undefined") return original();

  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = fitWithin(bitmap.width, bitmap.height);
    if (width === bitmap.width && file.size < 400_000) {
      bitmap.close?.();
      return original();
    }
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return original();
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();
    const keepsAlpha = file.type === "image/png";
    const out = canvas.toDataURL(keepsAlpha ? "image/webp" : "image/jpeg", QUALITY);
    // Only use the result if it is really smaller.
    return out.length < file.size * 1.37 ? out : original();
  } catch {
    return original();
  }
}
