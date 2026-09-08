import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { getTitle, isSeries, timelineYear, titles, universes, type Title } from "@/data/catalog";
import { useLibrary } from "@/lib/library";
import { usePrepareGraph } from "@/lib/prepare/use-prepare";
import { cn } from "@/lib/utils";

type Mode = "release" | "chronological" | "timeline";
type SortDir = "asc" | "desc";

export const Route = createFileRoute("/timeline")({
  validateSearch: (search: Record<string, unknown>) => ({
    prepare: typeof search['prepare'] === "string" ? (search['prepare'] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Marvel Story Timeline — MarvelVerse" },
      {
        name: "description",
        content:
          "Watch the Marvel saga in release order, chronological order or grouped story eras — every movie and series in one timeline.",
      },
      { property: "og:title", content: "Marvel Story Timeline — MarvelVerse" },
      {
        property: "og:description",
        content: "Every Marvel movie and series arranged by release, chronology or story era.",
      },
    ],
  }),
  component: TimelinePage,
});

const MODES: { key: Mode; label: string; hint: string }[] = [
  { key: "release", label: "Release Order", hint: "Ordered by the date each title was released." },
  {
    key: "chronological",
    label: "Chronological Order",
    hint: "Ordered by when each story is set, falling back to release year when unknown.",
  },
  {
    key: "timeline",
    label: "Timeline Order",
    hint: "Chronological order, grouped into story eras by decade.",
  },
];

/** Sort key for the chosen mode. Chronological/timeline prefer the in-universe
 *  year and fall back to the release year so nothing is dropped. */
function orderKey(t: Title, mode: Mode): number {
  if (mode === "release") return t.year ?? 9999;
  return timelineYear(t) ?? t.year ?? 9999;
}

function eraLabel(year: number): string {
  if (year >= 9999) return "Undated";
  const decade = Math.floor(year / 10) * 10;
  return `${decade}s`;
}

