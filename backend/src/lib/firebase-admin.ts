import admin from "firebase-admin";
import { readFileSync, existsSync } from "fs";
import { resolve } from "path";

// Initialize Firebase Admin SDK.
// Reads the service account JSON from backend/firebase-service-account.json
// or from the FIREBASE_SERVICE_ACCOUNT_JSON env var (for deployed envs).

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
    // Fallback — no credentials. JWT verification will fail gracefully.
    console.warn(
      "[allgrid] No Firebase service account found. Auth will reject all tokens.",
    );
    admin.initializeApp();
  }
}

export { admin };
