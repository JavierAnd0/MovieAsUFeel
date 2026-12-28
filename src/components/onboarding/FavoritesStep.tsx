"use client";

import NavBar from "@/components/ui/NavBar";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import Icon from "@/components/ui/Icon";
import MovieSearch, { type SearchResult } from "@/components/home/MovieSearch";
import StepIndicator from "./StepIndicator";
import { MAX_FAVORITES, MIN_FAVORITES } from "@/lib/client/session";

type Props = {
  favorites: SearchResult[];
  onChange: (favorites: SearchResult[]) => void;
  loading: boolean;
  error: string | null;
  onBack: () => void;
  onNext: () => void;
  headingRef: React.Ref<HTMLHeadingElement>;
};

export default function FavoritesStep({ favorites, onChange, loading, error, onBack, onNext, headingRef }: Props) {
  const missing = MIN_FAVORITES - favorites.length;
  const full = favorites.length >= MAX_FAVORITES;

  return (
    <div className="relative flex min-h-dvh flex-col px-4 pt-4 sm:px-6 sm:pt-6">
      <div className="light-spill" style={{ left: -160, top: -160, width: 620, height: 620, background: "rgba(207,164,94,0.10)" }} />

      <NavBar onBack={onBack} backLabel="Letterboxd" right={<StepIndicator current={1} total={2} />} />

      <div className="relative z-10 mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 py-12 md:grid-cols-[1.1fr_1fr] md:gap-16">
        <div>
          <h1 ref={headingRef} tabIndex={-1} className="font-display text-pantalla" style={{ fontSize: "clamp(52px, 7vw, 96px)" }}>
            Tus<br />favoritas
          </h1>
          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-humo">
            Elige de {MIN_FAVORITES} a {MAX_FAVORITES} películas que te encanten. Con eso nos hacemos una idea de lo que te gusta.
          </p>
        </div>

        <div>
          {/* Above the button below, so the results list is never covered */}
          <div className="panel relative z-10 p-5 sm:p-6">
            {!full && !loading && (
              <MovieSearch
                label="Busca una favorita"
                onSelect={movie => {
                  if (!favorites.some(f => f.id === movie.id)) onChange([...favorites, movie]);
                }}
              />
            )}

            <p className={`text-sm text-humo ${full || loading ? "" : "mt-4"}`} aria-live="polite">
              {favorites.length} de {MAX_FAVORITES} elegidas
              {missing > 0 && (missing === 1 ? ", falta 1 más" : `, faltan ${missing} más`)}
              {full && ". Quita una si quieres cambiarla."}
            </p>

            {favorites.length > 0 && (
              <ul className="mt-3 flex flex-col gap-2">
                {favorites.map(movie => (
                  <li key={movie.id} className="flex items-center gap-3 rounded-xl border border-linea py-1.5 pl-2 pr-1">
                    <div className="grid h-12 w-8 shrink-0 place-items-center overflow-hidden rounded-md bg-sala-3 text-humo">
                      {movie.posterPath ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={`https://image.tmdb.org/t/p/w92${movie.posterPath}`} alt="" className="size-full object-cover" />
                      ) : <Icon name="film" size={16} />}
                    </div>
                    <p className="min-w-0 flex-1 truncate text-sm font-medium text-pantalla">
                      {movie.title} {movie.year && <span className="font-normal text-humo">{movie.year}</span>}
                    </p>
                    <button
                      onClick={() => onChange(favorites.filter(f => f.id !== movie.id))}
                      disabled={loading}
                      aria-label={`Quitar ${movie.title}`}
                      className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-lg text-humo hover:text-pantalla"
                    >
                      <Icon name="close" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {error && <p role="alert" className="alert mt-4">{error}</p>}
          </div>

          <button onClick={onNext} disabled={missing > 0 || loading} className="btn btn-primary mt-4 h-13 w-full text-[15px]">
            {loading && <LoadingSpinner size={15} />}
            {loading ? "Leyendo tus favoritas" : "Elegir mi estado de ánimo"}
          </button>
        </div>
      </div>
    </div>
  );
}
