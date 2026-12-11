import { formatCompactRelativeTime } from "@/lib/utils";
import React, { useState, useEffect, useMemo } from "react";
import type { NavSection, Collection, Note } from "@/types";
import { authService, type AuthUser } from "@/services/authService";
import { Icon } from "@/components/ui/Icon";

interface SidebarProps {
  activeSection: NavSection;
  activeCollectionId: string | null;
  notes: Note[];
  collections: Collection[];
  onSelectSection: (section: NavSection, collectionId?: string | null) => void;
  onCreateCollection: (name: string, icon?: string) => Promise<void>;
  onRenameCollection: (id: string, name: string) => Promise<void>;
  onDeleteCollection: (id: string) => Promise<void>;
  onOpenSettings: () => void;
  onImportFile?: (file: File) => Promise<void>;
  showClipboard?: boolean;
  clipboardCount?: number;
  syncState?: { configured: boolean; pending: number; lastSyncedAt: string | null };
}

function getCollectionIcon(name: string, customIcon?: string): string {
  if (customIcon) return customIcon;
  const lower = name.toLowerCase();
  if (lower.includes("idea")) return "lightbulb";
  if (lower.includes("task") || lower.includes("todo")) return "check_box";
  if (lower.includes("personal") || lower.includes("life")) return "person";
  if (lower.includes("project") || lower.includes("work")) return "folder";
  if (lower.includes("later") || lower.includes("wait") || lower.includes("time")) return "schedule";
  if (lower.includes("study") || lower.includes("learn") || lower.includes("book")) return "school";
  if (lower.includes("travel") || lower.includes("trip")) return "flight";
  if (lower.includes("grocery") || lower.includes("shop")) return "shopping_cart";
  if (lower.includes("code") || lower.includes("dev")) return "code";
  if (lower.includes("music")) return "music_note";
  if (lower.includes("fitness") || lower.includes("health")) return "fitness_center";
  if (lower.includes("recipe") || lower.includes("food")) return "restaurant";
  if (lower.includes("finance") || lower.includes("budget")) return "payments";
  if (lower.includes("meeting")) return "groups";
  return "folder";
}