function TimelinePage() {
  const { get, setStatus } = useLibrary();
  const { prepare } = Route.useSearch();
  const { graph } = usePrepareGraph(prepare ?? "");
  const prepareTarget = prepare ? getTitle(prepare) : undefined;
  const planSlugs = useMemo(
    () => new Set((prepare && graph ? graph.items : []).map((i) => i.slug)),
    [prepare, graph],
  );
  const [mode, setMode] = useState<Mode>("release");
  const [universe, setUniverse] = useState("all");
  const [dir, setDir] = useState<SortDir>("asc");

  const ordered = useMemo(() => {
    const base = universe === "all" ? titles : titles.filter((t) => t.universeKey === universe);
    return [...base].sort((a, b) => {
      const diff = orderKey(a, mode) - orderKey(b, mode);
      const tie = (a.year ?? 9999) - (b.year ?? 9999) || a.title.localeCompare(b.title);
      return dir === "asc" ? diff || tie : -diff || tie;
    });
  }, [universe, mode, dir]);

  const groups = useMemo(() => {
    if (mode !== "timeline") return null;
    const out: { label: string; range: string; items: Title[] }[] = [];
    for (const t of ordered) {
      const y = orderKey(t, mode);
      const label = eraLabel(y);
      const last = out[out.length - 1];
      if (last && last.label === label) last.items.push(t);
      else {
        const decade = Math.floor(y / 10) * 10;
        out.push({
          label,
          range: y >= 9999 ? "no dated placement" : `${decade} – ${decade + 9}`,
          items: [t],
        });
      }
    }
    return out;
  }, [ordered, mode]);

  const activeMode = MODES.find((m) => m.key === mode)!;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="display-title text-4xl sm:text-5xl">The Marvel timeline</h1>
      {prepareTarget && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/60 bg-surface p-3">
          <p className="text-sm">
            Highlighting the {planSlugs.size} titles in your preparation for{" "}
            <span className="font-semibold">{prepareTarget.title}</span>.
          </p>
          <Link
            to="/prepare/$slug"
            params={{ slug: prepareTarget.slug }}
            className="rounded-full border border-border px-3 py-1 text-xs"
          >
            Back to plan
          </Link>
        </div>
      )}
      <p className="mt-2 text-sm text-muted-foreground">{activeMode.hint}</p>

      <div className="mt-6 flex flex-wrap gap-2">
        {MODES.map((m) => (
          <button key={m.key} onClick={() => setMode(m.key)} className={chip(mode === m.key)}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="panel mt-4 grid gap-3 p-4 sm:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-1 text-xs uppercase tracking-wider text-muted-foreground">
          Universe
          <select
            value={universe}
            onChange={(e) => setUniverse(e.target.value)}
            className="w-full rounded-md border border-input bg-surface px-2 py-2 text-sm normal-case tracking-normal text-foreground outline-none focus:border-primary"
          >
            <option value="all">All Marvel</option>
            {universes.map((u) => (
              <option key={u.key} value={u.key}>
                {u.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs uppercase tracking-wider text-muted-foreground">
          Sort by
          <select
            value={dir}
            onChange={(e) => setDir(e.target.value as SortDir)}
            className="w-full rounded-md border border-input bg-surface px-2 py-2 text-sm normal-case tracking-normal text-foreground outline-none focus:border-primary"
          >
            <option value="asc">
              {mode === "release" ? "Oldest release first" : "Earliest story first"}
            </option>
            <option value="desc">
              {mode === "release" ? "Newest release first" : "Latest story first"}
            </option>
          </select>
        </label>
        <p className="text-xs text-muted-foreground sm:col-span-2 sm:text-right">
          {ordered.length} titles
        </p>
      </div>

      {groups ? (
        <div className="mt-8 space-y-10">
          {groups.map((g) => (
            <section key={`${g.label}-${g.range}`}>
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="display-title text-3xl">{g.label}</h2>
                <span className="rounded-full border border-border px-3 py-1 text-[11px] uppercase tracking-wide text-muted-foreground">
                  {g.range} · {g.items.length} title{g.items.length === 1 ? "" : "s"}
                </span>
              </div>
              <ol className="relative mt-4 space-y-4 border-l border-border pl-6">
                {g.items.map((t, i) => (
                  <TimelineRow
                    key={t.slug}
                    t={t}
                    index={i + 1}
                    mode={mode}
                    entryStatus={get(t.slug).status}
              highlight={planSlugs.has(t.slug)}
                    highlight={planSlugs.has(t.slug)}
                    onWatched={() => setStatus(t.slug, "watched")}
                  />
                ))}
              </ol>
            </section>
          ))}
        </div>
      ) : (
        <ol className="relative mt-8 space-y-4 border-l border-border pl-6">
          {ordered.map((t, i) => (
            <TimelineRow
              key={t.slug}
              t={t}
              index={i + 1}
              mode={mode}
              entryStatus={get(t.slug).status}
              highlight={planSlugs.has(t.slug)}
              onWatched={() => setStatus(t.slug, "watched")}
            />
          ))}
        </ol>
      )}
    </div>
  );
}

function TimelineRow({
  t,
  index,
  mode,
  entryStatus,
  onWatched,
  highlight = false,
}: {
  t: Title;
  index: number;
  mode: Mode;
  entryStatus: string;
  onWatched: () => void;
  highlight?: boolean;
}) {
  const done = entryStatus === "watched" || entryStatus === "masterpiece";
  const setYear = timelineYear(t);
  const meta = [
    t.year ? `${t.year}` : "TBA",
    t.universe,
    isSeries(t) ? `${t.episodes} eps` : t.runtime ? `${t.runtime}m` : null,
    t.phase,
    mode !== "release" && setYear ? `set ${setYear}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <li className="relative">
      <span
        className={cn(
          "absolute -left-[31px] top-5 h-3 w-3 rounded-full border-2",
          done ? "border-primary bg-primary" : "border-border bg-background",
        )}
      />
      <div
        className={cn(
          "panel flex items-center gap-3 p-3 sm:gap-4",
          highlight && "border-primary ring-1 ring-primary/40",
        )}
      >
        <span className="hidden w-8 shrink-0 text-center text-xs font-semibold text-muted-foreground sm:block">
          {index}
        </span>
        <Link to="/title/$slug" params={{ slug: t.slug }} className="shrink-0">
          {t.poster && (
            <img
              src={t.poster}
              alt={`${t.title} poster`}
              loading="lazy"
              width={500}
              height={750}
              className="h-20 w-14 rounded-md border border-border object-cover"
            />
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            to="/title/$slug"
            params={{ slug: t.slug }}
            className="display-title block truncate text-lg hover:text-primary"
          >
            {t.title}
          </Link>
          <p className="text-xs text-muted-foreground">{meta}</p>
        </div>
        <button
          onClick={onWatched}
          className={cn(
            "shrink-0 rounded-full border px-3 py-1.5 text-xs transition-colors",
            done
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border text-muted-foreground hover:border-primary",
          )}
        >
          {done ? "Watched" : "Mark watched"}
        </button>
      </div>
    </li>
  );
}

function chip(active: boolean) {
  return cn(
    "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
    active
      ? "border-primary bg-primary text-primary-foreground"
      : "border-border text-muted-foreground hover:border-primary hover:text-foreground",
  );
}
