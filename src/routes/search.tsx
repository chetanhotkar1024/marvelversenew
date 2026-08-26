import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search as SearchIcon, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { TitleGrid } from "@/components/title-card";
import { searchTitles } from "@/data/catalog";

export const Route = createFileRoute("/search")({
  validateSearch: (search: Record<string, unknown>) => ({
    q: typeof search['q'] === "string" ? (search['q'] as string) : "",
  }),
  head: () => ({
    meta: [
      { title: "Search the Marvel Catalogue — MarvelVerse" },
      {
        name: "description",
        content: "Search 166 Marvel movies and series by title, character, cast or universe.",
      },
      { property: "og:title", content: "Search the Marvel Catalogue — MarvelVerse" },
      {
        property: "og:description",
        content: "Find any Marvel movie or series across every universe in seconds.",
      },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q } = Route.useSearch();
  const navigate = useNavigate();
  const [value, setValue] = useState(q);

  // Results update on every keystroke; the URL follows behind (debounced) so
  // the page stays shareable without spamming history entries.
  const results = useMemo(() => searchTitles(value, 200), [value]);

  useEffect(() => {
    if (value === q) return;
    const id = window.setTimeout(() => {
      void navigate({ to: "/search", search: { q: value.trim() }, replace: true });
    }, 250);
    return () => window.clearTimeout(id);
  }, [value, q, navigate]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="display-title text-4xl sm:text-5xl">Search</h1>

      <form onSubmit={(e) => e.preventDefault()} className="relative mt-6">
        <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={value}
          autoFocus
          onChange={(e) => setValue(e.target.value)}
          placeholder="Titles, characters, cast…"
          aria-label="Search the catalogue"
          className="w-full rounded-full border border-border bg-secondary py-3 pl-11 pr-11 text-sm outline-none focus:border-primary"
        />
        {value && (
          <button
            type="button"
            onClick={() => setValue("")}
            aria-label="Clear search"
            className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </form>

      {value.trim() ? (
        <>
          <p className="mt-6 text-sm text-muted-foreground">
            {results.length} result{results.length === 1 ? "" : "s"} for “{value.trim()}”
          </p>
          <div className="mt-6">
            {results.length > 0 ? (
              <TitleGrid items={results} />
            ) : (
              <p className="py-16 text-center text-sm text-muted-foreground">
                No matches. Try a character name or a different spelling.
              </p>
            )}
          </div>
        </>
      ) : (
        <p className="mt-10 text-sm text-muted-foreground">
          Start typing to search across every universe.
        </p>
      )}
    </div>
  );
}
