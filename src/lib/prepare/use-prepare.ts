import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { getTitle } from "@/data/catalog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import {
  buildGraph,
  deriveConnections,
  type Connection,
  type Graph,
  type Importance,
  type PrepareMode,
  type RelationshipType,
} from "@/lib/prepare/engine";

interface ConnectionRow {
  id: string;
  source_slug: string;
  target_slug: string;
  relationship_type: string;
  importance: string;
  confidence: string;
  reason: string;
}

function toConnection(row: ConnectionRow): Connection {
  return {
    id: row.id,
    sourceSlug: row.source_slug,
    targetSlug: row.target_slug,
    relationshipType: row.relationship_type as RelationshipType,
    importance: row.importance as Importance,
    confidence: row.confidence as Connection["confidence"],
    reason: row.reason,
  };
}

/** All curated connections. The table is small, so one cached read powers every traversal. */
export function useConnections() {
  return useQuery({
    queryKey: ["title-connections"],
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<Connection[]> => {
      const { data, error } = await supabase
        .from("title_connections")
        .select("id, source_slug, target_slug, relationship_type, importance, confidence, reason");
      if (error) throw error;
      return (data ?? []).map((r) => toConnection(r as ConnectionRow));
    },
  });
}

/** Curated graph for a target, with the catalog-derived layer filling any gaps. */
export function usePrepareGraph(slug: string): {
  graph: Graph | null;
  loading: boolean;
  error: unknown;
  curatedCount: number;
} {
  const { data, isLoading, error } = useConnections();
  const target = getTitle(slug);

  const graph = useMemo(() => {
    if (!target) return null;
    const curated = data ?? [];
    const curatedForTarget = curated.filter((c) => c.targetSlug === target.slug);
    const derived = curatedForTarget.length >= 4 ? [] : deriveConnections(target);
    const seen = new Set(curated.map((c) => `${c.sourceSlug}->${c.targetSlug}`));
    const merged = [...curated, ...derived.filter((d) => !seen.has(`${d.sourceSlug}->${d.targetSlug}`))];
    return buildGraph(target, merged);
  }, [target, data]);

  return {
    graph,
    loading: isLoading,
    error,
    curatedCount: graph?.curatedCount ?? 0,
  };
}

/** Number of confirmed preparation paths a title feeds into. */
export function usePrepareRelevance(slug: string) {
  const { data } = useConnections();
  return useMemo(() => {
    const rows = (data ?? []).filter((c) => c.sourceSlug === slug);
    const targets = [...new Set(rows.map((c) => c.targetSlug))]
      .map((s) => getTitle(s))
      .filter(Boolean);
    return { count: targets.length, targets };
  }, [data, slug]);
}

/* ------------------------------------------------------------------ */
/* Saved plans (cloud for signed-in users, device storage for guests)   */
/* ------------------------------------------------------------------ */

export interface SavedPlan {
  targetSlug: string;
  name: string | null;
  mode: PrepareMode;
  options: { categories?: Importance[]; budget?: number | null };
  updatedAt: string;
}

const GUEST_PLANS_KEY = "marvelverse.guest.plans.v1";
const ACTIVE_KEY = "marvelverse.prepare.active.v1";

function readGuestPlans(): Record<string, SavedPlan> {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(window.localStorage.getItem(GUEST_PLANS_KEY) ?? "{}") as Record<string, SavedPlan>;
  } catch {
    return {};
  }
}

function writeGuestPlans(map: Record<string, SavedPlan>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GUEST_PLANS_KEY, JSON.stringify(map));
  } catch {
    /* storage unavailable — plans stay in memory for this session */
  }
}

export function useSavedPlans() {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const queryClient = useQueryClient();
  const [guest, setGuest] = useState<Record<string, SavedPlan>>({});

  useEffect(() => {
    setGuest(readGuestPlans());
  }, []);

  const cloud = useQuery({
    queryKey: ["preparation-plans", userId],
    enabled: Boolean(userId),
    staleTime: 30_000,
    queryFn: async (): Promise<Record<string, SavedPlan>> => {
      const { data, error } = await supabase
        .from("preparation_plans")
        .select("target_slug, name, mode, options, updated_at");
      if (error) throw error;
      const map: Record<string, SavedPlan> = {};
      for (const row of data ?? []) {
        map[row.target_slug] = {
          targetSlug: row.target_slug,
          name: row.name,
          mode: row.mode as PrepareMode,
          options: (row.options ?? {}) as SavedPlan["options"],
          updatedAt: row.updated_at,
        };
      }
      return map;
    },
  });

  const plans = userId ? (cloud.data ?? {}) : guest;

  const save = useMutation({
    mutationFn: async (plan: SavedPlan) => {
      if (!userId) {
        const map = { ...readGuestPlans(), [plan.targetSlug]: plan };
        writeGuestPlans(map);
        setGuest(map);
        return;
      }
      const { error } = await supabase.from("preparation_plans").upsert(
        {
          user_id: userId,
          target_slug: plan.targetSlug,
          name: plan.name,
          mode: plan.mode,
          options: plan.options,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,target_slug" },
      );
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["preparation-plans", userId] });
    },
    onSuccess: () => toast.success("Preparation plan saved"),
    onError: () => toast.error("Couldn't save that plan — check your connection."),
  });

  const remove = useMutation({
    mutationFn: async (targetSlug: string) => {
      if (!userId) {
        const map = { ...readGuestPlans() };
        delete map[targetSlug];
        writeGuestPlans(map);
        setGuest(map);
        return;
      }
      const { error } = await supabase.from("preparation_plans").delete().eq("target_slug", targetSlug);
      if (error) throw error;
      await queryClient.invalidateQueries({ queryKey: ["preparation-plans", userId] });
    },
  });

  return {
    plans,
    loading: Boolean(userId) && cloud.isLoading,
    savePlan: (plan: SavedPlan) => save.mutate(plan),
    removePlan: (slug: string) => remove.mutate(slug),
    saving: save.isPending,
  };
}

/** The preparation the user is currently working through (device-local pointer). */
export function useActivePreparation() {
  const [active, setActiveState] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    setActiveState(window.localStorage.getItem(ACTIVE_KEY));
  }, []);

  const setActive = useCallback((slug: string | null) => {
    setActiveState(slug);
    if (typeof window === "undefined") return;
    if (slug) window.localStorage.setItem(ACTIVE_KEY, slug);
    else window.localStorage.removeItem(ACTIVE_KEY);
  }, []);

  return { active, setActive };
}

/** Is the current user an admin (used to reveal connection management). */
export function useIsAdmin() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: Boolean(user?.id),
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user!.id)
        .eq("role", "admin")
        .maybeSingle();
      if (error) return false;
      return Boolean(data);
    },
  });
}
