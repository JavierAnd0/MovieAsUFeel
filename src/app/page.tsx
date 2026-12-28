"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import HeroStep from "@/components/onboarding/HeroStep";
import ConnectStep from "@/components/onboarding/ConnectStep";
import FavoritesStep from "@/components/onboarding/FavoritesStep";
import MoodStep from "@/components/onboarding/MoodStep";
import type { SearchResult } from "@/components/home/MovieSearch";
import {
  DRAFT_STORAGE_KEY, fetchFavoritesProfile, fetchProfile, forgetProfile, isStale, readSavedProfile,
  readSession, resultsHref, samePerson, saveProfile, writeSession,
} from "@/lib/client/session";
import { syncLetterboxdWatchlist } from "@/lib/client/watchlist";
import type { TasteProfile } from "@/types/letterboxd";
import type { MoodCategory } from "@/types/mood";

type Step = "hero" | "connect" | "favorites" | "mood";

type OnboardingDraft = {
  step: Step;
  username: string;
  profile: TasteProfile | null;
  /** Identifies people without Letterboxd; `favorites` has the same films with their titles. */
  favoriteIds: number[];
  favorites: SearchResult[];
  selectedMoods: MoodCategory[];
  freeText: string;
};

const MAX_MOODS = 3;

const stepTransition = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
  transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const },
};

/** The picked films, from the draft if it has them or else from the saved profile (which has no posters). */
function restoreFavorites(ids: number[], profile: TasteProfile | null, known: SearchResult[] = []): SearchResult[] {
  return ids.map(id =>
    known.find(f => f.id === id) ??
    { id, title: profile?.seeds.find(s => s.tmdbId === id)?.title ?? `Película ${id}`, year: "", posterPath: null }
  );
}

