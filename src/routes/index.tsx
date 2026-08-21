import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Clapperboard, Compass, Sparkles } from "lucide-react";

import heroImage from "@/assets/hero-assemble.jpg";
import { TitleCard } from "@/components/title-card";
import { titles, titlesInUniverse, universes } from "@/data/catalog";
import { useLibrary } from "@/lib/library";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MarvelVerse — Every Marvel Movie & Series in One Place" },
      {
        name: "description",
        content:
          "Explore 166 Marvel titles across the MCU, Sony, Fox, Marvel TV, Animated and Legacy universes. Track what you've watched, on any device.",
      },
      { property: "og:title", content: "MarvelVerse — Every Marvel Movie & Series in One Place" },
      {
        property: "og:description",
        content:
          "Explore 166 Marvel titles across six universes, follow the in-story timeline, and track your watch progress.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const { entries } = useLibrary();
  const watched = Object.values(entries).filter(
    (e) => e.status === "watched" || e.status === "masterpiece" || e.status === "rewatching",
  ).length;

  const topRated = [...titles]
    .filter((t) => t.rating)
    .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
    .slice(0, 12);

  const upcoming = titles.filter((t) => !t.year).slice(0, 6);

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <img
          src={heroImage}
          alt="Silhouettes of Marvel heroes assembled beneath a burning sky"
          width={1920}
          height={1088}
          className="absolute inset-0 -z-10 h-full w-full object-cover object-center opacity-45"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/70 to-background/40" />

        <div className="mx-auto max-w-7xl px-4 pb-20 pt-24 sm:pt-32">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            {titles.length} titles · 6 universes
          </p>
          <h1 className="display-title max-w-3xl text-5xl sm:text-6xl lg:text-7xl">
            Every Marvel story,
            <br />
            <span className="ember-text">one universe</span> at a time.
          </h1>
          <p className="mt-5 max-w-xl text-base text-muted-foreground sm:text-lg">
            Browse the complete catalogue, follow the in-story chronology, and keep track of
            everything you've watched — on this device as a guest, or synced everywhere once you
            sign in.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/browse/$universe"
              params={{ universe: "all" }}
              className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
            >
              <Compass className="h-4 w-4" />
              Start exploring
            </Link>
            <Link
              to="/tracker"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-6 py-3 text-sm font-semibold backdrop-blur transition-colors hover:border-primary"
            >
              <Clapperboard className="h-4 w-4 text-primary" />
              {watched > 0 ? `${watched} watched · view tracker` : "Open your tracker"}
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <SectionHeading title="Choose your universe" subtitle="Six catalogues, one continuity" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {universes.map((u) => {
            const count = titlesInUniverse(u.key).length;
            return (
              <Link
                key={u.key}
                to="/browse/$universe"
                params={{ universe: u.key }}
                className="panel group relative overflow-hidden p-5 transition-colors hover:border-primary/70"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="display-title text-2xl">{u.name}</h3>
                    <p className="text-xs uppercase tracking-wider text-gold">{u.tagline}</p>
                  </div>
                  <span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">
                    {count}
                  </span>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">{u.blurb}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                  Browse <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10">
        <SectionHeading title="Top rated" subtitle="Highest scored across every universe" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {topRated.map((t, i) => (
            <TitleCard key={t.slug} title={t} index={i} />
          ))}
        </div>
      </section>

      {upcoming.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10">
          <SectionHeading title="On the horizon" subtitle="Announced and undated" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {upcoming.map((t) => (
              <TitleCard key={t.slug} title={t} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

function SectionHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-5">
      <h2 className="display-title text-3xl">{title}</h2>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </div>
  );
}
