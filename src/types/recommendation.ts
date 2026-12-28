export type RecommendedMovie = {
  tmdbId: number;
  title: string;
  year: number;
  posterPath: string | null;
  voteAverage: number;
  genres: Array<{ id: number; name: string }>;
  overview: string;
  runtime: number | null; // minutes
  blurb: string;
  score: number;
  tmdbUrl: string;
  alreadySeen: boolean;
  /** On the user's list (saved in the app or on their Letterboxd watchlist). */
  onWatchlist?: boolean;
};

export type RecommendationsResponse = {
  movies: RecommendedMovie[];
  meta: {
    mood: string;
    genresUsed: string[];
    totalCandidates: number;
    filteredOut: number;
  };
};
