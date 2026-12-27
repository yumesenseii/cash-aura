import { useSyncExternalStore } from "react";
import { todayId } from "./utils";

/**
 * A clock the screens can follow, so an app left open overnight moves on to
 * the new day by itself.
 */
const listeners = new Set<() => void>();
const CHECK_EVERY_MS = 15_000;

/** Ask every screen to check the time now. */
export function tickClock() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const timer = window.setInterval(listener, CHECK_EVERY_MS);
  // Timers pause while the phone is locked, so also check when the app returns.
  document.addEventListener("visibilitychange", listener);
  window.addEventListener("pageshow", listener);
  return () => {
    listeners.delete(listener);
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", listener);
    window.removeEventListener("pageshow", listener);
  };
}

function currentMinute(): string {
  const now = new Date();
  return `${todayId(now)}T${now.getHours()}:${now.getMinutes()}`;
}

/** Today's day id. Empty while the page is rendered on the server. */
export function useDayId(): string {
  // Following the minute also keeps the greeting and evening check current.
  return useSyncExternalStore(subscribe, currentMinute, () => "").slice(0, 10);
}
