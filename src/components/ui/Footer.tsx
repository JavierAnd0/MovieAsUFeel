import Link from "next/link";

const link = "inline-flex min-h-11 items-center underline underline-offset-4 hover:text-pantalla";

export default function Footer() {
  return (
    <footer className="relative border-t border-linea px-4 py-6 text-center text-xs leading-relaxed text-humo sm:px-6">
      {/* TMDB's terms require this exact wording. Their logo is required too and still missing. */}
      <p lang="en">
        This product uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.
      </p>
      <div className="mt-1 flex flex-wrap justify-center gap-x-6">
        <a href="https://www.themoviedb.org" target="_blank" rel="noopener noreferrer" className={link}>Datos e imágenes: TMDB</a>
        <a href="https://www.justwatch.com" target="_blank" rel="noopener noreferrer" className={link}>Dónde ver: JustWatch</a>
        <Link href="/privacidad" className={link}>Privacidad</Link>
      </div>
    </footer>
  );
}
