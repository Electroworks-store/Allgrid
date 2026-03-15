import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import {
  artifactApi,
  type ArtifactDTO,
  type CreateArtifactPayload,
  type UpdateArtifactPayload,
  type BatchUpdateItem,
} from "../services/api";
import type { GridItem } from "../types";

// ─── Query Keys ────────────────────────────────────────────────────

export const artifactKeys = {
  all: ["artifacts"] as const,
  list: () => [...artifactKeys.all, "list"] as const,
};

// ─── DTO ↔ View-State Mapping ──────────────────────────────────────

function dtoToGridItem(dto: ArtifactDTO): GridItem {
  return {
    id: dto.id,
    artifact: {
      id: dto.id,
      title: dto.title,
      description: dto.description,
      imageUrl: dto.imageUrl,
      dateAdded: dto.createdAt,
    },
    position: {
      col: dto.gridX,
      row: dto.gridY,
      colSpan: dto.spanW,
      rowSpan: dto.spanH,
    },
  };
}

function gridItemsToBatch(items: GridItem[]): BatchUpdateItem[] {
  return items.map((item, index) => ({
    id: item.id,
    gridX: item.position.col,
    gridY: item.position.row,
    spanW: item.position.colSpan,
    spanH: item.position.rowSpan,
    sortOrder: index,
  }));
}

// ─── Hooks ─────────────────────────────────────────────────────────

/** Fetch all artifacts for the current user → GridItem[] */
export function useArtifacts() {
  return useQuery({
    queryKey: artifactKeys.list(),
    queryFn: async () => {
      const dtos = await artifactApi.list();
      return dtos.map(dtoToGridItem);
    },
    staleTime: 30_000,
  });
}

/** Create a new artifact */
export function useCreateArtifact() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateArtifactPayload) =>
      artifactApi.create(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: artifactKeys.list() });
    },
  });
}

/** Update a single artifact's metadata or position */
export function useUpdateArtifact() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      ...payload
    }: UpdateArtifactPayload & { id: string }) =>
      artifactApi.update(id, payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: artifactKeys.list() });
    },
  });
}

/** Batch update all artifact positions after drag-end / reflow.
 *  Uses optimistic updates for snappy UX. */
export function useBatchUpdatePositions() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (items: GridItem[]) =>
      artifactApi.batchUpdate(gridItemsToBatch(items)),

    // Optimistic update: write new positions to cache immediately
    onMutate: async (items) => {
      await qc.cancelQueries({ queryKey: artifactKeys.list() });
      const previous = qc.getQueryData<GridItem[]>(artifactKeys.list());
      qc.setQueryData<GridItem[]>(artifactKeys.list(), items);
      return { previous };
    },

    // Rollback on error
    onError: (_err, _items, context) => {
      if (context?.previous) {
        qc.setQueryData(artifactKeys.list(), context.previous);
      }
    },

    // Always refetch to ensure consistency
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: artifactKeys.list() });
    },
  });
}

/** Delete an artifact */
export function useDeleteArtifact() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => artifactApi.remove(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: artifactKeys.list() });
    },
  });
}
