import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";

import { searchTitles, type Title } from "@/data/catalog";
import { resultMeta } from "@/components/live-search";
import { cn } from "@/lib/utils";

/**
 * Target picker for Prepare. Uses the bundled MarvelVerse catalog — there is no
 * separate preparation title list.
 */
export function TargetSearch({ className }: { className?: string }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const results = useMemo(() => searchTitles(query, 8), [query]);

  function choose(t: Title) {
    void navigate({ to: "/prepare/$slug", params: { slug: t.slug } });
  }

  return (
    <div className={cn("relative", className)}>
      <label htmlFor="prepare-target" className="sr-only">
        What are you preparing for?
      </label>
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 focus-within:border-primary">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
        <input
          id="prepare-target"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="What are you preparing for?"
          autoComplete="off"
          className="w-full bg-transparent text-base outline-none placeholder:text-muted-foreground"
        />
      </div>

      {query.trim().length > 0 && (
        <ul
          className="absolute inset-x-0 top-full z-40 mt-2 max-h-96 overflow-y-auto rounded-xl border border-border bg-background p-1 shadow-2xl"
          role="listbox"
          aria-label="Preparation targets"
        >
          {results.length === 0 && (
            <li className="px-3 py-4 text-sm text-muted-foreground">No Marvel titles found.</li>
          )}
          {results.map((t) => (
            <li key={t.slug}>
              <button
                type="button"
                onClick={() => choose(t)}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
              >
                {t.poster ? (
                  <img
                    src={t.poster}
                    alt=""
                    aria-hidden
                    width={92}
                    height={138}
                    loading="lazy"
                    className="h-14 w-10 shrink-0 rounded object-cover"
                  />
                ) : (
                  <span className="h-14 w-10 shrink-0 rounded bg-secondary" />
                )}
                <span className="min-w-0">
                  <span className="block truncate text-sm font-medium">{t.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{resultMeta(t)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
