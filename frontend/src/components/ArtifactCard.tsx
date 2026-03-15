import { useState } from "react";
import type { GridItem } from "@/types";
import { Resizer } from "./Resizer";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ArtifactCardProps {
  item: GridItem;
  /** Rendered in DragOverlay — no interactive controls */
  isOverlay?: boolean;
  onSpanChange?: (itemId: string, colSpan: number, rowSpan: number) => void;
  onDelete?: (itemId: string) => void;
}

/**
 * ArtifactCard — The visual container for a single grid artifact.
 *
 * Renders the image filling the cell with `object-cover`.
 * On hover, a pill-shaped metadata overlay slides up from the bottom.
 * A Resizer handle sits at the bottom-right corner.
 */
export function ArtifactCard({
  item,
  isOverlay = false,
  onSpanChange,
  onDelete,
}: ArtifactCardProps) {
  const [hovered, setHovered] = useState(false);
  const { artifact } = item;

  return (
    <div
      className={cn(
        "group relative h-full w-full overflow-hidden border border-border bg-muted",
        "rounded-[--radius-card] shadow-[--shadow-card]",
        "transition-shadow duration-[--duration-normal]",
        !isOverlay && "hover:shadow-md",
      )}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* ── Image ──────────────────────────────── */}
      <img
        src={artifact.imageUrl}
        alt={artifact.title}
        className="h-full w-full object-cover"
        draggable={false}
      />

      {/* ── Metadata overlay (pill shape, bottom) ── */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-3 bottom-3 flex flex-col gap-0.5",
          "rounded-[--radius-pill] bg-foreground/90 px-4 py-2 text-accent-foreground",
          "transition-all duration-[--duration-normal]",
          hovered && !isOverlay
            ? "translate-y-0 opacity-100"
            : "translate-y-2 opacity-0",
        )}
      >
        <span className="truncate text-sm font-medium">{artifact.title}</span>
        <span className="truncate text-xs opacity-70">
          {artifact.description}
        </span>
      </div>

      {/* ── Controls (only in live cards, not overlay) ── */}
      {!isOverlay && (
        <>
          {/* Delete button — top-right */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.(item.id);
            }}
            className={cn(
              "absolute right-2 top-2 flex h-7 w-7 items-center justify-center",
              "rounded-[--radius-pill] bg-foreground/80 text-accent-foreground",
              "transition-all duration-[--duration-fast]",
              "hover:scale-110 hover:bg-destructive",
              hovered ? "opacity-100" : "opacity-0",
            )}
            aria-label={`Delete ${artifact.title}`}
          >
            <Trash2 size={14} />
          </button>

          {/* Resizer handle — bottom-right */}
          <div
            className={cn(
              "absolute bottom-2 right-2 transition-opacity duration-[--duration-fast]",
              hovered ? "opacity-100" : "opacity-0",
            )}
          >
            <Resizer
              currentColSpan={item.position.colSpan}
              currentRowSpan={item.position.rowSpan}
              onChange={(colSpan, rowSpan) =>
                onSpanChange?.(item.id, colSpan, rowSpan)
              }
            />
          </div>
        </>
      )}
    </div>
  );
}
