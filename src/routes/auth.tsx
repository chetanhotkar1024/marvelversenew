import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign In — MarvelVerse" },
      {
        name: "description",
        content:
          "Sign in to sync your Marvel watch progress, favorites and reviews across every device.",
      },
      { property: "og:title", content: "Sign In — MarvelVerse" },
      {
        property: "og:description",
        content: "Sync your Marvel watch progress and favorites across all your devices.",
      },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "reset";

function AuthPage() {
  const { user, loading, signInWithPassword, signUpWithPassword, signInWithGoogle, resetPassword } =
    useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) void navigate({ to: "/tracker" });
  }, [loading, user, navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "reset") {
        const res = await resetPassword(email);
        if (res.error) setError(res.error);
        else toast.success("Password reset link sent — check your inbox.");
      } else if (mode === "signin") {
        const res = await signInWithPassword(email, password);
        if (res.error) setError(res.error);
      } else {
        const res = await signUpWithPassword(email, password, displayName.trim() || "Marvel fan");
        if (res.error) setError(res.error);
        else if (res.needsConfirmation)
          toast.success("Account created — confirm your email to finish.");
      }
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    const res = await signInWithGoogle();
    if (res.error) {
      setError(res.error);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="display-title text-center text-4xl">
        {mode === "signup" ? "Join MarvelVerse" : mode === "reset" ? "Reset password" : "Welcome back"}
      </h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        {mode === "reset"
          ? "We'll email you a secure reset link."
          : "Your progress syncs to every device you sign in on."}
      </p>

      <div className="panel mt-8 p-6">
        <button
          onClick={() => void google()}
          disabled={busy}
          className="flex w-full items-center justify-center gap-2 rounded-full border border-border bg-secondary px-5 py-3 text-sm font-semibold transition-colors hover:border-primary disabled:opacity-60"
        >
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={(e) => void submit(e)} className="space-y-3">
          {mode === "signup" && (
            <Field
              label="Display name"
              value={displayName}
              onChange={setDisplayName}
              type="text"
              placeholder="Peter Parker"
            />
          )}
          <Field label="Email" value={email} onChange={setEmail} type="email" required placeholder="you@example.com" />
          {mode !== "reset" && (
            <Field
              label="Password"
              value={password}
              onChange={setPassword}
              type="password"
              required
              placeholder="••••••••"
            />
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {busy
              ? "Working…"
              : mode === "signup"
                ? "Create account"
                : mode === "reset"
                  ? "Send reset link"
                  : "Sign in"}
          </button>
        </form>

        <div className="mt-5 space-y-2 text-center text-sm">
          {mode !== "signin" ? (
            <button onClick={() => setMode("signin")} className={linkCls}>
              Already have an account? Sign in
            </button>
          ) : (
            <>
              <button onClick={() => setMode("signup")} className={linkCls}>
                New here? Create an account
              </button>
              <br />
              <button onClick={() => setMode("reset")} className={linkCls}>
                Forgot your password?
              </button>
            </>
          )}
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        Prefer not to sign in?{" "}
        <Link to="/browse/$universe" params={{ universe: "all" }} className="text-gold hover:underline">
          Keep browsing as a guest
        </Link>{" "}
        — progress stays on this device.
      </p>
    </div>
  );
}

const linkCls = "text-muted-foreground transition-colors hover:text-primary";

function Field({
  label,
  value,
  onChange,
  type,
  required,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
      <input
        type={type}
        value={value}
        required={required ?? false}
        placeholder={placeholder ?? ""}
        autoComplete={type === "password" ? "current-password" : "on"}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "w-full rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm outline-none focus:border-primary",
        )}
      />
    </label>
  );
}
