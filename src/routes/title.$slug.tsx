import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Heart, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { TitleCard } from "@/components/title-card";
import { getTitle, isSeries, metaLine, titlesInUniverse, type Title } from "@/data/catalog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { STATUS_OPTIONS, useLibrary } from "@/lib/library";
import { usePrepareRelevance } from "@/lib/prepare/use-prepare";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/title/$slug")({
  loader: ({ params }) => {
    if (!getTitle(params.slug)) throw notFound();
    return { slug: params.slug };
  },
  head: ({ loaderData }) => {
    const t = loaderData ? getTitle(loaderData.slug) : undefined;
    if (!t) {
      return {
        meta: [{ title: "Unavailable — MarvelVerse" }, { name: "robots", content: "noindex" }],
      };
    }
    const description = (t.overview ?? `${t.title} on MarvelVerse.`).slice(0, 155);
    const meta = [
      { title: `${t.title} (${t.year ?? "TBA"}) — MarvelVerse` },
      { name: "description", content: description },
      { property: "og:title", content: `${t.title} — MarvelVerse` },
      { property: "og:description", content: description },
      { property: "og:type", content: "video.movie" },
    ];
    if (t.backdrop) {
      meta.push(
        { property: "og:image", content: t.backdrop },
        { name: "twitter:image", content: t.backdrop },
      );
    }
    return { meta };
  },
  component: TitlePage,
});

