"use client";

import { useState } from "react";
import { formatDayLabel, formatPeso } from "@/lib/utils";

type Day = { dayId: string; label: string; spent: number; saved: number };

const SERIES = [
  { key: "spent", name: "Spent", color: "#b0602a" },
  { key: "saved", name: "Saved", color: "#2470ab" },
] as const;

/** Two bars a day. Tapping a day shows its exact amounts. */
export function WeekChart({ points }: { points: Day[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const day =
    points.find((p) => p.dayId === picked) ?? points[points.length - 1];
  const max = Math.max(1, ...points.flatMap((p) => [p.spent, p.saved]));

  return (
    <div>
      <div className="mb-4 rounded-xl bg-[var(--color-mist)]/60 px-4 py-3">
        <p className="text-sm font-semibold">{formatDayLabel(day.dayId)}</p>
        <dl className="mt-1 grid grid-cols-2 gap-3">
          {SERIES.map((series) => (
            <div key={series.key} className="flex items-center gap-2 text-sm">
              <span
                aria-hidden
                className="h-3 w-3 shrink-0 rounded-[3px]"
                style={{ background: series.color }}
              />
              <dt>{series.name}</dt>
              <dd className="font-semibold tabular-nums">
                {formatPeso(day[series.key])}
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="grid grid-cols-7">
        {points.map((p, i) => {
          const active = p.dayId === day.dayId;
          return (
            <button
              key={p.dayId}
              type="button"
              aria-pressed={active}
              aria-label={`${formatDayLabel(p.dayId)}: spent ${formatPeso(p.spent)}, saved ${formatPeso(p.saved)}`}
              onClick={() => setPicked(p.dayId)}
              className={`cursor-pointer rounded-xl px-1 pb-2 pt-3 text-[13px] ${
                active ? "bg-[var(--color-mist)]/60 font-semibold" : ""
              }`}
            >
              <span className="flex h-32 items-end justify-center gap-0.5 border-b border-[#c9d6e2]">
                {SERIES.map((series) =>
                  p[series.key] > 0 ? (
                    <span
                      key={series.key}
                      className="bar-up w-3 rounded-t-[4px]"
                      style={{
                        height: `${Math.max(3, (p[series.key] / max) * 100)}%`,
                        background: series.color,
                        animationDelay: `${i * 45}ms`,
                      }}
                    />
                  ) : null,
                )}
              </span>
              <span className="mt-1.5 block">{p.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
