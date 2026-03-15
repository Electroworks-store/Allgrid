import { useState, useCallback, useMemo } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
  closestCenter,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import type { GridItem } from "@/types";
import {
  useArtifacts,
  useCreateArtifact,
  useBatchUpdatePositions,
  useDeleteArtifact,
} from "@/hooks/useArtifacts";
import { SortableArtifact } from "./SortableArtifact";
import { ArtifactCard } from "./ArtifactCard";
import { ArtifactModal } from "./ArtifactModal";

// ─── Demo seed data (used when API is unavailable) ─────────────────
const DEMO_ITEMS: GridItem[] = [
  {
    id: "item-1",
    artifact: {
      id: "a1",
      title: "Prototype PCB v3",
      description: "Third revision of the main controller board.",
      imageUrl: "https://placehold.co/480x480/000/fff?text=PCB+v3",
      dateAdded: new Date().toISOString(),
    },
    position: { col: 1, row: 1, colSpan: 2, rowSpan: 2 },
  },
  {
    id: "item-2",
    artifact: {
      id: "a2",
      title: "Helvetica Specimen",
      description: "Original 1957 type specimen sheet.",
      imageUrl: "https://placehold.co/480x240/000/fff?text=Helvetica",
      dateAdded: new Date().toISOString(),
    },
    position: { col: 3, row: 1, colSpan: 4, rowSpan: 2 },
  },
  {
    id: "item-3",
    artifact: {
      id: "a3",
      title: "Dieter Rams SK4",
      description: "Braun SK4 radiogram, 1956.",
      imageUrl: "https://placehold.co/360x360/000/fff?text=SK4",
      dateAdded: new Date().toISOString(),
    },
    position: { col: 7, row: 1, colSpan: 3, rowSpan: 3 },
  },
  {
    id: "item-4",
    artifact: {
      id: "a4",
      title: "Grid Notebook",
      description: "Leuchtturm 1917 dot grid A5.",
      imageUrl: "https://placehold.co/240x240/000/fff?text=Notebook",
      dateAdded: new Date().toISOString(),
    },
    position: { col: 10, row: 1, colSpan: 2, rowSpan: 2 },
  },
];

/**
 * GridCanvas — The core 12-column draggable grid.
 *
 * Uses TanStack Query for data fetching + optimistic updates.
 * Falls back to demo seed data when the API is unavailable,
 * so the grid is always functional during frontend-only development.
 */
interface GridCanvasProps {
  modalOpen: boolean;
  onCloseModal: () => void;
}

