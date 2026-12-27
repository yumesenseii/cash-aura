"use client";

import { useEffect, useRef, useState } from "react";
import { formatPeso } from "@/lib/utils";

const DURATION = 700;

/** Counts from the last amount to the new one. */
export function AnimatedPeso({ amount }: { amount: number }) {
  const [shown, setShown] = useState(amount);
  const last = useRef(0);

  useEffect(() => {
    const from = last.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let start = 0;
    let frame = 0;
    const step = (now: number) => {
      start ||= now;
      const t = still ? 1 : Math.min(1, (now - start) / DURATION);
      const value =
        t === 1
          ? amount
          : Math.round(from + (amount - from) * (1 - (1 - t) ** 3));
      last.current = value;
      setShown(value);
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [amount]);

  return formatPeso(shown);
}
