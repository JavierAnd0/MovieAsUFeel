"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import NavBar from "@/components/ui/NavBar";
import Icon from "@/components/ui/Icon";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import MovieDetailModal from "@/components/home/MovieDetailModal";
import SeenButton from "@/components/results/SeenButton";
import { trackFocus } from "@/components/movie/focus";
import { useSeen } from "@/lib/client/seen";
import { syncLetterboxdWatchlist, useWatchlist, type SavedMovie } from "@/lib/client/watchlist";
import { readSavedProfile, type SavedProfile } from "@/lib/client/session";
import { posterUrl } from "@/lib/tmdb/client";

function PosterGrid({
  movies,
  onSelect,
  onRemove,
  diaryIds,
}: {
  movies: SavedMovie[];
  onSelect: (id: number) => void;
  onRemove?: (id: number) => void;
  /** Films in the visitor's Letterboxd diary: always seen, so there is nothing to toggle. */
  diaryIds: number[];
}) {
  return (
    <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
      {movies.map(movie => {
        const src = posterUrl(movie.posterPath, "w342");
        return (
          <li key={movie.tmdbId} data-film className="group relative">
            <button onClick={() => onSelect(movie.tmdbId)} className="block w-full rounded-xl text-left" aria-label={`${movie.title}. Ver detalles`}>
              <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-linea bg-sala-2 transition-transform duration-300 group-hover:-translate-y-1">
                {src ? (
                  <Image src={src} alt="" fill sizes="(max-width: 640px) 50vw, 16vw" className="object-cover" />
                ) : (
                  <div className="grid h-full place-items-center text-humo/40"><Icon name="film" size={32} /></div>
                )}
              </div>
              <h3 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-snug text-pantalla">{movie.title}</h3>
              <p className="mt-1 text-xs text-humo">{movie.year > 0 ? movie.year : ""}</p>
            </button>
            {onRemove && (
              <button
                onClick={e => {
                  const rescueFocus = trackFocus(e.currentTarget);
                  onRemove(movie.tmdbId);
                  setTimeout(rescueFocus);
                }}
                aria-label={`Quitar ${movie.title} de Mi lista`}
                title="Quitar de Mi lista"
                className="absolute right-2.5 top-2.5 grid size-11 place-items-center rounded-full border border-linea-fuerte bg-sala/75 text-pantalla backdrop-blur-md transition-colors hover:border-butaca-claro/60 hover:bg-butaca/80"
              >
                <Icon name="close" size={15} />
              </button>
            )}
            {!diaryIds.includes(movie.tmdbId) && (
              <SeenButton movie={movie} className={`absolute right-2.5 ${onRemove ? "top-[60px]" : "top-2.5"}`} />
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function WatchlistPage() {
  const { items, letterboxd, remove } = useWatchlist();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  // localStorage is only readable after mount; avoid flashing the empty state.
  const [mounted, setMounted] = useState(false);
  const [own, setOwn] = useState<SavedProfile | null>(null);
  const { seenIds } = useSeen();

  useEffect(() => {
    setMounted(true);
    const profile = readSavedProfile();
    setOwn(profile);
    // Only the visitor's own watchlist, never that of a shared link (no-op when fetched recently)
    if (profile?.username) syncLetterboxdWatchlist(profile.username);
  }, []);

  const letterboxdUser = own?.username || letterboxd?.username;

  async function refresh() {
    if (!own?.username || syncing) return;
    setSyncing(true);
    await syncLetterboxdWatchlist(own.username, { force: true });
    setSyncing(false);
  }

  const diaryIds = own?.profile.watchedTmdbIds ?? [];
  const isSeen = (m: SavedMovie) => seenIds.includes(m.tmdbId) || diaryIds.includes(m.tmdbId);
  const pending = items.filter(m => !isSeen(m));
  const seen = items.filter(isSeen);
  const pendingSaved = pending.filter(m => m.source === "app");
  const fromLetterboxd = items.filter(m => m.source === "letterboxd");

  return (
    <main className="relative min-h-dvh">
      <div className="light-spill" style={{ top: -220, right: -180, width: 620, height: 620, background: "rgba(158,59,52,0.14)" }} />

      <div className="relative z-10 mx-auto max-w-7xl px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
        <NavBar right={<Link href="/" className="btn btn-primary btn-sm">Buscar películas</Link>} />

        <header className="mt-10 sm:mt-14">
          <h1 className="font-display text-pantalla" style={{ fontSize: "clamp(52px, 7vw, 96px)" }}>Mi lista</h1>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-humo">
            Lo que guardas aquí y tu watchlist de Letterboxd. Cuando una de estas películas encaja con lo que buscas, aparece en tus recomendaciones.
          </p>
          {mounted && pending.length > 0 && (
            <button
              onClick={() => setSelectedId(pending[Math.floor(Math.random() * pending.length)].tmdbId)}
              className="btn btn-primary mt-6"
            >
              <Icon name="film" size={16} /> Elige una por mí
            </button>
          )}
        </header>

        {mounted && items.length === 0 && !letterboxdUser && (
          <div className="mt-12 rounded-2xl border border-dashed border-linea-fuerte px-6 py-16 text-center">
            <Icon name="bookmark" size={28} className="mx-auto text-humo" />
            <p className="mt-4 text-pantalla">Todavía no has guardado ninguna película.</p>
            <p className="mt-1 text-sm text-humo">Pulsa el marcador de cualquier póster, o conecta tu Letterboxd para traer tu watchlist.</p>
            <Link href="/" className="btn btn-primary mt-6">Encontrar películas</Link>
          </div>
        )}

        {mounted && items.length > 0 && pending.length === 0 && (
          <p className="mt-12 text-pantalla">Ya viste todo lo que tenías en tu lista.</p>
        )}

        {mounted && pendingSaved.length > 0 && (
          <section className="mt-12" aria-labelledby="saved-title">
            <h2 id="saved-title" className="font-display text-4xl text-pantalla">Guardadas aquí</h2>
            <p className="mt-1 text-sm text-humo">
              {pendingSaved.length} {pendingSaved.length === 1 ? "película" : "películas"} por ver, solo en este navegador
            </p>
            <PosterGrid movies={pendingSaved} diaryIds={diaryIds} onSelect={setSelectedId} onRemove={remove} />
          </section>
        )}

        {mounted && letterboxdUser && (
          <section className="mt-14" aria-labelledby="lb-title">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="lb-title" className="font-display text-4xl text-pantalla">Tu watchlist de Letterboxd</h2>
                <p className="mt-1 text-sm text-humo">
                  {letterboxd
                    ? <>{letterboxd.films.length} películas de @{letterboxd.username}. Se gestiona desde Letterboxd.</>
                    : <>Leyendo la watchlist de @{letterboxdUser}…</>}
                  {letterboxd && fromLetterboxd.length < letterboxd.films.length && (
                    <> {letterboxd.films.length - fromLetterboxd.length} también están en tus guardadas.</>
                  )}
                </p>
              </div>
              <div className="flex gap-2">
                {own?.username && (
                  <button onClick={refresh} aria-disabled={syncing} className="btn btn-ghost btn-sm aria-disabled:opacity-40">
                    {syncing ? <LoadingSpinner size={14} /> : <Icon name="refresh" size={14} />}
                    {syncing ? "Actualizando" : "Actualizar"}
                  </button>
                )}
                <a href={`https://letterboxd.com/${letterboxdUser}/watchlist/`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                  Abrir en Letterboxd <Icon name="external" size={13} />
                </a>
              </div>
            </div>
            {letterboxd && fromLetterboxd.length === 0 && letterboxd.films.length === 0 && (
              <p className="mt-6 text-sm text-humo">Tu watchlist de Letterboxd está vacía o no es pública.</p>
            )}
            <PosterGrid movies={fromLetterboxd.filter(m => !isSeen(m))} diaryIds={diaryIds} onSelect={setSelectedId} />
          </section>
        )}

        {mounted && seen.length > 0 && (
          <details className="mt-14">
            <summary className="w-fit cursor-pointer py-3 text-sm text-humo hover:text-pantalla">Ya vistas ({seen.length})</summary>
            <PosterGrid movies={seen} diaryIds={diaryIds} onSelect={setSelectedId} />
          </details>
        )}
      </div>

      <MovieDetailModal movieId={selectedId} onClose={() => setSelectedId(null)} />
    </main>
  );
}
