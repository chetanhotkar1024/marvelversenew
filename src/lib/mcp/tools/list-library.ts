import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

import { getTitle } from "@/data/catalog";
import { supabaseForUser } from "../supabase";

const STATUSES = ["watching", "watched", "masterpiece", "dropped", "plan-to-watch", "rewatching"] as const;

export default defineTool({
  name: "list_library",
  title: "List my tracked titles",
  description:
    "List the signed-in user's tracked MarvelVerse titles with their watch status, favorite flag and rating.",
  inputSchema: {
    status: z.enum(STATUSES).optional().describe("Only return entries with this watch status."),
    favoritesOnly: z.boolean().optional().describe("Only return favorited titles."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ status, favoritesOnly }, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated." }], isError: true };

    const supabase = supabaseForUser(ctx);
    let query = supabase
      .from("library_entries")
      .select("slug, status, favorite, rating, watched_episodes, updated_at")
      .order("updated_at", { ascending: false });
    if (status) query = query.eq("status", status);
    if (favoritesOnly) query = query.eq("favorite", true);

    const { data, error } = await query;
    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    const rows = (data ?? []).map((e) => ({
      slug: e.slug,
      title: getTitle(e.slug)?.title ?? e.slug,
      status: e.status,
      favorite: e.favorite,
      rating: e.rating,
      watchedEpisodes: e.watched_episodes?.length ?? 0,
    }));

    return {
      content: [
        {
          type: "text",
          text: rows.length
            ? rows
                .map((r) => `${r.title} — ${r.status}${r.favorite ? " ★" : ""}${r.rating ? ` (${r.rating}/10)` : ""}`)
                .join("\n")
            : "No tracked titles yet.",
        },
      ],
      structuredContent: { entries: rows, count: rows.length },
    };
  },
});
