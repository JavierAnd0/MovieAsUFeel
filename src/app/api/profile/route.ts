import { NextRequest, NextResponse } from "next/server";
import { buildTasteProfile } from "@/lib/letterboxd/tasteProfile";
import { getMovieDetail, TMDBNotFoundError } from "@/lib/tmdb/client";
import { readBody } from "../readBody";

const MAX_BODY_BYTES = 1_000;
const MIN_FAVORITES = 3;
const MAX_FAVORITES = 5;

/** A taste profile for guests without Letterboxd, from a few favourite films. */
export async function POST(req: NextRequest) {
  let favoriteIds: unknown;
  try {
    favoriteIds = JSON.parse((await readBody(req, MAX_BODY_BYTES)) ?? "")?.favoriteIds;
  } catch {
    return NextResponse.json({ error: "La petición no es válida." }, { status: 400 });
  }

  if (
    !Array.isArray(favoriteIds) ||
    favoriteIds.length < MIN_FAVORITES ||
    favoriteIds.length > MAX_FAVORITES ||
    new Set(favoriteIds).size !== favoriteIds.length ||
    !favoriteIds.every((id) => Number.isSafeInteger(id) && id > 0)
  ) {
    return NextResponse.json(
      { error: `Elige entre ${MIN_FAVORITES} y ${MAX_FAVORITES} películas distintas.` },
      { status: 400 }
    );
  }

  try {
    // buildTasteProfile skips films it can't load; here each one matters, so load them
    // first (it then reuses these from cache)
    const details = await Promise.all((favoriteIds as number[]).map((id) => getMovieDetail(id)));
    const profile = await buildTasteProfile("", details.map((d) => ({
      title: d.title,
      year: d.release_date ? Number(d.release_date.slice(0, 4)) : 0,
      letterboxdUrl: "",
      rating: 5,
      watchedDate: "",
      tmdbId: d.id,
    })));
    return NextResponse.json(profile);
  } catch (err) {
    if (err instanceof TMDBNotFoundError) {
      return NextResponse.json({ error: "Alguna de esas películas no existe. Elige otra." }, { status: 400 });
    }
    console.error("[/api/profile] Profile build failed:", err instanceof Error ? err.message : err);
    return NextResponse.json(
      { error: "No se pudieron cargar tus películas ahora mismo. Inténtalo de nuevo." },
      { status: 502 }
    );
  }
}
