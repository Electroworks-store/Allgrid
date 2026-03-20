import type { Request, Response, NextFunction } from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";

const IMAGE_PROMPT =
  "Analyze this image for SquareShare, a professional artifact archive. " +
  "Is this image appropriate for a general audience? " +
  "Reject violence, gore, explicit content, or hate symbols. " +
  'Reply with a JSON object: { "is_safe": boolean, "reason": string }.';

const TEXT_PROMPT =
  "Analyze the following user-submitted text for SquareShare, a professional artifact archive. " +
  "Is this text appropriate for a general audience? " +
  "Reject hate speech, slurs, explicit sexual content, threats, or harassment. " +
  "Allow normal titles and descriptions even if they reference mature topics in a non-explicit way. " +
  'Reply with a JSON object: { "is_safe": boolean, "reason": string }.';

let genai: GoogleGenerativeAI | null = null;

function getGenAI(): GoogleGenerativeAI {
  if (!genai) {
    const key = process.env["GOOGLE_GENAI_API_KEY"];
    if (!key) throw new Error("GOOGLE_GENAI_API_KEY is not set");
    genai = new GoogleGenerativeAI(key);
  }
  return genai;
}

/** Parse a Gemini JSON response, tolerating markdown fences. */
function parseVerdict(text: string): { is_safe: boolean; reason: string } | null {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;
  try {
    return JSON.parse(jsonMatch[0]) as { is_safe: boolean; reason: string };
  } catch {
    return null;
  }
}

/**
 * moderateImage — Sends the uploaded image to Gemini 2.5 Flash
 * for content moderation. Blocks the request with 403 if the image
 * is flagged as unsafe.
 *
 * Checks `imageUrl` in req.body. Since the frontend now uploads the
 * raw uncropped image, moderation always sees the full image.
 */
export async function moderateImage(req: Request, res: Response, next: NextFunction) {
  const image: unknown = req.body?.imageUrl;
  if (typeof image !== "string" || !image) return next();

  // Only moderate base64 data-URLs (user uploads). Skip external URLs.
  const dataUrlMatch = image.match(/^data:(image\/\w+);base64,(.+)$/);
  if (!dataUrlMatch) return next();

  const mimeType = dataUrlMatch[1];
  const base64Data = dataUrlMatch[2];

  try {
    const model = getGenAI().getGenerativeModel({ model: "gemini-2.5-flash" });

    const result = await model.generateContent([
      { text: IMAGE_PROMPT },
      { inlineData: { mimeType, data: base64Data } },
    ]);

    const verdict = parseVerdict(result.response.text().trim());
    if (!verdict || verdict.is_safe) return next();

    res.status(403).json({
      success: false,
      error: "Image rejected by content moderation",
      reason: verdict.reason,
    });
  } catch (err) {
    // If moderation fails (network issue, quota, etc.) allow through
    // so the upload isn't blocked by an external service outage.
    console.error("[moderation] Gemini image check failed, allowing upload:", err);
    return next();
  }
}

/**
 * moderateText — Checks user-supplied text fields (title, description,
 * or collection name) via Gemini 2.5 Flash. Very cost-effective since
 * text-only requests consume minimal tokens.
 *
 * Reads `title`, `description`, and `name` from req.body.
 * Only calls Gemini when there is meaningful text to check.
 */
export async function moderateText(req: Request, res: Response, next: NextFunction) {
  const fields: string[] = [];
  for (const key of ["title", "description", "name"] as const) {
    const val: unknown = req.body?.[key];
    if (typeof val === "string" && val.trim()) fields.push(val.trim());
  }

  // Nothing to moderate
  if (fields.length === 0) return next();

  const combined = fields.join("\n");
  // Skip very short generic text (1-2 chars) — not worth an API call
  if (combined.length < 3) return next();

  try {
    const model = getGenAI().getGenerativeModel({ model: "gemini-2.5-flash" });

    const result = await model.generateContent([
      { text: TEXT_PROMPT },
      { text: combined },
    ]);

    const verdict = parseVerdict(result.response.text().trim());
    if (!verdict || verdict.is_safe) return next();

    res.status(403).json({
      success: false,
      error: "Text rejected by content moderation",
      reason: verdict.reason,
    });
  } catch (err) {
    console.error("[moderation] Gemini text check failed, allowing through:", err);
    return next();
  }
}

// Legacy alias — kept for backwards compatibility
export const moderateArtifact = moderateImage;
