import { z } from "zod";
import { GRID_COLUMNS, MIN_SPAN, MAX_SPAN_W, MAX_SPAN_H } from "../types/index.js";

// ─── Shared grid coordinate refinements ────────────────────────────

const gridX = z.number().int().min(1).max(GRID_COLUMNS);
const gridY = z.number().int().min(1);
const spanW = z.number().int().min(MIN_SPAN).max(MAX_SPAN_W);
const spanH = z.number().int().min(MIN_SPAN).max(MAX_SPAN_H);
const imgOffset = z.number().min(0).max(100);
const sortOrder = z.number().int().min(0);

// ─── POST /api/artifacts ───────────────────────────────────────────

export const createArtifactSchema = z
  .object({
    title: z.string().trim().min(1).max(255),
    description: z.string().trim().max(2000).default(""),
    imageUrl: z.string(),
    collectionId: z.string().min(1).optional(),
    gridX: gridX.default(1),
    gridY: gridY.default(1),
    spanW: spanW.default(1),
    spanH: spanH.default(1),
  })
  .refine(
    (d) => d.gridX + d.spanW - 1 <= GRID_COLUMNS,
    { message: `gridX + spanW must not exceed ${GRID_COLUMNS} columns` },
  );

// ─── PATCH /api/artifacts/:id ──────────────────────────────────────

export const updateArtifactSchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    description: z.string().trim().max(2000).optional(),
    imageUrl: z.string().optional(),
    gridX: gridX.optional(),
    gridY: gridY.optional(),
    spanW: spanW.optional(),
    spanH: spanH.optional(),
    sortOrder: sortOrder.optional(),
    imgOffsetX: imgOffset.optional(),
    imgOffsetY: imgOffset.optional(),
  })
  .refine(
    (d) => {
      // If both gridX and spanW are present, validate boundary
      if (d.gridX != null && d.spanW != null) {
        return d.gridX + d.spanW - 1 <= GRID_COLUMNS;
      }
      return true;
    },
    { message: `gridX + spanW must not exceed ${GRID_COLUMNS} columns` },
  );

// ─── PATCH /api/artifacts/batch ────────────────────────────────────

export const batchUpdateSchema = z.array(
  z
    .object({
      id: z.string().min(1),
      gridX,
      gridY,
      spanW,
      spanH,
      sortOrder,
    })
    .refine(
      (d) => d.gridX + d.spanW - 1 <= GRID_COLUMNS,
      { message: `gridX + spanW must not exceed ${GRID_COLUMNS} columns` },
    ),
);

// ─── Route param ───────────────────────────────────────────────────

export const artifactIdParam = z.object({
  id: z.string().min(1),
});
