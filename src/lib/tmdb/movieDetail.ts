import { tmdbFetch, TMDBNotFoundError } from "./client";
import { providersFor, type MovieProviders, type TMDBWatchProviders } from "./providers";

/** One film's page: the JSON that /api/movie/[id] returns. */
export type MovieDetail = {
  id: number;
  title: string;
  tagline: string;
  overview: string;
  year: string;
  runtime: string;
  runtimeRaw: number;
  voteAverage: number | null;
  voteCount: string;
  posterPath: string | null;
  backdropPath: string | null;
  genres: Array<{ id: number; name: string }>;
  director: string | null;
  cast: string[];
  certification: string | null;
  trailerKey: string | null;
  region: string;
  providers: MovieProviders | null;
};

type TMDBCrewMember  = { job: string; name: string };
type TMDBCastMember  = { name: string; order: number };
type TMDBCredits     = { crew: TMDBCrewMember[]; cast: TMDBCastMember[] };
type TMDBGenre       = { id: number; name: string };
type TMDBReleaseDate = { certification: string; type: number };
type TMDBReleaseDatesResult = { iso_3166_1: string; release_dates: TMDBReleaseDate[] };
type TMDBVideo       = { key: string; site: string; type: string; official: boolean; iso_639_1?: string };

type TMDBMovieDetail = {
  id: number;
  title: string;
  tagline: string;
  overview: string;
  release_date: string;
  runtime: number;
  vote_average: number;
  vote_count: number;
  poster_path: string | null;
  backdrop_path: string | null;
  genres: TMDBGenre[];
  credits: TMDBCredits;
  release_dates?: { results: TMDBReleaseDatesResult[] };
  videos?: { results: TMDBVideo[] };
  "watch/providers"?: TMDBWatchProviders;
};

function formatRuntime(minutes: number): string {
  if (!minutes) return "";
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h} h${m > 0 ? ` ${m} min` : ""}` : `${m} min`;
}

function formatVoteCount(count: number): string {
  if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
  return String(count);
}

/** Null when TMDB has no such film; throws when TMDB fails. `region` is an uppercase two-letter code. */
export async function getMovieDetailPage(id: number, region: string): Promise<MovieDetail | null> {
  let d: TMDBMovieDetail;
  try {
    d = await tmdbFetch<TMDBMovieDetail>(`/movie/${id}`, {
      language: "es",
      append_to_response: "credits,release_dates,videos,watch/providers",
      // Spanish trailer when there is one, otherwise the original
      include_video_language: "es,en,null",
    });
  } catch (err) {
    if (err instanceof TMDBNotFoundError) return null;
    throw err;
  }

  // Director
  const director =
    d.credits?.crew?.find((c) => c.job === "Director")?.name ?? null;

  // Top 4 cast
  const cast =
    d.credits?.cast
      ?.sort((a, b) => a.order - b.order)
      .slice(0, 4)
      .map((a) => a.name) ?? [];

  // US certification (R, PG-13, etc.)
  const usRelease = d.release_dates?.results?.find(r => r.iso_3166_1 === "US");
  const certification =
    usRelease?.release_dates
      ?.find(rd => rd.certification && rd.certification.trim() !== "")
      ?.certification ?? null;

  // YouTube trailer key
  const trailer =
    d.videos?.results?.find(v => v.site === "YouTube" && v.type === "Trailer" && v.official && v.iso_639_1 === "es") ??
    d.videos?.results?.find(v => v.site === "YouTube" && v.type === "Trailer" && v.official) ??
    d.videos?.results?.find(v => v.site === "YouTube" && v.type === "Trailer");
  const trailerKey = trailer?.key ?? null;

  return {
    id:            d.id,
    title:         d.title,
    tagline:       d.tagline ?? "",
    overview:      d.overview ?? "",
    year:          d.release_date ? d.release_date.slice(0, 4) : "",
    runtime:       formatRuntime(d.runtime),
    runtimeRaw:    d.runtime ?? 0,
    voteAverage:   d.vote_average ? Math.round(d.vote_average * 10) / 10 : null,
    voteCount:     formatVoteCount(d.vote_count ?? 0),
    posterPath:    d.poster_path ?? null,
    backdropPath:  d.backdrop_path ?? null,
    genres:        d.genres ?? [],
    director,
    cast,
    certification,
    trailerKey,
    region,
    providers:     providersFor(d["watch/providers"], region),
  };
}
