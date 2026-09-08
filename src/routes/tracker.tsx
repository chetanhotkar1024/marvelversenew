import { Link, createFileRoute } from "@tanstack/react-router";
import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { TitleGrid } from "@/components/title-card";
import { getTitle, isSeries, titles, universes } from "@/data/catalog";
import { STATUS_LABEL, STATUS_OPTIONS, useLibrary, type WatchStatus } from "@/lib/library";
import { formatRuntime, totals } from "@/lib/prepare/engine";
import { useActivePreparation, usePrepareGraph } from "@/lib/prepare/use-prepare";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/tracker")({
  head: () => ({
    meta: [
      { title: "Your Watch Tracker — MarvelVerse" },
      {
        name: "description",
        content:
          "See how much of the Marvel saga you've completed, per universe, with favorites, ratings and episode progress.",
      },
      { property: "og:title", content: "Your Watch Tracker — MarvelVerse" },
      {
        property: "og:description",
        content: "Track your Marvel completion across every universe, synced across your devices.",
      },
    ],
  }),
  component: Tracker,
});

const WATCHED_STATES: WatchStatus[] = ["watched", "masterpiece", "rewatching"];

/** Titles that have actually been released — the denominator for completion. */
const RELEASED = titles.filter((t) => t.year);

function ProgressRing({ pct }: { pct: number }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 128 128" className="h-full w-full -rotate-90">
        <circle cx="64" cy="64" r={r} fill="none" stroke="var(--secondary)" strokeWidth="10" />
        <circle
          cx="64"
          cy="64"
          r={r}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (Math.min(100, Math.max(0, pct)) / 100) * c}
          style={{ transition: "stroke-dashoffset 700ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="display-title text-3xl leading-none">{pct}%</p>
          <p className="text-xs text-muted-foreground">complete</p>
        </div>
      </div>
    </div>
  );
}

