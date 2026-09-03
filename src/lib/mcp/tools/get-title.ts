import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";

import { getTitle, isSeries, metaLine } from "@/data/catalog";

export default defineTool({
  name: "get_title",
  title: "Get title details",
  description:
    "Get full details for one Marvel title by its slug: overview, cast, director, runtime, phase and in-story year.",
  inputSchema: { slug: z.string().trim().min(1).describe("Catalog slug, e.g. avengers-endgame.") },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: ({ slug }) => {
    const t = getTitle(slug);
    if (!t) throw new ToolError(`No title with slug "${slug}". Use search_titles to find one.`);

    const detail = {
      slug: t.slug,
      title: t.title,
      universe: t.universe,
      universeKey: t.universeKey,
      year: t.year ?? null,
      rating: t.rating ?? null,
      runtime: t.runtime ?? null,
      episodes: t.episodes ?? null,
      phase: t.phase ?? null,
      format: t.format ?? null,
      studio: t.studio ?? null,
      setIn: t.setIn ?? null,
      tagline: t.tagline ?? null,
      overview: t.overview ?? null,
      genres: t.genres ?? [],
      directors: t.directors ?? [],
      cast: (t.cast ?? []).slice(0, 10).map((c) => ({ name: c.name, character: c.character ?? null })),
      isSeries: isSeries(t),
    };

    const text = [
      `${t.title} — ${metaLine(t)}`,
      t.tagline ? `"${t.tagline}"` : null,
      t.overview,
      detail.directors.length ? `Directed by ${detail.directors.join(", ")}` : null,
      detail.cast.length ? `Cast: ${detail.cast.map((c) => c.name).join(", ")}` : null,
    ]
      .filter(Boolean)
      .join("\n\n");

    return { content: [{ type: "text", text }], structuredContent: { title: detail } };
  },
});
