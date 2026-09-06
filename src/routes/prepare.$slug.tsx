import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  BookmarkPlus,
  Check,
  ChevronDown,
  Clock,
  ListOrdered,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ConfidenceBadge, ImportanceBadge } from "@/components/prepare/badges";
import { getTitle, metaLine } from "@/data/catalog";
import { useLibrary } from "@/lib/library";
import {
  IMPORTANCES,
  IMPORTANCE_LABEL,
  MODES,
  MODE_LABEL,
  TYPE_LABEL,
  categoriesForMode,
  formatRuntime,
  nextRecommendation,
  shortestPath,
  totals,
  withinBudget,
  type Importance,
  type PlanItem,
  type PrepareMode,
} from "@/lib/prepare/engine";
import { useActivePreparation, usePrepareGraph, useSavedPlans } from "@/lib/prepare/use-prepare";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/prepare/$slug")({
  loader: ({ params }) => {
    if (!getTitle(params.slug)) throw notFound();
    return { slug: params.slug };
  },
  head: ({ loaderData }) => {
    const t = loaderData ? getTitle(loaderData.slug) : undefined;
    if (!t) {
      return { meta: [{ title: "Unavailable — MarvelVerse" }, { name: "robots", content: "noindex" }] };
    }
    const description = `Everything worth watching before ${t.title}: essential, recommended and optional titles with runtime totals.`;
    const meta = [
      { title: `Prepare for ${t.title} — MarvelVerse` },
      { name: "description", content: description.slice(0, 155) },
      { property: "og:title", content: `Prepare for ${t.title} — MarvelVerse` },
      { property: "og:description", content: description.slice(0, 155) },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ];
    if (t.backdrop) {
      meta.push(
        { property: "og:image", content: t.backdrop },
        { name: "twitter:image", content: t.backdrop },
      );
    }
    return { meta };
  },
  errorComponent: () => (
    <ErrorState message="We couldn't build this preparation plan just now." />
  ),
  notFoundComponent: () => <ErrorState message="That Marvel title isn't in MarvelVerse." />,
  component: PreparePage,
});

function ErrorState({ message }: { message: string }) {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="display-title text-2xl">{message}</h1>
      <Link
        to="/prepare"
        className="mt-6 inline-block rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
      >
        Back to Prepare
      </Link>
    </div>
  );
}

const WATCHED = ["watched", "masterpiece", "rewatching"];
const BUDGETS = [2, 5, 10, 20, 50];

