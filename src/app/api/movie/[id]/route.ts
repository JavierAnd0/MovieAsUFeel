import { NextResponse } from "next/server";
import { getMovieDetailPage } from "@/lib/tmdb/movieDetail";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!/^\d{1,10}$/.test(id)) {
    return NextResponse.json({ error: "Película no válida." }, { status: 400 });
  }

  const region = (new URL(request.url).searchParams.get("region") ?? "ES").toUpperCase();
  if (!/^[A-Z]{2}$/.test(region)) {
    return NextResponse.json({ error: "Región no válida. Usa un código de dos letras, como ES." }, { status: 400 });
  }

  if (!process.env.TMDB_API_KEY) return NextResponse.json({ error: "Servicio no configurado." }, { status: 500 });

  try {
    const movie = await getMovieDetailPage(Number(id), region);
    if (!movie) return NextResponse.json({ error: "Película no encontrada." }, { status: 404 });
    return NextResponse.json(movie, { headers: { "Cache-Control": "public, s-maxage=86400" } });
  } catch (err) {
    console.error(`[/api/movie/${id}]`, err);
    return NextResponse.json({ error: "No se pudo cargar la película." }, { status: 502 });
  }
}
