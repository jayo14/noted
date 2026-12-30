import { describe, it } from "vitest";
import { searchService } from "../src/services/searchService";
import { classifyNoteIcon } from "../src/lib/noteClassifier";
import { extractTextFromJSONContent } from "../src/lib/utils";
import type { Note } from "../src/types";

// Deterministic synthetic library: seeded RNG, realistic note shapes.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const WORDS = "meeting notes project sqlite sync offline editor clipboard search design budget travel recipe workout study lecture invoice client website deploy database react typescript python rust tauri android windows linux export markdown checklist grocery market idea startup pitch research exam journal finance payment receipt".split(" ");
function makeNotes(n: number): Note[] {
  const rand = rng(42);
  const notes: Note[] = [];
  for (let i = 0; i < n; i++) {
    const paras = 2 + Math.floor(rand() * (rand() < 0.05 ? 60 : 10));
    const content: any[] = [];
    for (let p = 0; p < paras; p++) {
      const words = 8 + Math.floor(rand() * 30);
      const text = Array.from({ length: words }, () => WORDS[Math.floor(rand() * WORDS.length)]).join(" ");
      content.push({ type: "paragraph", content: [{ type: "text", text }] });
    }
    if (rand() < 0.2) {
      content.push({ type: "taskList", content: Array.from({ length: 5 }, (_, k) => ({
        type: "taskItem", attrs: { checked: k % 2 === 0 },
        content: [{ type: "paragraph", content: [{ type: "text", text: `task item ${k} ${WORDS[Math.floor(rand() * WORDS.length)]}` }] }],
      })) });
    }
    const day = 1 + Math.floor(rand() * 28);
    notes.push({
      id: `note-${i}`, user_id: "u1",
      title: `${WORDS[Math.floor(rand() * WORDS.length)]} ${WORDS[Math.floor(rand() * WORDS.length)]} ${i}`,
      content: { type: "doc", content },
      collection_id: rand() < 0.5 ? "col-1" : null,
      is_pinned: rand() < 0.05, is_hidden: false,
      created_at: `2026-11-${String(day).padStart(2, "0")}T10:00:00.000Z`,
      updated_at: `2026-12-${String(day).padStart(2, "0")}T10:00:00.000Z`,
      deleted_at: null, revision: 1 + Math.floor(rand() * 20),
    } as Note);
  }
  return notes;
}
function median(xs: number[]) { const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; }
function bench(label: string, fn: () => unknown, reps = 7) {
  fn(); // warmup
  const times: number[] = [];
  for (let r = 0; r < reps; r++) {
    const t0 = performance.now(); fn(); times.push(performance.now() - t0);
  }
  console.log(`BENCH ${label}: median ${median(times).toFixed(2)}ms  runs [${times.map((t) => t.toFixed(1)).join(", ")}]`);
  return median(times);
}
const filter = (q: string) => ({ section: "all" as const, collectionId: null, searchQuery: q, sortBy: "updated" as const });

describe.skipIf(!process.env.BENCH)("perf bench", () => {
  it("benchmarks", () => {
    for (const n of [1000, 10000]) {
      const notes = makeNotes(n);
      const bytes = JSON.stringify(notes).length;
      console.log(`\n=== ${n} notes, library JSON ${(bytes / 1048576).toFixed(1)} MiB ===`);
      bench(`search cold "sqlite sync" x${n}`, () => searchService.filterNotes(notes, filter("sqlite sync")));
      const typing = ["m", "me", "mee", "meet", "meeti", "meetin", "meeting", "meeting notes"];
      bench(`search typing 8 keystrokes x${n}`, () => { for (const q of typing) searchService.filterNotes(notes, filter(q)); });
      bench(`search no-match "zzzzqq" x${n}`, () => searchService.filterNotes(notes, filter("zzzzqq")));
      bench(`list filter empty query x${n}`, () => searchService.filterNotes(notes, filter("")));
      bench(`classify all x${n}`, () => { for (const note of notes) classifyNoteIcon(note); });
      bench(`extract text all x${n}`, () => { for (const note of notes) extractTextFromJSONContent(note.content); });
      const serialized = notes.map((note) => JSON.stringify(note.content));
      bench(`JSON.parse all content (reload) x${n}`, () => { for (const s of serialized) JSON.parse(s); });
    }
  }, 300000);
});
