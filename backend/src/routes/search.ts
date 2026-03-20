import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { ensureUser } from "../lib/ensure-user.js";
import type { ApiResponse, ApiError } from "../types/index.js";

interface SearchResult {
  users: { id: string; username: string; profilePicUrl: string | null; isPublic: boolean }[];
  collections: { id: string; name: string; ownerUsername: string }[];
}

const router = Router();
router.use(requireAuth);

// ─── GET /api/search?q=... ─────────────────────────────────────────
router.get("/", async (req: Request, res: Response<ApiResponse<SearchResult> | ApiError>) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (!q || q.length < 2) {
    res.json({ success: true, data: { users: [], collections: [] } });
    return;
  }

  // Resolve the authenticated user so we can exclude them from results
  const currentUser = await ensureUser(req.user!.uid, req.user!.email);

  const [users, collections] = await Promise.all([
    prisma.user.findMany({
      where: {
        id: { not: currentUser.id },
        username: { contains: q, mode: "insensitive" },
      },
      select: { id: true, username: true, profilePicUrl: true, isPublic: true },
      take: 10,
    }),
    prisma.collection.findMany({
      where: {
        isPublic: true,
        user: { isPublic: true, id: { not: currentUser.id } },
        name: { contains: q, mode: "insensitive" },
      },
      select: {
        id: true,
        name: true,
        user: { select: { username: true } },
      },
      take: 10,
    }),
  ]);

  res.json({
    success: true,
    data: {
      users: users.map((u) => ({
        id: u.id,
        username: u.username,
        profilePicUrl: u.isPublic ? u.profilePicUrl : null,
        isPublic: u.isPublic,
      })),
      collections: collections.map((c) => ({
        id: c.id,
        name: c.name,
        ownerUsername: c.user.username,
      })),
    },
  });
});

export { router as searchRouter };
