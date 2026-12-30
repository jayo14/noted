import { describe, it, expect, beforeEach } from "vitest";
import { searchService } from "../src/services/searchService";
import { classifyNoteIcon } from "../src/lib/noteClassifier";
import { clearNoteDerivedCache, getNoteDerived } from "../src/lib/noteDerived";
import type { Note } from "../src/types";

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: "note-1",
    user_id: "user-1",
    title: "Meeting Notes",
    content: {
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "Discussed SQLite sync and offline search." }],
        },
      ],
    },
    collection_id: null,
    is_pinned: false,
    is_hidden: false,
    created_at: "2026-11-01T10:00:00.000Z",
    updated_at: "2026-11-01T12:00:00.000Z",
    deleted_at: null,
    revision: 1,
    ...overrides,
  } as Note;
}

const filter = (searchQuery: string) =>
  ({ section: "all", collectionId: null, searchQuery, sortBy: "updated" }) as const;

describe("note derived cache", () => {
  beforeEach(() => clearNoteDerivedCache());

  it("reuses derived data for the same note version", () => {
    const note = makeNote();
    expect(getNoteDerived(note)).toBe(getNoteDerived({ ...note }));
  });

  it("recomputes when revision bumps", () => {
    const v1 = makeNote();
    expect(getNoteDerived(v1).bodyLower).toContain("sqlite");
    const v2 = makeNote({
      revision: 2,
      updated_at: "2026-11-02T12:00:00.000Z",
      content: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Groceries and market list." }] }],
      },
    });
    expect(getNoteDerived(v2).bodyLower).toContain("groceries");
    expect(getNoteDerived(v2).bodyLower).not.toContain("sqlite");
  });

  it("search reflects edited content after a revision bump", () => {
    const v1 = makeNote();
    expect(searchService.filterNotes([v1], filter("sqlite"))).toHaveLength(1);
    const v2 = makeNote({
      revision: 2,
      updated_at: "2026-11-02T12:00:00.000Z",
      title: "Shopping",
      content: {
        type: "doc",
        content: [{ type: "paragraph", content: [{ type: "text", text: "Oat milk and espresso." }] }],
      },
    });
    expect(searchService.filterNotes([v2], filter("sqlite"))).toHaveLength(0);
    expect(searchService.filterNotes([v2], filter("espresso"))).toHaveLength(1);
  });

  it("search scores and snippets are unchanged by caching", () => {
    const notes = [
      makeNote(),
      makeNote({
        id: "note-2",
        title: "SQLite deep dive",
        updated_at: "2026-11-03T12:00:00.000Z",
        content: {
          type: "doc",
          content: [{ type: "paragraph", content: [{ type: "text", text: "FTS5 indexes and bm25 ranking." }] }],
        },
      }),
    ];
    const first = searchService.filterNotes(notes, filter("sqlite"));
    const second = searchService.filterNotes(notes, filter("sqlite"));
    expect(second).toEqual(first);
    expect(first[0].note.id).toBe("note-2"); // title match outranks body match
    expect(first[1].snippet).toContain("SQLite");
  });

  it("classifier cache updates after a revision bump", () => {
    const v1 = makeNote({ title: "Groceries" });
    expect(classifyNoteIcon(v1).categoryName).toBe("Shopping");
    const v2 = makeNote({
      title: "Workout plan",
      revision: 2,
      updated_at: "2026-11-02T12:00:00.000Z",
    });
    expect(classifyNoteIcon(v2).categoryName).not.toBe("Shopping");
  });

  it("uncached classification sees unsaved editor content", () => {
    const saved = makeNote({ title: "Groceries" });
    expect(classifyNoteIcon(saved).categoryName).toBe("Shopping");
    const unsaved = makeNote({ title: "Recipe for dinner" });
    expect(classifyNoteIcon(unsaved, undefined, { uncached: true }).categoryName).toBe("Recipes");
  });
});
