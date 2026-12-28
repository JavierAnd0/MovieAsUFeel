"use client";

import { useSyncExternalStore } from "react";

/**
 * Films the user marked as "Ya la vi". Letterboxd's RSS only carries recent
 * diary entries, so this covers everything watched before that.
 */
const KEY = "movieasufeel_seen";
const EMPTY: number[] = [];

const listeners = new Set<() => void>();
let ids: number[] | null = null;

/** Most recently marked first. */
export function getSeenIds(): number[] {
  if (ids) return ids;
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    ids = Array.isArray(stored) ? stored.filter((id): id is number => Number.isInteger(id)) : [];
  } catch {
    ids = [];
  }
  return ids;
}

function toggle(id: number) {
  const current = getSeenIds();
  ids = current.includes(id) ? current.filter((x) => x !== id) : [id, ...current];
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // Private mode or storage full: the in-memory copy still serves this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      ids = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useSeen() {
  return { seenIds: useSyncExternalStore(subscribe, getSeenIds, () => EMPTY), toggle };
}
