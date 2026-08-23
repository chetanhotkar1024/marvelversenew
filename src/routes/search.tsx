import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";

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

  const results = useMemo(() => searchTitles(q, 200), [q]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="display-title text-4xl sm:text-5xl">Search</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void navigate({ to: "/search", search: { q: value.trim() } });
        }}
        className="mt-6 flex gap-2"
      >
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Titles, characters, cast…"
          aria-label="Search the catalogue"
          className="flex-1 rounded-full border border-border bg-secondary px-5 py-3 text-sm outline-none focus:border-primary"
        />
        <button
          type="submit"
          className="rounded-full bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground"
        >
          Search
        </button>
      </form>

      {q ? (
        <>
          <p className="mt-6 text-sm text-muted-foreground">
            {results.length} result{results.length === 1 ? "" : "s"} for “{q}”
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
