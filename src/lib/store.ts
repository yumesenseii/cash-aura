import { clearState, loadState, saveState } from "./storage";
import { createEmptyState, type CashoraState } from "./types";

/**
 * Holds the app state outside React, so a save always works from the latest
 * data and every screen reads the same copy.
 */
const listeners = new Set<() => void>();
let current: CashoraState | null = null;

function emit() {
  listeners.forEach((listener) => listener());
}

export function subscribeState(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getState(): CashoraState {
  current ??= loadState();
  return current;
}

/** Nothing is loaded while the page is rendered on the server. */
export function getServerState(): null {
  return null;
}

export function updateState(updater: (prev: CashoraState) => CashoraState) {
  const prev = getState();
  const next = updater(prev);
  if (next === prev) return;
  current = next;
  saveState(next);
  emit();
}

export function resetState() {
  clearState();
  current = createEmptyState();
  emit();
}
