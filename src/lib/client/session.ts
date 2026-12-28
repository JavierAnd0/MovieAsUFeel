import { MOOD_MAP } from "@/lib/mood/moodMap";
import { getSeenIds } from "./seen";
import type { TasteProfile } from "@/types/letterboxd";
import type { MoodCategory } from "@/types/mood";
import type { RecommendationsResponse } from "@/types/recommendation";

export const DRAFT_STORAGE_KEY = "movieasufeel_onboarding";
export const RESULTS_STORAGE_KEY = "movieasufeel_results";

export type ResultsQuery = {
  /** Empty for people without Letterboxd, who are identified by `favoriteIds`. */
  username: string;
  favoriteIds: number[];
  moods: MoodCategory[];
  freeText: string;
};

export type StoredResults = ResultsQuery & {
  profile: TasteProfile;
  result: RecommendationsResponse;
  round: number;
  /** Every film shown so far for this query, so "Ver otras" never repeats one. */
  shownIds: number[];
};

// ─── Shareable results URL ──────────────────────────────────────────────────
// /results?u=<letterboxd user>&m=happy,sad&t=<free text>
// /results?f=<tmdb ids>&m=happy            (without Letterboxd)

export const MIN_FAVORITES = 3;
export const MAX_FAVORITES = 5;

export function resultsHref({ username, favoriteIds, moods, freeText }: ResultsQuery): string {
  const params = new URLSearchParams(username ? { u: username } : { f: favoriteIds.join(",") });
  params.set("m", moods.join(","));
  if (freeText.trim()) params.set("t", freeText.trim());
  return `/results?${params.toString()}`;
}

export function parseResultsQuery(params: URLSearchParams): ResultsQuery | null {
  const username = params.get("u")?.trim() ?? "";
  const moods = (params.get("m") ?? "")
    .split(",")
    .filter((m): m is MoodCategory => m in MOOD_MAP)
    .slice(0, 3);
  const favoriteIds = username ? [] : [...new Set(
    (params.get("f") ?? "").split(",").map(Number).filter((id) => Number.isInteger(id) && id > 0)
  )].slice(0, MAX_FAVORITES);
  if ((!username && favoriteIds.length < MIN_FAVORITES) || moods.length === 0) return null;
  return { username, favoriteIds, moods, freeText: params.get("t")?.slice(0, 500) ?? "" };
}

type Identity = Pick<ResultsQuery, "username" | "favoriteIds">;

export function samePerson(a: Identity, b: Identity): boolean {
  return a.username.toLowerCase() === b.username.toLowerCase()
    && a.favoriteIds.join(",") === b.favoriteIds.join(",");
}

export function sameQuery(a: ResultsQuery, b: ResultsQuery): boolean {
  return samePerson(a, b)
    && a.moods.join(",") === b.moods.join(",")
    && a.freeText.trim() === b.freeText.trim();
}

// ─── sessionStorage helpers (never throw) ───────────────────────────────────

export function readSession<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeSession(key: string, value: unknown): void {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or blocked — the app still works, it just won't restore.
  }
}

// ─── The visitor's own profile (kept between visits) ────────────────────────
// Only onboarding saves it. Opening someone else's link must never write here.

const PROFILE_STORAGE_KEY = "movieasufeel_profile";
const PROFILE_FRESH_MS = 24 * 60 * 60 * 1000;

export type SavedProfile = Identity & { profile: TasteProfile; savedAt: number };

export function readSavedProfile(): SavedProfile | null {
  try {
    const saved = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) ?? "null") as SavedProfile | null;
    return saved?.profile && Array.isArray(saved.favoriteIds) ? saved : null;
  } catch {
    return null;
  }
}

export function saveProfile(profile: TasteProfile, favoriteIds: number[] = []): void {
  try {
    const saved: SavedProfile = { username: profile.username, favoriteIds, profile, savedAt: Date.now() };
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Storage full or blocked — the profile is simply asked for again next time.
  }
}

/** Every key this app writes, in either storage, starts with this. */
const APP_KEY_PREFIX = "movieasufeel_";

function removeAppKeys(matches: (key: string) => boolean): void {
  for (const storage of ["localStorage", "sessionStorage"] as const) {
    try {
      for (const key of Object.keys(window[storage])) {
        if (key.startsWith(APP_KEY_PREFIX) && matches(key)) window[storage].removeItem(key);
      }
    } catch {
      // Storage blocked: nothing was saved either.
    }
  }
}

/**
 * Drops the profile and all that came from it (synced watchlist, draft, results),
 * but keeps the films saved or marked as seen. Reload the page afterwards: the
 * other stores hold copies in memory.
 */
export function forgetProfile(): void {
  const derived = [PROFILE_STORAGE_KEY, "movieasufeel_letterboxd_watchlist", DRAFT_STORAGE_KEY, RESULTS_STORAGE_KEY];
  removeAppKeys((key) => derived.includes(key));
}

/** Drops everything this app keeps in the browser. Reload the page afterwards. */
export function clearAppData(): void {
  removeAppKeys(() => true);
}

/** Older than a day: the Letterboxd diary may have new films, so refresh it. */
export function isStale(saved: SavedProfile): boolean {
  return Date.now() - saved.savedAt > PROFILE_FRESH_MS;
}

// ─── API calls ──────────────────────────────────────────────────────────────

async function readJson(res: Response): Promise<{ error?: string } & Record<string, unknown>> {
  try {
    return await res.json();
  } catch {
    return {};
  }
}

export async function fetchProfile(username: string): Promise<TasteProfile> {
  let res: Response;
  try {
    res = await fetch(`/api/letterboxd?username=${encodeURIComponent(username.trim())}`);
  } catch {
    throw new Error("No hay conexión. Revisa tu red y vuelve a intentarlo.");
  }
  const data = await readJson(res);
  if (!res.ok) throw new Error(data.error ?? "No se pudo cargar el perfil.");
  return data as unknown as TasteProfile;
}

/** Profile for someone without Letterboxd, built from a few favourite films. */
export async function fetchFavoritesProfile(favoriteIds: number[]): Promise<TasteProfile> {
  let res: Response;
  try {
    res = await fetch("/api/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ favoriteIds }),
    });
  } catch {
    throw new Error("No hay conexión. Revisa tu red y vuelve a intentarlo.");
  }
  const data = await readJson(res);
  if (!res.ok) throw new Error(data.error ?? "No se pudieron leer tus favoritas.");
  return data as unknown as TasteProfile;
}

export async function fetchRecommendations(
  profile: TasteProfile,
  moods: MoodCategory[],
  freeText: string,
  {
    round = 0,
    excludeIds = [],
    watchlistIds = [],
  }: { round?: number; excludeIds?: number[]; watchlistIds?: number[] } = {}
): Promise<RecommendationsResponse> {
  let res: Response;
  try {
    res = await fetch("/api/recommendations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tasteProfile: { ...profile, watchedTmdbIds: [...new Set([...getSeenIds(), ...profile.watchedTmdbIds])] },
        moodInput: { categories: moods, freeText: freeText.trim() || undefined },
        round,
        excludeIds,
        watchlistIds,
      }),
    });
  } catch {
    throw new Error("No hay conexión. Revisa tu red y vuelve a intentarlo.");
  }
  const data = await readJson(res);
  if (!res.ok) throw new Error(data.error ?? "No se pudieron generar recomendaciones.");
  return data as unknown as RecommendationsResponse;
}
