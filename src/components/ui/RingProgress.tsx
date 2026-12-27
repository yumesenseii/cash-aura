import type { CSSProperties } from "react";

type RingProgressProps = {
  percent: number;
  size?: number;
  stroke?: number;
  label?: string;
  sublabel?: string;
  tone?: "soft" | "brown" | "deep";
  inverted?: boolean;
  small?: boolean;
};

const TONES = {
  soft: "#2f78b7",
  brown: "#87532f",
  deep: "#143f66",
};

export function RingProgress({
  percent,
  size = 112,
  stroke = 10,
  label,
  sublabel,
  tone = "soft",
  inverted = false,
  small = false,
}: RingProgressProps) {
  const p = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (p / 100) * c;
  const color = inverted ? "#fffdf8" : TONES[tone];
  const track = inverted ? "rgba(255,253,248,0.22)" : "#e4eef8";

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={track}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="ring-in"
          style={{ "--ring": c } as CSSProperties}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`${small ? "text-[12px]" : "text-lg"} font-bold tabular-nums ${
            inverted ? "text-white" : "text-[var(--color-deep)]"
          }`}
        >
          {label ?? `${Math.round(p)}%`}
        </span>
        {sublabel && (
          <span
            className={`text-[13px] ${
              inverted ? "text-white/85" : "text-[var(--color-deep)]/75"
            }`}
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}
