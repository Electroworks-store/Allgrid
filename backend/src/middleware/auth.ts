import type { Request, Response, NextFunction } from "express";
import type { AuthPayload } from "../types/index.js";
import { admin } from "../lib/firebase-admin.js";

// ─── Auth Middleware ───────────────────────────────────────────────
//
// Verifies the Firebase Auth JWT from the Authorization header.
// Falls back to dev-stub headers when ALLOW_DEV_AUTH=true and
// no Authorization header is present (local development only).

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  // ── Production path: Firebase JWT ────────────────────────────────
  if (authHeader?.startsWith("Bearer ")) {
    try {
      const token = authHeader.split(" ")[1];
      const decoded = await admin.auth().verifyIdToken(token);
      req.user = { uid: decoded.uid, email: decoded.email ?? "" };
      return next();
    } catch {
      res.status(401).json({ success: false, error: "Invalid token" });
      return;
    }
  }

  // ── Dev fallback (only when explicitly enabled) ──────────────────
  if (process.env["ALLOW_DEV_AUTH"] === "true") {
    const uid = req.headers["x-user-id"];
    const email = req.headers["x-user-email"];

    if (typeof uid === "string" && uid) {
      req.user = {
        uid,
        email: typeof email === "string" ? email : "dev@allgrid.local",
      };
      return next();
    }
  }

  res.status(401).json({ success: false, error: "Missing or invalid token" });
}

// ─── Express type augmentation ─────────────────────────────────────

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload;
    }
  }
}
