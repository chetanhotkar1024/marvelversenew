import { useNavigate } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { isSeries, searchTitles, type Title } from "@/data/catalog";
import { cn } from "@/lib/utils";

export function resultMeta(t: Title): string {
  return [t.year ?? "TBA", t.universe, t.format ?? (isSeries(t) ? "TV Series" : "Movie")]
    .filter(Boolean)
    .join(" · ");
}

/**
 * Search field with instant, in-memory results rendered underneath the input.
 * The catalogue is bundled, so matching is synchronous — no network requests,
 * no debounce needed for correctness.
 */
export function LiveSearch({
  className,
  autoFocus,
  onNavigate,
}: {
  className?: string;
  autoFocus?: boolean;
  onNavigate?: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => searchTitles(query, 12), [query]);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  function go(slug: string) {
    setOpen(false);
    setQuery("");
    onNavigate?.();
    void navigate({ to: "/title/$slug", params: { slug } });
  }

  return (
    <div ref={boxRef} className={cn("relative", className)}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const q = query.trim();
          if (!q) return;
          setOpen(false);
          onNavigate?.();
          void navigate({ to: "/search", search: { q } });
        }}
      >
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search titles, cast…"
          aria-label="Search the catalogue"
          className="h-9 w-full rounded-full border border-input bg-surface pl-9 pr-8 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-primary"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setOpen(false);
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </form>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-11 z-50 max-h-[70vh] overflow-y-auto overscroll-contain rounded-xl border border-border bg-background/98 p-1.5 shadow-2xl backdrop-blur-xl">
          {results.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              No matches for “{query.trim()}”.
            </p>
          ) : (
            <>
              {results.map((t) => (
                <button
                  key={t.slug}
                  type="button"
                  onClick={() => go(t.slug)}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-secondary"
                >
                  {t.poster ? (
                    <img
                      src={t.poster}
                      alt=""
                      loading="lazy"
                      width={500}
                      height={750}
                      className="h-14 w-10 shrink-0 rounded border border-border object-cover"
                    />
                  ) : (
                    <span className="h-14 w-10 shrink-0 rounded border border-border bg-secondary" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{t.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {resultMeta(t)}
                    </span>
                  </span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onNavigate?.();
                  void navigate({ to: "/search", search: { q: query.trim() } });
                }}
                className="mt-1 w-full rounded-lg px-3 py-2 text-center text-xs font-semibold text-primary hover:bg-secondary"
              >
                See all results →
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
