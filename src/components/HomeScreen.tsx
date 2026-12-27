"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AddExpenseModal } from "@/components/AddExpenseModal";
import { AddSavingsModal } from "@/components/AddSavingsModal";
import { CashTimeline } from "@/components/CashTimeline";
import { HomePayments } from "@/components/HomePayments";
import { SafeWallet } from "@/components/SafeWallet";
import { DailyCashCheck } from "@/components/DailyCashCheck";
import { StartingCashModal } from "@/components/StartingCashModal";
import { Modal } from "@/components/Modal";
import { RingProgress } from "@/components/ui/RingProgress";
import { Surface } from "@/components/ui/Surface";
import { useCashora } from "@/context/CashoraContext";
import { COPY, HOME_TIPS } from "@/lib/content";
import {
  formatPeso,
  goalRemaining,
  greetingForNow,
  isEveningForCheck,
  progressCopy,
  progressPercent,
  tipForToday,
} from "@/lib/utils";

export function HomeScreen() {
  const router = useRouter();
  const {
    ready,
    state,
    today,
    addExpense,
    addSavings,
    setStartingCash,
    updatePrefs,
  } = useCashora();
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [savingsOpen, setSavingsOpen] = useState(false);
  const [startingOpen, setStartingOpen] = useState(false);
  const [savingsFirstOpen, setSavingsFirstOpen] = useState(false);
  // "Later" hides the check for now; "done" is saved for the whole day.
  const [checkSnoozedOn, setCheckSnoozedOn] = useState("");

  useEffect(() => {
    if (!ready) return;
    if (!state.prefs.onboardingComplete) {
      router.replace("/app/onboarding");
    }
  }, [ready, state.prefs.onboardingComplete, router]);

  if (!ready) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-[var(--color-deep)]/75">
        Loading…
      </div>
    );
  }

  const percent = progressPercent(today.starting, today.spent, today.saved);
  const showCheck =
    state.prefs.dailyCheckEnabled &&
    today.hasDay &&
    isEveningForCheck(state.prefs.dailyCheckTime) &&
    state.prefs.dailyCheckDoneOn !== today.dayId &&
    checkSnoozedOn !== today.dayId;
  const activeGoal = state.goals[0];
  const goalPct = activeGoal
    ? Math.min(
        100,
        Math.round((activeGoal.currentSaved / activeGoal.targetAmount) * 100) ||
          0
      )
    : 0;
  const logCount = today.txs.filter((t) => t.type !== "starting").length;
  const tip = tipForToday(HOME_TIPS);

  function handleStartingSubmit(amount: number) {
    const wasNew = !today.hasDay;
    setStartingCash(amount);
    if (wasNew) setSavingsFirstOpen(true);
  }

  return (
    <div className="space-y-4">
      <section className="blue-field space-y-4 pb-6">
        <h1 className="text-xl font-semibold leading-snug">
          {greetingForNow(state.prefs.name)}
        </h1>
        {today.hasDay && (
          <>
            <SafeWallet
              amount={today.safeToSpend}
              label={COPY.safeToSpend}
              note={progressCopy(percent)}
            />
            <dl className="grid grid-cols-3 gap-2">
              {[
                [COPY.startingCash, today.starting],
                [COPY.spent, today.spent],
                [COPY.saved, today.saved],
              ].map(([name, value]) => (
                <div key={name}>
                  <dt className="text-sm text-white/85">{name}</dt>
                  <dd className="text-lg font-semibold tabular-nums">
                    {formatPeso(Number(value))}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setExpenseOpen(true)}
                className="min-h-13 cursor-pointer rounded-2xl bg-white py-3.5 font-semibold text-[var(--color-brown)]"
              >
                {COPY.addExpense}
              </button>
              <button
                type="button"
                onClick={() => setSavingsOpen(true)}
                className="min-h-13 cursor-pointer rounded-2xl border-[1.5px] border-[var(--color-soft)] py-3.5 font-semibold text-white"
              >
                {COPY.addSavings}
              </button>
            </div>
          </>
        )}
      </section>

      <DailyCashCheck
        open={showCheck}
        onDone={() => updatePrefs({ dailyCheckDoneOn: today.dayId })}
        onLater={() => setCheckSnoozedOn(today.dayId)}
        onAddExpense={() => {
          setCheckSnoozedOn(today.dayId);
          setExpenseOpen(true);
        }}
      />

      {!today.hasDay ? (
        <Surface className="fade-up p-6 text-center">
          <div
            className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl text-2xl font-bold text-white shadow-[var(--shadow-lift)]"
            style={{ background: "var(--grad-hero)" }}
          >
            ₱
          </div>
          <p className="text-lg font-semibold text-[var(--color-deep)]">
            {COPY.emptyHomeTitle}
          </p>
          <p className="mt-2 text-sm text-[var(--color-deep)]/75">
            {COPY.emptyHomeBody}
          </p>
          <p className="mt-3 text-sm italic text-[var(--color-brown)]">
            Wait, saan napunta yung ₱500?
          </p>
          <p className="mt-4 rounded-2xl bg-[var(--color-mist)]/60 px-3 py-2 text-left text-[13px] leading-relaxed text-[var(--color-deep)]/75">
            {tip}
          </p>
          <button
            type="button"
            onClick={() => setStartingOpen(true)}
            className="btn-save mt-5 w-full cursor-pointer rounded-2xl py-3.5 font-semibold text-white"
          >
            {COPY.setStartingCash}
          </button>
        </Surface>
      ) : null}

      {!today.hasDay ? (
        <HomePayments />
      ) : (
        <>
          <HomePayments />

          <Surface className="fade-up p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-[var(--color-deep)]">
                {COPY.activeGoal}
              </p>
              <Link
                href="/app/goals"
                className="cursor-pointer text-[13px] font-semibold text-[var(--color-deep)]/75 underline-offset-2 hover:underline"
              >
                See all
              </Link>
            </div>
            {activeGoal ? (
              <div className="mt-3 flex items-center gap-3">
                <RingProgress
                  percent={goalPct}
                  size={64}
                  stroke={7}
                  label={`${goalPct}%`}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-[var(--color-deep)]">
                    {activeGoal.name}
                  </p>
                  <p className="mt-0.5 text-sm text-[var(--color-deep)]/75">
                    {formatPeso(activeGoal.currentSaved)} of{" "}
                    {formatPeso(activeGoal.targetAmount)}
                  </p>
                  <p className="mt-1 text-[13px] text-[var(--color-deep)]/75">
                    {formatPeso(goalRemaining(activeGoal))} {COPY.remaining}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-2">
                <p className="text-sm text-[var(--color-deep)]/75">
                  {COPY.noActiveGoal}
                </p>
                <Link
                  href="/app/goals"
                  className="btn-save mt-3 inline-flex cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold text-white"
                >
                  {COPY.createGoal}
                </Link>
              </div>
            )}
          </Surface>

          <Surface className="fade-up p-4">
            <p className="text-sm leading-relaxed text-[var(--color-deep)]/75">
              {tip}
            </p>
          </Surface>

          <Surface className="fade-up p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-[var(--color-deep)]">
                {COPY.timelineTitle}
                <span className="block text-sm font-normal text-[var(--color-deep)]/75">
                  {logCount} {logCount === 1 ? "entry" : "entries"} today
                </span>
              </h2>
              <button
                type="button"
                onClick={() => setStartingOpen(true)}
                className="cursor-pointer rounded-xl bg-[var(--color-mist)] px-2.5 py-1 text-[13px] font-semibold text-[var(--color-deep)] transition hover:bg-[var(--color-soft)]/30"
              >
                Edit start
              </button>
            </div>
            <CashTimeline
              transactions={today.txs}
              currentCash={today.currentCash}
            />
          </Surface>
        </>
      )}

      <AddExpenseModal
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        onSubmit={addExpense}
      />
      <AddSavingsModal
        open={savingsOpen}
        onClose={() => setSavingsOpen(false)}
        goals={state.goals}
        onSubmit={addSavings}
      />
      <StartingCashModal
        open={startingOpen}
        onClose={() => setStartingOpen(false)}
        onSubmit={handleStartingSubmit}
        committed={today.spent + today.saved}
        initialAmount={
          today.hasDay
            ? today.starting
            : state.prefs.defaultStartingCash || 500
        }
      />
      <Modal
        open={savingsFirstOpen}
        title={COPY.savingsFirstTitle}
        onClose={() => setSavingsFirstOpen(false)}
      >
        <p className="mb-4 text-sm text-[var(--color-deep)]/75">
          {COPY.savingsFirstBody}
        </p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setSavingsFirstOpen(false);
              setSavingsOpen(true);
            }}
            className="btn-save w-full cursor-pointer rounded-2xl py-3.5 font-semibold text-white"
          >
            Yes, save first
          </button>
          <button
            type="button"
            onClick={() => setSavingsFirstOpen(false)}
            className="w-full cursor-pointer rounded-2xl bg-[var(--color-mist)] py-3 font-medium text-[var(--color-deep)] transition hover:opacity-90"
          >
            Skip for now
          </button>
        </div>
      </Modal>
    </div>
  );
}