function Tracker() {
  const { entries, isGuest, loading, resetAll } = useLibrary();
  const [filter, setFilter] = useState<WatchStatus | "favorites">("watched");
  const [confirmReset, setConfirmReset] = useState(false);

  const stats = useMemo(() => {
    const list = Object.values(entries);
    const watched = list.filter((e) => WATCHED_STATES.includes(e.status));
    const minutes = watched.reduce((sum, e) => {
      const t = getTitle(e.slug);
      if (!t) return sum;
      return sum + (t.runtime ?? 0) + (t.episodes ? e.watchedEpisodes.length * 42 : 0);
    }, 0);
    const perUniverse = universes.map((u) => {
      const total = titles.filter((t) => t.universeKey === u.key).length;
      const done = watched.filter((e) => getTitle(e.slug)?.universeKey === u.key).length;
      return { ...u, total, done, pct: total ? Math.round((done / total) * 100) : 0 };
    });
    return {
      watched: watched.length,
      favorites: list.filter((e) => e.favorite).length,
      tracked: list.length,
      hours: Math.round(minutes / 60),
      pct: RELEASED.length ? Math.round((watched.length / RELEASED.length) * 100) : 0,
      perUniverse,
    };
  }, [entries]);

  const filtered = useMemo(() => {
    const list = Object.values(entries).filter((e) =>
      filter === "favorites" ? e.favorite : e.status === filter,
    );
    return list.map((e) => getTitle(e.slug)).filter(Boolean) as ReturnType<typeof getTitle>[] as NonNullable<
      ReturnType<typeof getTitle>
    >[];
  }, [entries, filter]);

  const inProgress = useMemo(
    () =>
      Object.values(entries)
        .filter((e) => e.status === "watching")
        .map((e) => ({ entry: e, title: getTitle(e.slug) }))
        .filter((x) => x.title),
    [entries],
  );

  const achievements = [
    { label: "First step", done: stats.watched >= 1, hint: "Watch 1 title" },
    { label: "Assembled", done: stats.watched >= 10, hint: "Watch 10 titles" },
    { label: "Saga veteran", done: stats.watched >= 50, hint: "Watch 50 titles" },
    { label: "Completionist", done: stats.watched >= titles.length, hint: "Watch everything" },
    { label: "Curator", done: stats.favorites >= 10, hint: "Favorite 10 titles" },
    { label: "Marathoner", done: stats.hours >= 100, hint: "100 hours watched" },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <div className="flex flex-wrap items-center gap-6">
        <ProgressRing pct={stats.pct} />
        <div className="min-w-0 flex-1">
          <h1 className="display-title text-4xl sm:text-5xl">Your tracker</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {stats.watched} of {RELEASED.length} released Marvel titles completed.{" "}
            {isGuest
              ? "Progress is saved on this device only."
              : "Synced to your account across every device."}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {isGuest && (
              <Link
                to="/auth"
                className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                Sign in to sync
              </Link>
            )}
            <button
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm text-muted-foreground transition-colors hover:border-destructive hover:text-foreground"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </div>
      </div>

      <ActivePreparation />

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset your tracking?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove your watched statuses, favorites, ratings and episode progress
              {isGuest ? " saved on this device" : " from your account"}. This action cannot be
              undone. Your profile and settings are not affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                resetAll();
                setConfirmReset(false);
              }}
            >
              Reset tracking
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {loading ? (
        <p className="py-20 text-center text-sm text-muted-foreground">Loading your library…</p>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Completion" value={`${stats.pct}%`} sub={`${stats.watched}/${RELEASED.length} released`} />
            <Stat label="Hours watched" value={`${stats.hours}h`} sub="approximate" />
            <Stat label="Favorites" value={String(stats.favorites)} sub="hearted titles" />
            <Stat label="Tracked" value={String(stats.tracked)} sub="titles in your list" />
          </div>

          <section className="mt-10">
            <h2 className="display-title mb-4 text-2xl">Universe progress</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {stats.perUniverse.map((u) => (
                <div key={u.key} className="panel p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">{u.name}</span>
                    <span className="text-muted-foreground">
                      {u.done}/{u.total}
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-secondary">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${u.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {inProgress.length > 0 && (
            <section className="mt-10">
              <h2 className="display-title mb-4 text-2xl">Continue watching</h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {inProgress.map(({ entry, title }) => {
                  const t = title!;
                  const pct = isSeries(t)
                    ? Math.round((entry.watchedEpisodes.length / (t.episodes || 1)) * 100)
                    : 0;
                  return (
                    <Link
                      key={t.slug}
                      to="/title/$slug"
                      params={{ slug: t.slug }}
                      className="panel flex items-center gap-3 p-3 transition-colors hover:border-primary"
                    >
                      {t.poster && (
                        <img
                          src={t.poster}
                          alt=""
                          loading="lazy"
                          width={500}
                          height={750}
                          className="h-16 w-11 rounded border border-border object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{t.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {isSeries(t)
                            ? `${entry.watchedEpisodes.length}/${t.episodes} episodes`
                            : "In progress"}
                        </p>
                        {isSeries(t) && (
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                            <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                          </div>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          <section className="mt-10">
            <h2 className="display-title mb-4 text-2xl">Achievements</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {achievements.map((a) => (
                <div
                  key={a.label}
                  className={cn(
                    "panel p-4",
                    a.done ? "border-primary/70" : "opacity-60",
                  )}
                >
                  <p className="text-sm font-semibold">{a.label}</p>
                  <p className="text-xs text-muted-foreground">{a.hint}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-10">
            <h2 className="display-title mb-4 text-2xl">Your lists</h2>
            <div className="mb-5 flex flex-wrap gap-2">
              <button
                onClick={() => setFilter("favorites")}
                className={pill(filter === "favorites")}
              >
                Favorites
              </button>
              {STATUS_OPTIONS.map((o) => (
                <button key={o.key} onClick={() => setFilter(o.key)} className={pill(filter === o.key)}>
                  {o.label}
                </button>
              ))}
            </div>
            {filtered.length > 0 ? (
              <TitleGrid items={filtered} />
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">
                Nothing in{" "}
                {filter === "favorites" ? "favorites" : STATUS_LABEL[filter].toLowerCase()} yet.
              </p>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="panel p-5">
      <p className="text-xs uppercase tracking-wider text-gold">{label}</p>
      <p className="display-title mt-1 text-4xl">{value}</p>
      <p className="text-xs text-muted-foreground">{sub}</p>
    </div>
  );
}

function pill(active: boolean) {
  return cn(
    "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
    active
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border text-muted-foreground hover:border-primary hover:text-foreground",
  );
}

function ActivePreparation() {
  const { active } = useActivePreparation();
  const { entries } = useLibrary();
  const { graph } = usePrepareGraph(active ?? "");
  const target = active ? getTitle(active) : undefined;

  if (!active || !target || !graph) {
    return (
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-border p-4">
        <p className="text-sm text-muted-foreground">
          No active preparation. Pick an upcoming Marvel project and see exactly what to watch first.
        </p>
        <Link
          to="/prepare"
          className="rounded-full border border-primary px-4 py-1.5 text-sm font-semibold text-primary"
        >
          Start preparing
        </Link>
      </div>
    );
  }

  const isWatched = (slug: string) => WATCHED_STATES.includes(entries[slug]?.status ?? ("none" as WatchStatus));
  const stats = totals(
    graph.items.filter((i) => i.importance === "essential" || i.importance === "recommended"),
    isWatched,
  );

  return (
    <div className="mt-6 rounded-xl border border-border bg-surface p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">Active preparation</p>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="display-title text-xl">{target.title}</p>
          <p className="text-sm text-muted-foreground">
            {stats.watched}/{stats.total} watched · {formatRuntime(stats.remainingRuntime)} remaining
          </p>
        </div>
        <Link
          to="/prepare/$slug"
          params={{ slug: active }}
          className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground"
        >
          Continue preparation
        </Link>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
        <div className="h-full rounded-full bg-primary" style={{ width: `${stats.percent}%` }} />
      </div>
    </div>
  );
}
