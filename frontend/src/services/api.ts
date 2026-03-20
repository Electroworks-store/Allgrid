// ─── API Client ────────────────────────────────────────────────────
// Thin HTTP layer for the Allgrid backend.
// All methods return typed JSON; errors throw.

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001/api";

// ─── Types (mirrors backend DTOs) ──────────────────────────────────

export interface ArtifactDTO {
  id: string;
  userId: string;
  collectionId: string | null;
  title: string;
  description: string;
  imageUrl: string;
  gridX: number;
  gridY: number;
  spanW: number;
  spanH: number;
  imgOffsetX: number;
  imgOffsetY: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateArtifactPayload {
  title: string;
  description?: string;
  imageUrl: string;
  collectionId?: string;
  gridX?: number;
  gridY?: number;
  spanW?: number;
  spanH?: number;
}

export interface UpdateArtifactPayload {
  title?: string;
  description?: string;
  imageUrl?: string;
  gridX?: number;
  gridY?: number;
  spanW?: number;
  spanH?: number;
  imgOffsetX?: number;
  imgOffsetY?: number;
  sortOrder?: number;
}

export interface BatchUpdateItem {
  id: string;
  gridX: number;
  gridY: number;
  spanW: number;
  spanH: number;
  sortOrder: number;
}

interface ApiOk<T> {
  success: true;
  data: T;
}

interface ApiErr {
  success: false;
  error: string;
  reason?: string;
}

type ApiResult<T> = ApiOk<T> | ApiErr;

// ─── Auth token management ─────────────────────────────────────────

let _authToken: string | null = null;

export function setAuthToken(token: string | null) {
  _authToken = token;
}

// ─── Dev auth headers (replaced by Firebase JWT in production) ─────

function authHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (_authToken) {
    headers["Authorization"] = `Bearer ${_authToken}`;
  }
  return headers;
}

// ─── Generic fetch wrapper ─────────────────────────────────────────

// Optional hook for refreshing the token on 401 (set by App.tsx)
let _tokenRefresher: (() => Promise<string | null>) | null = null;

export function setTokenRefresher(fn: () => Promise<string | null>) {
  _tokenRefresher = fn;
}

async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  let res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      ...authHeaders(),
      ...(init?.headers as Record<string, string>),
    },
  });

  // Auto-retry once on 401 with a refreshed token
  if (res.status === 401 && _tokenRefresher) {
    const newToken = await _tokenRefresher();
    if (newToken) {
      _authToken = newToken;
      res = await fetch(`${BASE_URL}${path}`, {
        ...init,
        headers: {
          ...authHeaders(),
          ...(init?.headers as Record<string, string>),
        },
      });
    }
  }

  const contentType = res.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    throw new Error(
      res.ok
        ? "Unexpected non-JSON response from server"
        : `Server error (${res.status}). Make sure the backend is running.`,
    );
  }

  const json = (await res.json()) as ApiResult<T>;

  if (!json.success) {
    const err = json as ApiErr;
    const msg = err.reason
      ? `${err.error}: ${err.reason}`
      : err.error;
    throw new Error(msg);
  }

  return (json as ApiOk<T>).data;
}

// ─── Artifact API ──────────────────────────────────────────────────

export const artifactApi = {
  list: (collectionId?: string | null) =>
    apiFetch<ArtifactDTO[]>(
      collectionId ? `/artifacts?collectionId=${encodeURIComponent(collectionId)}` : "/artifacts",
    ),

  create: (payload: CreateArtifactPayload) =>
    apiFetch<ArtifactDTO>("/artifacts", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  update: (id: string, payload: UpdateArtifactPayload) =>
    apiFetch<ArtifactDTO>(`/artifacts/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  batchUpdate: (items: BatchUpdateItem[]) =>
    apiFetch<{ updated: number }>("/artifacts/batch", {
      method: "PATCH",
      body: JSON.stringify(items),
    }),

  remove: (id: string) =>
    apiFetch<{ deleted: string }>(`/artifacts/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};

// ─── Collection API ────────────────────────────────────────────────

export interface CollectionDTO {
  id: string;
  name: string;
  isPublic: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export const collectionApi = {
  list: () => apiFetch<CollectionDTO[]>("/collections"),

  create: (name: string) =>
    apiFetch<CollectionDTO>("/collections", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),

  update: (id: string, payload: { name?: string; isPublic?: boolean }) =>
    apiFetch<CollectionDTO>(`/collections/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  remove: (id: string) =>
    apiFetch<{ deleted: string }>(`/collections/${encodeURIComponent(id)}`, {
      method: "DELETE",
    }),
};

// ─── User API ──────────────────────────────────────────────────────

export interface UserDTO {
  id: string;
  username: string;
  email: string;
  profilePicUrl: string | null;
  isPublic: boolean;
  createdAt: string;
}

export const userApi = {
  me: () => apiFetch<UserDTO>("/users/me"),

  checkUsername: (q: string) =>
    apiFetch<{ available: boolean }>(`/users/check-username?q=${encodeURIComponent(q)}`),

  setUsername: (username: string) =>
    apiFetch<UserDTO>("/users/set-username", {
      method: "POST",
      body: JSON.stringify({ username }),
    }),

  updateUsername: (username: string) =>
    apiFetch<UserDTO>("/users/username", {
      method: "PATCH",
      body: JSON.stringify({ username }),
    }),

  updateProfilePic: (profilePicUrl: string) =>
    apiFetch<UserDTO>("/users/profile-pic", {
      method: "PATCH",
      body: JSON.stringify({ profilePicUrl }),
    }),

  updatePrivacy: (isPublic: boolean) =>
    apiFetch<UserDTO>("/users/privacy", {
      method: "PATCH",
      body: JSON.stringify({ isPublic }),
    }),

  /** Fetch a public profile by username (any user) */
  publicProfile: (username: string) =>
    apiFetch<PublicProfile>(`/users/profile/${encodeURIComponent(username)}`),
};

// ─── Auth API (unauthenticated) ────────────────────────────────────

export const authApi = {
  resolveUsername: (username: string) =>
    apiFetch<{ email: string }>("/auth/resolve-username", {
      method: "POST",
      body: JSON.stringify({ username }),
    }),
};

// ─── Search API ────────────────────────────────────────────────

export interface SearchResult {
  users: { id: string; username: string; profilePicUrl: string | null; isPublic: boolean }[];
  collections: { id: string; name: string; ownerUsername: string }[];
}

export interface PublicProfileArtifact {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  gridX: number;
  gridY: number;
  spanW: number;
  spanH: number;
  imgOffsetX: number;
  imgOffsetY: number;
}

export interface PublicProfileCollection {
  id: string;
  name: string;
  artifacts: PublicProfileArtifact[];
}

export interface PublicProfile {
  id: string;
  username: string;
  profilePicUrl: string | null;
  isPublic: boolean;
  collections: PublicProfileCollection[];
}

export const searchApi = {
  query: (q: string) =>
    apiFetch<SearchResult>(`/search?q=${encodeURIComponent(q)}`),
};
