import { Link } from "@tanstack/react-router";
import { Check, Heart } from "lucide-react";

import { metaLine, type Title } from "@/data/catalog";
import { STATUS_LABEL, useLibrary } from "@/lib/library";
import { cn } from "@/lib/utils";

export function TitleCard({ title, index = 0 }: { title: Title; index?: number }) {
  const { get, setStatus } = useLibrary();
  const entry = get(title.slug);
  const watched = entry.status === "watched";

  return (
    <div className="group relative overflow-hidden rounded-xl border border-border bg-surface transition-transform duration-300 hover:-translate-y-1 hover:border-primary/60">
      <Link to="/title/$slug" params={{ slug: title.slug }} className="block">
        <div className="relative aspect-[2/3] overflow-hidden bg-muted">
          {title.poster ? (
            <img
              src={title.poster}
              alt={`${title.title} poster`}
              loading={index < 6 ? "eager" : "lazy"}
              width={500}
              height={750}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center px-3 text-center text-xs text-muted-foreground">
              {title.title}
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-transparent opacity-90" />

          {entry.favorite && (
            <span className="absolute right-2 top-2 rounded-full bg-background/80 p-1.5 text-primary backdrop-blur">
              <Heart className="h-3.5 w-3.5 fill-current" />
            </span>
          )}
          {entry.status !== "none" && (
            <span className="absolute left-2 top-2 rounded-full bg-primary/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-foreground">
              {STATUS_LABEL[entry.status]}
            </span>
          )}
          {title.rating ? (
            <span className="absolute bottom-2 right-2 rounded-md bg-background/85 px-1.5 py-0.5 text-[11px] font-semibold text-gold backdrop-blur">
              ★ {title.rating.toFixed(1)}
            </span>
          ) : null}
        </div>

        <div className="space-y-1 p-3 pb-2">
          <h3 className={cn("display-title text-sm text-foreground transition-colors group-hover:text-primary")}>
            {title.title}
          </h3>
          <p className="line-clamp-1 text-[11px] text-muted-foreground">{metaLine(title)}</p>
        </div>
      </Link>

      <button
        type="button"
        onClick={() => setStatus(title.slug, watched ? "none" : "watched")}
        className={cn(
          "mx-3 mb-3 inline-flex w-[calc(100%-1.5rem)] items-center justify-center gap-1.5 rounded-md border px-2.5 py-2 text-xs font-semibold transition-colors",
          watched
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border text-muted-foreground hover:border-primary hover:text-foreground",
        )}
      >
        <Check className="h-3.5 w-3.5" />
        {watched ? "Watched" : "Mark as watched"}
      </button>
    </div>
  );
}

export function TitleGrid({ items }: { items: Title[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {items.map((t, i) => (
        <TitleCard key={t.slug} title={t} index={i} />
      ))}
    </div>
  );
}
