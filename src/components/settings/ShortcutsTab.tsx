import React, { useState } from "react";
import { Icon } from "@/components/ui/Icon";

const ALL_SHORTCUTS = [
    { group: "Writing", label: "Bold text", key: "Cmd/Ctrl + B" },
    { group: "Writing", label: "Italic text", key: "Cmd/Ctrl + I" },
    { group: "Writing", label: "Underline text", key: "Cmd/Ctrl + U" },
    { group: "Writing", label: "Strikethrough", key: "Cmd/Ctrl + Shift + X" },
    { group: "Writing", label: "Insert code block", key: "Cmd/Ctrl + E" },
    { group: "Writing", label: "Insert checklist", key: "[] + Space" },
    { group: "Writing", label: "Heading 1 / 2 / 3", key: "# / ## / ### + Space" },
    { group: "Navigation", label: "New note", key: "Cmd/Ctrl + N" },
    { group: "Navigation", label: "Search notes", key: "Cmd/Ctrl + K" },
    { group: "Navigation", label: "Toggle list / grid layout", key: "Cmd/Ctrl + Shift + L" },
    { group: "Navigation", label: "Previous / next note", key: "Alt + ↑ / ↓" },
  { group: "Navigation", label: "Command palette", key: "Cmd/Ctrl + Shift + P" },
  { group: "Navigation", label: "Pin note", key: "Cmd/Ctrl + P" },
    { group: "Navigation", label: "Export Markdown", key: "Cmd/Ctrl + Shift + M" },
    { group: "Navigation", label: "Delete note", key: "Cmd/Ctrl + Shift + D" },
    { group: "Navigation", label: "Undo / Redo", key: "Cmd/Ctrl + Z / Shift + Z" },
  ];

export const ShortcutsTab: React.FC = () => {
  const [shortcutsSearch, setShortcutsSearch] = useState("");
  const q = shortcutsSearch.toLowerCase();
  const filteredShortcuts = ALL_SHORTCUTS.filter(
    (s) => s.label.toLowerCase().includes(q) || s.key.toLowerCase().includes(q) || s.group.toLowerCase().includes(q),
  );
  return (
    <div className="flex flex-col gap-3">
                {/* Search shortcuts input */}
                <div className="relative flex items-center">
                  <Icon
                    name="search"
                    size={16}
                    className="absolute left-3 text-[var(--text-muted)] pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder="Search shortcuts..."
                    value={shortcutsSearch}
                    onChange={(e) => setShortcutsSearch(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-none focus:border-[var(--accent)] transition-colors"
                  />
                </div>

                {/* Shortcuts List */}
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/30 p-2">
                  {filteredShortcuts.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[var(--text-muted)]">
                      No shortcuts matching "{shortcutsSearch}"
                    </div>
                  ) : (
                    filteredShortcuts.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between py-1.5 px-2 border-b border-[var(--border-subtle)]/50 last:border-b-0"
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] uppercase font-semibold text-[var(--text-subtle)] tracking-wider w-16">
                            {item.group}
                          </span>
                          <span className="text-[12.5px] font-medium text-[var(--text-primary)]">
                            {item.label}
                          </span>
                        </div>
                        <kbd className="rounded-md bg-white dark:bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--text-secondary)] border border-[var(--border-subtle)] shadow-2xs">
                          {item.key}
                        </kbd>
                      </div>
                    ))
                  )}
                </div>
              </div>
  );
};
