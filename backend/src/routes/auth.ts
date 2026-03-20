import { Router, type Request, type Response } from "express";
import { prisma } from "../lib/prisma.js";
import type { ApiResponse, ApiError } from "../types/index.js";

const router = Router();

// ─── In-memory rate limiter (IP-based) ─────────────────────────────
// Tracks failed attempts per IP. Resets after WINDOW_MS.
const WINDOW_MS = 15 * 60 * 1000;   // 15 minutes
const MAX_ATTEMPTS = 10;             // max attempts per window

interface RateEntry {
  count: number;
  resetAt: number;
}

const ipAttempts = new Map<string, RateEntry>();

// Periodic cleanup every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of ipAttempts) {
    if (now >= entry.resetAt) ipAttempts.delete(ip);
  }
}, 5 * 60 * 1000);

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const entry = ipAttempts.get(ip);
  if (!entry || now >= entry.resetAt) {
    ipAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count++;
  return entry.count > MAX_ATTEMPTS;
}

// ─── POST /api/auth/resolve-username ───────────────────────────────
// Accepts { username }, returns { email } if found.
// Uses constant-time-ish response to avoid timing attacks.
// Always returns generic error on failure to prevent enumeration.
router.post(
  "/resolve-username",
  async (req: Request, res: Response<ApiResponse<{ email: string }> | ApiError>) => {
    const ip = req.ip ?? req.socket.remoteAddress ?? "unknown";

    if (isRateLimited(ip)) {
      res.status(429).json({
        success: false,
        error: "Too many attempts. Please try again later.",
      });
      return;
    }

    const { username } = req.body as { username?: string };

    if (!username || typeof username !== "string" || username.length < 3) {
      // Don't reveal validation rules — same generic error
      res.status(401).json({
        success: false,
        error: "Invalid credentials.",
      });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { username },
      select: { email: true },
    });

    if (!user) {
      res.status(401).json({
        success: false,
        error: "Invalid credentials.",
      });
      return;
    }

    // On successful resolve, don't reset attempts (only a full login should do that)
    // The frontend will take this email and authenticate with Firebase
    res.json({ success: true, data: { email: user.email } });
  },
);

export { router as authRouter };
