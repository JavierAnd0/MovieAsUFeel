"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import NavBar, { WatchlistLink } from "@/components/ui/NavBar";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import MovieDetailModal from "@/components/home/MovieDetailModal";
import ResultsHeader from "@/components/results/ResultsHeader";
import ResultsToolbar, { type SortKey } from "@/components/results/ResultsToolbar";
import FeaturedMovie from "@/components/results/FeaturedMovie";
import MovieGrid from "@/components/results/MovieGrid";
import {
  DRAFT_STORAGE_KEY, RESULTS_STORAGE_KEY, fetchFavoritesProfile, fetchProfile, fetchRecommendations,
  parseResultsQuery, readSavedProfile, readSession, samePerson, sameQuery, writeSession,
  type StoredResults,
} from "@/lib/client/session";
import { gel } from "@/lib/mood/moodColors";
import { getWatchlistIds } from "@/lib/client/watchlist";
import { getSeenIds, useSeen } from "@/lib/client/seen";
import type { RecommendedMovie } from "@/types/recommendation";

const LOADING_MESSAGES = [
  "Preparando la sala",
  "Cruzando géneros y estados de ánimo",
  "Descartando lo ya visto",
  "Eligiendo la función de esta noche",
];

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  /** `own` is false when the visitor opened somebody else's link. */
  | { status: "ready"; data: StoredResults; own: boolean };

