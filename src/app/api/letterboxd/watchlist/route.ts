import { NextRequest, NextResponse } from "next/server";
import { LetterboxdNotFoundError } from "@/lib/letterboxd/parser";
import { normalizeUsername } from "@/lib/letterboxd/username";
import { fetchLetterboxdWatchlist } from "@/lib/letterboxd/watchlist";

export async function GET(req: NextRequest) {
  const username = normalizeUsername(req.nextUrl.searchParams.get("username") ?? "");

  if (!username) {
    return NextResponse.json({ error: "Ese usuario no es válido." }, { status: 400 });
  }

  try {
    const films = await fetchLetterboxdWatchlist(username);
    return NextResponse.json({ username, films });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[/api/letterboxd/watchlist] Lookup failed:", message);
    if (err instanceof LetterboxdNotFoundError) {
      return NextResponse.json({ error: `No existe el usuario @${username} en Letterboxd.` }, { status: 404 });
    }
    return NextResponse.json(
      { error: "No se pudo leer la watchlist de Letterboxd ahora mismo." },
      { status: 502 }
    );
  }
}
