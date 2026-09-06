/**
 * MarvelVerse dependency / relationship engine.
 *
 * Target-independent: every calculation below works for ANY catalog slug.
 * Curated relationships live in the `title_connections` table; a deterministic
 * derived layer (franchise continuations, shared main characters, same
 * phase/universe) fills the gap for targets that have no curated data yet.
 *
 * Future MarvelVerse phases (connection graph, character journeys, multiverse
 * explorer, AI recommendations) can consume `Connection[]` and `buildGraph`
 * directly without any target-specific logic.
 */
import { getTitle, isSeries, titles, type Title } from "@/data/catalog";

export const IMPORTANCES = ["essential", "recommended", "optional", "unconfirmed"] as const;
export type Importance = (typeof IMPORTANCES)[number];

export type Confidence = "confirmed" | "unconfirmed";

export const RELATIONSHIP_TYPES = [
  "character",
  "story",
  "timeline",
  "universe",
  "multiverse",
  "event",
  "direct_sequel",
  "direct_prequel",
  "post_credit",
  "setup",
  "payoff",
] as const;
export type RelationshipType = (typeof RELATIONSHIP_TYPES)[number];

export interface Connection {
  id?: string;
  sourceSlug: string;
  targetSlug: string;
  relationshipType: RelationshipType;
  importance: Importance;
  confidence: Confidence;
  reason: string;
  /** true when produced by the catalog-derived layer rather than curated data */
  derived?: boolean;
}

export const IMPORTANCE_LABEL: Record<Importance, string> = {
  essential: "Essential",
  recommended: "Recommended",
  optional: "Optional",
  unconfirmed: "Unconfirmed",
};

export const IMPORTANCE_RANK: Record<Importance, number> = {
  essential: 0,
  recommended: 1,
  optional: 2,
  unconfirmed: 3,
};

export const TYPE_LABEL: Record<RelationshipType, string> = {
  character: "Character",
  story: "Story",
  timeline: "Timeline",
  universe: "Universe",
  multiverse: "Multiverse",
  event: "Event",
  direct_sequel: "Direct sequel",
  direct_prequel: "Direct prequel",
  post_credit: "Post-credits",
  setup: "Setup",
  payoff: "Payoff",
};

/** Runtime in minutes; series use the catalog's 42-minute episode estimate. */
export function runtimeMinutes(t: Title): number {
  if (t.runtime && t.runtime > 0) return t.runtime;
  if (t.episodes && t.episodes > 0) return t.episodes * 42;
  return 0;
}

