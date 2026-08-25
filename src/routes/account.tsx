import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { titles } from "@/data/catalog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { useLibrary } from "@/lib/library";

export const Route = createFileRoute("/account")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Your Account — MarvelVerse" },
      {
        name: "description",
        content: "Manage your MarvelVerse profile, spoiler protection and synced watch data.",
      },
      { property: "og:title", content: "Your Account — MarvelVerse" },
      {
        property: "og:description",
        content: "Manage your MarvelVerse profile and synced watch data.",
      },
    ],
  }),
  component: AccountPage,
});

function AccountPage() {
  const { user, profile, loading, updateProfile, signOut } = useAuth();
  const { entries } = useLibrary();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [saving, setSaving] = useState(false);
  const [scores, setScores] = useState<{ score: number; total: number; created_at: string }[]>([]);

  useEffect(() => {
    if (!loading && !user) void navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.display_name ?? "");
    setUsername(profile.username ?? "");
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void supabase
      .from("quiz_scores")
      .select("score, total, created_at")
      .order("created_at", { ascending: false })
      .limit(5)
      .then(({ data }) => {
        if (active && data) setScores(data);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const stats = useMemo(() => {
    const list = Object.values(entries);
    return {
      tracked: list.length,
      favorites: list.filter((e) => e.favorite).length,
      watched: list.filter((e) => e.status === "watched" || e.status === "masterpiece").length,
    };
  }, [entries]);

  async function save() {
    setSaving(true);
    const res = await updateProfile({
      display_name: displayName.trim() || null,
      username: username.trim() || null,
    });
    setSaving(false);
    if (res.error) toast.error(res.error);
    else toast.success("Profile updated");
  }

  async function toggle(key: "spoiler_protection" | "public_profile" | "notifications_enabled") {
    if (!profile) return;
    const res = await updateProfile({ [key]: !profile[key] });
    if (res.error) toast.error(res.error);
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(entries, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "marvelverse-library.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading || !user) {
    return <p className="py-24 text-center text-sm text-muted-foreground">Loading your account…</p>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="display-title text-4xl sm:text-5xl">Account</h1>
      <p className="mt-2 text-sm text-muted-foreground">{user.email}</p>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Stat label="Watched" value={`${stats.watched}/${titles.length}`} />
        <Stat label="Favorites" value={String(stats.favorites)} />
        <Stat label="Tracked" value={String(stats.tracked)} />
      </div>

      <section className="panel mt-8 p-6">
        <h2 className="display-title text-2xl">Profile</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground">
              Display name
            </span>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs uppercase tracking-wider text-muted-foreground">
              Username
            </span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full rounded-lg border border-border bg-secondary px-4 py-2.5 text-sm outline-none focus:border-primary"
            />
          </label>
        </div>
        <button
          onClick={() => void save()}
          disabled={saving}
          className="mt-4 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save profile"}
        </button>
      </section>

      <section className="panel mt-6 p-6">
        <h2 className="display-title text-2xl">Preferences</h2>
        <div className="mt-4 space-y-3">
          <Toggle
            label="Spoiler protection"
            hint="Hide plot details for titles you haven't watched"
            on={profile?.spoiler_protection ?? true}
            onClick={() => void toggle("spoiler_protection")}
          />
          <Toggle
            label="Public profile"
            hint="Let other fans see your reviews"
            on={profile?.public_profile ?? false}
            onClick={() => void toggle("public_profile")}
          />
          <Toggle
            label="Notifications"
            hint="Alerts about upcoming releases"
            on={profile?.notifications_enabled ?? true}
            onClick={() => void toggle("notifications_enabled")}
          />
        </div>
      </section>

      {scores.length > 0 && (
        <section className="panel mt-6 p-6">
          <h2 className="display-title text-2xl">Recent quiz scores</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {scores.map((s, i) => (
              <li key={i} className="flex justify-between border-b border-border pb-2 last:border-0">
                <span>
                  {s.score}/{s.total}
                </span>
                <span className="text-muted-foreground">
                  {new Date(s.created_at).toLocaleDateString()}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="panel mt-6 p-6">
        <h2 className="display-title text-2xl">Your data</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Everything is stored in your account and synced across devices.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={exportData}
            className="rounded-full border border-border px-5 py-2.5 text-sm hover:border-primary"
          >
            Export library (JSON)
          </button>
          <Link
            to="/tracker"
            className="rounded-full border border-border px-5 py-2.5 text-sm hover:border-primary"
          >
            Open tracker
          </Link>
          <button
            onClick={() => void signOut().then(() => navigate({ to: "/" }))}
            className="rounded-full border border-border px-5 py-2.5 text-sm text-muted-foreground hover:border-destructive hover:text-foreground"
          >
            Sign out
          </button>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="panel p-4">
      <p className="text-xs uppercase tracking-wider text-gold">{label}</p>
      <p className="display-title mt-1 text-3xl">{value}</p>
    </div>
  );
}

function Toggle({
  label,
  hint,
  on,
  onClick,
}: {
  label: string;
  hint: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      role="switch"
      aria-checked={on}
      className="flex w-full items-center justify-between rounded-lg border border-border px-4 py-3 text-left transition-colors hover:border-primary"
    >
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-primary" : "bg-secondary"}`}
      >
        <span
          className={`absolute top-1 h-4 w-4 rounded-full bg-foreground transition-all ${on ? "left-6" : "left-1"}`}
        />
      </span>
    </button>
  );
}
