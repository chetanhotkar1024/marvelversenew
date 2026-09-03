import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

import { metaLine, searchTitles, titles, universes } from "@/data/catalog";

export default defineTool({
  name: "search_titles",
  title: "Search Marvel titles",
  description:
    "Search the MarvelVerse catalog of Marvel movies and series by title, cast member or genre. Optionally filter by universe.",
  inputSchema: {
    query: z.string().trim().min(1).describe("Search text: a title, actor or genre."),
    universe: z
      .string()
      .optional()
      .describe(`Optional universe key filter: ${universes.map((u) => u.key).join(", ")}.`),
    limit: z.number().int().min(1).max(50).optional().describe("Max results (default 10)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ query, universe, limit }) => {
    let results = searchTitles(query, 50);
    if (universe) results = results.filter((t) => t.universeKey === universe);
    results = results.slice(0, limit ?? 10);

    const rows = results.map((t) => ({
      slug: t.slug,
      title: t.title,
      universe: t.universe,
      year: t.year ?? null,
      meta: metaLine(t),
    }));

    return {
      content: [
        {
          type: "text",
          text: rows.length
            ? rows.map((r) => `${r.title} (${r.year ?? "TBA"}) — ${r.universe} — slug: ${r.slug}`).join("\n")
            : `No matches for "${query}" among ${titles.length} titles.`,
        },
      ],
      structuredContent: { results: rows },
    };
  },
});
