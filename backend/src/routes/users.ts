import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import { requireAuth } from "../middleware/auth.js";
import { ensureUser } from "../lib/ensure-user.js";
import { uploadBase64 } from "../lib/supabase.js";
import type { UserDTO, ApiResponse, ApiError } from "../types/index.js";

const router = Router();
router.use(requireAuth);

const USERNAME_RE = /^[a-zA-Z0-9_]{3,30}$/;
const PROFILE_PIC_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const USERNAME_CHANGE_COOLDOWN_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function toDTO(u: { id: string; username: string; email: string; profilePicUrl: string | null; isPublic: boolean; createdAt: Date }): UserDTO {
  return {
    id: u.id,
    username: u.username,
    email: u.email,
    profilePicUrl: u.profilePicUrl,
    isPublic: u.isPublic,
    createdAt: u.createdAt.toISOString(),
  };
}

// ─── GET /api/users/me ─────────────────────────────────────────────
router.get("/me", async (req: Request, res: Response<ApiResponse<UserDTO> | ApiError>) => {
  const user = await ensureUser(req.user!.uid, req.user!.email);
  res.json({ success: true, data: toDTO(user) });
});

// ─── GET /api/users/check-username?q=foo ───────────────────────────
router.get("/check-username", async (req: Request, res: Response<ApiResponse<{ available: boolean }> | ApiError>) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  if (!USERNAME_RE.test(q)) {
    res.json({ success: true, data: { available: false } });
    return;
  }

  const existing = await prisma.user.findUnique({ where: { username: q } });
  res.json({ success: true, data: { available: !existing } });
});

// ─── PATCH /api/users/username ─────────────────────────────────────
router.patch("/username", async (req: Request, res: Response<ApiResponse<UserDTO> | ApiError>) => {
  const user = await ensureUser(req.user!.uid, req.user!.email);
  const { username } = req.body as { username?: string };

  if (!username || !USERNAME_RE.test(username)) {
    res.status(400).json({
      success: false,
      error: "Username must be 3-30 characters: letters, numbers, underscores only.",
    });
    return;
  }

  // Rate limit: 1 change per 30 days
  if (user.usernameChangedAt) {
    const elapsed = Date.now() - user.usernameChangedAt.getTime();
    if (elapsed < USERNAME_CHANGE_COOLDOWN_MS) {
      const daysLeft = Math.ceil((USERNAME_CHANGE_COOLDOWN_MS - elapsed) / (24 * 60 * 60 * 1000));
      res.status(429).json({
        success: false,
        error: `You can change your username again in ${daysLeft} day${daysLeft === 1 ? "" : "s"}.`,
      });
      return;
    }
  }

  // Check uniqueness
  const taken = await prisma.user.findUnique({ where: { username } });
  if (taken && taken.id !== user.id) {
    res.status(409).json({ success: false, error: "Username is already taken." });
    return;
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { username, usernameChangedAt: new Date() },
  });

  res.json({ success: true, data: toDTO(updated) });
});

// ─── PATCH /api/users/profile-pic ──────────────────────────────────
router.patch("/profile-pic", async (req: Request, res: Response<ApiResponse<UserDTO> | ApiError>) => {
  const user = await ensureUser(req.user!.uid, req.user!.email);
  const { profilePicUrl } = req.body as { profilePicUrl?: string };

  if (!profilePicUrl || typeof profilePicUrl !== "string") {
    res.status(400).json({ success: false, error: "profilePicUrl is required." });
    return;
  }

  // Validate data-URL size (~base64 overhead is ~37%)
  const base64Match = profilePicUrl.match(/^data:image\/\w+;base64,(.+)$/);
  if (base64Match) {
    const sizeBytes = Math.ceil(base64Match[1].length * 0.75);
    if (sizeBytes > PROFILE_PIC_MAX_BYTES) {
      res.status(413).json({
        success: false,
        error: `Profile picture must be under ${PROFILE_PIC_MAX_BYTES / (1024 * 1024)} MB.`,
      });
      return;
    }
  }

  // Upload to Supabase Storage if base64
  let finalUrl = profilePicUrl;
  if (finalUrl.startsWith("data:image/")) {
    try {
      finalUrl = await uploadBase64(finalUrl, "avatars", user.id);
    } catch {
      res.status(500).json({ success: false, error: "Image upload failed" });
      return;
    }
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { profilePicUrl: finalUrl },
  });

  res.json({ success: true, data: toDTO(updated) });
});

// ─── POST /api/users/set-username (first-time, no cooldown) ────────
router.post("/set-username", async (req: Request, res: Response<ApiResponse<UserDTO> | ApiError>) => {
  const user = await ensureUser(req.user!.uid, req.user!.email);
  const { username } = req.body as { username?: string };

  if (!username || !USERNAME_RE.test(username)) {
    res.status(400).json({
      success: false,
      error: "Username must be 3-30 characters: letters, numbers, underscores only.",
    });
    return;
  }

  // Only allow if user still has the default random username
  if (!user.username.startsWith("user_")) {
    res.status(400).json({
      success: false,
      error: "Username already set. Use PATCH /username to change it.",
    });
    return;
  }

  const taken = await prisma.user.findUnique({ where: { username } });
  if (taken && taken.id !== user.id) {
    res.status(409).json({ success: false, error: "Username is already taken." });
    return;
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { username },
  });

  res.json({ success: true, data: toDTO(updated) });
});

// ─── PATCH /api/users/privacy ───────────────────────────────────
router.patch("/privacy", async (req: Request, res: Response<ApiResponse<UserDTO> | ApiError>) => {
  const user = await ensureUser(req.user!.uid, req.user!.email);
  const { isPublic } = req.body as { isPublic?: boolean };

  if (typeof isPublic !== "boolean") {
    res.status(400).json({ success: false, error: "isPublic must be a boolean." });
    return;
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { isPublic },
  });

  res.json({ success: true, data: toDTO(updated) });
});

// ─── GET /api/users/profile/:username ──────────────────────────────
// Public profile view — returns user info + public collections with artifacts
router.get("/profile/:username", async (req: Request, res: Response) => {
  const username = typeof req.params.username === "string" ? req.params.username : "";
  if (!username) {
    res.status(400).json({ success: false, error: "Username is required" });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { username },
    select: { id: true, username: true, profilePicUrl: true, isPublic: true, createdAt: true },
  });

  if (!user) {
    res.status(404).json({ success: false, error: "User not found" });
    return;
  }

  // Always return basic info (username + isPublic). Hide profilePic if private.
  const profile: Record<string, unknown> = {
    id: user.id,
    username: user.username,
    profilePicUrl: user.isPublic ? user.profilePicUrl : null,
    isPublic: user.isPublic,
  };

  // Only return collections + artifacts if the account is public
  if (user.isPublic) {
    const collections = await prisma.collection.findMany({
      where: { userId: user.id, isPublic: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        name: true,
        artifacts: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            title: true,
            description: true,
            imageUrl: true,
            gridX: true,
            gridY: true,
            spanW: true,
            spanH: true,
            imgOffsetX: true,
            imgOffsetY: true,
          },
        },
      },
    });
    profile.collections = collections;
  } else {
    profile.collections = [];
  }

  res.json({ success: true, data: profile });
});

export { router as userRouter };
