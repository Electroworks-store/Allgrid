import { useState, useRef, useEffect } from "react";
import { Grid3X3, LogOut, Plus, Settings, Layers } from "lucide-react";
import { cn } from "@/lib/utils";

interface SidebarProps {
  userEmail: string;
  onLogout: () => void;
  onAddArtifact: () => void;
  activeCollectionId: string | null;
  onSelectCollection: (id: string | null) => void;
  activePage: "grid" | "settings";
  onNavigate: (page: "grid" | "settings") => void;
}

interface Collection {
  id: string;
  name: string;
}

const COLLAPSED_W = 60;
const EXPANDED_W = 240;

export function Sidebar({ userEmail, onLogout, onAddArtifact, activeCollectionId, onSelectCollection, activePage, onNavigate }: SidebarProps) {
  const [expanded, setExpanded] = useState(false);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  const initials = userEmail
    .split("@")[0]
    .slice(0, 2)
    .toUpperCase();

  const addCollection = () => {
    const id = `col-${Date.now()}`;
    setCollections((prev) => [...prev, { id, name: "" }]);
    setEditingId(id);
    if (!expanded) setExpanded(true);
  };

  const renameCollection = (id: string, name: string) => {
    setCollections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, name } : c)),
    );
  };

  const commitEdit = (id: string) => {
    setEditingId(null);
    // Remove the collection if it was left completely blank
    setCollections((prev) => prev.filter((c) => c.id !== id || c.name.trim() !== ""));
  };

  return (
    <aside
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      className={cn(
        "fixed left-0 top-0 z-40 flex h-dvh flex-col border-r border-border bg-background py-4",
        "transition-[width] duration-[--duration-normal] ease-in-out overflow-hidden",
      )}
      style={{ width: expanded ? EXPANDED_W : COLLAPSED_W }}
    >
      {/* ── Brand mark ──────────────────────────── */}
      <div className="mb-6 flex items-center gap-3 px-[14px]">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[--radius-card] bg-foreground text-[10px] font-bold tracking-tighter text-accent-foreground">
          AG
        </div>
        <span
          className={cn(
            "whitespace-nowrap text-sm font-semibold tracking-tight transition-opacity duration-[--duration-fast]",
            expanded ? "opacity-100" : "opacity-0",
          )}
        >
          Allgrid
        </span>
      </div>

      {/* ── Add artifact FAB (+) ────────────────── */}
      <div className="flex justify-center px-[10px]">
        {expanded ? (
          <button
            onClick={onAddArtifact}
            className="flex h-10 w-full items-center gap-3 rounded-full bg-foreground px-4 text-accent-foreground transition-all duration-[--duration-fast] hover:shadow-md active:scale-95"
            aria-label="Add artifact"
          >
            <Plus size={20} strokeWidth={2.5} className="shrink-0" />
            <span className="text-sm font-medium">New Artifact</span>
          </button>
        ) : (
          <button
            onClick={onAddArtifact}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-foreground text-accent-foreground transition-all duration-[--duration-fast] hover:shadow-md active:scale-95"
            aria-label="Add artifact"
          >
            <Plus size={20} strokeWidth={2.5} />
          </button>
        )}
      </div>

      {/* ── Nav icons ───────────────────────────── */}
      <nav className="mt-4 flex flex-col gap-1 px-[10px]">
        <SidebarButton icon={<Grid3X3 size={18} />} label="Grid" active={activePage === "grid"} expanded={expanded} onClick={() => onNavigate("grid")} />
        <SidebarButton icon={<Settings size={18} />} label="Settings" active={activePage === "settings"} expanded={expanded} onClick={() => onNavigate("settings")} />
      </nav>

      {/* ── Collections ─────────────────────────── */}
      <div className="mt-6 flex flex-col gap-3 px-[10px]">
        {/* Header row — collapsed: icon only, expanded: pill with + */}
        {expanded ? (
          <div className="flex h-12 items-center rounded-full border border-border bg-muted">
            <span className="flex-1 pl-5 text-[15px] text-muted-foreground">Collections</span>
            <button
              onClick={addCollection}
              className="mr-1.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground/15 text-foreground transition-all duration-[--duration-fast] hover:bg-foreground/25 active:scale-90"
              aria-label="Add collection"
            >
              <Plus size={16} strokeWidth={2.5} />
            </button>
          </div>
        ) : (
          <button
            onClick={addCollection}
            className="flex h-9 w-9 items-center justify-center rounded-[--radius-card] text-muted-foreground transition-all duration-[--duration-fast] hover:bg-muted hover:text-foreground"
            aria-label="Collections"
            title="Collections"
          >
            <Layers size={18} />
          </button>
        )}

        {/* Collection list */}
        {expanded && collections.map((col) => (
          <CollectionPill
            key={col.id}
            collection={col}
            active={activeCollectionId === col.id}
            editing={editingId === col.id}
            onRename={(name) => renameCollection(col.id, name)}
            onCommit={() => commitEdit(col.id)}
            onSelect={() => onSelectCollection(col.id)}
            onStartEdit={() => setEditingId(col.id)}
          />
        ))}
      </div>

      {/* ── Spacer ──────────────────────────────── */}
      <div className="flex-1" />

      {/* ── User avatar + logout ────────────────── */}
      <div className="flex flex-col gap-2 px-[10px]">
        <div
          className={cn(
            "flex items-center gap-3 rounded-[--radius-card] p-[6px]",
            expanded && "bg-muted",
          )}
          title={userEmail}
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-foreground/10 text-[10px] font-medium text-muted-foreground">
            {initials}
          </div>
          <span
            className={cn(
              "min-w-0 truncate text-xs text-muted-foreground transition-opacity duration-[--duration-fast]",
              expanded ? "opacity-100" : "opacity-0 w-0",
            )}
          >
            {userEmail}
          </span>
        </div>

        <button
          onClick={onLogout}
          className={cn(
            "flex h-9 items-center gap-3 rounded-[--radius-card] text-muted-foreground",
            "transition-all duration-[--duration-fast]",
            "hover:bg-muted hover:text-foreground",
            expanded ? "w-full px-[6px]" : "w-9 justify-center",
          )}
          aria-label="Log out"
        >
          <LogOut size={16} className="shrink-0" />
          <span
            className={cn(
              "whitespace-nowrap text-xs transition-opacity duration-[--duration-fast]",
              expanded ? "opacity-100" : "opacity-0 w-0",
            )}
          >
            Log out
          </span>
        </button>
      </div>
    </aside>
  );
}

