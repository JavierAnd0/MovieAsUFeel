"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useIsPresent } from "framer-motion";
import Icon from "@/components/ui/Icon";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import MovieDetailContent from "@/components/movie/MovieDetailContent";
import { preferredRegion } from "@/components/movie/WhereToWatch";
import { trackFocus } from "@/components/movie/focus";
import type { MovieDetail } from "@/lib/tmdb/movieDetail";

type Props = {
  movieId: number | null;
  onClose: () => void;
  /** Why it was recommended, when it comes from a selection. */
  blurb?: string;
};

function ModalInner({ movieId, onClose, blurb }: Props & { movieId: number }) {
  const [data, setData] = useState<MovieDetail | null>(null);
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [attempt, setAttempt] = useState(0);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const present = useIsPresent();

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    fetch(`/api/movie/${movieId}?region=${preferredRegion()}`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error(); return r.json(); })
      .then((d: MovieDetail) => { setData(d); setStatus("ready"); })
      .catch(() => { if (!controller.signal.aborted) setStatus("error"); });
    return () => controller.abort();
  }, [movieId, attempt]);

  // Lock page scroll, focus the dialog, restore focus on close.
  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const rescueFocus = trackFocus(previousFocus);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = prevOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
      else rescueFocus();
    };
  }, []);

  // The modal is a history entry, so the browser's Back closes it. Every way of
  // closing goes through that same Back, which leaves no entry behind.
  // `present` turns true again if the same film is reopened while it fades out.
  useEffect(() => {
    if (!present) return;
    closing.current = false;
    if (!window.history.state?.movieModal) window.history.pushState({ movieModal: true }, "");
  }, [present]);

  useEffect(() => {
    function onPopState() {
      closing.current = true;
      onClose();
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [onClose]);

  function close() {
    if (closing.current) return; // a second Escape would leave the page
    closing.current = true;
    window.history.back();
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
      // Keep Tab inside the dialog
      if (e.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled]), select, iframe");
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={status === "ready" ? undefined : "Ficha de la película"}
      aria-labelledby={status === "ready" ? "movie-detail-title" : undefined}
      className="fixed inset-0 z-[9000] overflow-y-auto bg-sala"
    >
      <div className="sticky top-0 z-30 flex justify-between p-4 sm:p-6">
        <button ref={closeRef} onClick={close} className="btn btn-ghost btn-sm bg-sala/60 backdrop-blur-md">
          <Icon name="back" size={16} /> Volver
        </button>
      </div>

      {status === "loading" && (
        <div className="grid h-[70vh] place-items-center text-laton"><LoadingSpinner size={36} /></div>
      )}

      {status === "error" && (
        <div className="grid h-[70vh] place-items-center px-6 text-center">
          <div>
            <p className="text-pantalla">No se pudo cargar la ficha de esta película.</p>
            <button onClick={() => { closeRef.current?.focus(); setAttempt(a => a + 1); }} className="btn btn-ghost mt-4">Reintentar</button>
          </div>
        </div>
      )}

      {status === "ready" && data && (
        <MovieDetailContent data={data} blurb={blurb}>
          {/* Replaces the modal's history entry, so Back returns to the page underneath */}
          <Link href={`/pelicula/${data.id}`} replace className="btn btn-ghost">Ver página de la película</Link>
        </MovieDetailContent>
      )}
    </div>
  );
}

export default function MovieDetailModal({ movieId, onClose, blurb }: Props) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {movieId !== null && (
        <motion.div
          key={`modal-${movieId}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-[9000]"
        >
          <ModalInner movieId={movieId} onClose={onClose} blurb={blurb} />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
