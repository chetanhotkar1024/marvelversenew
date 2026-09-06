import { Link, createFileRoute } from "@tanstack/react-router";
import { Clock, Sparkles, Zap } from "lucide-react";
import { useMemo } from "react";

import { TargetSearch } from "@/components/prepare/target-search";
import { getTitle, metaLine, titles } from "@/data/catalog";
import { useConnections, useSavedPlans } from "@/lib/prepare/use-prepare";

export const Route = createFileRoute("/prepare/")({
  head: () => ({
    meta: [
      { title: "Prepare for What's Next — MarvelVerse" },
      {
        name: "description",
        content:
          "Find exactly what to watch before any Marvel movie or series, with essential, recommended and optional viewing plus runtime totals.",
      },
      { property: "og:title", content: "Prepare for What's Next — MarvelVerse" },
      {
        property: "og:description",
        content: "Discover exactly what you need to watch before any Marvel story.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrepareLanding,
});

/** Featured targets come from the catalog itself — nothing is invented here. */
function featuredTargets() {
  const now = new Date().getFullYear();
  return titles
    .filter((t) => t.year == null || t.year >= now)
    .sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999))
    .slice(0, 8);
}

function PrepareLanding() {
  const { data: connections, isLoading } = useConnections();
  const { plans } = useSavedPlans();
  const featured = useMemo(featuredTargets, []);

  const curatedTargets = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of connections ?? []) counts.set(c.targetSlug, (counts.get(c.targetSlug) ?? 0) + 1);
    return counts;
  }, [connections]);

  const saved = Object.values(plans).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <header className="text-center">
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs uppercase tracking-widest text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden /> Smart Prepare
        </p>
        <h1 className="display-title mt-4 text-4xl sm:text-5xl">Prepare for What's Next</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
          Discover exactly what you need to watch before any Marvel story.
        </p>
      </header>

      <div className="relative z-30 mx-auto mt-8 max-w-2xl">
        <TargetSearch />
      </div>

      <section className="mt-12">
        <h2 className="display-title text-xl">Popular preparation targets</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {featured.map((t) => {
            const curated = curatedTargets.get(t.slug) ?? 0;
            return (
              <Link
                key={t.slug}
                to="/prepare/$slug"
                params={{ slug: t.slug }}
                className="flex gap-3 rounded-xl border border-border bg-surface p-3 transition-colors hover:border-primary"
              >
                {t.poster ? (
                  <img
                    src={t.poster}
                    alt=""
                    aria-hidden
                    width={92}
                    height={138}
                    loading="lazy"
                    className="h-24 w-16 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <span className="h-24 w-16 shrink-0 rounded-lg bg-secondary" />
                )}
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{t.title}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                    {metaLine(t)}
                  </span>
                  <span className="mt-2 block text-xs text-muted-foreground">
                    {isLoading
                      ? "Loading connections…"
                      : curated > 0
                        ? `${curated} recorded connection${curated === 1 ? "" : "s"}`
                        : "Preparation information is still evolving."}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {saved.length > 0 && (
        <section className="mt-12">
          <h2 className="display-title text-xl">Your saved plans</h2>
          <ul className="mt-4 space-y-2">
            {saved.map((plan) => {
              const t = getTitle(plan.targetSlug);
              if (!t) return null;
              return (
                <li key={plan.targetSlug}>
                  <Link
                    to="/prepare/$slug"
                    params={{ slug: plan.targetSlug }}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3 transition-colors hover:border-primary"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{plan.name ?? t.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {t.title} · {plan.mode} mode
                      </span>
                    </span>
                    <Zap className="h-4 w-4 shrink-0 text-primary" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="mt-12 grid gap-3 sm:grid-cols-3">
        {[
          { icon: Zap, title: "Shortest path", body: "The minimum meaningful journey to understand a story." },
          { icon: Clock, title: "Time calculator", body: "Tell us how many hours you have and get a fitted plan." },
          { icon: Sparkles, title: "Tracker aware", body: "Anything you've already watched counts automatically." },
        ].map((f) => (
          <div key={f.title} className="rounded-xl border border-border bg-surface p-4">
            <f.icon className="h-5 w-5 text-primary" aria-hidden />
            <h3 className="mt-2 font-semibold">{f.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{f.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
