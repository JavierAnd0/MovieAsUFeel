"use client";

import Link from "next/link";
import Icon from "@/components/ui/Icon";
import LoadingSpinner from "@/components/ui/LoadingSpinner";
import ShareButton from "@/components/movie/ShareButton";
import { MOOD_META, joinSpanish } from "@/lib/mood/moodMap";
import { gel } from "@/lib/mood/moodColors";
import type { MoodCategory } from "@/types/mood";
import type { TasteProfile } from "@/types/letterboxd";

type Props = {
  /** False when the visitor opened somebody else's link. */
  own: boolean;
  profile: TasteProfile;
  moods: MoodCategory[];
  freeText: string;
  newCount: number;
  onMore: () => void;
  moreLoading: boolean;
};

export default function ResultsHeader({ own, profile, moods, freeText, newCount, onMore, moreLoading }: Props) {
  const title = `Una noche de ${joinSpanish(moods.map(m => MOOD_META[m].night))}`;
  const films = `${newCount} ${newCount === 1 ? "película" : "películas"}`;
  const chosen = newCount === 1 ? "elegida" : "elegidas";

  return (
    <header className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <ul className="mb-4 flex flex-wrap gap-2" aria-label="Estados de ánimo elegidos">
          {moods.map(m => (
            <li key={m} className="chip" style={{ borderColor: gel(m, 0.45), color: gel(m, 1), background: gel(m, 0.08) }}>
              <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: gel(m, 1), boxShadow: `0 0 8px ${gel(m, 0.8)}` }} />
              {MOOD_META[m].label}
            </li>
          ))}
        </ul>
        {!own && (
          <p className="mb-2 text-sm font-medium text-laton">
            {profile.username ? `La selección de @${profile.username}` : "Una selección compartida"}
          </p>
        )}
        <h1 className="font-display text-pantalla" style={{ fontSize: "clamp(44px, 6.5vw, 92px)" }}>
          {title}
        </h1>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-humo">
          {!own
            ? `${films} ${chosen} a partir de ${profile.username ? "su diario de Letterboxd" : "las películas favoritas de otra persona"}.`
            : profile.username
            ? `${films} que no has visto, ${chosen} a partir de las ${profile.filmCount} de tu diario de Letterboxd (@${profile.username}).`
            : `${films} ${chosen} a partir de tus favoritas.`}
          {freeText && <> Teniendo en cuenta: <span className="text-pantalla/80">«{freeText}»</span>.</>}
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap gap-2">
        <ShareButton title={title} text={`${title}: películas elegidas por MovieAsUFeel`} className="btn-sm" />
        <button onClick={onMore} aria-disabled={moreLoading} className="btn btn-ghost btn-sm aria-disabled:opacity-40">
          {moreLoading ? <LoadingSpinner size={15} /> : <Icon name="refresh" size={15} />}
          {moreLoading ? "Buscando" : "Ver otras"}
        </button>
        <Link href="/" className={`btn btn-sm ${own ? "btn-ghost" : "btn-primary"}`}>
          {own ? "Cambiar estado de ánimo" : "Haz la tuya"}
        </Link>
      </div>
    </header>
  );
}
