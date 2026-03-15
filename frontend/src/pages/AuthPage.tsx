import { useState, type FormEvent } from "react";
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from "firebase/auth";
import { auth } from "@/lib/firebase";
import type { AuthFormState } from "@/types";
import { cn } from "@/lib/utils";

interface AuthPageProps {
  onAuth: (email: string, idToken: string) => void;
}

/**
 * AuthPage — Minimalist login / signup switch.
 *
 * Single page with a toggle between Login and Sign Up.
 * Uses basic HTML form validation; Firebase integration
 * will replace the stub `onAuth` callback.
 */
export function AuthPage({ onAuth }: AuthPageProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [form, setForm] = useState<AuthFormState>({
    email: "",
    password: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!form.email || !form.password) {
      setError("All fields are required.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);
    try {
      const fn = mode === "login"
        ? signInWithEmailAndPassword
        : createUserWithEmailAndPassword;
      const cred = await fn(auth, form.email, form.password);
      const idToken = await cred.user.getIdToken();
      onAuth(cred.user.email ?? form.email, idToken);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Authentication failed";
      // Clean up Firebase error messages
      if (message.includes("auth/email-already-in-use")) {
        setError("An account with this email already exists.");
      } else if (message.includes("auth/invalid-credential") || message.includes("auth/wrong-password")) {
        setError("Invalid email or password.");
      } else if (message.includes("auth/user-not-found")) {
        setError("No account found with this email.");
      } else if (message.includes("auth/weak-password")) {
        setError("Password is too weak. Use at least 6 characters.");
      } else if (message.includes("auth/too-many-requests")) {
        setError("Too many attempts. Please try again later.");
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* ── Brand mark ──────────────────────── */}
        <h1 className="mb-1 text-center text-3xl font-medium tracking-tighter">
          Allgrid
        </h1>
        <p className="mb-8 text-center text-sm text-muted-foreground">
          Your minimalist artifact archive.
        </p>

        {/* ── Mode toggle ─────────────────────── */}
        <div className="mb-6 flex rounded-[--radius-pill] border border-border p-0.5">
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setError(null);
              }}
              className={cn(
                "flex-1 rounded-[--radius-pill] py-2 text-sm font-medium transition-colors",
                mode === m
                  ? "bg-foreground text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {m === "login" ? "Log In" : "Sign Up"}
            </button>
          ))}
        </div>

        {/* ── Form ────────────────────────────── */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, email: e.target.value }))
            }
            className={cn(
              "w-full rounded-[--radius-card] border border-border bg-background",
              "px-3 py-2.5 text-sm placeholder:text-muted-foreground",
              "outline-none transition-colors focus:border-foreground",
            )}
            autoFocus
          />

          <input
            type="password"
            placeholder="Password"
            value={form.password}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, password: e.target.value }))
            }
            className={cn(
              "w-full rounded-[--radius-card] border border-border bg-background",
              "px-3 py-2.5 text-sm placeholder:text-muted-foreground",
              "outline-none transition-colors focus:border-foreground",
            )}
          />

          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className={cn(
              "mt-1 w-full rounded-[--radius-pill] bg-foreground px-5 py-2.5",
              "text-sm font-medium text-accent-foreground",
              "transition-all duration-[--duration-fast]",
              "hover:opacity-80 hover:scale-[1.01] active:scale-[0.98]",
              "disabled:opacity-50 disabled:cursor-not-allowed",
            )}
          >
            {loading ? "…" : mode === "login" ? "Log In" : "Create Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
