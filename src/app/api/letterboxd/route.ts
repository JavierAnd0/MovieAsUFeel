import { NextRequest, NextResponse } from "next/server";
import { fetchLetterboxdRSS, LetterboxdNotFoundError } from "@/lib/letterboxd/parser";
import { normalizeUsername } from "@/lib/letterboxd/username";
import { buildTasteProfile } from "@/lib/letterboxd/tasteProfile";

export async function GET(req: NextRequest) {
  const input = req.nextUrl.searchParams.get("username")?.trim();

  if (!input) {
    return NextResponse.json({ error: "Escribe tu usuario de Letterboxd." }, { status: 400 });
  }

  const username = normalizeUsername(input);
  if (!username) {
    return NextResponse.json({ error: "Ese usuario no es válido. Escribe tu nombre de usuario o pega el enlace a tu perfil." }, { status: 400 });
  }

  try {
    const films = await fetchLetterboxdRSS(username);

    if (films.length === 0) {
      return NextResponse.json(
        { error: "Este perfil no tiene películas en su diario. Registra alguna en Letterboxd y vuelve a intentarlo." },
        { status: 404 }
      );
    }

    const profile = await buildTasteProfile(username, films);
    return NextResponse.json(profile);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[/api/letterboxd] Profile lookup failed:", message);
    if (err instanceof LetterboxdNotFoundError) {
      return NextResponse.json(
        { error: `No existe el usuario @${username} en Letterboxd. Revisa cómo está escrito.` },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "No se pudo leer ese perfil de Letterboxd. Comprueba que es público y vuelve a intentarlo." },
      { status: 502 }
    );
  }
}
