"use client";

import Icon from "@/components/ui/Icon";
import { useSeen } from "@/lib/client/seen";

type Props = {
  movie: { tmdbId: number; title: string };
  /** "icon" sits over a poster; "full" is a labelled button. */
  variant?: "icon" | "full";
  className?: string;
};

export default function SeenButton({ movie, variant = "icon", className = "" }: Props) {
  const { seenIds, toggle } = useSeen();
  const seen = seenIds.includes(movie.tmdbId);

  if (variant === "full") {
    return (
      <button
        onClick={() => toggle(movie.tmdbId)}
        aria-pressed={seen}
        className={`btn ${seen ? "border border-butaca-claro/50 bg-butaca/25 text-pantalla hover:bg-butaca/35" : "btn-ghost"} ${className}`}
      >
        <Icon name="check" size={16} className={seen ? "text-butaca-claro" : ""} />
        Ya la vi
      </button>
    );
  }

  return (
    <button
      onClick={() => toggle(movie.tmdbId)}
      aria-pressed={seen}
      aria-label={`Ya vi ${movie.title}`}
      title={seen ? "Quitar de vistas" : "Ya la vi"}
      className={`grid size-9 place-items-center rounded-full border backdrop-blur-md transition-colors ${
        seen
          ? "border-butaca-claro/60 bg-butaca/80 text-pantalla"
          : "border-linea-fuerte bg-sala/70 text-pantalla hover:bg-sala/90"
      } ${className}`}
    >
      <Icon name="check" size={16} />
    </button>
  );
}
