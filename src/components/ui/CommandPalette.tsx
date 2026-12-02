import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { addToast } from "@/lib/toast";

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
      shortcut: "Cmd+N",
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
      shortcut: "Cmd+F",
      action: () => {
        onClose();
        onSearchFocus();
        addToast("info", "Search", "Type to search your notes");
      },
    },
    {
      id: "zen-mode",
      name: isZenMode ? "Exit Focus Mode" : "Focus Mode",
      description: isZenMode ? "Show sidebar and controls" : "Hide distractions, focus on writing",
      icon: isZenMode ? "fullscreen_exit" : "fullscreen",
      shortcut: "Cmd+Shift+F",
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
      shortcut: "Cmd+,",
      action: () => {
        onOpenSettings();
        onClose();
      },
    },
    {
      id: "sidebar",
      name: isSidebarCollapsed ? "Show Sidebar" : "Hide Sidebar",
      description: "Toggle the navigation sidebar",
      icon: "expand",
      shortcut: "Cmd+\\\\",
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
  ], [isZenMode, isSidebarCollapsed, isHiddenLocked, onCreateNote, onClose, onSearchFocus, onToggleZenMode, onOpenSettings, onToggleSidebar, onLockHiddenNotes, addToast]);

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      c.description.toLowerCase().includes(q) ||
      (c.shortcut && c.shortcut.toLowerCase().includes(q))
    );
  }, [query, commands]);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isOpen]);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
    }
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleKeyDown]);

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
              placeholder="Search commands..."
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
          <p className="mt-1 text-[10px] text-[var(--text-muted)] uppercase tracking-wider">
            Press Escape to close
          </p>
        </div>

        <div className="max-h-[400px] overflow-y-auto">
          {filteredCommands.length === 0 ? (
            <div className="p-4 text-center text-xs text-[var(--text-muted)]">
              No commands found
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {filteredCommands.map((cmd) => (
                <button
                  key={cmd.id}
                  onClick={cmd.action}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-left text-[var(--text-primary)] hover:bg-[var(--bg-surface-hover)] transition-colors cursor-pointer"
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
            {filteredCommands.length} command{filteredCommands.length !== 1 ? "s" : ""}
          </p>
        </div>
      </div>
    </div>
  );
};

CommandPalette.displayName = "CommandPalette";
