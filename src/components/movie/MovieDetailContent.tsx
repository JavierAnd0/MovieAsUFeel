"use client";

import { useState } from "react";
import Icon from "@/components/ui/Icon";
import SaveButton from "@/components/results/SaveButton";
import SeenButton from "@/components/results/SeenButton";
import ShareButton from "./ShareButton";
import WhereToWatch from "./WhereToWatch";
import type { MovieDetail } from "@/lib/tmdb/movieDetail";

type Props = {
  data: MovieDetail;
  /** Why it was recommended, when it comes from a selection. */
  blurb?: string;
  /** Extra actions at the end of the button row. */
  children?: React.ReactNode;
};

/** Everything about one film. Shared by the modal and /pelicula/[id]. */
export default function MovieDetailContent({ data, blurb, children }: Props) {
  const [showTrailer, setShowTrailer] = useState(false);

  const backdrop = data.backdropPath
    ? `https://image.tmdb.org/t/p/w1280${data.backdropPath}`
    : data.posterPath ? `https://image.tmdb.org/t/p/w780${data.posterPath}` : null;
  const poster = data.posterPath ? `https://image.tmdb.org/t/p/w500${data.posterPath}` : null;

  return (
    <>
      {backdrop && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 h-[80vh]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={backdrop} alt="" className="size-full object-cover opacity-35 saturate-[0.7]" />
          <div className="absolute inset-0 bg-gradient-to-t from-sala via-sala/70 to-sala/20" />
          <div className="absolute inset-0 bg-gradient-to-r from-sala/80 to-transparent" />
        </div>
      )}

      <div className="relative z-10 mx-auto grid max-w-6xl animate-[fadeIn_0.5s_ease] gap-8 px-5 pb-20 pt-[12vh] sm:px-8 md:grid-cols-[1fr_minmax(0,260px)] md:gap-14">
        {poster && (
          <div className="mx-auto w-40 md:order-2 md:mx-0 md:w-full">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={poster} alt={`Póster de ${data.title}`} className="w-full rounded-xl border border-linea-fuerte shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]" />
          </div>
        )}

        <div className="min-w-0 md:order-1">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-pantalla/75">
            {data.year && <span>{data.year}</span>}
            {data.runtime && <span>{data.runtime}</span>}
            {data.certification && <span className="rounded border border-linea-fuerte px-1.5 text-xs">{data.certification}</span>}
            {data.voteAverage && (
              <span className="inline-flex items-center gap-1">
                <Icon name="star" size={13} className="text-laton" />
                <span className="text-pantalla">{data.voteAverage}</span> ({data.voteCount} votos)
              </span>
            )}
          </div>

          <h1 id="movie-detail-title" className="font-display mt-3 text-pantalla" style={{ fontSize: "clamp(48px, 8vw, 112px)", textShadow: "0 8px 48px rgba(0,0,0,0.8)" }}>
            {data.title}
          </h1>
          {data.tagline && <p className="mt-3 text-lg italic text-pantalla/75">{data.tagline}</p>}
          {blurb && <p className="mt-4 max-w-2xl text-[15px] text-laton">{blurb}</p>}

          {data.genres.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5">
              {data.genres.slice(0, 5).map(g => <span key={g.id} className="chip text-pantalla/75">{g.name}</span>)}
            </div>
          )}

          {data.overview && (
            <p className="mt-6 max-w-2xl text-[16px] leading-relaxed text-pantalla/85">{data.overview}</p>
          )}

          {(data.director || data.cast.length > 0) && (
            <dl className="mt-6 grid max-w-2xl grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              {data.director && (<><dt className="text-humo">Dirección</dt><dd className="text-pantalla">{data.director}</dd></>)}
              {data.cast.length > 0 && (<><dt className="text-humo">Reparto</dt><dd className="text-pantalla">{data.cast.join(", ")}</dd></>)}
            </dl>
          )}

          <div className="mt-8 flex flex-wrap gap-2">
            {data.trailerKey && (
              <button onClick={() => setShowTrailer(s => !s)} className="btn btn-primary" aria-expanded={showTrailer}>
                <Icon name={showTrailer ? "close" : "play"} size={14} />
                {showTrailer ? "Cerrar tráiler" : "Ver tráiler"}
              </button>
            )}
            <SaveButton
              variant="full"
              movie={{
                tmdbId: data.id,
                title: data.title,
                year: Number(data.year) || 0,
                posterPath: data.posterPath,
                voteAverage: data.voteAverage,
              }}
            />
            <SeenButton variant="full" movie={{ tmdbId: data.id, title: data.title }} />
            <ShareButton title={data.title} text={`${data.title}, en MovieAsUFeel`} path={`/pelicula/${data.id}`} />
            <a href={`https://letterboxd.com/tmdb/${data.id}/`} target="_blank" rel="noopener noreferrer" className="btn btn-ghost">
              Abrir en Letterboxd <Icon name="external" size={14} />
            </a>
            {children}
          </div>

          {showTrailer && data.trailerKey && (
            <div className="mt-6 aspect-video w-full max-w-3xl overflow-hidden rounded-xl border border-linea bg-black">
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${data.trailerKey}?autoplay=1&rel=0`}
                title={`Tráiler de ${data.title}`}
                allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                allowFullScreen
                className="size-full"
              />
            </div>
          )}

          <WhereToWatch movie={data} />

          <p className="mt-10 text-xs text-humo">
            Ficha de{" "}
            <a href={`https://www.themoviedb.org/movie/${data.id}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-2 hover:text-pantalla">
              TMDB
            </a>
          </p>
        </div>
      </div>
    </>
  );
}
