import type { Note } from "@/types";
import { extractTextFromJSONContent } from "./utils";

/**
 * Derived per-note data that search/list rendering needs on every keystroke:
 * extracted body text, lowercased copies, parsed timestamps, checklist flag.
 *
 * Previously this was recomputed for every note on every search keystroke
 * and every sort comparison re-parsed dates. Notes are versioned by
 * `revision` (every update bumps it, including sync conflict resolution),
 * so derived data is cached per note id and reused until the revision or
 * updated_at changes. Results are identical to computing it fresh.
 */
export interface NoteDerived {
  revision: number;
  updatedAt: string;
  titleLower: string;
  bodyText: string;
  bodyLower: string;
  updatedMs: number;
  createdMs: number;
  hasChecklist: boolean;
}

const MAX_ENTRIES = 25000;
const cache = new Map<string, NoteDerived>();

export function getNoteDerived(note: Note): NoteDerived {
  const revision = note.revision || 1;
  const hit = cache.get(note.id);
  if (hit && hit.revision === revision && hit.updatedAt === note.updated_at) {
    return hit;
  }

  const bodyText = extractTextFromJSONContent(note.content);
  const raw = JSON.stringify(note.content);
  const derived: NoteDerived = {
    revision,
    updatedAt: note.updated_at,
    titleLower: note.title.toLowerCase(),
    bodyText,
    bodyLower: bodyText.toLowerCase(),
    updatedMs: new Date(note.updated_at).getTime(),
    createdMs: new Date(note.created_at).getTime(),
    hasChecklist: raw.includes('"type":"taskList"') || raw.includes('"type":"taskItem"'),
  };

  if (cache.size >= MAX_ENTRIES && !cache.has(note.id)) {
    // FIFO eviction: Map preserves insertion order.
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(note.id, derived);
  return derived;
}

/** Drop all cached derived data (tests, account switch, clear-all-data). */
export function clearNoteDerivedCache(): void {
  cache.clear();
}