export const Sidebar: React.FC<SidebarProps> = React.memo(({
  activeSection,
  activeCollectionId,
  notes,
  collections,
  onSelectSection,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  onOpenSettings,
  syncState,
  onImportFile,
  showClipboard = false,
  clipboardCount = 0,
}) => {
  const [isCreatingCollection, setIsCreatingCollection] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState("");
  const [editingCollectionId, setEditingCollectionId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  useEffect(() => {
    const unsub = authService.subscribe((state) => {
      setCurrentUser(state.user);
    });
    return unsub;
  }, []);

  const { allCount, pinnedCount, collectionCounts } = useMemo(() => {
    let all = 0;
    let pinned = 0;
    const colMap = new Map<string, number>();

    for (const n of notes) {
      if (n.deleted_at !== null) continue;
      all += 1;
      if (n.is_pinned) pinned += 1;
      if (n.collection_id) {
        colMap.set(n.collection_id, (colMap.get(n.collection_id) || 0) + 1);
      }
    }

    return { allCount: all, pinnedCount: pinned, collectionCounts: colMap };
  }, [notes]);

  const handleCreateSubmit = async () => {
    if (newCollectionName.trim()) {
      await onCreateCollection(newCollectionName.trim());
      setNewCollectionName("");
      setIsCreatingCollection(false);
    }
  };

  const handleRenameSubmit = async (id: string) => {
    if (editingName.trim()) {
      await onRenameCollection(id, editingName.trim());
      setEditingCollectionId(null);
    }
  };

  const isNavActive = (section: NavSection) => activeSection === section && activeCollectionId === null;

  return (
    <aside className="flex h-full w-[210px] lg:w-[220px] xl:w-[238px] 2xl:w-[252px] flex-shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/90 backdrop-blur-xl p-3.5 text-[var(--text-primary)] select-none transition-[width] duration-150">
      <div className="flex flex-col gap-1">
        {/* Brand Header matching Image 0: [icon] noted. */}
        <div
          data-tauri-drag-region
          className="flex items-center gap-2.5 px-1 pt-1 pb-4"
        >
          <div className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-[var(--accent)] text-[var(--accent-contrast)] shadow-xs">
            {/* Monochromatic feather quill symbol from noted logo */}
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
              <line x1="16" y1="8" x2="2" y2="22" />
              <line x1="17.5" y1="15" x2="9" y2="15" />
            </svg>
          </div>
          <span className="text-[14.5px] font-bold tracking-tight text-[var(--text-primary)]">
            noted.
          </span>
        </div>

        {/* Primary Navigation Sections matching Image 0 */}
        <nav className="flex flex-col gap-0.5">
          {/* All Notes */}
          <button
            onClick={() => onSelectSection("all")}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              isNavActive("all")
                ? "liquid-glass-panel bg-[var(--bg-surface-active)] font-semibold text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Icon name="description" size={17} className={isNavActive("all") ? "text-[var(--accent)]" : "text-[var(--text-muted)]"} />
              <span className="text-[13px]">All Notes</span>
            </div>
            <span className={`text-[11.5px] font-medium tabular-nums ${isNavActive("all") ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"}`}>{allCount}</span>
          </button>

          {/* Pinned */}
          <button
            onClick={() => onSelectSection("pinned")}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              isNavActive("pinned")
                ? "liquid-glass-panel bg-[var(--bg-surface-active)] font-semibold text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Icon name="keep" size={17} className={isNavActive("pinned") ? "text-[var(--accent)]" : "text-[var(--text-muted)]"} />
              <span className="text-[13px]">Pinned</span>
            </div>
            <span className={`text-[11.5px] font-medium tabular-nums ${isNavActive("pinned") ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"}`}>{pinnedCount}</span>
          </button>

          {/* Today */}
          <button
            onClick={() => onSelectSection("today")}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              isNavActive("today")
                ? "liquid-glass-panel bg-[var(--bg-surface-active)] font-semibold text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Icon name="calendar_today" size={17} className={isNavActive("today") ? "text-[var(--accent)]" : "text-[var(--text-muted)]"} />
              <span className="text-[13px]">Today</span>
            </div>
          </button>

          {/* Archive */}
          <button
            onClick={() => onSelectSection("archive")}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              isNavActive("archive")
                ? "liquid-glass-panel bg-[var(--bg-surface-active)] font-semibold text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Icon name="archive" size={17} className={isNavActive("archive") ? "text-[var(--accent)]" : "text-[var(--text-muted)]"} />
              <span className="text-[13px]">Archive</span>
            </div>
          </button>

          {/* Trash */}
          <button
            onClick={() => onSelectSection("trash")}
            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              isNavActive("trash")
                ? "liquid-glass-panel bg-[var(--bg-surface-active)] font-semibold text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Icon name="delete" size={17} className={isNavActive("trash") ? "text-[var(--accent)]" : "text-[var(--text-muted)]"} />
              <span className="text-[13px]">Trash</span>
            </div>
          </button>

          {/* Clipboard (shown when supported) */}
          {showClipboard && (
            <button
              onClick={() => onSelectSection("clipboard")}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                isNavActive("clipboard")
                  ? "liquid-glass-panel bg-[var(--bg-surface-active)] font-semibold text-[var(--text-primary)] shadow-xs"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  name="clipboard"
                  size={17}
                  className={isNavActive("clipboard") ? "text-[var(--accent)]" : "text-[var(--text-muted)]"}
                />
                <span className="text-[13px]">Clipboard</span>
              </div>
              <span
                className={`text-[11.5px] font-medium tabular-nums ${
                  isNavActive("clipboard") ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                }`}
              >
                {clipboardCount}
              </span>
            </button>
          )}
        </nav>

        {/* Collections Section */}
        <div className="mt-4 flex flex-col gap-1">
          <div className="flex items-center justify-between px-2.5 py-1">
            <span className="text-[11.5px] font-semibold tracking-tight text-[var(--text-secondary)]">
              Collections
            </span>
            <button
              onClick={() => setIsCreatingCollection(true)}
              className="flex h-5 w-5 items-center justify-center rounded text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title="New Collection"
            >
              <Icon name="add" size={16} />
            </button>
          </div>

          {/* Inline creation input */}
          {isCreatingCollection && (
            <div className="px-2 py-1">
              <input
                type="text"
                value={newCollectionName}
                onChange={(e) => setNewCollectionName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleCreateSubmit();
                  if (e.key === "Escape") setIsCreatingCollection(false);
                }}
                onBlur={handleCreateSubmit}
                placeholder="Collection name..."
                autoFocus
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] outline-hidden focus:border-[var(--accent)]"
              />
            </div>
          )}

          {/* Collections list */}
          <div className="flex flex-col gap-0.5">
            {collections.map((coll) => {
              const count = collectionCounts.get(coll.id) || 0;
              const isActive = activeSection === "collection" && activeCollectionId === coll.id;
              const isEditing = editingCollectionId === coll.id;
              const collIcon = getCollectionIcon(coll.name, coll.icon);

              return (
                <div key={coll.id} className="group flex items-center justify-between rounded-lg">
                  {isEditing ? (
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleRenameSubmit(coll.id);
                        if (e.key === "Escape") setEditingCollectionId(null);
                      }}
                      onBlur={() => handleRenameSubmit(coll.id)}
                      autoFocus
                      className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)] outline-hidden focus:border-[var(--accent)]"
                    />
                  ) : (
                    <button
                      onClick={() => onSelectSection("collection", coll.id)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        isActive
                          ? "liquid-glass-panel bg-[var(--bg-surface-active)] font-semibold text-[var(--text-primary)] shadow-xs"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <Icon
                          name={collIcon}
                          size={17}
                          className={isActive ? "text-[var(--accent)]" : "text-[var(--text-muted)]"}
                        />
                        <span className="truncate text-[13px]">{coll.name}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[11.5px] font-medium ${isActive ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"}`}>
                          {count}
                        </span>
                        {/* Delete button visible on hover */}
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            const action = confirm(`Delete collection "${coll.name}"?`);
                            if (action) onDeleteCollection(coll.id);
                          }}
                          className="hidden h-4 w-4 items-center justify-center rounded text-[var(--text-muted)] hover:text-red-500 group-hover:flex"
                          title="Delete collection"
                        >
                          <Icon name="close" size={13} />
                        </div>
                      </div>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Sidebar Footer: Synced Status Card + Settings Button matching Image 0 */}
      <div className="flex flex-col gap-2 pt-2">
        {/* Honest sync status */}
        {(() => {
          const configured = Boolean(syncState?.configured);
          const pending = syncState?.pending ?? 0;
          const last = syncState?.lastSyncedAt;
          const title = !configured ? "On this device" : pending > 0 ? "Syncing…" : "Synced";
          const detail = !configured
            ? "Private · sync off"
            : pending > 0
            ? `${pending} change${pending === 1 ? "" : "s"} waiting`
            : last
            ? formatCompactRelativeTime(last)
            : "Up to date";
          return (
            <button
              onClick={onOpenSettings}
              className="liquid-glass-card flex w-full items-center justify-between rounded-xl p-2.5 text-left text-xs cursor-pointer"
              title={configured ? "Sync settings" : "Set up optional cloud sync"}
            >
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--bg-editor)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                  <Icon name={configured ? "cloud_done" : "lock"} size={17} />
                </div>
                <div>
                  <div className="text-[12px] font-semibold text-[var(--text-primary)]">{title}</div>
                  <div className="text-[10px] text-[var(--text-muted)]">{detail}</div>
                </div>
              </div>
              <Icon name="chevron_right" size={16} className="text-[var(--text-subtle)]" />
            </button>
          );
        })()}

        {/* Settings button */}
        <button
          onClick={onOpenSettings}
          className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <Icon name="settings" size={17} className="text-[var(--text-muted)]" />
          <span className="text-[13px]">Settings</span>
        </button>

        {/* User Account if logged in */}
        {currentUser && (
          <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-2 pt-2 text-[11px] text-[var(--text-muted)]">
            <span className="truncate max-w-[130px]">{currentUser.email}</span>
            {onImportFile && (
              <label className="cursor-pointer text-[var(--text-secondary)] hover:text-[var(--text-primary)]" title="Import note">
                <Icon name="upload_file" size={14} />
                <input
                  type="file"
                  accept=".md,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) onImportFile(file);
                  }}
                />
              </label>
            )}
          </div>
        )}
      </div>
    </aside>
  );
});

Sidebar.displayName = "Sidebar";