// ─── Collection pill ───────────────────────────────────────────────

function CollectionPill({
  collection,
  active,
  editing,
  onRename,
  onCommit,
  onSelect,
  onStartEdit,
}: {
  collection: Collection;
  active: boolean;
  editing: boolean;
  onRename: (name: string) => void;
  onCommit: () => void;
  onSelect: () => void;
  onStartEdit: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  if (editing) {
    return (
      <input
        ref={inputRef}
        type="text"
        value={collection.name}
        onChange={(e) => onRename(e.target.value)}
        onBlur={onCommit}
        onKeyDown={(e) => {
          if (e.key === "Enter") onCommit();
          if (e.key === "Escape") onCommit();
        }}
        placeholder="Collection name here..."
        className="h-12 w-full rounded-full border border-border bg-muted px-5 text-[15px] text-foreground placeholder:text-muted-foreground outline-none"
      />
    );
  }

  return (
    <button
      onClick={onSelect}
      onDoubleClick={onStartEdit}
      className={cn(
        "flex h-12 w-full items-center rounded-full border px-5 text-left text-[15px] transition-all duration-[--duration-fast]",
        active
          ? "border-foreground/30 bg-foreground/10 text-foreground"
          : "border-border bg-muted text-foreground hover:border-foreground/20",
      )}
    >
      <span className="truncate">
        {collection.name || <span className="text-muted-foreground">Collection name here...</span>}
      </span>
    </button>
  );
}

// ─── Internal sidebar button ───────────────────────────────────────

function SidebarButton({
  icon,
  label,
  active = false,
  expanded,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  active?: boolean;
  expanded: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex h-9 items-center gap-3 rounded-[--radius-card]",
        "transition-all duration-[--duration-fast]",
        expanded ? "w-full px-[6px]" : "w-9 justify-center",
        active
          ? "bg-muted text-foreground"
          : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
      aria-label={label}
    >
      <span className="shrink-0">{icon}</span>
      <span
        className={cn(
          "whitespace-nowrap text-sm transition-opacity duration-[--duration-fast]",
          expanded ? "opacity-100" : "opacity-0 w-0",
        )}
      >
        {label}
      </span>
    </button>
  );
}
