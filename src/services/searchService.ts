import type { Note, FilterState } from "@/types";
import { getNoteDerived } from "@/lib/noteDerived";

export interface SearchResult {
  note: Note;
  matchScore: number;
  snippet?: string;
}

export class SearchService {
  private static instance: SearchService;

  public static getInstance(): SearchService {
    if (!SearchService.instance) {
      SearchService.instance = new SearchService();
    }
    return SearchService.instance;
  }

  public filterNotes(notes: Note[], filter: FilterState): SearchResult[] {
    const { section, collectionId, searchQuery, sortBy = "updated", onlyChecklists = false } = filter;

    // 1. Filter by section / collection
    let scopedNotes: Note[] = [];

    if (section === "trash") {
      scopedNotes = notes.filter((n) => n.deleted_at !== null);
    } else if (section === "hidden") {
      scopedNotes = notes.filter((n) => n.deleted_at === null && Boolean(n.is_hidden));
    } else {
      // Normal active notes (not deleted and not hidden)
      const activeNotes = notes.filter((n) => n.deleted_at === null && !n.is_hidden);

      if (section === "all") {
        scopedNotes = activeNotes;
      } else if (section === "pinned") {
        scopedNotes = activeNotes.filter((n) => n.is_pinned);
      } else if (section === "today") {
        const todayIso = new Date().toISOString().slice(0, 10);
        scopedNotes = activeNotes.filter(
          (n) => n.updated_at.slice(0, 10) === todayIso || n.created_at.slice(0, 10) === todayIso,
        );
      } else if (section === "archive") {
        // "archive" section: notes that are soft-deleted (deleted_at !== null).
        // This mirrors what the mobile "Trash" button maps to.
        scopedNotes = notes.filter((n) => n.deleted_at !== null && !n.is_hidden);
      } else if (section === "collection" && collectionId) {
        scopedNotes = activeNotes.filter((n) => n.collection_id === collectionId);
      } else {
        scopedNotes = activeNotes;
      }
    }

    // Optional checklist filter
    if (onlyChecklists) {
      scopedNotes = scopedNotes.filter((n) => getNoteDerived(n).hasChecklist);
    }

    // 2. If no search query, return sorted. Decorate with the sort key once
    // per note instead of looking it up on every comparison.
    const trimmedQuery = searchQuery.trim().toLowerCase();
    if (!trimmedQuery) {
      const decorated = scopedNotes.map((note) => {
        const derived = getNoteDerived(note);
        return {
          note,
          pinned: section !== "trash" && note.is_pinned ? 1 : 0,
          key: sortBy === "created" ? derived.createdMs : derived.updatedMs,
        };
      });
      decorated.sort((a, b) => {
        if (a.pinned !== b.pinned) return b.pinned - a.pinned;
        if (sortBy === "title") return a.note.title.localeCompare(b.note.title);
        return b.key - a.key;
      });
      return decorated.map(({ note }) => ({ note, matchScore: 0 }));
    }

    // 3. Search query matching
    const results: Array<SearchResult & { updatedMs: number }> = [];
    const queryTerms = trimmedQuery.split(/\s+/).filter((t) => t.length > 0);

    for (const note of scopedNotes) {
      const derived = getNoteDerived(note);
      const titleLower = derived.titleLower;
      const bodyText = derived.bodyText;
      const bodyLower = derived.bodyLower;

      let score = 0;
      let matchedInTitle = false;
      let matchedInBody = false;

      // Title exact or terms match
      if (titleLower === trimmedQuery) {
        score += 100;
        matchedInTitle = true;
      } else if (titleLower.includes(trimmedQuery)) {
        score += 50;
        matchedInTitle = true;
      } else {
        let titleMatchCount = 0;
        for (const term of queryTerms) if (titleLower.includes(term)) titleMatchCount++;
        if (titleMatchCount > 0) {
          score += titleMatchCount * 15;
          matchedInTitle = true;
        }
      }

      // Body terms match. indexOf doubles as the snippet position below,
      // so the body is not scanned a second time for the snippet.
      const phraseIdx = bodyLower.indexOf(trimmedQuery);
      if (phraseIdx !== -1) {
        score += 30;
        matchedInBody = true;
      } else {
        let bodyMatchCount = 0;
        for (const term of queryTerms) if (bodyLower.includes(term)) bodyMatchCount++;
        if (bodyMatchCount > 0) {
          score += bodyMatchCount * 5;
          matchedInBody = true;
        }
      }

      if (matchedInTitle || matchedInBody) {
        // Boost pinned notes slightly
        if (note.is_pinned) score += 5;

        // Generate context snippet from the first matched query term (full query preferred)
        let snippet = "";
        const term = trimmedQuery;
        const idx = phraseIdx;
        if (idx !== -1 && term.length > 0) {
          const start = Math.max(0, idx - 40);
          const end = Math.min(bodyText.length, idx + term.length + 60);
          snippet = (start > 0 ? "..." : "") + bodyText.slice(start, end).trim() + (end < bodyText.length ? "..." : "");
        }

        results.push({
          note,
          matchScore: score,
          snippet: snippet || undefined,
          updatedMs: derived.updatedMs,
        });
      }
    }

    // Sort results by match score descending, then updated_at
    results.sort((a, b) => {
      if (b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore;
      }
      return b.updatedMs - a.updatedMs;
    });

    return results.map(({ note, matchScore, snippet }) => ({ note, matchScore, snippet }));
  }
}

export const searchService = SearchService.getInstance();
