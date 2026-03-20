import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { ensureUser } from "../lib/ensure-user.js";
import { moderateText } from "../middleware/moderation.js";
import type { ApiResponse, ApiError } from "../types/index.js";

interface CollectionDTO {
  id: string;
  name: string;
  isPublic: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

const router = Router();
router.use(requireAuth);

// ─── GET /api/collections ──────────────────────────────────────────
router.get("/", async (req: Request, res: Response<ApiResponse<CollectionDTO[]> | ApiError>) => {
  const userId = req.user!.uid;

  await ensureUser(userId, req.user!.email);

  const collections = await prisma.collection.findMany({
    where: { user: { authId: userId } },
    orderBy: { sortOrder: "asc" },
  });

  res.json({ success: true, data: collections.map(toDTO) });
});

// ─── POST /api/collections ─────────────────────────────────────────
router.post("/", moderateText, async (req: Request, res: Response<ApiResponse<CollectionDTO> | ApiError>) => {
  const userId = req.user!.uid;
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";

  if (!name) {
    res.status(400).json({ success: false, error: "Name is required" });
    return;
  }

  const user = await ensureUser(userId, req.user!.email);

  const maxSort = await prisma.collection.aggregate({
    where: { userId: user.id },
    _max: { sortOrder: true },
  });

  const collection = await prisma.collection.create({
    data: {
      userId: user.id,
      name,
      sortOrder: (maxSort._max.sortOrder ?? -1) + 1,
    },
  });

  res.status(201).json({ success: true, data: toDTO(collection) });
});

// ─── PATCH /api/collections/:id ────────────────────────────────────
router.patch("/:id", moderateText, async (req: Request, res: Response<ApiResponse<CollectionDTO> | ApiError>) => {
  const userId = req.user!.uid;
  const id = req.params.id as string;
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : undefined;

  const existing = await prisma.collection.findFirst({
    where: { id, user: { authId: userId } },
  });

  if (!existing) {
    res.status(404).json({ success: false, error: "Collection not found" });
    return;
  }

  const isPublic = typeof req.body?.isPublic === "boolean" ? req.body.isPublic : undefined;

  const updated = await prisma.collection.update({
    where: { id },
    data: {
      ...(name !== undefined && { name }),
      ...(isPublic !== undefined && { isPublic }),
    },
  });

  res.json({ success: true, data: toDTO(updated) });
});

// ─── DELETE /api/collections/:id ───────────────────────────────────
router.delete("/:id", async (req: Request, res: Response<ApiResponse<{ deleted: string }> | ApiError>) => {
  const userId = req.user!.uid;
  const id = req.params.id as string;

  const existing = await prisma.collection.findFirst({
    where: { id, user: { authId: userId } },
  });

  if (!existing) {
    res.status(404).json({ success: false, error: "Collection not found" });
    return;
  }

  await prisma.collection.delete({ where: { id } });
  res.json({ success: true, data: { deleted: id } });
});

function toDTO(c: { id: string; name: string; isPublic: boolean; sortOrder: number; createdAt: Date; updatedAt: Date }): CollectionDTO {
  return {
    id: c.id,
    name: c.name,
    isPublic: c.isPublic,
    sortOrder: c.sortOrder,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export { router as collectionRouter };
