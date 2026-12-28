"use client";

import { useEffect, useId, useRef, useState } from "react";
import Icon from "@/components/ui/Icon";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import type { MovieDetail } from "@/lib/tmdb/movieDetail";

const REGION_KEY = "movieasufeel_region";

const REGIONS: Record<string, string> = {
  ES: "España", MX: "México", CO: "Colombia", AR: "Argentina", CL: "Chile", PE: "Perú",
  EC: "Ecuador", UY: "Uruguay", VE: "Venezuela", US: "Estados Unidos",
  BO: "Bolivia", BR: "Brasil", CR: "Costa Rica", SV: "El Salvador", GT: "Guatemala", HN: "Honduras",
  NI: "Nicaragua", PA: "Panamá", PY: "Paraguay", DO: "República Dominicana",
  DE: "Alemania", CA: "Canadá", FR: "Francia", IT: "Italia", PT: "Portugal", GB: "Reino Unido",
};

/** The country the visitor chose, else the browser's, else Spain. */
export function preferredRegion(): string {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(REGION_KEY);
  } catch {
    // Storage blocked: go by the browser's language
  }
  return [saved, navigator.language.split("-").pop()].find(r => r && Object.hasOwn(REGIONS, r)) ?? "ES";
}

const GROUPS = [["stream", "Para ver"], ["rent", "Alquilar"], ["buy", "Comprar"]] as const;

export default function WhereToWatch({ movie }: { movie: MovieDetail }) {
  const [region, setRegion] = useState(movie.region);
  const [data, setData] = useState<Pick<MovieDetail, "region" | "providers">>(movie);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const id = useId();
  const selectRef = useRef<HTMLSelectElement>(null);

  // The film page is rendered on the server, which doesn't know the visitor's country
  useEffect(() => setRegion(preferredRegion()), []);

  useEffect(() => {
    setFailed(false);
    if (region === data.region) return;
    const controller = new AbortController();
    fetch(`/api/movie/${movie.id}?region=${region}`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d: MovieDetail) => setData(d))
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [movie.id, region, data.region, attempt]);

  function choose(next: string) {
    setRegion(next);
    try {
      localStorage.setItem(REGION_KEY, next);
    } catch {
      // Storage blocked: the choice lasts until the page closes
    }
  }

  const providers = data.providers;

  return (
    <section className="mt-10 max-w-2xl border-t border-linea pt-6" aria-labelledby={`${id}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${id}-title`} className="font-display text-3xl text-pantalla">Dónde verla</h2>
        <label className="flex items-center gap-2 text-sm text-pantalla/75">
          País
          <select ref={selectRef} value={region} onChange={e => choose(e.target.value)} className="field h-11 w-auto cursor-pointer px-3 py-0 text-sm">
            {Object.entries(REGIONS).map(([code, name]) => (
              <option key={code} value={code} className="bg-sala-2">{name}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4" aria-live="polite">
        {failed ? (
          <p className="text-sm text-pantalla/75">
            No se pudo consultar dónde verla.{" "}
            <button onClick={() => { selectRef.current?.focus(); setFailed(false); setAttempt(a => a + 1); }} className="min-h-11 text-laton underline underline-offset-4">Reintentar</button>
          </p>
        ) : region !== data.region ? (
          <span className="grid h-11 w-11 place-items-center text-laton"><LoadingSpinner size={20} /></span>
        ) : !providers ? (
          <p className="text-sm text-pantalla/75">
            Ahora mismo no está disponible en {REGIONS[region]}: ninguna plataforma la ofrece para ver, alquilar ni comprar.
          </p>
        ) : (
          <>
            <dl className="space-y-4">
              {GROUPS.filter(([key]) => providers[key].length > 0).map(([key, label]) => (
                <div key={key}>
                  <dt className="text-sm text-pantalla/75">{label}</dt>
                  <dd className="mt-2">
                    <ul className="flex flex-wrap gap-x-4 gap-y-2">
                      {providers[key].map(p => (
                        <li key={p.id} className="flex items-center gap-2 text-sm text-pantalla">
                          {p.logoPath && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={`https://image.tmdb.org/t/p/w92${p.logoPath}`} alt="" width={32} height={32} className="size-8 rounded-lg" />
                          )}
                          {p.name}
                        </li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
            </dl>
            {providers.link && (
              <a href={providers.link} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm mt-4">
                Ver opciones en TMDB <Icon name="external" size={13} />
              </a>
            )}
          </>
        )}
      </div>
      <p className="mt-4 text-xs text-humo">Datos de disponibilidad de JustWatch</p>
    </section>
  );
}