export function formatRuntime(min: number): string {
  if (!min) return "—";
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  if (!h) return `${m}m`;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

/* ------------------------------------------------------------------ */
/* Derived connections                                                  */
/* ------------------------------------------------------------------ */

function familyKey(t: Title): string {
  return t.title
    .toLowerCase()
    .replace(/\s*[:\u2013-]\s.*$/, "")
    .replace(/\s+(vol\.?\s*\d+|part\s*\d+|season\s*\d+|\d+)$/i, "")
    .replace(/[^a-z0-9 ]/g, "")
    .trim();
}

function mainCharacters(t: Title): string[] {
  return (t.cast ?? [])
    .slice(0, 8)
    .map((c) => (c.character ?? "").split(/\s*\/\s*/)[0]?.trim() ?? "")
    .filter((c) => c.length > 2);
}

function orderKey(t: Title): number {
  return t.year ?? 9999;
}

/**
 * Deterministic, catalog-only relationships. These are clearly labelled as
 * derived in the UI and never presented as confirmed canon claims beyond what
 * the catalog data itself states.
 */
export function deriveConnections(target: Title): Connection[] {
  const out: Connection[] = [];
  const tKey = familyKey(target);
  const tChars = new Set(mainCharacters(target).map((c) => c.toLowerCase()));

  for (const t of titles) {
    if (t.slug === target.slug) continue;
    if (orderKey(t) > orderKey(target)) continue;
    if (t.year == null) continue;

    if (tKey && familyKey(t) === tKey) {
      out.push({
        sourceSlug: t.slug,
        targetSlug: target.slug,
        relationshipType: "direct_prequel",
        importance: "essential",
        confidence: "confirmed",
        reason: `Earlier entry in the same ${target.title.split(/[:\u2013-]/)[0]?.trim()} series, so its story and characters carry directly into this one.`,
        derived: true,
      });
      continue;
    }

    const shared = mainCharacters(t).filter((c) => tChars.has(c.toLowerCase()));
    if (shared.length >= 2 && t.universeKey === target.universeKey) {
      out.push({
        sourceSlug: t.slug,
        targetSlug: target.slug,
        relationshipType: "character",
        importance: "recommended",
        confidence: "unconfirmed",
        reason: `Shares main characters with this title (${[...new Set(shared)].slice(0, 3).join(", ")}), so it builds the background they arrive with.`,
        derived: true,
      });
      continue;
    }

    if (target.phase && t.phase === target.phase && t.universeKey === target.universeKey) {
      out.push({
        sourceSlug: t.slug,
        targetSlug: target.slug,
        relationshipType: "universe",
        importance: "optional",
        confidence: "unconfirmed",
        reason: `Released in the same ${target.phase} of the ${target.universe} continuity, so it fills in the wider state of that world.`,
        derived: true,
      });
    }
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Graph traversal                                                      */
/* ------------------------------------------------------------------ */

export interface PlanItem {
  title: Title;
  slug: string;
  importance: Importance;
  /** worst-case confidence across the connections that pulled it in */
  confidence: Confidence;
  depth: number;
  connections: Connection[];
  runtime: number;
  derivedOnly: boolean;
}

export interface Graph {
  target: Title;
  items: PlanItem[];
  curatedCount: number;
}

const MAX_DEPTH = 3;

/** Importance weakens the further a title sits from the target. */
function decay(importance: Importance, depth: number): Importance | null {
  if (depth <= 1) return importance;
  if (importance === "unconfirmed") return null;
  if (importance === "optional") return null;
  if (importance === "essential") return depth === 2 ? "recommended" : "optional";
  // recommended
  return depth === 2 ? "optional" : null;
}

/**
 * Breadth-first walk over incoming edges. Cycle-safe (visited set), depth
 * limited, and de-duplicated: a title reached through several paths appears
 * once while keeping every relationship reason.
 */
export function buildGraph(target: Title, all: Connection[]): Graph {
  const byTarget = new Map<string, Connection[]>();
  for (const c of all) {
    const list = byTarget.get(c.targetSlug);
    if (list) list.push(c);
    else byTarget.set(c.targetSlug, [c]);
  }

  const items = new Map<string, PlanItem>();
  const visited = new Set<string>([target.slug]);
  let frontier: { slug: string; depth: number }[] = [{ slug: target.slug, depth: 0 }];

  while (frontier.length) {
    const next: { slug: string; depth: number }[] = [];
    for (const node of frontier) {
      if (node.depth >= MAX_DEPTH) continue;
      for (const conn of byTarget.get(node.slug) ?? []) {
        if (conn.sourceSlug === target.slug) continue;
        const source = getTitle(conn.sourceSlug);
        if (!source) continue; // broken reference — ignored rather than shown
        const depth = node.depth + 1;
        const importance = decay(conn.importance, depth);
        if (!importance) continue;

        const existing = items.get(source.slug);
        if (existing) {
          existing.connections.push(conn);
          if (IMPORTANCE_RANK[importance] < IMPORTANCE_RANK[existing.importance]) {
            existing.importance = importance;
          }
          existing.depth = Math.min(existing.depth, depth);
          if (conn.confidence === "confirmed") existing.confidence = "confirmed";
          if (!conn.derived) existing.derivedOnly = false;
        } else {
          items.set(source.slug, {
            title: source,
            slug: source.slug,
            importance,
            confidence: conn.confidence,
            depth,
            connections: [conn],
            runtime: runtimeMinutes(source),
            derivedOnly: Boolean(conn.derived),
          });
        }

        if (!visited.has(source.slug)) {
          visited.add(source.slug);
          next.push({ slug: source.slug, depth });
        }
      }
    }
    frontier = next;
  }

  const list = [...items.values()].sort(
    (a, b) => orderKey(a.title) - orderKey(b.title) || a.title.title.localeCompare(b.title.title),
  );

  return {
    target,
    items: list,
    curatedCount: all.filter((c) => !c.derived).length,
  };
}

/* ------------------------------------------------------------------ */
/* Modes & selection                                                    */
/* ------------------------------------------------------------------ */

export const MODES = ["fastest", "recommended", "complete", "custom"] as const;
export type PrepareMode = (typeof MODES)[number];

export const MODE_LABEL: Record<PrepareMode, string> = {
  fastest: "Fastest",
  recommended: "Recommended",
  complete: "Complete",
  custom: "Custom",
};

export function categoriesForMode(mode: PrepareMode, custom: Importance[]): Importance[] {
  switch (mode) {
    case "fastest":
      return ["essential"];
    case "recommended":
      return ["essential", "recommended"];
    case "complete":
      return ["essential", "recommended", "optional"];
    case "custom":
      return custom.length ? custom : ["essential"];
  }
}

/** Priority for ordering/selection: importance, then closeness, then story weight. */
export function priority(item: PlanItem): number {
  const typeBoost = item.connections.some((c) =>
    ["direct_prequel", "direct_sequel", "setup", "event"].includes(c.relationshipType),
  )
    ? 1
    : 0;
  return (
    IMPORTANCE_RANK[item.importance] * 100 +
    item.depth * 10 +
    (item.confidence === "confirmed" ? 0 : 5) +
    (item.derivedOnly ? 3 : 0) -
    typeBoost
  );
}

export interface PlanTotals {
  counts: Record<Importance, number>;
  total: number;
  watched: number;
  remaining: number;
  totalRuntime: number;
  watchedRuntime: number;
  remainingRuntime: number;
  percent: number;
}

export function totals(items: PlanItem[], isWatched: (slug: string) => boolean): PlanTotals {
  const counts: Record<Importance, number> = {
    essential: 0,
    recommended: 0,
    optional: 0,
    unconfirmed: 0,
  };
  let totalRuntime = 0;
  let watchedRuntime = 0;
  let watched = 0;
  for (const item of items) {
    counts[item.importance] += 1;
    totalRuntime += item.runtime;
    if (isWatched(item.slug)) {
      watched += 1;
      watchedRuntime += item.runtime;
    }
  }
  return {
    counts,
    total: items.length,
    watched,
    remaining: items.length - watched,
    totalRuntime,
    watchedRuntime,
    remainingRuntime: totalRuntime - watchedRuntime,
    percent: items.length ? Math.round((watched / items.length) * 100) : 0,
  };
}

/**
 * Shortest meaningful path: essential, confirmed dependencies plus anything
 * those depend on essentially. Never a plain "sort by runtime".
 */
export interface ShortestPath {
  items: PlanItem[];
  excluded: { item: PlanItem; reason: string }[];
}

export function shortestPath(graph: Graph): ShortestPath {
  const keep: PlanItem[] = [];
  const excluded: { item: PlanItem; reason: string }[] = [];
  for (const item of graph.items) {
    const essentialDirect = item.importance === "essential" && item.confidence === "confirmed";
    const structural = item.connections.some(
      (c) =>
        (c.relationshipType === "direct_prequel" || c.relationshipType === "direct_sequel") &&
        c.confidence === "confirmed",
    );
    if (essentialDirect || (structural && item.depth === 1)) keep.push(item);
    else
      excluded.push({
        item,
        reason:
          item.confidence === "unconfirmed"
            ? "This connection is not confirmed yet, so it is left out of the minimum path."
            : item.importance === "recommended"
              ? "This title deepens the story but the main plot still holds together without it."
              : "This title provides additional context but is not required for the main storyline.",
      });
  }
  return { items: keep.sort((a, b) => orderKey(a.title) - orderKey(b.title)), excluded };
}

/**
 * Time-budgeted path. Priority first (essential, confirmed, direct, close),
 * runtime efficiency only as a tie-breaker — short filler never outranks a
 * required dependency.
 */
export function withinBudget(
  items: PlanItem[],
  budgetMinutes: number,
  isWatched: (slug: string) => boolean,
): { items: PlanItem[]; minutes: number; skipped: PlanItem[] } {
  const pending = items.filter((i) => !isWatched(i.slug));
  const ranked = [...pending].sort(
    (a, b) => priority(a) - priority(b) || a.runtime - b.runtime || orderKey(a.title) - orderKey(b.title),
  );
  const chosen: PlanItem[] = [];
  const skipped: PlanItem[] = [];
  let minutes = 0;
  for (const item of ranked) {
    if (minutes + item.runtime <= budgetMinutes || (chosen.length === 0 && item.importance === "essential")) {
      chosen.push(item);
      minutes += item.runtime;
    } else skipped.push(item);
  }
  return {
    items: chosen.sort((a, b) => orderKey(a.title) - orderKey(b.title)),
    minutes,
    skipped,
  };
}

/** Highest-priority unwatched dependency. */
export function nextRecommendation(
  items: PlanItem[],
  isWatched: (slug: string) => boolean,
): PlanItem | null {
  const pending = items.filter((i) => !isWatched(i.slug));
  if (!pending.length) return null;
  return [...pending].sort((a, b) => priority(a) - priority(b) || orderKey(a.title) - orderKey(b.title))[0] ?? null;
}

export { isSeries, orderKey };
