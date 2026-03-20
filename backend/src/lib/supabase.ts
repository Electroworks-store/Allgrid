import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import crypto from "node:crypto";

const SUPABASE_URL = process.env["SUPABASE_URL"];
const SUPABASE_SERVICE_KEY = process.env["SUPABASE_SERVICE_KEY"];

let _client: SupabaseClient | null = null;

function getClient(): SupabaseClient {
  if (_client) return _client;
  if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in .env");
  }
  _client = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);
  return _client;
}

const BUCKET = "images";

/**
 * Upload a base64 data-URL to Supabase Storage and return the public URL.
 * Path: `{folder}/{uid}/{random}.{ext}`
 */
export async function uploadBase64(
  dataUrl: string,
  folder: "artifacts" | "avatars",
  userId: string,
): Promise<string> {
  const match = dataUrl.match(/^data:(image\/(\w+));base64,(.+)$/);
  if (!match) throw new Error("Invalid data-URL format");

  const contentType = match[1];           // e.g. image/jpeg
  const ext = match[2] === "jpeg" ? "jpg" : match[2]; // normalise
  const base64 = match[3];
  const buffer = Buffer.from(base64, "base64");

  const filename = `${folder}/${userId}/${crypto.randomUUID()}.${ext}`;

  const client = getClient();
  const { error } = await client.storage
    .from(BUCKET)
    .upload(filename, buffer, {
      contentType,
      upsert: false,
    });

  if (error) throw new Error(`Storage upload failed: ${error.message}`);

  const { data } = client.storage.from(BUCKET).getPublicUrl(filename);
  return data.publicUrl;
}

/**
 * Delete a file from Supabase Storage given its public URL.
 */
export async function deleteStorageFile(publicUrl: string): Promise<void> {
  const client = getClient();
  // Extract path after /object/public/{bucket}/
  const marker = `/object/public/${BUCKET}/`;
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return; // not a storage URL, skip
  const path = publicUrl.slice(idx + marker.length);
  await client.storage.from(BUCKET).remove([path]);
}
