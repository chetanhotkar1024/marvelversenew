import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { TitleGrid } from "@/components/title-card";
import {
  formats,
  phases,
  releaseSorted,
  timelineSorted,
  titles,
  titlesInUniverse,
  universeByKey,
  universes,
} from "@/data/catalog";
import { STATUS_LABEL, useLibrary, type WatchStatus } from "@/lib/library";
import { cn } from "@/lib/utils";

type SortKey = "release" | "newest" | "rating" | "title-az" | "title-za" | "timeline";
type ProgressFilter = "all" | "watched" | "unwatched" | "in-progress";
type TrackFilter = "all" | "tracked" | "untracked" | "favorites";

const WATCHED_STATES: WatchStatus[] = ["watched", "masterpiece", "rewatching"];


export const Route = createFileRoute("/browse/$universe")({
  loader: ({ params }) => {
    if (params.universe !== "all" && !universeByKey(params.universe)) throw notFound();
    return { universe: params.universe };
  },
  head: ({ params }) => {
    const u = universeByKey(params.universe);
    const name = u ? `${u.name} universe` : "All Marvel titles";
    const description = u
      ? `${u.blurb} Browse every ${u.name} title and track what you've watched.`
      : "Browse all 166 Marvel movies and series across six universes in one catalogue.";
    return {
      meta: [
        { title: `${name} — MarvelVerse` },
        { name: "description", content: description },
        { property: "og:title", content: `${name} — MarvelVerse` },
        { property: "og:description", content: description },
      ],
    };
  },
  component: Browse,
});

function Browse() {
  const { universe } = Route.useLoaderData();
  const { entries } = useLibrary();
  const [sort, setSort] = useState<SortKey>("release");
  const [format, setFormat] = useState<FormatFilter>("all");
  const [track, setTrack] = useState<TrackFilter>("all");

  const meta = universeByKey(universe);
  const base = universe === "all" ? titles : titlesInUniverse(universe);

  const list = useMemo(() => {
    let out = base;
    if (format === "movies") out = out.filter((t) => !isSeries(t));
    if (format === "series") out = out.filter((t) => isSeries(t));
    if (track === "tracked") out = out.filter((t) => entries[t.slug]);
    if (track === "untracked") out = out.filter((t) => !entries[t.slug]);
    if (track === "favorites") out = out.filter((t) => entries[t.slug]?.favorite);

    if (sort === "release") return releaseSorted(out);
    if (sort === "rating") return [...out].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
    return [...out].sort((a, b) => a.title.localeCompare(b.title));
  }, [base, format, track, sort, entries]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="display-title text-4xl sm:text-5xl">
        {meta ? meta.name : "All titles"}
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
        {meta ? meta.blurb : "Every Marvel movie and series tracked by MarvelVerse."}
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <Chip to="all" active={universe === "all"} label={`All (${titles.length})`} />
        {universes.map((u) => (
          <Chip
            key={u.key}
            to={u.key}
            active={universe === u.key}
            label={`${u.name} (${titlesInUniverse(u.key).length})`}
          />
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-4 border-y border-border py-3">
        <Select
          label="Format"
          value={format}
          onChange={(v) => setFormat(v as FormatFilter)}
          options={[
            ["all", "All"],
            ["movies", "Movies"],
            ["series", "Series"],
          ]}
        />
        <Select
          label="Sort"
          value={sort}
          onChange={(v) => setSort(v as SortKey)}
          options={[
            ["release", "Release order"],
            ["rating", "Rating"],
            ["title", "A–Z"],
          ]}
        />
        <Select
          label="My list"
          value={track}
          onChange={(v) => setTrack(v as TrackFilter)}
          options={[
            ["all", "Everything"],
            ["tracked", "Tracked"],
            ["untracked", "Not tracked"],
            ["favorites", "Favorites"],
          ]}
        />
        <span className="ml-auto text-xs text-muted-foreground">{list.length} titles</span>
      </div>

      <div className="mt-6">
        {list.length > 0 ? (
          <TitleGrid items={list} />
        ) : (
          <p className="py-16 text-center text-sm text-muted-foreground">
            Nothing matches those filters yet.
          </p>
        )}
      </div>
    </div>
  );
}

function Chip({ to, active, label }: { to: string; active: boolean; label: string }) {
  return (
    <Link
      to="/browse/$universe"
      params={{ universe: to }}
      className={cn(
        "rounded-full border px-3.5 py-1.5 text-sm transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border text-muted-foreground hover:border-primary hover:text-foreground",
      )}
    >
      {label}
    </Link>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: [string, string][];
}) {
  return (
    <label className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-input bg-surface px-2 py-1.5 text-sm normal-case tracking-normal text-foreground outline-none focus:border-primary"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
    </label>
  );
}

export const STATUS_KEYS = Object.keys(STATUS_LABEL) as WatchStatus[];