export function GridCanvas({ modalOpen, onCloseModal }: GridCanvasProps) {
  // ── TanStack Query hooks ───────────────────────────────────────
  const { data: apiItems, isError: apiUnavailable } = useArtifacts();
  const createMutation = useCreateArtifact();
  const batchMutation = useBatchUpdatePositions();
  const deleteMutation = useDeleteArtifact();

  // ── Local state (fallback when API is down, or for demo) ───────
  const [localItems, setLocalItems] = useState<GridItem[]>(DEMO_ITEMS);

  // Use API data when available, local fallback otherwise
  const items = apiUnavailable ? localItems : (apiItems ?? localItems);

  const [activeId, setActiveId] = useState<string | null>(null);

  // ── Sensors ────────────────────────────────────────────────────
  const pointerSensor = useSensor(PointerSensor, {
    activationConstraint: { distance: 8 },
  });
  const keyboardSensor = useSensor(KeyboardSensor);
  const sensors = useSensors(pointerSensor, keyboardSensor);

  // ── Sorted IDs for SortableContext ─────────────────────────────
  const itemIds = useMemo(
    () => items.map((i) => i.id),
    [items],
  );

  // ── Active item (for drag overlay) ─────────────────────────────
  const activeItem = useMemo(
    () => items.find((i) => i.id === activeId) ?? null,
    [items, activeId],
  );

  // ── Handlers ───────────────────────────────────────────────────
  const handleDragStart = useCallback((event: DragStartEvent) => {
    setActiveId(String(event.active.id));
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;
      setActiveId(null);

      if (!over || active.id === over.id) return;

      const oldIndex = items.findIndex((i) => i.id === active.id);
      const newIndex = items.findIndex((i) => i.id === over.id);
      if (oldIndex === -1 || newIndex === -1) return;

      const updated = [...items];
      const [moved] = updated.splice(oldIndex, 1);
      updated.splice(newIndex, 0, moved);

      const repositioned = reflow(updated);

      // Optimistic local update + persist to API
      setLocalItems(repositioned);
      batchMutation.mutate(repositioned);
    },
    [items, batchMutation],
  );

  const handleSpanChange = useCallback(
    (itemId: string, colSpan: number, rowSpan: number) => {
      const updated = items.map((item) =>
        item.id === itemId
          ? { ...item, position: { ...item.position, colSpan, rowSpan } }
          : item,
      );
      const repositioned = reflow(updated);
      setLocalItems(repositioned);
      batchMutation.mutate(repositioned);
    },
    [items, batchMutation],
  );

  const handleDelete = useCallback(
    (itemId: string) => {
      const filtered = items.filter((i) => i.id !== itemId);
      setLocalItems(reflow(filtered));
      deleteMutation.mutate(itemId);
    },
    [items, deleteMutation],
  );

  const handleAddArtifact = useCallback(
    (title: string, description: string, imageUrl: string) => {
      if (!apiUnavailable) {
        // Persist via API
        createMutation.mutate(
          { title, description, imageUrl, spanW: 2, spanH: 2 },
          { onSuccess: () => onCloseModal() },
        );
      } else {
        // Local-only fallback
        const newItem: GridItem = {
          id: `item-${Date.now()}`,
          artifact: {
            id: `a-${Date.now()}`,
            title,
            description,
            imageUrl,
            dateAdded: new Date().toISOString(),
          },
          position: { col: 1, row: 1, colSpan: 2, rowSpan: 2 },
        };
        setLocalItems((prev) => reflow([...prev, newItem]));
        onCloseModal();
      }
    },
    [apiUnavailable, createMutation],
  );

  return (
    <div className="w-full px-6 py-8">
      {/* ── Header ──────────────────────────────── */}
      <div className="mb-8">
        <h1 className="text-2xl font-medium tracking-tight">The Grid</h1>
      </div>

      {/* ── Grid ────────────────────────────────── */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={itemIds} strategy={rectSortingStrategy}>
          <div
            className="grid gap-[--grid-gap]"
            style={{
              gridTemplateColumns: "repeat(12, 1fr)",
              gridAutoRows: "var(--grid-cell-size)",
            }}
          >
            {items.map((item) => (
              <SortableArtifact
                key={item.id}
                item={item}
                onSpanChange={handleSpanChange}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </SortableContext>

        {/* Drag overlay — renders above everything during drag */}
        <DragOverlay dropAnimation={null}>
          {activeItem ? (
            <div
              className="opacity-80"
              style={{
                width: `calc(${activeItem.position.colSpan} * var(--grid-cell-size) + ${activeItem.position.colSpan - 1} * var(--grid-gap))`,
                height: `calc(${activeItem.position.rowSpan} * var(--grid-cell-size) + ${activeItem.position.rowSpan - 1} * var(--grid-gap))`,
              }}
            >
              <ArtifactCard item={activeItem} isOverlay />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      {/* ── Add Artifact Modal ──────────────────── */}
      {modalOpen && (
        <ArtifactModal
          onSubmit={handleAddArtifact}
          onClose={onCloseModal}
        />
      )}
    </div>
  );
}

// ─── Layout reflow ─────────────────────────────────────────────────
// Simple left-to-right, top-to-bottom bin-packing on 12 columns.
// Keeps items in array order; computes the first available position.

function reflow(items: GridItem[]): GridItem[] {
  const COLS = 12;
  // Track which cells are occupied: row → Set<col>
  const occupied = new Map<number, Set<number>>();

  const isFree = (col: number, row: number, w: number, h: number) => {
    for (let r = row; r < row + h; r++) {
      const rowSet = occupied.get(r);
      for (let c = col; c < col + w; c++) {
        if (c > COLS) return false;
        if (rowSet?.has(c)) return false;
      }
    }
    return true;
  };

  const place = (col: number, row: number, w: number, h: number) => {
    for (let r = row; r < row + h; r++) {
      if (!occupied.has(r)) occupied.set(r, new Set());
      const rowSet = occupied.get(r)!;
      for (let c = col; c < col + w; c++) {
        rowSet.add(c);
      }
    }
  };

  return items.map((item) => {
    const { colSpan, rowSpan } = item.position;
    // Clamp span to grid width
    const w = Math.min(colSpan, COLS);
    const h = rowSpan;

    // Find first free slot scanning top-to-bottom, left-to-right
    for (let row = 1; ; row++) {
      for (let col = 1; col <= COLS - w + 1; col++) {
        if (isFree(col, row, w, h)) {
          place(col, row, w, h);
          return {
            ...item,
            position: { col, row, colSpan: w, rowSpan: h },
          };
        }
      }
    }
  });
}
