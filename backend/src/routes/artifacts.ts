import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import {
  createArtifactSchema,
  updateArtifactSchema,
  batchUpdateSchema,
  artifactIdParam,
} from "../validation/artifact.js";
import { GRID_COLUMNS } from "../types/index.js";
import type { ArtifactDTO, ApiResponse, ApiError } from "../types/index.js";

const router = Router();

// All artifact routes require authentication
router.use(requireAuth);

// ─── GET /api/artifacts ────────────────────────────────────────────
// Fetch all artifacts for the authenticated user, ordered by sortOrder.

router.get("/", async (req: Request, res: Response<ApiResponse<ArtifactDTO[]> | ApiError>) => {
  const userId = req.user!.uid;

  // Ensure user record exists (upsert on first request)
  await prisma.user.upsert({
    where: { authId: userId },
    update: {},
    create: {
      authId: userId,
      email: req.user!.email,
    },
  });

  const artifacts = await prisma.artifact.findMany({
    where: { user: { authId: userId } },
    orderBy: { sortOrder: "asc" },
  });

  const data: ArtifactDTO[] = artifacts.map(toDTO);
  res.json({ success: true, data });
});

// ─── POST /api/artifacts ───────────────────────────────────────────
// Create a new artifact with image URL and grid coordinates.

router.post("/", async (req: Request, res: Response<ApiResponse<ArtifactDTO> | ApiError>) => {
  const parsed = createArtifactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: "Validation failed",
      details: parsed.error.flatten(),
    });
    return;
  }

  const userId = req.user!.uid;
  const body = parsed.data;

  // Resolve internal user ID
  const user = await prisma.user.upsert({
    where: { authId: userId },
    update: {},
    create: { authId: userId, email: req.user!.email },
  });

  // Assign next sort order
  const maxSort = await prisma.artifact.aggregate({
    where: { userId: user.id },
    _max: { sortOrder: true },
  });
  const nextSort = (maxSort._max.sortOrder ?? -1) + 1;

  const artifact = await prisma.artifact.create({
    data: {
      userId: user.id,
      title: body.title,
      description: body.description,
      imageUrl: body.imageUrl,
      gridX: body.gridX,
      gridY: body.gridY,
      spanW: body.spanW,
      spanH: body.spanH,
      sortOrder: nextSort,
    },
  });

  res.status(201).json({ success: true, data: toDTO(artifact) });
});

// ─── PATCH /api/artifacts/batch ────────────────────────────────────
// Bulk update coordinates + sort order after drag-end / reflow.
// Must be defined BEFORE the :id route so Express doesn't treat
// "batch" as an :id parameter.

router.patch("/batch", async (req: Request, res: Response<ApiResponse<{ updated: number }> | ApiError>) => {
  const parsed = batchUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: "Validation failed",
      details: parsed.error.flatten(),
    });
    return;
  }

  const userId = req.user!.uid;
  const items = parsed.data;

  // Verify all artifacts belong to the authenticated user
  const artifactIds = items.map((i) => i.id);
  const owned = await prisma.artifact.findMany({
    where: {
      id: { in: artifactIds },
      user: { authId: userId },
    },
    select: { id: true },
  });
  const ownedIds = new Set(owned.map((a: { id: string }) => a.id));
  const unauthorized = artifactIds.filter((id) => !ownedIds.has(id));
  if (unauthorized.length > 0) {
    res.status(403).json({
      success: false,
      error: "Cannot update artifacts you do not own",
    });
    return;
  }

  // Execute batch update in a transaction
  await prisma.$transaction(
    items.map((item) =>
      prisma.artifact.update({
        where: { id: item.id },
        data: {
          gridX: item.gridX,
          gridY: item.gridY,
          spanW: item.spanW,
          spanH: item.spanH,
          sortOrder: item.sortOrder,
        },
      }),
    ),
  );

  res.json({ success: true, data: { updated: items.length } });
});

// ─── PATCH /api/artifacts/:id ──────────────────────────────────────
// Update a single artifact's metadata, coordinates, or dimensions.

router.patch("/:id", async (req: Request, res: Response<ApiResponse<ArtifactDTO> | ApiError>) => {
  const params = artifactIdParam.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ success: false, error: "Invalid artifact ID" });
    return;
  }

  const parsed = updateArtifactSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      success: false,
      error: "Validation failed",
      details: parsed.error.flatten(),
    });
    return;
  }

  const userId = req.user!.uid;
  const { id } = params.data;
  const body = parsed.data;

  // Verify ownership
  const existing = await prisma.artifact.findFirst({
    where: { id, user: { authId: userId } },
  });
  if (!existing) {
    res.status(404).json({ success: false, error: "Artifact not found" });
    return;
  }

  // If only one of gridX/spanW is provided, validate against existing value
  const finalGridX = body.gridX ?? existing.gridX;
  const finalSpanW = body.spanW ?? existing.spanW;
  if (finalGridX + finalSpanW - 1 > GRID_COLUMNS) {
    res.status(400).json({
      success: false,
      error: `gridX (${finalGridX}) + spanW (${finalSpanW}) exceeds ${GRID_COLUMNS} columns`,
    });
    return;
  }

  const updated = await prisma.artifact.update({
    where: { id },
    data: {
      ...(body.title !== undefined && { title: body.title }),
      ...(body.description !== undefined && { description: body.description }),
      ...(body.imageUrl !== undefined && { imageUrl: body.imageUrl }),
      ...(body.gridX !== undefined && { gridX: body.gridX }),
      ...(body.gridY !== undefined && { gridY: body.gridY }),
      ...(body.spanW !== undefined && { spanW: body.spanW }),
      ...(body.spanH !== undefined && { spanH: body.spanH }),
      ...(body.sortOrder !== undefined && { sortOrder: body.sortOrder }),
    },
  });

  res.json({ success: true, data: toDTO(updated) });
});

// ─── DELETE /api/artifacts/:id ─────────────────────────────────────
// Remove an artifact (hard delete).

router.delete("/:id", async (req: Request, res: Response<ApiResponse<{ deleted: string }> | ApiError>) => {
  const params = artifactIdParam.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ success: false, error: "Invalid artifact ID" });
    return;
  }

  const userId = req.user!.uid;
  const { id } = params.data;

  const existing = await prisma.artifact.findFirst({
    where: { id, user: { authId: userId } },
  });
  if (!existing) {
    res.status(404).json({ success: false, error: "Artifact not found" });
    return;
  }

  await prisma.artifact.delete({ where: { id } });

  res.json({ success: true, data: { deleted: id } });
});

// ─── DTO mapper ────────────────────────────────────────────────────

function toDTO(artifact: {
  id: string;
  userId: string;
  title: string;
  description: string;
  imageUrl: string;
  gridX: number;
  gridY: number;
  spanW: number;
  spanH: number;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}): ArtifactDTO {
  return {
    id: artifact.id,
    userId: artifact.userId,
    title: artifact.title,
    description: artifact.description,
    imageUrl: artifact.imageUrl,
    gridX: artifact.gridX,
    gridY: artifact.gridY,
    spanW: artifact.spanW,
    spanH: artifact.spanH,
    sortOrder: artifact.sortOrder,
    createdAt: artifact.createdAt.toISOString(),
    updatedAt: artifact.updatedAt.toISOString(),
  };
}

export { router as artifactRouter };
