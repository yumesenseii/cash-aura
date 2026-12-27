"use client";

import { BottomNav } from "@/components/BottomNav";
import { CashoraProvider, useCashora } from "@/context/CashoraContext";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export default function AppShellLayout({ children }: { children: ReactNode }) {
  return (
    <CashoraProvider>
      <Shell>{children}</Shell>
    </CashoraProvider>
  );
}

function Shell({ children }: { children: ReactNode }) {
  const { ready } = useCashora();
  const pathname = usePathname();
  const hideNav = pathname?.includes("/onboarding");

  // Saved entries load in a blink; show the brand colour until then.
  if (!ready) {
    return (
      <p className="flex min-h-[100dvh] items-center justify-center text-2xl font-bold text-white">
        Cashora
      </p>
    );
  }

  return (
    <div
      className={`${hideNav ? "app-plain" : "app-atmosphere"} min-h-[100dvh] text-[var(--color-deep)]`}
    >
      <div className="status-strip" />
      <div
        className="relative z-[1] mx-auto min-h-[100dvh] max-w-md px-4 pt-[calc(0.75rem+env(safe-area-inset-top))]"
        style={{
          paddingBottom: hideNav
            ? "max(1.5rem, env(safe-area-inset-bottom))"
            : "calc(6.5rem + env(safe-area-inset-bottom))",
        }}
      >
        {/* A new key per screen replays the entrance. */}
        <div key={pathname}>{children}</div>
      </div>
      {!hideNav && <BottomNav />}
    </div>
  );
}
