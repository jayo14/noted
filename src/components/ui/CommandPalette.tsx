import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import type { Note } from "@/types";

const isMac = typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);
const MOD = isMac ? "⌘" : "Ctrl";
const SHIFT = isMac ? "⇧" : "Shift";
const combo = (...keys: string[]) => keys.join(isMac ? "" : "+");

interface Command {
  id: string;
  name: string;
  description: string;
  icon: string;
  shortcut?: string;
  action: () => void;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateNote: () => void;
  onToggleZenMode: () => void;
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
  onLockHiddenNotes: () => void;
  onSearchFocus: () => void;
  notes?: Note[];
  onSelectNote?: (id: string) => void;
  isZenMode: boolean;
  isSidebarCollapsed: boolean;
  isHiddenLocked: boolean;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onCreateNote,
  onToggleZenMode,
  onOpenSettings,
  onToggleSidebar,
  onLockHiddenNotes,
  onSearchFocus,
  notes = [],
  onSelectNote,
  isZenMode,
  isSidebarCollapsed,
  isHiddenLocked,
}) => {
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const commands: Command[] = useMemo(() => [
    {
      id: "new-note",
      name: "New Note",
      description: "Create a new note",
      icon: "plus",
      shortcut: combo(MOD, "N"),
      action: () => {
        onCreateNote();
        onClose();
      },
    },
    {
      id: "search",
      name: "Search Notes",
      description: "Search across all your notes",
      icon: "search",
      shortcut: combo(MOD, "K"),
      action: () => {
        onClose();
        onSearchFocus();
      },
    },
    {
      id: "zen-mode",
      name: isZenMode ? "Exit Focus Mode" : "Focus Mode",
      description: isZenMode ? "Show sidebar and controls" : "Hide distractions, focus on writing",
      icon: isZenMode ? "fullscreen_exit" : "fullscreen",
      shortcut: combo(MOD, SHIFT, "F"),
      action: () => {
        onToggleZenMode();
        onClose();
      },
    },
    {
      id: "settings",
      name: "Settings",
      description: "App preferences, theme, sync, and more",
      icon: "settings",
      shortcut: combo(MOD, ","),
      action: () => {
        onOpenSettings();
        onClose();
      },
    },
    {
      id: "sidebar",
      name: isSidebarCollapsed ? "Show Sidebar" : "Hide Sidebar",
      description: "Toggle the navigation sidebar",
      icon: "segment",
      shortcut: combo(MOD, "\\"),
      action: () => {
        onToggleSidebar();
        onClose();
      },
    },
    {
      id: "hidden-notes",
      name: isHiddenLocked ? "Unlock Hidden Notes" : "Lock Hidden Notes",
      description: isHiddenLocked ? "View your hidden notes" : "Secure your hidden notes with PIN",
      icon: isHiddenLocked ? "lock" : "eye_off",
      action: () => {
        onLockHiddenNotes();
        onClose();
      },
    },
  ], [isZenMode, isSidebarCollapsed, isHiddenLocked, onCreateNote, onClose, onSearchFocus, onToggleZenMode, onOpenSettings, onToggleSidebar, onLockHiddenNotes]);

  const [activeIndex, setActiveIndex] = useState(0);

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    const cmds = !q
      ? commands
      : commands.filter(
          (c) => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q),
        );
    // Jump-to-note results appear once the user starts typing.
    const noteHits: Command[] =
      q && onSelectNote
        ? notes
            .filter((n) => n.deleted_at === null && !n.is_hidden && n.title.toLowerCase().includes(q))
            .slice(0, 6)
            .map((n) => ({
              id: `note-${n.id}`,
              name: n.title || "Untitled",
              description: "Open note",
              icon: "file_text",
              action: () => {
                onSelectNote(n.id);
                onClose();
              },
            }))
        : [];
    return [...cmds, ...noteHits];
  }, [query, commands, notes, onSelectNote, onClose]);

  useEffect(() => setActiveIndex(0), [query]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isOpen]);

  const listRef = useRef<HTMLDivElement>(null);
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setActiveIndex((i) => Math.min(i + 1, Math.max(filteredCommands.length - 1, 0)));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setActiveIndex((i) => Math.max(i - 1, 0));
      } else if (e.key === "Enter") {
        e.preventDefault();
        filteredCommands[activeIndex]?.action();
      }
    },
    [onClose, filteredCommands, activeIndex],
  );

  useEffect(() => {
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleKeyDown]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
  }, [activeIndex]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 liquid-backdrop"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md liquid-glass-panel p-0 animate-fuse"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] p-4">
          <div className="flex items-center gap-2">
            <Icon name="search" size={18} className="text-[var(--text-muted)]" />
            <input
              ref={inputRef}
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Type a command or note title"
              role="combobox"
              aria-expanded="true"
              aria-controls="palette-list"
              className="flex-1 bg-transparent text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none border-none"
            />
            {query && (
              <button
                onClick={() => setQuery("")}
                className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <Icon name="close" size={14} />
              </button>
            )}
          </div>
        </div>

        <div ref={listRef} id="palette-list" role="listbox" className="max-h-[400px] overflow-y-auto">
          {filteredCommands.length === 0 ? (
            <div className="p-4 text-center text-xs text-[var(--text-muted)]">
              Nothing matches that
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {filteredCommands.map((cmd, i) => (
                <button
                  key={cmd.id}
                  data-index={i}
                  role="option"
                  aria-selected={i === activeIndex}
                  onClick={cmd.action}
                  onMouseMove={() => setActiveIndex(i)}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[var(--text-primary)] transition-colors cursor-pointer ${
                    i === activeIndex ? "bg-[var(--bg-surface-hover)]" : ""
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-surface-hover)] text-[var(--text-muted)]">
                      <Icon name={cmd.icon} size={16} />
                    </div>
                    <div>
                      <div className="text-xs font-medium">{cmd.name}</div>
                      <div className="text-[10px] text-[var(--text-muted)]">{cmd.description}</div>
                    </div>
                  </div>
                  {cmd.shortcut && (
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] text-[var(--text-muted)] bg-[var(--bg-surface)]">
                      <kbd className="font-mono">{cmd.shortcut}</kbd>
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] p-3 text-center">
          <p className="text-[10px] text-[var(--text-muted)]">
            ↑↓ to move · Enter to run · Esc to close
          </p>
        </div>
      </div>
    </div>
  );
};

CommandPalette.displayName = "CommandPalette";