export default function HomePage() {
  const router = useRouter();

  const [step, setStep] = useState<Step>("hero");
  const [username, setUsername] = useState("");
  const [profile, setProfile] = useState<TasteProfile | null>(null);
  const [favorites, setFavorites] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedMoods, setSelectedMoods] = useState<MoodCategory[]>([]);
  const [freeText, setFreeText] = useState("");
  const [hydrated, setHydrated] = useState(false);
  const [resumed, setResumed] = useState(false);

  // Restore the visitor's profile and any onboarding in progress. A layout effect,
  // so a returning visitor never sees the hero painted first.
  useLayoutEffect(() => {
    const draft = readSession<Partial<OnboardingDraft>>(DRAFT_STORAGE_KEY);
    const saved = readSavedProfile();
    // The saved profile beats the draft's, which may be someone else's from a shared link.
    // A draft without one means the visitor was in the middle of changing it.
    const source = saved && (!draft || draft.profile)
      ? saved
      : { username: draft?.profile?.username ?? "", favoriteIds: draft?.favoriteIds ?? [], profile: draft?.profile ?? null };
    const initial = draft?.step ?? (saved ? "mood" : "hero");

    setProfile(source.profile);
    setUsername(source.username || (draft?.username ?? ""));
    setFavorites(source.favoriteIds.length > 0
      ? restoreFavorites(source.favoriteIds, source.profile, draft?.favorites)
      : draft?.favorites ?? []);
    setSelectedMoods(draft?.selectedMoods ?? []);
    setFreeText(draft?.freeText ?? "");
    setStep(initial);
    setResumed(initial !== "hero");
    setHydrated(true);
    // Keep Next's own fields: without them it reloads the page on Back
    window.history.replaceState({ ...window.history.state, step: initial }, "");

    if (!saved) return;
    if (saved.username) void syncLetterboxdWatchlist(saved.username);
    if (!isStale(saved)) return;
    (saved.username ? fetchProfile(saved.username) : fetchFavoritesProfile(saved.favoriteIds))
      .then(fresh => {
        // Skip it if the visitor changed or forgot their profile meanwhile
        const current = readSavedProfile();
        if (!current || !samePerson(current, saved)) return;
        saveProfile(fresh, saved.favoriteIds);
        setProfile(p => p && fresh);
      })
      .catch(() => {}); // the saved copy still works
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeSession(DRAFT_STORAGE_KEY, {
      step, username, profile, favoriteIds: profile?.username ? [] : favorites.map(f => f.id), favorites, selectedMoods, freeText,
    } satisfies OnboardingDraft);
  }, [hydrated, step, username, profile, favorites, selectedMoods, freeText]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  // Steps are browser history entries, so the browser's own Back and Forward move between them.
  const moved = useRef(false);
  function goTo(next: Step) {
    moved.current = true;
    setError(null);
    window.history.pushState({ ...window.history.state, step: next }, "");
    setStep(next);
  }
  useEffect(() => {
    function onPopState(e: PopStateEvent) {
      if (!e.state?.step) return;
      moved.current = true;
      setError(null);
      setStep(e.state.step);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Announce the new step to screen readers, but leave focus alone on first load
  const headingRef = useCallback((heading: HTMLHeadingElement | null) => {
    if (moved.current) heading?.focus({ preventScroll: true });
  }, []);

  async function load(request: () => Promise<TasteProfile>, onLoaded: (loaded: TasteProfile) => void) {
    setLoading(true);
    setError(null);
    try {
      const loaded = await request();
      setProfile(loaded);
      onLoaded(loaded);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cargar el perfil.");
    } finally {
      setLoading(false);
    }
  }

  function loadLetterboxd() {
    const trimmed = username.trim();
    if (!trimmed) return;
    void load(() => fetchProfile(trimmed), loaded => {
      setUsername(loaded.username);
      saveProfile(loaded);
      // In the background: the watchlist is ready by the time moods are picked
      void syncLetterboxdWatchlist(loaded.username, { force: true });
    });
  }

  function submitFavorites() {
    if (profile && !profile.username) { goTo("mood"); return; }
    const ids = favorites.map(f => f.id);
    void load(() => fetchFavoritesProfile(ids), loaded => {
      saveProfile(loaded, ids);
      goTo("mood");
    });
  }

  function forget() {
    forgetProfile();
    window.location.reload();
  }

  function toggleMood(mood: MoodCategory) {
    setSelectedMoods(current =>
      current.includes(mood)
        ? current.filter(m => m !== mood)
        : current.length < MAX_MOODS
        ? [...current, mood]
        : [...current.slice(1), mood]
    );
  }

  function showResults() {
    if (!profile || selectedMoods.length === 0) return;
    router.push(resultsHref({
      username: profile.username, favoriteIds: favorites.map(f => f.id), moods: selectedMoods, freeText,
    }));
  }

  // Forward can lead back to the moods after the profile was edited away
  const shown = step === "mood" && !profile ? "connect" : step;

  return (
    <main className="relative min-h-dvh overflow-x-clip">
      {/* A new key drops the server-rendered hero at once instead of animating it out */}
      <AnimatePresence key={resumed ? "resumed" : "first"} mode="wait">
        {shown === "hero" && (
          <motion.div key="hero" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
            <HeroStep
              onStart={() => goTo("connect")}
              returningUser={profile?.username}
              onContinue={() => goTo("mood")}
              headingRef={headingRef}
            />
          </motion.div>
        )}

        {shown === "connect" && (
          <motion.div key="connect" {...stepTransition}>
            <ConnectStep
              username={username}
              onUsernameChange={value => { setUsername(value); setProfile(null); setError(null); }}
              profile={profile?.username ? profile : null}
              loading={loading}
              error={error}
              onLoad={loadLetterboxd}
              onBack={() => goTo("hero")}
              onNext={() => goTo("mood")}
              onNoLetterboxd={() => goTo("favorites")}
              headingRef={headingRef}
            />
          </motion.div>
        )}

        {shown === "favorites" && (
          <motion.div key="favorites" {...stepTransition}>
            <FavoritesStep
              favorites={favorites}
              onChange={next => { setFavorites(next); setError(null); setProfile(p => (p?.username ? p : null)); }}
              loading={loading}
              error={error}
              onBack={() => goTo("connect")}
              onNext={submitFavorites}
              headingRef={headingRef}
            />
          </motion.div>
        )}

        {shown === "mood" && profile && (
          <motion.div key="mood" {...stepTransition}>
            <MoodStep
              username={profile.username}
              selected={selectedMoods}
              onToggle={toggleMood}
              freeText={freeText}
              onFreeTextChange={setFreeText}
              onBack={() => goTo(profile.username ? "connect" : "favorites")}
              onSubmit={showResults}
              onChangeProfile={() => goTo("connect")}
              onForget={forget}
              headingRef={headingRef}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </main>
  );
}
