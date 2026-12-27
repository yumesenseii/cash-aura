import Link from "next/link";
import { CashoraAvatar } from "@/components/CashoraMark";
import { SafeWallet } from "@/components/SafeWallet";
import { COPY, PRODUCT } from "@/lib/content";

export default function LandingPage() {
  return (
    <main className="app-atmosphere min-h-[100dvh] text-[var(--color-deep)]">
      <div
        className="relative z-[1] mx-auto flex min-h-[100dvh] max-w-md flex-col px-5"
        style={{
          paddingTop: "max(2rem, env(safe-area-inset-top))",
          paddingBottom: "max(2rem, env(safe-area-inset-bottom))",
        }}
      >
        <div className="flex flex-1 flex-col">
          <section>
            <div className="flex items-center gap-4">
              <CashoraAvatar size={72} animated />
              <h1 className="text-[2.75rem] font-bold tracking-tight">
                {PRODUCT.name}
              </h1>
            </div>
            <p className="mt-3 text-xl font-semibold leading-snug">
              {COPY.landingHeadline}
            </p>
            <p className="mb-6 mt-3 text-[var(--color-deep)]/75">
              {COPY.landingBody}
            </p>
            <SafeWallet amount={1270} label="Safe to Spend" note="Example" />
          </section>

          <ul className="mt-6 divide-y divide-[var(--color-tan)] font-medium">
            {[
              "Know what you can still spend today",
              "Remember loans and bills before they are due",
              "Set money aside a little each day",
            ].map((item) => (
              <li key={item} className="py-3">
                {item}
              </li>
            ))}
          </ul>

          <Link
            href="/app"
            className="btn-save mt-8 flex w-full cursor-pointer items-center justify-center rounded-2xl py-4 text-center text-base font-semibold text-white"
          >
            {COPY.openApp}
          </Link>

          <p className="mt-3 text-center text-[13px] text-[var(--color-deep)]/75">
            Free · No bank account needed · {PRODUCT.safariNote}
          </p>

          <section className="surface-card mt-10 rounded-2xl p-5">
            <h2 className="text-lg font-semibold text-[var(--color-deep)]">
              {COPY.installTitle}
            </h2>
            <p className="mt-1 text-sm text-[var(--color-deep)]/75">
              Scan a QR to this page, then add Cashora to your Home Screen.
            </p>
            <ol className="mt-4 space-y-3">
              {COPY.installSteps.map((step, i) => (
                <li key={step} className="flex gap-3 text-sm">
                  <span
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-[13px] font-bold text-white"
                    style={{ background: "var(--grad-hero)" }}
                  >
                    {i + 1}
                  </span>
                  <span className="pt-1 text-[var(--color-deep)]">{step}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-[13px] text-[var(--color-deep)]/75">
              {PRODUCT.privacy}
            </p>
          </section>

          <p className="mt-auto pt-10 text-center text-sm italic text-[var(--color-deep)]/75">
            {PRODUCT.sticky}
          </p>
        </div>
      </div>
    </main>
  );
}
