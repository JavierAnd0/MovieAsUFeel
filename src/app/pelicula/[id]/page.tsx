import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import NavBar, { WatchlistLink } from "@/components/ui/NavBar";
import MovieDetailContent from "@/components/movie/MovieDetailContent";
import { getMovieDetailPage } from "@/lib/tmdb/movieDetail";

type Props = { params: Promise<{ id: string }> };

// Spain first; the page then switches to the visitor's country in the browser
const loadMovie = cache(async (id: string) => {
  const movie = /^\d{1,10}$/.test(id) ? await getMovieDetailPage(Number(id), "ES") : null;
  return movie ?? notFound();
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const movie = await loadMovie((await params).id);
  const title = `${movie.title}${movie.year ? ` (${movie.year})` : ""}`;
  const description = movie.overview.length > 200
    ? `${movie.overview.slice(0, movie.overview.lastIndexOf(" ", 200))}…`
    : movie.overview || `Ficha, tráiler y dónde ver ${movie.title}.`;
  const image = movie.backdropPath
    ? `https://image.tmdb.org/t/p/w1280${movie.backdropPath}`
    : movie.posterPath && `https://image.tmdb.org/t/p/w500${movie.posterPath}`;
  return {
    title,
    description,
    robots: { index: true, follow: true },
    openGraph: { title, description, type: "website", locale: "es_ES", images: image ? [image] : [] },
    twitter: { card: movie.backdropPath ? "summary_large_image" : "summary" },
  };
}

export default async function MoviePage({ params }: Props) {
  const movie = await loadMovie((await params).id);
  return (
    <main className="relative min-h-dvh">
      <div className="relative z-20 mx-auto max-w-7xl px-4 pt-4 sm:px-6 sm:pt-6">
        <NavBar right={<WatchlistLink />} />
      </div>
      <MovieDetailContent data={movie} />
    </main>
  );
}
