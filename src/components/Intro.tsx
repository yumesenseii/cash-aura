"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CashoraAvatar } from "@/components/CashoraMark";
import { COPY, PRODUCT } from "@/lib/content";

const KEY = "cashora_intro_seen";
const listeners = new Set<() => void>();
let seen: boolean | null = null;

function introSeen(): boolean {
  if (seen === null) {
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {
      seen = false;
    }
  }
  return seen;
}

function finishIntro() {
  seen = true;
  try {
    sessionStorage.setItem(KEY, "1");
  } catch {
    // Without storage it just plays again next time.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Plays once each time the app is opened, not on every screen or refresh.
 * `revealed` turns true as it starts to fade, so the screen behind it can
 * make its entrance.
 */
export function useIntro() {
  const done = useSyncExternalStore(subscribe, introSeen, () => false);
  const [leaving, setLeaving] = useState(false);
  return { done, revealed: done || leaving, onLeave: () => setLeaving(true) };
}

export function Intro({ onLeave }: { onLeave: () => void }) {
  // Never leave anyone stuck here if the animation can't run.
  useEffect(() => {
    const timer = window.setTimeout(finishIntro, 3500);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <button
      type="button"
      aria-label="Cashora. Skip intro"
      onClick={finishIntro}
      onAnimationStart={(e) => {
        if (e.animationName === "intro-out") onLeave();
      }}
      onAnimationEnd={(e) => {
        if (e.animationName === "intro-out") finishIntro();
      }}
      className="intro"
    >
      <CashoraAvatar size={208} animated />
      <span className="intro-name mt-7 text-4xl font-bold tracking-tight">
        {PRODUCT.name}
      </span>
      <span className="intro-line mt-1 text-base text-[var(--color-deep)]/75">
        {COPY.landingHeadline}
      </span>
    </button>
  );
}
