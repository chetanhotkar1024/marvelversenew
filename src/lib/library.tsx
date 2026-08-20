import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

export type WatchStatus =
  | "none"
  | "watching"
  | "watched"
  | "rewatching"
  | "masterpiece"
  | "watch-later"
  | "dropped"
  | "recommended";

export interface LibraryEntry {
  slug: string;
  status: WatchStatus;
  favorite: boolean;
  rating: number | null;
  watchedEpisodes: number[];
  updatedAt: string;
}

export type LibraryMap = Record<string, LibraryEntry>;

export const STATUS_OPTIONS: { key: WatchStatus; label: string; icon: string }[] = [
  { key: "watching", label: "Watching", icon: "▶" },
  { key: "watched", label: "Watched", icon: "✔" },
  { key: "rewatching", label: "Rewatching", icon: "↻" },
  { key: "masterpiece", label: "Masterpiece", icon: "★" },
  { key: "watch-later", label: "Watch Later", icon: "⏳" },
  { key: "dropped", label: "Dropped", icon: "⏹" },
  { key: "recommended", label: "Recommended", icon: "◎" },
];

export const STATUS_LABEL: Record<WatchStatus, string> = {
  none: "Not tracked",
  watching: "Watching",
  watched: "Watched",
  rewatching: "Rewatching",
  masterpiece: "Masterpiece",
  "watch-later": "Watch Later",
  dropped: "Dropped",
  recommended: "Recommended",
};

const GUEST_KEY = "marvelverse.guest.library.v2";

export function emptyEntry(slug: string): LibraryEntry {
  return {
    slug,
    status: "none",
    favorite: false,
    rating: null,
    watchedEpisodes: [],
    updatedAt: new Date().toISOString(),
  };
}

function readGuest(): LibraryMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(GUEST_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as LibraryMap;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed;
  } catch (error) {
    console.error("[library] guest read failed", error);
    return {};
  }
}

function writeGuest(map: LibraryMap) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GUEST_KEY, JSON.stringify(map));
  } catch (error) {
    console.error("[library] guest write failed", error);
  }
}

interface LibraryValue {
  entries: LibraryMap;
  /** true while the first cloud read is in flight */
  loading: boolean;
  isGuest: boolean;
  get: (slug: string) => LibraryEntry;
  setStatus: (slug: string, status: WatchStatus) => void;
  toggleFavorite: (slug: string) => void;
  setRating: (slug: string, rating: number | null) => void;
  toggleEpisode: (slug: string, episode: number) => void;
  setEpisodesWatched: (slug: string, episodes: number[]) => void;
  clearEntry: (slug: string) => void;
  resetAll: () => void;
}

