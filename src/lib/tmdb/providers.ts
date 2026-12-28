type TMDBProvider = { provider_id: number; provider_name: string; logo_path: string | null };
type TMDBProviderKind = "flatrate" | "free" | "ads" | "rent" | "buy";
export type TMDBWatchProviders = {
  results?: Record<string, { link?: string } & Partial<Record<TMDBProviderKind, TMDBProvider[]>>>;
};

export type Provider = { id: number; name: string; logoPath: string | null };
export type MovieProviders = { link: string | null; stream: Provider[]; rent: Provider[]; buy: Provider[] };

/** Where a film can be watched in one region, or null when TMDB lists nothing there. */
export function providersFor(data: TMDBWatchProviders | undefined, region: string): MovieProviders | null {
  const found = data?.results?.[region];
  if (!found) return null;

  // The same service can appear as both subscription and with ads
  const merge = (...kinds: TMDBProviderKind[]): Provider[] => [
    ...new Map(
      kinds
        .flatMap((kind) => found[kind] ?? [])
        .map((p) => [p.provider_id, { id: p.provider_id, name: p.provider_name, logoPath: p.logo_path ?? null }]),
    ).values(),
  ];

  const providers = { link: found.link ?? null, stream: merge("flatrate", "free", "ads"), rent: merge("rent"), buy: merge("buy") };
  return providers.stream.length + providers.rent.length + providers.buy.length > 0 ? providers : null;
}
