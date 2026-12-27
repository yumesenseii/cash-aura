"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { CashoraAvatar } from "@/components/CashoraMark";
import { AnimatedPeso } from "@/components/ui/AnimatedPeso";
import { Surface } from "@/components/ui/Surface";
import { useCashora } from "@/context/CashoraContext";

export type HeroStat = { label: string; value: string };

/** The top every screen shares: title, then its main number and details. */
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
    <header className="mb-5 space-y-5">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-[1.65rem] font-bold leading-tight tracking-tight">
            {title}
          </h1>
          {sub && <p className="text-sm text-[var(--color-deep)]/75">{sub}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          <ProfileLink />
        </div>
      </div>
      {children}
      {amount !== undefined ? (
        <section className="summary-card fade-up rounded-2xl p-5">
          <p className="text-sm text-white/90">{label}</p>
          <p className="text-[2.6rem] font-bold leading-tight tracking-tight tabular-nums">
            <AnimatedPeso amount={amount} />
          </p>
          {note && <p className="text-sm text-white/90">{note}</p>}
          {stats && (
            <Stats
              stats={stats}
              className="mt-4 border-t border-white/25 pt-4"
              labelClass="text-white/90"
            />
          )}
        </section>
      ) : (
        stats && (
          <Surface>
            <Stats stats={stats} labelClass="text-[var(--color-deep)]/75" />
          </Surface>
        )
      )}
    </header>
  );
}

function Stats({
  stats,
  className = "",
  labelClass,
}: {
  stats: HeroStat[];
  className?: string;
  labelClass: string;
}) {
  return (
    <dl className={`grid grid-cols-3 gap-3 ${className}`}>
      {stats.map((stat) => (
        <div key={stat.label} className="min-w-0">
          <dt className={`text-[13px] leading-snug ${labelClass}`}>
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
        initial ? "bg-[image:var(--grad-blue)] text-white" : ""
      } ${onProfile ? "ring-2 ring-[#2470ab] ring-offset-2" : ""}`}
    >
      {initial ? initial.toUpperCase() : <CashoraAvatar size={44} />}
    </Link>
  );
}

/** Class for the main button beside a page title. */
export const heroAction =
  "btn-save min-h-11 cursor-pointer rounded-xl px-4 text-sm font-semibold text-white";
