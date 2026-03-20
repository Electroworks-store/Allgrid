import admin from "firebase-admin";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

// Initialize Firebase Admin SDK.
// Priority: service account JSON file > env var JSON > project ID only.
// verifyIdToken() works with just the project ID (uses Google's public keys).

if (!admin.apps.length) {
  const saPath = resolve(process.cwd(), "firebase-service-account.json");

  if (existsSync(saPath)) {
    const sa = JSON.parse(readFileSync(saPath, "utf-8"));
    admin.initializeApp({
      credential: admin.credential.cert(sa),
    });
  } else if (process.env["FIREBASE_SERVICE_ACCOUNT_JSON"]) {
    const sa = JSON.parse(process.env["FIREBASE_SERVICE_ACCOUNT_JSON"]);
    admin.initializeApp({
      credential: admin.credential.cert(sa),
    });
  } else {
    // No service account — initialize with just the project ID.
    // This is enough for verifyIdToken() which uses Google's public keys.
    const projectId = process.env["FIREBASE_PROJECT_ID"];
    if (projectId) {
      admin.initializeApp({ projectId });
      console.log(`[squareshare] Firebase initialized with project ID: ${projectId}`);
    } else {
      console.warn(
        "[squareshare] No Firebase credentials or project ID found. Set FIREBASE_PROJECT_ID in .env",
      );
      admin.initializeApp();
    }
  }
}

export { admin };
