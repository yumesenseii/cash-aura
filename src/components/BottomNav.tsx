"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCashora } from "@/context/CashoraContext";
import { NAV } from "@/lib/content";
import { needsAttention } from "@/lib/payments";

function IconHome({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.18 : 0}
      />
    </svg>
  );
}

function IconHistory({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 8v4.5L15 15"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {active && <circle cx="12" cy="12" r="2" fill="currentColor" />}
    </svg>
  );
}

function IconGoals({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.8" />
      <circle
        cx="12"
        cy="12"
        r="1.5"
        fill={active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

function IconInsights({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 19V11M10 19V7M15 19v-5M20 19V5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity={active ? 1 : 0.9}
      />
    </svg>
  );
}

function IconPayments({ active }: { active: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1ZM8 3.5v4M16 3.5v4M4 11h16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={active ? "currentColor" : "none"}
        fillOpacity={active ? 0.16 : 0}
      />
    </svg>
  );
}

const ICONS = {
  home: IconHome,
  history: IconHistory,
  goals: IconGoals,
  insights: IconInsights,
  payments: IconPayments,
} as const;

function isActive(href: string, pathname: string) {
  return href === "/app" ? pathname === href : pathname.startsWith(href);
}

export function BottomNav() {
  const pathname = usePathname();
  const { ready, state, today } = useCashora();
  const dueSoon = ready
    ? state.payments.filter((p) => needsAttention(p, today.dayId)).length
    : 0;

  const activeIndex = NAV.findIndex((item) => isActive(item.href, pathname));

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 rounded-t-3xl bg-white/95 shadow-[0_-6px_24px_rgba(12,44,77,0.1)] backdrop-blur-lg"
      style={{ paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))" }}
    >
      <ul className="relative mx-auto flex max-w-md items-stretch px-2 pt-2">
        <li
          aria-hidden
          className="nav-pill pointer-events-none absolute bottom-0 left-2 top-2 rounded-2xl p-0.5"
          style={{
            width: "calc((100% - 1rem) / 5)",
            transform: `translateX(${Math.max(activeIndex, 0) * 100}%)`,
            opacity: activeIndex < 0 ? 0 : 1,
          }}
        >
          <span
            className="block h-full rounded-2xl"
            style={{ background: "var(--grad-blue)" }}
          />
        </li>
        {NAV.map((item) => {
          const active = isActive(item.href, pathname);
          const Icon = ICONS[item.id];
          return (
            <li key={item.id} className="relative min-w-0 flex-1">
              <Link
                href={item.href}
                className={`flex cursor-pointer flex-col items-center gap-0.5 px-0 py-2 text-[12.5px] font-semibold ${
                  active ? "text-white" : "text-[var(--color-deep)]/75"
                }`}
              >
                <span className="relative">
                  <Icon active={active} />
                  {item.id === "payments" && dueSoon > 0 && (
                    <span
                      aria-hidden
                      className="absolute -right-2.5 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#a0561f] px-1 text-[12px] font-bold leading-none text-white ring-2 ring-white"
                    >
                      {dueSoon}
                    </span>
                  )}
                </span>
                <span>
                  {item.label}
                  {item.id === "payments" && dueSoon > 0 && (
                    <span className="sr-only">, {dueSoon} due soon</span>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