const LibraryContext = createContext<LibraryValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const queryClient = useQueryClient();

  const [guest, setGuest] = useState<LibraryMap>({});
  const [guestHydrated, setGuestHydrated] = useState(false);
  const mergedFor = useRef<string | null>(null);

  useEffect(() => {
    setGuest(readGuest());
    setGuestHydrated(true);
  }, []);

  const cloudQuery = useQuery({
    queryKey: ["library", userId],
    enabled: Boolean(userId),
    staleTime: 15_000,
    queryFn: async (): Promise<LibraryMap> => {
      const { data, error } = await supabase
        .from("library_entries")
        .select("slug, status, favorite, rating, watched_episodes, updated_at");
      if (error) throw error;
      const map: LibraryMap = {};
      for (const row of data ?? []) {
        map[row.slug] = {
          slug: row.slug,
          status: row.status as WatchStatus,
          favorite: row.favorite,
          rating: row.rating,
          watchedEpisodes: row.watched_episodes ?? [],
          updatedAt: row.updated_at,
        };
      }
      return map;
    },
  });

  // Cross-device live sync: any write from another device refreshes this one.
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`library-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "library_entries", filter: `user_id=eq.${userId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ["library", userId] });
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [userId, queryClient]);

  const cloud = cloudQuery.data;

  // One-time merge of guest progress into the cloud after signing in.
  // Cloud always wins on conflict; guest-only rows are lifted up.
  useEffect(() => {
    if (!userId || !guestHydrated || !cloud) return;
    if (mergedFor.current === userId) return;
    const pending = Object.values(guest).filter((e) => !cloud[e.slug] && isMeaningful(e));
    mergedFor.current = userId;
    if (pending.length === 0) {
      if (Object.keys(guest).length > 0) {
        writeGuest({});
        setGuest({});
      }
      return;
    }
    void (async () => {
      const { error } = await supabase.from("library_entries").upsert(
        pending.map((e) => ({
          user_id: userId,
          slug: e.slug,
          status: e.status,
          favorite: e.favorite,
          rating: e.rating,
          watched_episodes: e.watchedEpisodes,
          updated_at: new Date().toISOString(),
        })),
        { onConflict: "user_id,slug" },
      );
      if (error) {
        mergedFor.current = null;
        console.error("[library] guest merge failed", error);
        return;
      }
      writeGuest({});
      setGuest({});
      toast.success(`Synced ${pending.length} saved title${pending.length === 1 ? "" : "s"} to your account`);
      void queryClient.invalidateQueries({ queryKey: ["library", userId] });
    })();
  }, [userId, guestHydrated, cloud, guest, queryClient]);

  const persist = useMutation({
    mutationFn: async (entry: LibraryEntry) => {
      if (!userId) throw new Error("guest");
      if (!isMeaningful(entry)) {
        const { error } = await supabase.from("library_entries").delete().eq("slug", entry.slug);
        if (error) throw error;
        return;
      }
      const { error } = await supabase.from("library_entries").upsert(
        {
          user_id: userId,
          slug: entry.slug,
          status: entry.status,
          favorite: entry.favorite,
          rating: entry.rating,
          watched_episodes: entry.watchedEpisodes,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,slug" },
      );
      if (error) throw error;
    },
    onError: (error) => {
      console.error("[library] save failed", error);
      toast.error("Couldn't save that — check your connection.");
      void queryClient.invalidateQueries({ queryKey: ["library", userId] });
    },
  });

  const entries = userId ? (cloud ?? {}) : guest;

  const apply = useCallback(
    (slug: string, mutate: (entry: LibraryEntry) => LibraryEntry) => {
      const current = entries[slug] ?? emptyEntry(slug);
      const next = { ...mutate(current), updatedAt: new Date().toISOString() };

      if (!userId) {
        setGuest((prev) => {
          const map = { ...prev };
          if (isMeaningful(next)) map[slug] = next;
          else delete map[slug];
          writeGuest(map);
          return map;
        });
        return;
      }

      // Optimistic cache write, then persist a single row (never a whole-state
      // overwrite) so a failed request can never wipe cloud progress.
      queryClient.setQueryData<LibraryMap>(["library", userId], (prev) => {
        const map = { ...(prev ?? {}) };
        if (isMeaningful(next)) map[slug] = next;
        else delete map[slug];
        return map;
      });
      persist.mutate(next);
    },
    [entries, userId, queryClient, persist],
  );

  const value = useMemo<LibraryValue>(
    () => ({
      entries,
      loading: authLoading || (Boolean(userId) && cloudQuery.isLoading) || !guestHydrated,
      isGuest: !userId,
      get: (slug) => entries[slug] ?? emptyEntry(slug),
      setStatus: (slug, status) =>
        apply(slug, (e) => ({ ...e, status: e.status === status ? "none" : status })),
      toggleFavorite: (slug) => apply(slug, (e) => ({ ...e, favorite: !e.favorite })),
      setRating: (slug, rating) => apply(slug, (e) => ({ ...e, rating })),
      toggleEpisode: (slug, episode) =>
        apply(slug, (e) => {
          const set = new Set(e.watchedEpisodes);
          if (set.has(episode)) set.delete(episode);
          else set.add(episode);
          const watchedEpisodes = [...set].sort((a, b) => a - b);
          const status: WatchStatus =
            e.status === "none" && watchedEpisodes.length > 0 ? "watching" : e.status;
          return { ...e, watchedEpisodes, status };
        }),
      setEpisodesWatched: (slug, episodes) =>
        apply(slug, (e) => ({ ...e, watchedEpisodes: [...episodes].sort((a, b) => a - b) })),
      clearEntry: (slug) => apply(slug, (e) => ({ ...emptyEntry(e.slug) })),
      resetAll: () => {
        if (!userId) {
          writeGuest({});
          setGuest({});
          toast.success("Local progress cleared");
          return;
        }
        void (async () => {
          const { error } = await supabase.from("library_entries").delete().eq("user_id", userId);
          if (error) {
            toast.error("Couldn't clear your library");
            return;
          }
          queryClient.setQueryData<LibraryMap>(["library", userId], {});
          toast.success("Library cleared");
        })();
      },
    }),
    [entries, apply, authLoading, userId, cloudQuery.isLoading, guestHydrated, queryClient],
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

function isMeaningful(entry: LibraryEntry): boolean {
  return (
    entry.status !== "none" ||
    entry.favorite ||
    entry.rating != null ||
    entry.watchedEpisodes.length > 0
  );
}

export function useLibrary(): LibraryValue {
  const ctx = useContext(LibraryContext);
  if (!ctx) throw new Error("useLibrary must be used inside <LibraryProvider>");
  return ctx;
}
