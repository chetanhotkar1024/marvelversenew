import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

import { getTitle, isUpcoming, titles, universes } from "@/data/catalog";
import { supabaseForUser } from "../supabase";

const WATCHED = new Set(["watched", "masterpiece", "rewatching"]);

export default defineTool({
  name: "tracker_stats",
  title: "My tracker stats",
  description:
    "Summarize the signed-in user's MarvelVerse progress: titles completed, percent of the released catalog, approximate hours watched and per-universe breakdown.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async (_input: Record<string, never>, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated." }], isError: true };

    const supabase = supabaseForUser(ctx);
    const { data, error } = await supabase.from("library_entries").select("slug, status");
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    const watchedSlugs = (data ?? []).filter((e) => WATCHED.has(e.status)).map((e) => e.slug);
    const released = titles.filter((t) => !isUpcoming(t));
    const minutes = watchedSlugs.reduce((sum, slug) => {
      const t = getTitle(slug);
      return sum + (t ? (t.runtime ?? 0) + (t.episodes ?? 0) * 42 : 0);
    }, 0);

    const perUniverse = universes
      .filter((u) => u.key !== "all")
      .map((u) => {
        const all = released.filter((t) => t.universeKey === u.key);
        const done = all.filter((t) => watchedSlugs.includes(t.slug)).length;
        return { universe: u.name, watched: done, total: all.length };
      });

    const stats = {
      watched: watchedSlugs.length,
      releasedTotal: released.length,
      percent: released.length ? Math.round((watchedSlugs.length / released.length) * 100) : 0,
      hoursWatched: Math.round(minutes / 60),
      tracked: data?.length ?? 0,
      perUniverse,
    };

    return {
      content: [
        {
          type: "text",
          text: [
            `${stats.watched} of ${stats.releasedTotal} released Marvel titles completed (${stats.percent}%).`,
            `About ${stats.hoursWatched} hours watched across ${stats.tracked} tracked titles.`,
            ...perUniverse.map((u) => `${u.universe}: ${u.watched}/${u.total}`),
          ].join("\n"),
        },
      ],
      structuredContent: stats,
    };
  },
});