function ResultsView() {
  const router = useRouter();
  const params = useSearchParams();
  const search = params.toString();
  const query = useMemo(() => parseResultsQuery(new URLSearchParams(search)), [search]);

  const [state, setState] = useState<State>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [moreLoading, setMoreLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [activeGenre, setActiveGenre] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("match");
  const [showSeen, setShowSeen] = useState(false);
  const { seenIds } = useSeen();

  // Load: session cache → the visitor's saved profile, if the link is theirs → fetch profile.
  useEffect(() => {
    if (!query) { router.replace("/"); return; }
    let cancelled = false;

    (async () => {
      const saved = readSavedProfile();
      const own = !!saved && samePerson(saved, query);
      const cached = readSession<StoredResults>(RESULTS_STORAGE_KEY);
      // Results stored before shownIds existed can't be compared or continued
      if (cached?.shownIds && sameQuery(cached, query)) {
        setState({ status: "ready", data: cached, own });
        return;
      }
      setState({ status: "loading" });
      try {
        const profile = own ? saved.profile
          : query.username ? await fetchProfile(query.username)
          : await fetchFavoritesProfile(query.favoriteIds);
        const result = await fetchRecommendations(profile, query.moods, query.freeText, { watchlistIds: own ? getWatchlistIds() : [] });
        if (cancelled) return;
        const data: StoredResults = { ...query, profile, result, round: 0, shownIds: result.movies.map(m => m.tmdbId) };
        writeSession(RESULTS_STORAGE_KEY, data);
        setState({ status: "ready", data, own });
      } catch (err) {
        if (!cancelled) setState({ status: "error", message: err instanceof Error ? err.message : "Algo salió mal." });
      }
    })();

    return () => { cancelled = true; };
  }, [query, router, attempt]);

  // Keep the onboarding draft in sync so "Cambiar estado de ánimo" lands on the mood step.
  // Never from somebody else's link: the visitor would become that person.
  useEffect(() => {
    if (state.status !== "ready" || !state.own) return;
    const { profile, favoriteIds, moods, freeText } = state.data;
    writeSession(DRAFT_STORAGE_KEY, {
      ...readSession<object>(DRAFT_STORAGE_KEY), // keeps the favourites' posters
      step: "mood", username: profile.username, profile, favoriteIds, selectedMoods: moods, freeText,
    });
  }, [state]);

  const loadMore = useCallback(async () => {
    if (state.status !== "ready" || moreLoading) return;
    const { data, own } = state;
    setMoreLoading(true);
    setNotice(null);
    try {
      const round = data.round + 1;
      const result = await fetchRecommendations(data.profile, data.moods, data.freeText, {
        round,
        excludeIds: data.shownIds,
        watchlistIds: own ? getWatchlistIds() : [],
      });
      // The server caps excludeIds, so make sure here too
      const movies = result.movies.filter(m => !data.shownIds.includes(m.tmdbId));
      const seenNow = [...data.profile.watchedTmdbIds, ...getSeenIds()];
      if (movies.every(m => seenNow.includes(m.tmdbId))) {
        setNotice("No quedan más películas nuevas para esta combinación. Prueba con otro estado de ánimo.");
        return;
      }
      const next: StoredResults = {
        ...data, round, result: { ...result, movies }, shownIds: [...data.shownIds, ...movies.map(m => m.tmdbId)],
      };
      writeSession(RESULTS_STORAGE_KEY, next);
      setState({ status: "ready", data: next, own });
      setActiveGenre(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "No se pudieron cargar más películas.");
    } finally {
      setMoreLoading(false);
    }
  }, [state, moreLoading]);

  if (state.status === "loading") return <LoadingScreen />;

  if (state.status === "error") {
    return (
      <CenteredMessage title="No pudimos preparar la cartelera" body={state.message}>
        <button onClick={() => setAttempt(a => a + 1)} className="btn btn-primary">Reintentar</button>
        <Link href="/" className="btn btn-ghost">Volver al inicio</Link>
      </CenteredMessage>
    );
  }

  const { own, data: { profile, moods, freeText, result } } = state;
  const inDiary = (m: RecommendedMovie) => profile.watchedTmdbIds.includes(m.tmdbId);
  // Marking a film as seen takes effect at once, without asking the server again.
  // On a shared link the diary is somebody else's: what they had seen isn't part of
  // their selection, and "ya la viste" only speaks of the visitor.
  const movies = own
    ? result.movies.map(m => ({ ...m, alreadySeen: inDiary(m) || seenIds.includes(m.tmdbId) }))
    : result.movies.filter(m => !inDiary(m)).map(m => ({ ...m, alreadySeen: seenIds.includes(m.tmdbId), blurb: inThirdPerson(m.blurb) }));
  const unseen = movies.filter(m => !m.alreadySeen);
  const seen = movies.filter(m => m.alreadySeen);

  if (unseen.length === 0 && seen.length === 0) {
    return (
      <CenteredMessage
        title="Nada encaja con esta combinación"
        body="Prueba con otros estados de ánimo o quita parte del texto que escribiste."
      >
        <Link href="/" className="btn btn-primary">{own ? "Cambiar estado de ánimo" : "Haz la tuya"}</Link>
      </CenteredMessage>
    );
  }

  const [featured, ...rest] = unseen;
  // With no unseen picks left, the already-seen ones are all there is to show.
  const includeSeen = showSeen || !featured;
  const pool = includeSeen ? [...rest, ...seen] : rest;
  const genres = [...new Set(pool.flatMap(m => m.genres.map(g => g.name)))].sort((a, b) => a.localeCompare(b, "es"));
  const visible = sortMovies(
    activeGenre ? pool.filter(m => m.genres.some(g => g.name === activeGenre)) : pool,
    sort,
  );

  return (
    <main className="relative min-h-dvh">
      {moods.slice(0, 2).map((m, i) => (
        <div
          key={m}
          className="light-spill"
          style={i === 0
            ? { top: -200, left: -200, width: "clamp(320px, 50vw, 680px)", height: "clamp(320px, 50vw, 680px)", background: gel(m, 0.12) }
            : { bottom: -160, right: -160, width: "clamp(280px, 40vw, 560px)", height: "clamp(280px, 40vw, 560px)", background: gel(m, 0.1) }}
        />
      ))}

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
        <NavBar right={<WatchlistLink />} />

        <div className="mt-10 sm:mt-14">
          <ResultsHeader
            own={own}
            profile={profile}
            moods={moods}
            freeText={freeText}
            newCount={unseen.length}
            onMore={loadMore}
            moreLoading={moreLoading}
          />
          {notice && <p role="status" className="alert mt-6">{notice}</p>}
        </div>

        {featured && (
          <div className="mt-10">
            <FeaturedMovie key={featured.tmdbId} movie={featured} own={own} onSelect={setSelectedId} />
          </div>
        )}

        {(rest.length > 0 || seen.length > 0) && (
          <section className="mt-14" aria-labelledby="more-title">
            <h2 id="more-title" data-focus-fallback className="font-display mb-5 text-4xl text-pantalla">
              {featured ? "También para esta noche" : "Ya las viste, pero encajan"}
            </h2>
            <ResultsToolbar
              genres={genres}
              activeGenre={activeGenre}
              onGenreChange={setActiveGenre}
              sort={sort}
              onSortChange={setSort}
              seenCount={featured ? seen.length : 0}
              showSeen={includeSeen}
              onShowSeenChange={setShowSeen}
            />
            <div className="mt-8">
              {visible.length > 0 ? (
                <MovieGrid movies={visible} onSelect={setSelectedId} />
              ) : (
                <p className="py-10 text-center text-sm text-humo">
                  Ninguna película de {activeGenre?.toLowerCase()} en esta tanda.{" "}
                  <button onClick={() => setActiveGenre(null)} className="min-h-11 text-laton underline underline-offset-4">Ver todos los géneros</button>
                </p>
              )}
            </div>
          </section>
        )}

        <div className="mt-16 flex flex-col items-center gap-3 text-center">
          <p className="text-sm text-humo">¿Ninguna te convence?</p>
          <button onClick={loadMore} aria-disabled={moreLoading} className="btn btn-ghost aria-disabled:opacity-40">
            {moreLoading && <LoadingSpinner size={15} />}
            {moreLoading ? "Buscando" : "Ver otras películas"}
          </button>
        </div>
      </div>

      <MovieDetailModal movieId={selectedId} blurb={movies.find(m => m.tmdbId === selectedId)?.blurb} onClose={() => setSelectedId(null)} />
    </main>
  );
}

/** The server explains each pick to the owner of the taste; a visitor reads about somebody else. */
function inThirdPerson(blurb: string): string {
  return blurb.replace("Porque te gustó", "Porque le gustó").replace("Encaja con tu gusto", "Encaja con su gusto");
}

function sortMovies(movies: RecommendedMovie[], sort: SortKey): RecommendedMovie[] {
  const sorted = [...movies];
  if (sort === "rating") sorted.sort((a, b) => b.voteAverage - a.voteAverage);
  else if (sort === "year") sorted.sort((a, b) => b.year - a.year);
  else sorted.sort((a, b) => Number(a.alreadySeen) - Number(b.alreadySeen) || b.score - a.score);
  return sorted;
}

function LoadingScreen() {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIndex(i => (i + 1) % LOADING_MESSAGES.length), 1800);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center" role="status" aria-live="polite">
      <span className="text-laton"><LoadingSpinner size={32} /></span>
      <p key={index} className="font-display text-[clamp(32px,5vw,56px)] text-pantalla animate-[fadeIn_0.5s_ease]">
        {LOADING_MESSAGES[index]}
      </p>
    </div>
  );
}

function CenteredMessage({ title, body, children }: { title: string; body: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5">
      <div className="max-w-md text-center">
        <h1 className="font-display text-5xl text-pantalla">{title}</h1>
        <p className="mb-8 mt-4 text-[15px] leading-relaxed text-humo">{body}</p>
        <div className="flex flex-wrap justify-center gap-2">{children}</div>
      </div>
    </main>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <ResultsView />
    </Suspense>
  );
}

