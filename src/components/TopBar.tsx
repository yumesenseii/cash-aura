"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCashora } from "@/context/CashoraContext";

export function TopBar() {
  const { state } = useCashora();
  const onProfile = usePathname() === "/app/profile";
  const initial = (state.prefs.name.trim()[0] || "C").toUpperCase();

  return (
    <div className="mb-3 flex items-center justify-between text-white">
      <Link href="/app" className="py-2 text-lg font-bold">
        Cashora
      </Link>
      <Link
        href="/app/profile"
        aria-label="Profile"
        aria-current={onProfile ? "page" : undefined}
        className={`flex h-11 w-11 items-center justify-center rounded-full font-semibold ${
          onProfile
            ? "bg-white text-[var(--color-deep)]"
            : "bg-white/15 text-white"
        }`}
      >
        {initial}
      </Link>
    </div>
  );
}
