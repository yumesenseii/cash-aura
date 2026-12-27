"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CashoraAvatar } from "@/components/CashoraMark";
import { AnimatedPeso } from "@/components/ui/AnimatedPeso";
import { useCashora } from "@/context/CashoraContext";

export type HeroStat = { label: string; value: string };

/** The header every screen shares: title, main number, then three details. */
export function PageHero({
  title,
  sub,
  action,
  label,
  amount,
  note,
  stats,
  children,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
  label?: string;
  amount?: number;
  note?: string;
  stats?: HeroStat[];
  children?: ReactNode;
}) {
  return (
    <header className="hero space-y-4">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold tracking-tight">
            {title}
          </h1>
          {sub && <p className="text-sm text-white/85">{sub}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          <ProfileLink />
        </div>
      </div>
      {amount !== undefined && (
        <div>
          <p className="text-sm text-white/90">{label}</p>
          <p className="text-[2.75rem] font-bold leading-tight tracking-tight tabular-nums">
            <AnimatedPeso amount={amount} />
          </p>
          {note && <p className="text-sm text-white/90">{note}</p>}
        </div>
      )}
      {children}
      {stats && <HeroStats stats={stats} />}
    </header>
  );
}

export function HeroStats({ stats }: { stats: HeroStat[] }) {
  return (
    <dl className="glass grid grid-cols-3 rounded-2xl py-3">
      {stats.map((stat, i) => (
        <div
          key={stat.label}
          className={`min-w-0 px-3 ${i ? "border-l border-white/20" : ""}`}
        >
          <dt className="text-[13px] leading-snug text-white/90">
            {stat.label}
          </dt>
          <dd className="text-[17px] font-semibold tabular-nums">
            {stat.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function ProfileLink() {
  const { state } = useCashora();
  const onProfile = usePathname() === "/app/profile";
  const initial = state.prefs.name.trim()[0];
  return (
    <Link
      href="/app/profile"
      aria-label="Profile"
      aria-current={onProfile ? "page" : undefined}
      className={`flex h-11 w-11 items-center justify-center rounded-full font-semibold ${
        onProfile ? "bg-white text-[var(--color-deep)]" : "glass"
      }`}
    >
      {initial ? initial.toUpperCase() : <CashoraAvatar size={44} />}
    </Link>
  );
}

/** Class for the white button in a header. */
export const heroAction =
  "min-h-11 cursor-pointer rounded-xl bg-white px-4 text-sm font-semibold text-[var(--color-deep)]";
