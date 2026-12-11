import type { DatabaseAdapter } from "./types";
import { IndexedDBAdapter } from "./indexeddb";
import { TauriSqlAdapter } from "./tauri-sql";

export * from "./types";
export * from "./indexeddb";
export * from "./tauri-sql";

let instancePromise: Promise<DatabaseAdapter> | null = null;

async function createAdapter(): Promise<DatabaseAdapter> {
  const isTauri =
    typeof window !== "undefined" &&
    Boolean((window as unknown as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__);

  if (isTauri) {
    try {
      const tauriAdapter = new TauriSqlAdapter();
      await tauriAdapter.init();
      console.log("[Storage] Initialized Tauri SQLite adapter");
      return tauriAdapter;
    } catch (e) {
      console.warn("[Storage] Tauri SQLite failed to init, falling back to IndexedDB:", e);
    }
  }

  const idbAdapter = new IndexedDBAdapter();
  await idbAdapter.init();
  console.log("[Storage] Initialized IndexedDB adapter");
  return idbAdapter;
}

/** Single shared adapter. The promise is cached so concurrent callers at startup never race to create duplicates. */
export function getStorageAdapter(): Promise<DatabaseAdapter> {
  if (!instancePromise) {
    instancePromise = createAdapter().catch((err) => {
      instancePromise = null; // allow retry after a failed init
      throw err;
    });
  }
  return instancePromise;
}
