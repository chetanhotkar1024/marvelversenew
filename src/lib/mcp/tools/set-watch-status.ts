import { defineTool, ToolError } from "@lovable.dev/mcp-js";
import { z } from "zod";

import { getTitle } from "@/data/catalog";
import { supabaseForUser } from "../supabase";

const STATUSES = ["watching", "watched", "masterpiece", "dropped", "plan-to-watch", "rewatching"] as const;

export default defineTool({
  name: "set_watch_status",
  title: "Update my tracking for a title",
  description:
    "Set the watch status, favorite flag or rating for one Marvel title in the signed-in user's library. Syncs to the app on every device.",
  inputSchema: {
    slug: z.string().trim().min(1).describe("Catalog slug, e.g. avengers-endgame."),
    status: z.enum(STATUSES).optional().describe("New watch status."),
    favorite: z.boolean().optional().describe("Mark or unmark as favorite."),
    rating: z.number().int().min(1).max(10).nullable().optional().describe("Personal rating 1-10, or null to clear."),
  },
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
  handler: async ({ slug, status, favorite, rating }, ctx) => {
    if (!ctx.isAuthenticated())
      return { content: [{ type: "text", text: "Not authenticated." }], isError: true };

    const title = getTitle(slug);
    if (!title) throw new ToolError(`No title with slug "${slug}". Use search_titles to find one.`);
    if (status === undefined && favorite === undefined && rating === undefined)
      throw new ToolError("Provide at least one of status, favorite or rating.");

    const supabase = supabaseForUser(ctx);
    const payload = {
      user_id: ctx.getUserId()!,
      slug,
      ...(status !== undefined ? { status } : {}),
      ...(favorite !== undefined ? { favorite } : {}),
      ...(rating !== undefined ? { rating } : {}),
      updated_at: new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from("library_entries")
      .upsert(payload, { onConflict: "user_id,slug" })
      .select("slug, status, favorite, rating")
      .maybeSingle();

    if (error) return { content: [{ type: "text", text: error.message }], isError: true };

    return {
      content: [
        {
          type: "text",
          text: `${title.title} updated — status: ${data?.status ?? "unchanged"}${data?.favorite ? ", favorite" : ""}${
            data?.rating ? `, rated ${data.rating}/10` : ""
          }.`,
        },
      ],
      structuredContent: { entry: data },
    };
  },
});
