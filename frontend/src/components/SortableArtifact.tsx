import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { GridItem } from "@/types";
import { ArtifactCard } from "./ArtifactCard";

interface SortableArtifactProps {
  item: GridItem;
  onSpanChange: (itemId: string, colSpan: number, rowSpan: number) => void;
  onDelete: (itemId: string) => void;
}

/**
 * Wrapper that makes an ArtifactCard draggable via dnd-kit's useSortable.
 * Placed on the CSS Grid via inline gridColumn / gridRow.
 */
export function SortableArtifact({
  item,
  onSpanChange,
  onDelete,
}: SortableArtifactProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const { col, row, colSpan, rowSpan } = item.position;

  const style: React.CSSProperties = {
    gridColumn: `${col} / span ${colSpan}`,
    gridRow: `${row} / span ${rowSpan}`,
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 50 : "auto",
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <ArtifactCard
        item={item}
        onSpanChange={onSpanChange}
        onDelete={onDelete}
      />
    </div>
  );
}
