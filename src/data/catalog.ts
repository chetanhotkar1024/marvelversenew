import raw from "./catalog.json";

export interface CastMember {
  name: string;
  profile?: string | null;
  character?: string;
}

export interface Title {
  slug: string;
  title: string;
  universe: string;
  universeKey: string;
  poster?: string | null;
  backdrop?: string | null;
  year?: number | null;
  rating?: number | null;
  runtime?: number | null;
  episodes?: number | null;
  seasons?: string | null;
  phase?: string | null;
  format?: string | null;
  studio?: string | null;
  tagline?: string | null;
  overview?: string | null;
  genres?: string[];
  cast?: CastMember[];
  directors?: string[];
  setIn?: number | string | null;
}

export const titles = raw as Title[];

const slugIndex = new Map(titles.map((t) => [t.slug, t]));

export function getTitle(slug: string): Title | undefined {
  return slugIndex.get(slug);
}

export interface Universe {
  key: string;
  name: string;
  tagline: string;
  blurb: string;
}

export const universes: Universe[] = [
  {
    key: "mcu",
    name: "MCU",
    tagline: "The Infinity Saga & beyond",
    blurb: "Every film and Disney+ series in the Marvel Cinematic Universe, phase by phase.",
  },
  {
    key: "sony",
    name: "Sony",
    tagline: "Spider-Man & the Spider-Verse",
    blurb: "Raimi, Webb, Venom, Morbius and the animated Spider-Verse.",
  },
  {
    key: "fox",
    name: "Fox",
    tagline: "X-Men, Deadpool & Fantastic Four",
    blurb: "Two decades of mutants, from the original X-Men to Logan.",
  },
  {
    key: "marvel-tv",
    name: "Marvel TV",
    tagline: "Netflix, ABC & Hulu",
    blurb: "The Defenders, Agents of S.H.I.E.L.D., Runaways and the street-level saga.",
  },
  {
    key: "animated",
    name: "Animated",
    tagline: "Saturday mornings to What If…?",
    blurb: "Classic cartoons and modern animated shows across every era.",
  },
  {
    key: "legacy",
    name: "Legacy",
    tagline: "Before the shared universe",
    blurb: "Blade, Punisher, Howard the Duck and the cult classics that started it all.",
  },
];

export function universeByKey(key: string): Universe | undefined {
  return universes.find((u) => u.key === key);
}

export function titlesInUniverse(key: string): Title[] {
  return titles.filter((t) => t.universeKey === key);
}

export function isSeries(t: Title): boolean {
  return Boolean(t.episodes && t.episodes > 0);
}

export function isUpcoming(t: Title): boolean {
  return !t.year;
}

export function releaseSorted(list: Title[]): Title[] {
  return [...list].sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999));
}

export function timelineSorted(list: Title[]): Title[] {
  const key = (t: Title) => {
    const raw = t.setIn;
    const n = typeof raw === "number" ? raw : raw ? parseInt(String(raw), 10) : NaN;
    return Number.isFinite(n) ? n : (t.year ?? 9999);
  };
  return [...list].sort((a, b) => key(a) - key(b) || (a.year ?? 9999) - (b.year ?? 9999));
}

export function metaLine(t: Title): string {
  const parts: (string | number | null | undefined)[] = [
    t.year ?? "TBA",
    isSeries(t) ? `${t.episodes} eps` : t.runtime ? `${t.runtime} min` : null,
    t.format,
    t.studio,
    t.rating ? `★ ${t.rating.toFixed(1)}` : null,
  ];
  return parts.filter(Boolean).join(" · ");
}

export function searchTitles(query: string, limit = 40): Title[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const scored: { t: Title; score: number }[] = [];
  for (const t of titles) {
    const name = t.title.toLowerCase();
    let score = -1;
    if (name === q) score = 100;
    else if (name.startsWith(q)) score = 80;
    else if (name.includes(q)) score = 60;
    else if (t.cast?.some((c) => c.name.toLowerCase().includes(q))) score = 30;
    else if (t.genres?.some((g) => g.toLowerCase() === q)) score = 20;
    if (score >= 0) scored.push({ t, score });
  }
  return scored
    .sort((a, b) => b.score - a.score || (b.t.rating ?? 0) - (a.t.rating ?? 0))
    .slice(0, limit)
    .map((s) => s.t);
}

export const totalRuntimeMinutes = titles.reduce(
  (sum, t) => sum + (t.runtime ?? 0) + (t.episodes ?? 0) * 42,
  0,
);

/** Distinct MCU-style phases present in the data, in a sensible display order. */
export const phases: string[] = (() => {
  const found = new Set<string>();
  for (const t of titles) if (t.phase) found.add(t.phase);
  const order = ["Phase 1", "Phase 2", "Phase 3", "Phase 4", "Phase 5", "Phase 6", "Upcoming", "Future"];
  return [...found].sort((a, b) => {
    const ai = order.indexOf(a);
    const bi = order.indexOf(b);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi) || a.localeCompare(b);
  });
})();

/** Distinct formats present in the data (Movie, TV Series, Animated Series…). */
export const formats: string[] = [...new Set(titles.map((t) => t.format).filter(Boolean) as string[])].sort();

/** Numeric in-universe year when the story is set, or null when unknown. */
export function timelineYear(t: Title): number | null {
  const raw = t.setIn;
  if (raw == null) return null;
  const n = typeof raw === "number" ? raw : parseInt(String(raw), 10);
  return Number.isFinite(n) ? n : null;
}
