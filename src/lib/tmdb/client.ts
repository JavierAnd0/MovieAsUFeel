import type {
  TMDBSearchResponse,
  TMDBDiscoverResponse,
  TMDBGenre,
  TMDBMovie,
  TMDBMovieDetail,
  DiscoverParams,
} from "@/types/tmdb";

const BASE = "https://api.themoviedb.org/3";

function apiKey() {
  const key = process.env.TMDB_API_KEY;
  if (!key) throw new Error("TMDB_API_KEY is not set");
  return key;
}

export class TMDBNotFoundError extends Error {}

// TMDB allows about 40 requests per second. One queue for every caller, since
// a single recommendation fans out into dozens of lookups.
// shortcut: per process and counts requests in flight, not per second; use a shared rate limiter if TMDB starts answering 429.
const MAX_CONCURRENT = 15;
let active = 0;
const waiting: Array<() => void> = [];

async function withSlot<T>(run: () => Promise<T>): Promise<T> {
  if (active >= MAX_CONCURRENT) await new Promise<void>((resolve) => waiting.push(resolve));
  else active++;
  try {
    return await run();
  } finally {
    const next = waiting.shift();
    if (next) next(); // hands the slot over, so `active` doesn't change
    else active--;
  }
}

export async function tmdbFetch<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  const url = new URL(`${BASE}${path}`);
  url.searchParams.set("api_key", apiKey());
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, String(v));
  }
  return withSlot(async () => {
    const res = await fetch(url.toString(), {
      next: { revalidate: 86400 }, // Next only stores 200s; TMDB's terms allow up to 6 months
      signal: AbortSignal.timeout(8000),
    });
    if (res.status === 404) throw new TMDBNotFoundError(`TMDB ${path} → 404`);
    if (!res.ok) {
      throw new Error(`TMDB ${path} → ${res.status} ${res.statusText}`);
    }
    return (await res.json()) as T;
  });
}

export async function searchMovie(
  title: string,
  year?: number
): Promise<TMDBSearchResponse> {
  return tmdbFetch<TMDBSearchResponse>("/search/movie", {
    language: "es-ES",
    query: title,
    ...(year ? { year } : {}),
  });
}

export async function discoverMovies(
  params: DiscoverParams
): Promise<TMDBDiscoverResponse> {
  const flat: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) flat[k] = v;
  }
  // Spanish titles and synopses; TMDB falls back to the original when missing
  return tmdbFetch<TMDBDiscoverResponse>("/discover/movie", { language: "es-ES", ...flat });
}

export async function searchKeyword(query: string): Promise<Array<{ id: number; name: string }>> {
  const data = await tmdbFetch<{ results: Array<{ id: number; name: string }> }>("/search/keyword", { query });
  return data.results;
}

export type TMDBPerson = { id: number; name: string; popularity: number; known_for_department?: string };

export async function searchPerson(query: string): Promise<TMDBPerson[]> {
  const data = await tmdbFetch<{ results: TMDBPerson[] }>("/search/person", { query });
  return data.results;
}

type CreditedMovie = TMDBMovie & { job?: string; character?: string };

/** Films a person really directed or acted in; `with_people` would also match producers and "thanks" credits. */
export async function getPersonMovies(id: number): Promise<{ directed: TMDBMovie[]; acted: TMDBMovie[] }> {
  const data = await tmdbFetch<{ cast: CreditedMovie[]; crew: CreditedMovie[] }>(`/person/${id}/movie_credits`, { language: "es-ES" });
  return {
    directed: data.crew.filter((m) => m.job === "Director"),
    acted: data.cast.filter((m) => !/\b(self|himself|herself|archive|uncredited)\b/i.test(m.character ?? "")),
  };
}

// Film details barely change, and the same films come up again and again
// (the user's list, popular finalists). Remembering them saves TMDB calls.
const DETAIL_TTL_MS = 6 * 60 * 60 * 1000;
const DETAIL_CACHE_MAX = 3000;
const detailCache = new Map<string, { at: number; detail: Promise<TMDBMovieDetail> }>();

/** Core facts about one film. `withKeywords` also loads its TMDB keywords. */
export function getMovieDetail(id: number, withKeywords = false): Promise<TMDBMovieDetail> {
  const key = `${id}:${withKeywords ? "k" : ""}`;
  const cached = detailCache.get(key);
  if (cached && Date.now() - cached.at < DETAIL_TTL_MS) return cached.detail;

  const detail = tmdbFetch<TMDBMovieDetail>(`/movie/${id}`, {
    language: "es-ES",
    ...(withKeywords ? { append_to_response: "keywords" } : {}),
  });
  if (detailCache.size >= DETAIL_CACHE_MAX) detailCache.delete(detailCache.keys().next().value!);
  detailCache.set(key, { at: Date.now(), detail });
  detail.catch(() => detailCache.delete(key)); // never remember a failure
  return detail;
}

/** "People who liked this also liked…" — TMDB's own collaborative filtering. */
export async function getMovieRecommendations(id: number, page = 1): Promise<TMDBDiscoverResponse> {
  return tmdbFetch<TMDBDiscoverResponse>(`/movie/${id}/recommendations`, { language: "es-ES", page });
}

export async function getGenreList(): Promise<TMDBGenre[]> {
  const data = await tmdbFetch<{ genres: TMDBGenre[] }>("/genre/movie/list", {
    language: "es-ES",
  });
  return data.genres;
}

export function posterUrl(path: string | null, size: "w185" | "w342" | "w500" = "w342"): string | null {
  if (!path) return null;
  return `https://image.tmdb.org/t/p/${size}${path}`;
}

export function tmdbMovieUrl(id: number): string {
  return `https://www.themoviedb.org/movie/${id}`;
}
