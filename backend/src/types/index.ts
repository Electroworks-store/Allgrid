// ─── Allgrid: Shared TypeScript Interfaces ─────────────────────────
//
// These types define the API contract between frontend and backend.
// The frontend maps these to its own view-state types in types/index.ts.

// ─── Grid Constants ────────────────────────────────────────────────
export const GRID_COLUMNS = 12;
export const MIN_SPAN = 1;
export const MAX_SPAN_W = 12;
export const MAX_SPAN_H = 12;

// ─── Artifact ──────────────────────────────────────────────────────

/** Artifact as returned by the API (matches DB shape) */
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
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

/** POST /api/artifacts — request body */
export interface CreateArtifactBody {
  title: string;
  description?: string;
  imageUrl: string;
  collectionId?: string;
  gridX?: number;
  gridY?: number;
  spanW?: number;
  spanH?: number;
}

/** PATCH /api/artifacts/:id — request body (all fields optional) */
export interface UpdateArtifactBody {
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

/** PATCH /api/artifacts/batch — bulk coordinate update on drag-end */
export interface BatchUpdateItem {
  id: string;
  gridX: number;
  gridY: number;
  spanW: number;
  spanH: number;
  sortOrder: number;
}

// ─── API Response Envelope ─────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

export interface ApiError {
  success: false;
  error: string;
  details?: unknown;
}

// ─── Auth (Minimal) ────────────────────────────────────────────────

/** Decoded token payload attached to req by auth middleware */
export interface AuthPayload {
  uid: string;    // Firebase Auth UID
  email: string;
}

// ─── User ──────────────────────────────────────────────────────────

export interface UserDTO {
  id: string;
  username: string;
  email: string;
  profilePicUrl: string | null;
  isPublic: boolean;
  createdAt: string;
}
