import React, { useRef, useState, useEffect, useMemo } from "react";
import type { Note, Collection, FilterState } from "@/types";
import { NoteCard } from "./NoteCard";
import { searchService } from "@/services/searchService";
import { formatCompactRelativeTime } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
import { settingsService, type NotesViewMode } from "@/services/settingsService";
import { Skeleton } from "@/components/ui/Skeleton";

interface NotesPanelProps {
  notes: Note[];
  collections: Collection[];
  filter: FilterState;
  selectedNoteId: string | null;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onSearchChange: (query: string) => void;
  onSortChange?: (sortBy: any) => void;
  onToggleChecklistFilter?: () => void;
  onEmptyTrash?: () => void;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
  isSidebarCollapsed?: boolean;
  onToggleSidebar?: () => void;
  isLoading?: boolean;
}

export const NotesPanel: React.FC<NotesPanelProps> = ({
  notes,
  collections,
  filter,
  selectedNoteId,
  onSelectNote,
  onCreateNote,
  onSearchChange,
  searchInputRef: externalSearchRef,
  isSidebarCollapsed = false,
  onToggleSidebar,
  isLoading = false,
}) => {
  const internalSearchRef = useRef<HTMLInputElement>(null);
  const searchInputRef = externalSearchRef || internalSearchRef;
  const [prefs, setPrefs] = useState(() => settingsService.getPreferences());
  const viewMode: NotesViewMode = prefs.notesViewMode || "list";

  useEffect(() => {
    return settingsService.subscribe((nextPrefs) => {
      setPrefs(nextPrefs);
    });
  }, []);

  const handleSetViewMode = (mode: NotesViewMode) => {
    settingsService.updatePreferences({ notesViewMode: mode });
  };

  // While a note is open, keep it where it was. Saving bumps updated_at, which
  // would otherwise make the row jump to the top under the user's cursor.
  const frozenRef = useRef<{ id: string | null; stamp: string | null }>({ id: null, stamp: null });
  if (frozenRef.current.id !== selectedNoteId) {
    const sel = notes.find((n) => n.id === selectedNoteId);
    frozenRef.current = { id: selectedNoteId, stamp: sel?.updated_at ?? null };
  }

  const searchResults = useMemo(() => {
    const { id, stamp } = frozenRef.current;
    const stable =
      id && stamp ? notes.map((n) => (n.id === id ? { ...n, updated_at: stamp } : n)) : notes;
    const results = searchService.filterNotes(stable, filter);
    // Hand the real (latest) note back so previews stay live.
    const byId = new Map(notes.map((n) => [n.id, n]));
    return results.map((r) => ({ ...r, note: byId.get(r.note.id) ?? r.note }));
  }, [notes, filter, selectedNoteId]);

  // Compute most recently edited note for the bottom bar "Last edited: X"
  const mostRecentNote = useMemo(() => {
    return notes.reduce<Note | null>((latest, current) => {
      if (!latest) return current;
      return new Date(current.updated_at).getTime() > new Date(latest.updated_at).getTime()
        ? current
        : latest;
    }, null);
  }, [notes]);

  const lastEditedTime = mostRecentNote
    ? formatCompactRelativeTime(mostRecentNote.updated_at)
    : "—";

  return (
    <div className="flex h-full w-full flex-shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-notes-panel)] select-none">
      {/* Search Bar matching Image 0 with optional Sidebar toggle */}
      <div className="p-3 pb-2 pt-2.5">
        <div className="flex items-center gap-1.5">
          {onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title={isSidebarCollapsed ? "Show sidebar (Ctrl+\\)" : "Hide sidebar (Ctrl+\\)"}
              aria-label="Toggle sidebar"
            >
              <Icon name="segment" size={16} />
            </button>
          )}
          <div className="liquid-glass-input relative flex flex-1 items-center min-w-0">
            <Icon
              name="search"
              size={16}
              className="absolute left-3 z-10 text-[var(--text-muted)] pointer-events-none"
            />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search notes"
              aria-label="Search notes"
              value={filter.searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                // Arrow keys move through results, Enter opens, Escape clears: no mouse needed.
                const idx = searchResults.findIndex((r) => r.note.id === selectedNoteId);
                if (e.key === "ArrowDown" && searchResults.length) {
                  e.preventDefault();
                  onSelectNote(searchResults[Math.min(idx + 1, searchResults.length - 1)].note.id);
                } else if (e.key === "ArrowUp" && searchResults.length) {
                  e.preventDefault();
                  onSelectNote(searchResults[Math.max(idx - 1, 0)].note.id);
                } else if (e.key === "Enter" && searchResults.length) {
                  e.preventDefault();
                  if (idx < 0) onSelectNote(searchResults[0].note.id);
                  (e.target as HTMLInputElement).blur();
                  document.querySelector<HTMLElement>(".tiptap")?.focus();
                } else if (e.key === "Escape") {
                  onSearchChange("");
                  (e.target as HTMLInputElement).blur();
                }
              }}
              className="w-full py-2 pl-9 pr-16 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none border-none focus:ring-0 bg-transparent"
            />
            <kbd className="pointer-events-none absolute right-2.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-[var(--text-secondary)]">
              Ctrl K
            </kbd>
          </div>
        </div>
      </div>

      {/* Action Row: + New Note button and View Switchers matching Image 0 */}
      <div className="flex items-center justify-between px-3 pb-2.5">
        <div className="relative">
          <button
            onClick={onCreateNote}
            className="flex items-center gap-1.5 rounded-full bg-[var(--accent)] text-[var(--accent-contrast)] px-3.5 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity shadow-xs cursor-pointer"
            title="Create note"
          >
            <Icon name="add" size={15} />
            <span className="text-[12.5px]">New Note</span>
          </button>
        </div>

        {/* View toggles: List vs Grid */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => handleSetViewMode("list")}
            className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              viewMode === "list"
                ? "bg-[var(--bg-surface-active)] text-[var(--text-primary)] font-bold shadow-2xs"
                : "text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            }`}
            title="List view (Ctrl+Shift+L)"
          >
            <Icon name="segment" size={16} />
          </button>

          <button
            onClick={() => handleSetViewMode("grid")}
            className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              viewMode === "grid"
                ? "bg-[var(--bg-surface-active)] text-[var(--text-primary)] font-bold shadow-2xs"
                : "text-[var(--text-muted)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            }`}
            title="Grid view (Ctrl+Shift+L)"
          >
            <Icon name="grid_view" size={16} />
          </button>
        </div>
      </div>

      {/* Note List Scrollable Area */}
      <div
        className={`flex-1 overflow-y-auto ${
          viewMode === "grid"
            ? "grid grid-cols-2 gap-2.5 p-3 content-start"
            : "flex flex-col pt-1 pb-2"
        }`}
      >
        {isLoading ? (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-2 gap-2.5 p-3 content-start">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <Skeleton key={i} className="min-h-[134px]" />
                ))}
              </div>
            ) : (
              <div className="flex flex-col pt-1 pb-2 space-y-1 p-3">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-16" />
                ))}
              </div>
            )}
          </>
        ) : searchResults.length === 0 ? (
          <div
            className={`${
              viewMode === "grid" ? "col-span-2" : ""
            } flex flex-col items-center justify-center p-12 text-center`}
          >
            {filter.searchQuery ? (
              <>
                <div className="w-8 h-8 text-[var(--text-muted)]">
                  <Icon name="search" size={18} strokeWidth={1.6} />
                </div>
                <p className="mt-3 text-xs font-medium text-[var(--text-secondary)]">
                  No matching notes found
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Try adjusting your search terms
                </p>
              </>
            ) : (
              <>
                <div className="w-8 h-8 text-[var(--text-muted)]">
                  <Icon name="file_text" size={18} strokeWidth={1.6} />
                </div>
                <p className="mt-3 text-xs font-medium text-[var(--text-secondary)]">
                  No notes in this view
                </p>
                <button
                  onClick={onCreateNote}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-1.5 text-[var(--accent-contrast)] text-xs font-medium hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  <Icon name="add" size={14} />
                  <span>Create your first note</span>
                </button>
              </>
            )}
          </div>
        ) : (
          searchResults.map((result) => (
            <NoteCard
              key={result.note.id}
              note={result.note}
              isSelected={result.note.id === selectedNoteId}
              collections={collections}
              searchSnippet={result.snippet}
              viewMode={viewMode}
              noteListDensity={prefs.noteListDensity}
              showChecklistPreview={prefs.showChecklistPreview}
              onClick={() => onSelectNote(result.note.id)}
            />
          ))
        )}
      </div>

      {/* Bottom Footer matching Image 0: "{count} notes" on left, "Last edited: X" on right */}
      <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-4 py-2 text-[11px] text-[var(--text-muted)] bg-[var(--bg-notes-panel)]">
        <span>
          {searchResults.length} {searchResults.length === 1 ? "note" : "notes"}
        </span>
        <span>Last edited: {lastEditedTime}</span>
      </div>
    </div>
  );
};

NotesPanel.displayName = "NotesPanel";
