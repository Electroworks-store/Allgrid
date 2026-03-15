// ─── API Client ────────────────────────────────────────────────────
// Thin HTTP layer for the Allgrid backend.
// All methods return typed JSON; errors throw.

const BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3001/api";

// ─── Types (mirrors backend DTOs) ──────────────────────────────────

export interface ArtifactDTO {
  id: string;
  userId: string;
  title: string;
  description: string;
  imageUrl: string;
  gridX: number;
  gridY: number;
  spanW: number;
  spanH: number;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateArtifactPayload {
  title: string;
  description?: string;
  imageUrl: string;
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

async function apiFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      ...authHeaders(),
      ...(init?.headers as Record<string, string>),
    },
  });

  const json = (await res.json()) as ApiResult<T>;

  if (!json.success) {
    throw new Error((json as ApiErr).error);
  }

  return (json as ApiOk<T>).data;
}

// ─── Artifact API ──────────────────────────────────────────────────

export const artifactApi = {
  list: () => apiFetch<ArtifactDTO[]>("/artifacts"),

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
