import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { timelineSorted, titles, universes, type Title } from "@/data/catalog";
import { useLibrary } from "@/lib/library";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/timeline")({
  head: () => ({
    meta: [
      { title: "Marvel Story Timeline — MarvelVerse" },
      {
        name: "description",
        content:
          "Watch the Marvel saga in chronological order — every movie and series arranged by when the story is set.",
      },
      { property: "og:title", content: "Marvel Story Timeline — MarvelVerse" },
      {
        property: "og:description",
        content: "Every Marvel movie and series arranged by when the story actually takes place.",
      },
    ],
  }),
  component: TimelinePage,
});

function TimelinePage() {
  const { get, setStatus } = useLibrary();
  const [universe, setUniverse] = useState("all");

  const ordered = useMemo(() => {
    const base = universe === "all" ? titles : titles.filter((t) => t.universeKey === universe);
    return timelineSorted(base);
  }, [universe]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="display-title text-4xl sm:text-5xl">Story timeline</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Ordered by when each story is set, not when it was released.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          onClick={() => setUniverse("all")}
          className={chip(universe === "all")}
        >
          All
        </button>
        {universes.map((u) => (
          <button key={u.key} onClick={() => setUniverse(u.key)} className={chip(universe === u.key)}>
            {u.name}
          </button>
        ))}
      </div>

      <ol className="relative mt-8 space-y-4 border-l border-border pl-6">
        {ordered.map((t: Title, i) => {
          const entry = get(t.slug);
          const done = entry.status === "watched" || entry.status === "masterpiece";
          return (
            <li key={t.slug} className="relative">
              <span
                className={cn(
                  "absolute -left-[31px] top-5 h-3 w-3 rounded-full border-2",
                  done ? "border-primary bg-primary" : "border-border bg-background",
                )}
              />
              <div className="panel flex items-center gap-4 p-3">
                <span className="w-8 shrink-0 text-center text-xs font-semibold text-muted-foreground">
                  {i + 1}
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
                  <p className="text-xs text-muted-foreground">
                    {t.setIn ? `Set in ${t.setIn}` : t.year ? `Released ${t.year}` : "TBA"} ·{" "}
                    {t.universe}
                  </p>
                </div>
                <button
                  onClick={() => setStatus(t.slug, "watched")}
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
        })}
      </ol>
    </div>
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
