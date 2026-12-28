"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import dynamic from "next/dynamic";
import { motion, useReducedMotion } from "framer-motion";
import NavBar, { WatchlistLink } from "@/components/ui/NavBar";
import Icon from "@/components/ui/Icon";
import MovieSearch from "@/components/home/MovieSearch";

const ScatteredPosters = dynamic(() => import("@/components/home/ScatteredPosters"), { ssr: false });

type Props = {
  onStart: () => void;
  /** Set when a profile is already loaded; the username is empty without Letterboxd. */
  returningUser?: string;
  onContinue: () => void;
  headingRef: React.Ref<HTMLHeadingElement>;
};

export default function HeroStep({ onStart, returningUser, onContinue, headingRef }: Props) {
  const [mobileSearch, setMobileSearch] = useState(false);
  const searchButton = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();

  function closeSearch() {
    // The page behind is inert until the dialog is gone, so render before focusing
    flushSync(() => setMobileSearch(false));
    searchButton.current?.focus();
  }

  return (
    <section className="relative w-full overflow-hidden" style={{ height: "100dvh" }}>
      <div inert={mobileSearch} className="contents">
        <ScatteredPosters />

        {/* Vignette over the orbiting posters: keeps the centre readable, edges dissolve */}
        <div
          className="pointer-events-none absolute inset-0 z-[9]"
          style={{
            background: [
              "radial-gradient(ellipse 58% 62% at 50% 55%, rgba(18,15,12,0.92) 0%, rgba(18,15,12,0.55) 42%, transparent 68%)",
              "linear-gradient(to top, rgba(18,15,12,0.98) 0%, rgba(18,15,12,0.5) 18%, transparent 38%)",
              "linear-gradient(to bottom, rgba(18,15,12,0.85) 0%, transparent 22%)",
            ].join(", "),
          }}
        />

        <NavBar
          floating
          center={<MovieSearch />}
          right={
            <>
              <button
                ref={searchButton}
                onClick={() => setMobileSearch(true)}
                aria-label="Buscar una película"
                className="btn btn-ghost btn-sm btn-icon md:hidden"
              >
                <Icon name="search" size={16} />
              </button>
              <WatchlistLink />
            </>
          }
        />

        <div className="relative z-10 flex h-full flex-col items-center justify-center px-5 pb-16 pt-24 text-center">
          <motion.h1
            ref={headingRef}
            tabIndex={-1}
            initial={{ opacity: 0, letterSpacing: "0.12em" }}
            animate={{ opacity: 1, letterSpacing: "0.01em" }}
            transition={{ duration: reduceMotion ? 0 : 1.1, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-pantalla"
            style={{ fontSize: "clamp(64px, 12vw, 164px)", textShadow: "0 0 80px rgba(207,164,94,0.18)" }}
          >
            Movies as<br />you feel
          </motion.h1>

          <p className="mb-10 mt-6 max-w-md text-[clamp(15px,1.7vw,18px)] leading-relaxed text-humo">
            Dinos cómo te sientes y te proponemos qué ver esta noche, a partir de tu Letterboxd o de tus películas favoritas.
          </p>

          <div className="flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
            {returningUser !== undefined ? (
              <>
                <button onClick={onContinue} className="btn btn-primary h-13 w-full px-7 text-[15px] sm:w-auto">
                  {returningUser ? `Seguir como @${returningUser}` : "Seguir con mis favoritas"}
                </button>
                <button onClick={onStart} className="btn btn-ghost h-13 w-full px-6 sm:w-auto">
                  Usar otro perfil
                </button>
              </>
            ) : (
              <button onClick={onStart} className="btn btn-primary h-13 w-full px-8 text-[15px] sm:w-auto">
                Empezar
              </button>
            )}
          </div>
        </div>
      </div>

      {mobileSearch && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-sala/95 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Buscar una película"
          // The film details open in a portal and handle their own Escape
          onKeyDown={e => { if (e.key === "Escape" && e.currentTarget.contains(e.target as Node)) closeSearch(); }}
        >
          <div className="flex items-center gap-3 border-b border-linea px-4 pb-4 pt-6">
            <div className="flex-1"><MovieSearch autoFocus /></div>
            <button onClick={closeSearch} aria-label="Cerrar búsqueda" className="btn btn-ghost btn-sm btn-icon">
              <Icon name="close" size={16} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
