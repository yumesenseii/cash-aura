"use client";

import { BottomNav } from "@/components/BottomNav";
import { Intro, useIntro } from "@/components/Intro";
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
  const intro = useIntro();

  // Saved entries load behind the intro, so nothing shows half-filled.
  return (
    <>
      {ready && intro.revealed && <Screen>{children}</Screen>}
      {!intro.done && <Intro onLeave={intro.onLeave} />}
    </>
  );
}

function Screen({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hideNav = pathname?.includes("/onboarding");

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