function TitlePage() {
  const { slug } = Route.useLoaderData();
  const title = getTitle(slug)!;
  const { get, setStatus, toggleFavorite, setRating, toggleEpisode, isGuest } = useLibrary();
  const entry = get(slug);

  const related = titlesInUniverse(title.universeKey)
    .filter((t) => t.slug !== slug)
    .slice(0, 6);

  return (
    <div>
      <div className="relative isolate">
        {title.backdrop && (
          <>
            <img
              src={title.backdrop}
              alt=""
              aria-hidden
              width={1280}
              height={720}
              className="absolute inset-0 -z-10 h-full w-full object-cover object-top opacity-30"
            />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/85 to-background/50" />
          </>
        )}

        <div className="mx-auto max-w-7xl px-4 pb-10 pt-8">
          <Link
            to="/browse/$universe"
            params={{ universe: title.universeKey }}
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> {title.universe}
          </Link>

          <div className="mt-6 grid gap-8 md:grid-cols-[220px_1fr]">
            <div className="mx-auto w-40 md:mx-0 md:w-full">
              {title.poster && (
                <img
                  src={title.poster}
                  alt={`${title.title} poster`}
                  width={500}
                  height={750}
                  className="w-full rounded-xl border border-border shadow-2xl"
                />
              )}
            </div>

            <div>
              <h1 className="display-title text-4xl sm:text-5xl">{title.title}</h1>
              {title.tagline && (
                <p className="mt-2 text-sm italic text-gold">“{title.tagline}”</p>
              )}
              <p className="mt-3 text-sm text-muted-foreground">{metaLine(title)}</p>

              {title.genres && title.genres.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {title.genres.map((g) => (
                    <span
                      key={g}
                      className="rounded-full border border-border px-2.5 py-0.5 text-xs text-muted-foreground"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}

              {title.overview && (
                <p className="mt-5 max-w-2xl text-sm leading-relaxed text-foreground/90">
                  {title.overview}
                </p>
              )}

              {title.directors && title.directors.length > 0 && (
                <p className="mt-3 text-sm text-muted-foreground">
                  <span className="text-foreground">Directed by</span> {title.directors.join(", ")}
                </p>
              )}

              <div className="mt-7">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gold">
                  Your status
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => toggleFavorite(slug)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm transition-colors",
                      entry.favorite
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:border-primary hover:text-foreground",
                    )}
                  >
                    <Heart className={cn("h-3.5 w-3.5", entry.favorite && "fill-current")} />
                    Favorite
                  </button>
                  {STATUS_OPTIONS.map((o) => (
                    <button
                      key={o.key}
                      onClick={() => setStatus(slug, o.key)}
                      className={cn(
                        "rounded-full border px-3.5 py-2 text-sm transition-colors",
                        entry.status === o.key
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border text-muted-foreground hover:border-primary hover:text-foreground",
                      )}
                    >
                      <span className="mr-1.5">{o.icon}</span>
                      {o.label}
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <span className="text-xs uppercase tracking-wider text-muted-foreground">
                    Your rating
                  </span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      aria-label={`Rate ${n} out of 5`}
                      onClick={() => setRating(slug, entry.rating === n ? null : n)}
                    >
                      <Star
                        className={cn(
                          "h-5 w-5 transition-colors",
                          (entry.rating ?? 0) >= n
                            ? "fill-current text-gold"
                            : "text-muted-foreground",
                        )}
                      />
                    </button>
                  ))}
                </div>

                <PrepareLinks slug={slug} titleName={title.title} />



                {isGuest && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Saved on this device.{" "}
                    <Link to="/auth" className="font-semibold text-primary hover:underline">
                      Sign in
                    </Link>{" "}
                    to sync it everywhere.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {isSeries(title) && (
        <section className="mx-auto max-w-7xl px-4 py-8">
          <h2 className="display-title text-2xl">Episode progress</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            {entry.watchedEpisodes.length} of {title.episodes} episodes watched
            {title.seasons ? ` · seasons ${title.seasons}` : ""}
          </p>
          <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{
                width: `${Math.round((entry.watchedEpisodes.length / (title.episodes || 1)) * 100)}%`,
              }}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: title.episodes ?? 0 }, (_, i) => i + 1).map((ep) => {
              const done = entry.watchedEpisodes.includes(ep);
              return (
                <button
                  key={ep}
                  onClick={() => toggleEpisode(slug, ep)}
                  className={cn(
                    "h-9 w-9 rounded-md border text-xs font-semibold transition-colors",
                    done
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:border-primary",
                  )}
                >
                  {ep}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {title.cast && title.cast.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-8">
          <h2 className="display-title mb-4 text-2xl">Cast</h2>
          <div className="flex gap-4 overflow-x-auto pb-2 hide-scrollbar">
            {title.cast.map((c) => (
              <div key={c.name} className="w-28 shrink-0 text-center">
                {c.profile ? (
                  <img
                    src={c.profile}
                    alt={c.name}
                    loading="lazy"
                    width={185}
                    height={278}
                    className="h-36 w-28 rounded-lg border border-border object-cover"
                  />
                ) : (
                  <div className="grid h-36 w-28 place-items-center rounded-lg border border-border bg-surface text-xs text-muted-foreground">
                    No photo
                  </div>
                )}
                <p className="mt-2 text-xs font-semibold">{c.name}</p>
                {c.character && (
                  <p className="text-[11px] text-muted-foreground">{c.character}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      <Reviews slug={slug} />

      {related.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-8">
          <h2 className="display-title mb-4 text-2xl">More from {title.universe}</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {related.map((t: Title) => (
              <TitleCard key={t.slug} title={t} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Reviews({ slug }: { slug: string }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  const [saving, setSaving] = useState(false);

  const { data: reviews } = useQuery({
    queryKey: ["reviews", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("id, body, rating, created_at, user_id")
        .eq("slug", slug)
        .order("created_at", { ascending: false })
        .limit(25);
      if (error) throw error;
      return data;
    },
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    const { error } = await supabase
      .from("reviews")
      .upsert(
        { user_id: user.id, slug, rating, body: body.trim() || null, updated_at: new Date().toISOString() },
        { onConflict: "user_id,slug" },
      );
    setSaving(false);
    if (error) {
      toast.error("Couldn't post your review");
      return;
    }
    setBody("");
    toast.success("Review posted");
    void queryClient.invalidateQueries({ queryKey: ["reviews", slug] });
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8">
      <h2 className="display-title mb-4 text-2xl">Fan reviews</h2>

      {user ? (
        <form onSubmit={submit} className="panel mb-6 space-y-3 p-4">
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-muted-foreground">Rating</span>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} stars`}>
                <Star
                  className={cn(
                    "h-5 w-5",
                    rating >= n ? "fill-current text-gold" : "text-muted-foreground",
                  )}
                />
              </button>
            ))}
          </div>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={1200}
            rows={3}
            placeholder="No spoilers in the first line, please…"
            className="w-full rounded-md border border-input bg-surface p-3 text-sm outline-none focus:border-primary"
          />
          <button
            disabled={saving}
            className="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
          >
            {saving ? "Posting…" : "Post review"}
          </button>
        </form>
      ) : (
        <p className="panel mb-6 p-4 text-sm text-muted-foreground">
          <Link to="/auth" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>{" "}
          to leave a review.
        </p>
      )}

      {reviews && reviews.length > 0 ? (
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id} className="panel p-4">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="text-gold">{"★".repeat(r.rating)}</span>
                <span>{new Date(r.created_at).toLocaleDateString()}</span>
              </div>
              {r.body && <p className="mt-2 text-sm">{r.body}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No reviews yet — be the first.</p>
      )}
    </section>
  );
}

function PrepareLinks({ slug, titleName }: { slug: string; titleName: string }) {
  const { targets } = usePrepareRelevance(slug);
  return (
    <div className="mt-4 space-y-2">
      <Link
        to="/prepare/$slug"
        params={{ slug }}
        className="inline-flex items-center gap-2 rounded-full border border-primary px-4 py-1.5 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground"
      >
        Prepare for {titleName}
      </Link>
      {targets.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Needed for{" "}
          {targets.slice(0, 3).map((t, i) => (
            <span key={t!.slug}>
              {i > 0 && ", "}
              <Link to="/prepare/$slug" params={{ slug: t!.slug }} className="text-primary hover:underline">
                {t!.title}
              </Link>
            </span>
          ))}
          {targets.length > 3 && ` +${targets.length - 3} more`}
        </p>
      )}
    </div>
  );
}
