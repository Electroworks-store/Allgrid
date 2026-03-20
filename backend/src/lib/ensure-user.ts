import { prisma } from "./prisma.js";
import crypto from "crypto";

/**
 * Ensure a User record exists for the given Firebase auth ID.
 * For new accounts, generates a random username (user_XXXXXXXX).
 * Returns the internal user record.
 */
export async function ensureUser(authId: string, email: string) {
  const existing = await prisma.user.findUnique({ where: { authId } });
  if (existing) return existing;

  // Generate a unique random username for new accounts
  const suffix = crypto.randomBytes(4).toString("hex");
  const username = `user_${suffix}`;

  return prisma.user.create({
    data: { authId, email, username },
  });
}
