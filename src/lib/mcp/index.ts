import { auth, defineMcp, type AnyToolDefinition } from "@lovable.dev/mcp-js";

import getTitleTool from "./tools/get-title";
import listLibraryTool from "./tools/list-library";
import searchTitlesTool from "./tools/search-titles";
import setWatchStatusTool from "./tools/set-watch-status";
import trackerStatsTool from "./tools/tracker-stats";

const projectRef = import.meta.env['VITE_SUPABASE_PROJECT_ID'] ?? "project-ref-unset";

export default defineMcp({
  name: "marvelverse-production-fortify",
  title: "MarvelVerse Production Fortify",
  version: "0.1.0",
  instructions:
    "Tools for MarvelVerse, a Marvel movie and series tracker. Use search_titles and get_title to explore the catalog of 166 Marvel titles across six universes, list_library and tracker_stats to read the signed-in user's watch progress, and set_watch_status to update their tracking.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [searchTitlesTool, getTitleTool, listLibraryTool, trackerStatsTool, setWatchStatusTool] as unknown as AnyToolDefinition[],
});
