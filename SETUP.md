# Allgrid — Supabase + Firebase Auth Setup

Step-by-step guide to connect the Allgrid backend to a **Supabase PostgreSQL** database and **Firebase Authentication**.

---

## 1 · Supabase (Database)

### 1.1 Create a Supabase project

1. Go to [https://supabase.com](https://supabase.com) and sign in (GitHub login works).
2. Click **New Project**.
3. Choose an org, name it `allgrid`, pick a strong database password (save it), and select the closest region.
4. Wait ~2 minutes for provisioning.

### 1.2 Get your connection string

1. In your Supabase dashboard, go to **Project Settings → Database**.
2. Under **Connection string → URI**, copy the `postgresql://` URI.
   It will look like:
   ```
   postgresql://postgres.[ref]:[YOUR-PASSWORD]@aws-0-[region].pooler.supabase.com:6543/postgres
   ```
3. Choose the **Session mode** (port `5432`) URI for Prisma migrations, and the **Transaction mode** (port `6543`) URI for the running app if you plan to use connection pooling. For MVP, session mode on port `5432` is simplest.

### 1.3 Configure the backend

Create a `.env` file in the **backend/** folder:

```env
# backend/.env
DATABASE_URL="postgresql://postgres.[ref]:[YOUR-PASSWORD]@aws-0-[region].pooler.supabase.com:5432/postgres"
```

> **Never commit `.env` to git.** There's already a `.gitignore` entry for it.

### 1.4 Push the schema to Supabase

From the project root:

```bash
cd backend
npx prisma generate      # generate the Prisma client
npx prisma db push        # push the schema to Supabase (creates tables)
```

You should see:

```
Your database is now in sync with your Prisma schema.
```

### 1.5 Verify in Supabase

Go to **Table Editor** in your Supabase dashboard. You should see two tables:
- `users` (id, auth_id, email, created_at)
- `artifacts` (id, user_id, title, description, image_url, grid_x, grid_y, span_w, span_h, sort_order, created_at, updated_at)

Optional: Open Prisma Studio locally to browse data:

```bash
cd backend
npx prisma studio
```

---

## 2 · Firebase Authentication

### 2.1 Create a Firebase project

1. Go to [https://console.firebase.google.com](https://console.firebase.google.com).
2. Click **Add project**, name it `allgrid`, disable Google Analytics (optional), and create.

### 2.2 Enable Email/Password sign-in

1. In the Firebase console, go to **Authentication → Sign-in method**.
2. Enable **Email/Password**. Leave email-link sign-in disabled for now.
3. Click **Save**.

### 2.3 Get your Firebase web config

1. Go to **Project settings → General → Your apps**.
2. Click the **Web** icon (`</>`) to register a web app. Name it `allgrid-web`.
3. Firebase will show your config object. Copy the values:

```js
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "allgrid-XXXXX.firebaseapp.com",
  projectId: "allgrid-XXXXX",
  storageBucket: "allgrid-XXXXX.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abcdef"
};
```

### 2.4 Install Firebase SDK in the frontend

```bash
cd frontend
npm install firebase
```

### 2.5 Create the Firebase config file

Create `frontend/src/lib/firebase.ts`:

```ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
```

### 2.6 Create the frontend `.env` file

Create `frontend/.env`:

```env
VITE_FIREBASE_API_KEY=AIza...
VITE_FIREBASE_AUTH_DOMAIN=allgrid-XXXXX.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=allgrid-XXXXX
VITE_FIREBASE_STORAGE_BUCKET=allgrid-XXXXX.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
VITE_API_URL=http://localhost:3001/api
```

### 2.7 Update `AuthPage.tsx` to use Firebase

Replace the stub auth logic in `frontend/src/pages/AuthPage.tsx`:

```tsx
import { useState } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { auth } from "@/lib/firebase";

interface AuthPageProps {
  onAuth: (email: string, idToken: string) => void;
}

export function AuthPage({ onAuth }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const fn = isLogin
        ? signInWithEmailAndPassword
        : createUserWithEmailAndPassword;
      const cred = await fn(auth, email, password);
      const idToken = await cred.user.getIdToken();
      onAuth(cred.user.email ?? email, idToken);
    } catch (err: any) {
      setError(err.message ?? "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  // ... rest of the JSX stays the same, just wire `loading` into the button:
  // <button type="submit" disabled={loading}>
  //   {loading ? "..." : isLogin ? "Log in" : "Sign up"}
  // </button>
}
```

### 2.8 Update `App.tsx` to store the JWT

In `App.tsx`, change the user state to store both email and token:

```tsx
const [user, setUser] = useState<{ email: string; idToken: string } | null>(null);
```

And update `AuthPage`:

```tsx
<AuthPage onAuth={(email, idToken) => setUser({ email, idToken })} />
```

Pass `user.idToken` to the API client so every fetch includes the `Authorization: Bearer <token>` header.

### 2.9 Update the API client

In `frontend/src/services/api.ts`, replace the dev stub headers with the real JWT:

```ts
// Add a module-level variable for the token
let _authToken: string | null = null;

export function setAuthToken(token: string | null) {
  _authToken = token;
}

// In your `request` helper, add the header:
const headers: Record<string, string> = {
  "Content-Type": "application/json",
};
if (_authToken) {
  headers["Authorization"] = `Bearer ${_authToken}`;
}
```

Call `setAuthToken(user.idToken)` from `App.tsx` whenever user state changes.

---

## 3 · Firebase Admin SDK (Backend JWT Verification)

### 3.1 Generate a service account key

1. In the Firebase console, go to **Project settings → Service accounts**.
2. Click **Generate new private key**. Download the JSON file.
3. Save it as `backend/firebase-service-account.json`.

> **Add `firebase-service-account.json` to `.gitignore` immediately.**

### 3.2 Install `firebase-admin`

```bash
cd backend
npm install firebase-admin
```

### 3.3 Initialize Firebase Admin

Create `backend/src/lib/firebase-admin.ts`:

```ts
import admin from "firebase-admin";
import serviceAccount from "../../firebase-service-account.json";

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
  });
}

export { admin };
```

> If your `tsconfig.json` doesn't allow JSON imports, add `"resolveJsonModule": true` to `compilerOptions`.

### 3.4 Activate the real auth middleware

In `backend/src/middleware/auth.ts`, uncomment the production path and remove the dev stub:

```ts
import type { Request, Response, NextFunction } from "express";
import type { AuthPayload } from "../types/index.js";
import { admin } from "../lib/firebase-admin.js";

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ success: false, error: "Missing token" });
    return;
  }

  try {
    const token = authHeader.split(" ")[1];
    const decoded = await admin.auth().verifyIdToken(token);
    req.user = { uid: decoded.uid, email: decoded.email ?? "" };
    next();
  } catch {
    res.status(401).json({ success: false, error: "Invalid token" });
  }
}
```

### 3.5 Auto-create user records

Add a helper in your artifacts route (or a separate middleware) that ensures a `User` row exists in Supabase whenever a request comes in:

```ts
import { prisma } from "../lib/prisma.js";

async function ensureUser(uid: string, email: string) {
  await prisma.user.upsert({
    where: { authId: uid },
    update: { email },
    create: { authId: uid, email },
  });
  return prisma.user.findUnique({ where: { authId: uid } });
}
```

Call this at the top of your route handlers so `req.user.uid` always maps to a valid `users` row.

---

## 4 · Environment variable summary

### `backend/.env`

```env
DATABASE_URL="postgresql://postgres.[ref]:[PASSWORD]@aws-0-[region].pooler.supabase.com:5432/postgres"
PORT=3001
NODE_ENV=development
```

### `frontend/.env`

```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
VITE_API_URL=http://localhost:3001/api
```

---

## 5 · Run it end-to-end

```bash
# 1. Push schema to Supabase
cd backend
npx prisma generate
npx prisma db push

# 2. Start both services from root
cd ..
npm run dev
```

- Frontend: http://localhost:5173
- Backend: http://localhost:3001
- Health check: http://localhost:3001/health

Sign up via the Auth page → Firebase creates the user → the frontend gets a JWT → every API call includes the JWT → the backend verifies it with Firebase Admin → the `ensureUser` helper creates/finds the Supabase `users` row → CRUD operations run against Supabase PostgreSQL.

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `prisma db push` fails with connection error | Double-check your `DATABASE_URL` in `backend/.env`. Make sure the password has no unescaped special chars. Use the **Session mode** (port 5432) URI. |
| `PERMISSION_DENIED` from Firebase | Ensure Email/Password sign-in is enabled in Firebase console → Authentication → Sign-in method. |
| `auth/invalid-api-key` in browser console | Check your `VITE_FIREBASE_*` env vars in `frontend/.env`. Restart the Vite dev server after changing `.env`. |
| `401 Invalid token` from backend | Make sure `firebase-service-account.json` exists and matches the same Firebase project as the frontend config. |
| Supabase tables missing | Run `npx prisma db push` from the `backend/` directory. |