function PreparePage() {
  const { slug } = Route.useLoaderData();
  const target = getTitle(slug)!;
  const { graph, loading, error } = usePrepareGraph(slug);
  const { entries, setStatus } = useLibrary();
  const { plans, savePlan } = useSavedPlans();
  const { active, setActive } = useActivePreparation();

  const saved = plans[slug];
  const [mode, setMode] = useState<PrepareMode>("recommended");
  const [custom, setCustom] = useState<Importance[]>(["essential", "recommended"]);
  const [budget, setBudget] = useState<number | null>(null);
  const [shortest, setShortest] = useState(false);
  const [openReasons, setOpenReasons] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!saved) return;
    setMode(saved.mode);
    if (saved.options.categories?.length) setCustom(saved.options.categories);
    if (saved.options.budget != null) setBudget(saved.options.budget);
  }, [saved]);

  const isWatched = useMemo(() => {
    return (s: string) => WATCHED.includes(entries[s]?.status ?? "none");
  }, [entries]);

  const all = graph?.items ?? [];
  const categories = categoriesForMode(mode, custom);
  const selected = useMemo(
    () => all.filter((i) => categories.includes(i.importance)),
    [all, categories],
  );
  const unconfirmedAside = useMemo(
    () => all.filter((i) => i.importance === "unconfirmed" && !categories.includes("unconfirmed")),
    [all, categories],
  );

  const short = useMemo(() => (graph ? shortestPath(graph) : null), [graph]);
  const budgeted = useMemo(
    () => (budget ? withinBudget(selected, budget * 60, isWatched) : null),
    [budget, selected, isWatched],
  );

  const displayed: PlanItem[] = shortest && short ? short.items : (budgeted?.items ?? selected);
  const stats = totals(displayed, isWatched);
  const allStats = totals(all, isWatched);
  const next = nextRecommendation(displayed, isWatched);

  const comparison = (["fastest", "recommended", "complete"] as const).map((m) => {
    const items = all.filter((i) => categoriesForMode(m, []).includes(i.importance));
    return { mode: m, count: items.length, minutes: items.reduce((s, i) => s + i.runtime, 0) };
  });

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-16" aria-busy>
        <div className="h-10 w-2/3 animate-pulse rounded bg-secondary" />
        <div className="h-32 animate-pulse rounded-xl bg-secondary" />
        <div className="h-64 animate-pulse rounded-xl bg-secondary" />
        <p className="text-sm text-muted-foreground">Calculating dependencies…</p>
      </div>
    );
  }

  if (error) return <ErrorState message="We couldn't load connection data. Please try again." />;

  return (
    <div>
      <div className="relative isolate">
        {target.backdrop && (
          <>
            <img
              src={target.backdrop}
              alt=""
              aria-hidden
              className="absolute inset-0 -z-10 h-full w-full object-cover object-top opacity-25"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/85 to-background/50" />
          </>
        )}
        <div className="mx-auto max-w-5xl px-4 pb-8 pt-8">
          <Link
            to="/prepare"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden /> Prepare
          </Link>

          <div className="mt-5 flex flex-col gap-5 sm:flex-row">
            {target.poster && (
              <img
                src={target.poster}
                alt={`${target.title} poster`}
                width={500}
                height={750}
                className="w-28 shrink-0 rounded-xl border border-border shadow-2xl sm:w-36"
              />
            )}
            <div className="min-w-0">
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Prepare for</p>
              <h1 className="display-title text-3xl sm:text-4xl">{target.title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{metaLine(target)}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {[target.universe, target.phase].filter(Boolean).join(" · ")}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to="/title/$slug"
                  params={{ slug: target.slug }}
                  className="rounded-full border border-border px-4 py-1.5 text-sm hover:border-primary"
                >
                  View details
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    savePlan({
                      targetSlug: slug,
                      name: `My ${target.title} Plan`,
                      mode,
                      options: { categories: custom, budget },
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground"
                >
                  <BookmarkPlus className="h-4 w-4" aria-hidden /> Save plan
                </button>
                <button
                  type="button"
                  onClick={() => setActive(active === slug ? null : slug)}
                  className="rounded-full border border-border px-4 py-1.5 text-sm hover:border-primary"
                >
                  {active === slug ? "Stop tracking this" : "Set as active preparation"}
                </button>
                <Link
                  to="/timeline"
                  search={{ prepare: slug }}
                  className="rounded-full border border-border px-4 py-1.5 text-sm hover:border-primary"
                >
                  View on Timeline
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl space-y-8 px-4 pb-16">
        {all.length === 0 ? (
          <section className="rounded-xl border border-border bg-surface p-8 text-center">
            <h2 className="display-title text-xl">Your Preparation</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {target.year == null || target.year > new Date().getFullYear()
                ? "Preparation information is evolving as more confirmed information becomes available."
                : "No prerequisite titles are currently recorded for this story."}
            </p>
          </section>
        ) : (
          <>
            {/* Summary */}
            <section aria-labelledby="summary-heading">
              <h2 id="summary-heading" className="display-title text-xl">
                Your Preparation
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {IMPORTANCES.map((imp) => (
                  <div key={imp} className="rounded-xl border border-border bg-surface p-3">
                    <ImportanceBadge importance={imp} />
                    <p className="display-title mt-2 text-2xl">{allStats.counts[imp]}</p>
                    <p className="text-xs text-muted-foreground">titles</p>
                  </div>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <Stat label="Watched" value={`${stats.watched} titles`} />
                <Stat label="Remaining" value={`${stats.remaining} titles`} />
                <Stat label="Total runtime" value={formatRuntime(stats.totalRuntime)} />
                <Stat label="Remaining runtime" value={formatRuntime(stats.remainingRuntime)} />
              </div>
            </section>

            {/* Progress */}
            <section className="rounded-xl border border-border bg-surface p-4">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="display-title text-lg">Your Progress</h2>
                <p className="text-sm text-muted-foreground">
                  {stats.watched} / {stats.total} completed
                </p>
              </div>
              <div
                className="mt-3 h-2 overflow-hidden rounded-full bg-secondary"
                role="progressbar"
                aria-valuenow={stats.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Preparation progress"
              >
                <div
                  className="h-full rounded-full bg-primary transition-all duration-500"
                  style={{ width: `${stats.percent}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-muted-foreground">
                {stats.remaining} titles remaining · {formatRuntime(stats.remainingRuntime)} remaining
              </p>

              {next && (
                <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background p-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      Next recommended
                    </p>
                    <p className="truncate font-semibold">{next.title.title}</p>
                    <p className="text-xs text-muted-foreground">
                      This is the highest-priority unwatched dependency in your current preparation path.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStatus(next.slug, "watched")}
                    className="rounded-full bg-primary px-4 py-1.5 text-sm font-semibold text-primary-foreground"
                  >
                    Mark watched
                  </button>
                  <Link
                    to="/title/$slug"
                    params={{ slug: next.slug }}
                    className="rounded-full border border-border px-4 py-1.5 text-sm"
                  >
                    View details
                  </Link>
                </div>
              )}
            </section>

            {/* Modes */}
            <section aria-labelledby="mode-heading">
              <h2 id="mode-heading" className="display-title text-lg">
                Preparation mode
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {MODES.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMode(m);
                      setShortest(false);
                    }}
                    aria-pressed={mode === m && !shortest}
                    className={cn(
                      "rounded-full border px-4 py-1.5 text-sm transition-colors",
                      mode === m && !shortest
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border hover:border-primary",
                    )}
                  >
                    {m === "fastest" && "⚡ "}
                    {m === "recommended" && "⭐ "}
                    {m === "complete" && "🏆 "}
                    {MODE_LABEL[m]}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShortest((v) => !v)}
                  aria-pressed={shortest}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm",
                    shortest
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:border-primary",
                  )}
                >
                  <Zap className="h-4 w-4" aria-hidden /> Shortest path
                </button>
              </div>

              {mode === "custom" && !shortest && (
                <fieldset className="mt-3 flex flex-wrap gap-3 rounded-xl border border-border bg-surface p-3">
                  <legend className="px-1 text-xs uppercase tracking-wide text-muted-foreground">
                    Include
                  </legend>
                  {IMPORTANCES.map((imp) => (
                    <label key={imp} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={custom.includes(imp)}
                        onChange={(e) =>
                          setCustom((prev) =>
                            e.target.checked ? [...prev, imp] : prev.filter((p) => p !== imp),
                          )
                        }
                        className="h-4 w-4 accent-[var(--primary)]"
                      />
                      {IMPORTANCE_LABEL[imp]}
                    </label>
                  ))}
                </fieldset>
              )}

              {shortest && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Watch the minimum content needed to understand this story.
                </p>
              )}

              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {comparison.map((c) => (
                  <button
                    key={c.mode}
                    type="button"
                    onClick={() => {
                      setMode(c.mode);
                      setShortest(false);
                    }}
                    className={cn(
                      "rounded-xl border p-3 text-left transition-colors",
                      mode === c.mode && !shortest ? "border-primary" : "border-border hover:border-primary",
                    )}
                  >
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">
                      {MODE_LABEL[c.mode]}
                    </p>
                    <p className="display-title text-lg">{c.count} titles</p>
                    <p className="text-xs text-muted-foreground">{formatRuntime(c.minutes)}</p>
                  </button>
                ))}
              </div>
            </section>

            {/* Time calculator */}
            <section className="rounded-xl border border-border bg-surface p-4">
              <h2 className="display-title flex items-center gap-2 text-lg">
                <Clock className="h-4 w-4 text-primary" aria-hidden /> How much do I need to watch?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Total {formatRuntime(stats.totalRuntime)} · watched {formatRuntime(stats.watchedRuntime)} ·
                remaining {formatRuntime(stats.remainingRuntime)}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted-foreground">I have</span>
                {BUDGETS.map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setBudget(budget === b ? null : b)}
                    aria-pressed={budget === b}
                    className={cn(
                      "rounded-full border px-3 py-1 text-sm",
                      budget === b ? "border-primary bg-primary text-primary-foreground" : "border-border",
                    )}
                  >
                    {b}h
                  </button>
                ))}
                <label className="flex items-center gap-2 text-sm">
                  <span className="sr-only">Custom hours</span>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    placeholder="Custom"
                    value={budget && !BUDGETS.includes(budget) ? budget : ""}
                    onChange={(e) => setBudget(e.target.value ? Number(e.target.value) : null)}
                    className="w-24 rounded-full border border-border bg-background px-3 py-1 text-sm"
                  />
                  <span className="text-muted-foreground">hours</span>
                </label>
              </div>
              {budgeted && budget && (
                <p className="mt-3 text-sm">
                  <strong>Your {budget}-hour preparation:</strong> {budgeted.items.length} titles,{" "}
                  {formatRuntime(budgeted.minutes)}
                  {budgeted.skipped.length > 0 && (
                    <span className="text-muted-foreground">
                      {" "}
                      — {budgeted.skipped.length} lower-priority titles left out to fit your time.
                    </span>
                  )}
                </p>
              )}
            </section>

            {/* Watch order */}
            <section aria-labelledby="order-heading">
              <h2 id="order-heading" className="display-title flex items-center gap-2 text-lg">
                <ListOrdered className="h-4 w-4 text-primary" aria-hidden /> Your watch order
              </h2>
              {displayed.length === 0 ? (
                <p className="mt-3 rounded-xl border border-border bg-surface p-6 text-sm text-muted-foreground">
                  Nothing matches these options yet — try Recommended or Complete.
                </p>
              ) : (
                <ol className="mt-3 space-y-2">
                  {displayed.map((item, i) => {
                    const watched = isWatched(item.slug);
                    const open = openReasons[item.slug];
                    return (
                      <li
                        key={item.slug}
                        className="rounded-xl border border-border bg-surface p-3 sm:p-4"
                      >
                        <div className="flex gap-3">
                          <span className="display-title w-7 shrink-0 text-lg text-muted-foreground">
                            {String(i + 1).padStart(2, "0")}
                          </span>
                          <Link to="/title/$slug" params={{ slug: item.slug }} className="shrink-0">
                            {item.title.poster ? (
                              <img
                                src={item.title.poster}
                                alt={`${item.title.title} poster`}
                                width={92}
                                height={138}
                                loading="lazy"
                                className="h-20 w-14 rounded-lg object-cover"
                              />
                            ) : (
                              <span className="block h-20 w-14 rounded-lg bg-secondary" />
                            )}
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link
                              to="/title/$slug"
                              params={{ slug: item.slug }}
                              className="block truncate font-semibold hover:text-primary"
                            >
                              {item.title.title}
                            </Link>
                            <p className="text-xs text-muted-foreground">
                              {item.title.year ?? "TBA"} · {formatRuntime(item.runtime)}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-1.5">
                              <ImportanceBadge importance={item.importance} />
                              <ConfidenceBadge confidence={item.confidence} />
                              {watched && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                                  <Check className="h-3 w-3" aria-hidden /> Watched
                                </span>
                              )}
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setOpenReasons((p) => ({ ...p, [item.slug]: !p[item.slug] }))
                              }
                              aria-expanded={Boolean(open)}
                              className="mt-2 inline-flex items-center gap-1 text-xs text-primary"
                            >
                              Why?{" "}
                              {item.connections.length > 1 && `(${item.connections.length} connections)`}
                              <ChevronDown
                                className={cn("h-3 w-3 transition-transform", open && "rotate-180")}
                                aria-hidden
                              />
                            </button>
                            {open && (
                              <ul className="mt-2 space-y-1.5 border-l border-border pl-3">
                                {item.connections.map((c, ci) => (
                                  <li key={ci} className="text-xs text-muted-foreground">
                                    <span className="font-semibold text-foreground">
                                      {TYPE_LABEL[c.relationshipType]}
                                    </span>
                                    {c.derived && " (derived from catalog data)"} — {c.reason}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setStatus(item.slug, "watched")}
                            className={cn(
                              "h-9 shrink-0 self-start rounded-full px-3 text-xs font-semibold",
                              watched
                                ? "border border-border text-muted-foreground"
                                : "bg-primary text-primary-foreground",
                            )}
                          >
                            {watched ? "Watched" : "Mark watched"}
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>

            {shortest && short && short.excluded.length > 0 && (
              <section>
                <h2 className="display-title text-lg">Excluded from Shortest Path</h2>
                <ul className="mt-3 space-y-2">
                  {short.excluded.slice(0, 12).map(({ item, reason }) => (
                    <li key={item.slug} className="rounded-lg border border-border bg-surface p-3 text-sm">
                      <span className="font-medium">{item.title.title}</span>
                      <p className="text-xs text-muted-foreground">{reason}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {unconfirmedAside.length > 0 && (
              <section>
                <h2 className="display-title text-lg">Possible connections</h2>
                <p className="text-sm text-muted-foreground">Currently unconfirmed.</p>
                <ul className="mt-3 space-y-2">
                  {unconfirmedAside.map((item) => (
                    <li key={item.slug} className="rounded-lg border border-dashed border-border p-3">
                      <Link
                        to="/title/$slug"
                        params={{ slug: item.slug }}
                        className="font-medium hover:text-primary"
                      >
                        {item.title.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">{item.connections[0]?.reason}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="display-title text-lg">{value}</p>
    </div>
  );
}
