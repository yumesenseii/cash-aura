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
import { PageHero } from "@/components/PageHero";
import { SectionHead, Surface, textAction } from "@/components/ui/Surface";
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
  const activeGoal = state.goals.find((g) => !g.archivedAt);
  const goalPct = activeGoal
    ? Math.min(
        100,
        Math.round((activeGoal.currentSaved / activeGoal.targetAmount) * 100) ||
          0,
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
    <div>
      <PageHero
        title={greetingForNow(state.prefs.name).split("!")[0]}
        sub={new Date(`${today.dayId}T12:00:00`).toLocaleDateString("en-PH", {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
        stats={
          today.hasDay
            ? [
                { label: "Started with", value: formatPeso(today.starting) },
                { label: COPY.spent, value: formatPeso(today.spent) },
                { label: COPY.saved, value: formatPeso(today.saved) },
              ]
            : undefined
        }
      >
        {today.hasDay ? (
          <>
            <SafeWallet
              amount={today.safeToSpend}
              label={COPY.safeToSpend}
              note={progressCopy(percent)}
            />
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setExpenseOpen(true)}
                className="min-h-13 cursor-pointer rounded-2xl bg-white font-semibold text-[var(--color-brown)]"
              >
                {COPY.addExpense}
              </button>
              <button
                type="button"
                onClick={() => setSavingsOpen(true)}
                className="glass min-h-13 cursor-pointer rounded-2xl font-semibold"
              >
                {COPY.addSavings}
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <SafeWallet
              amount={0}
              label={COPY.emptyHomeTitle}
              note={COPY.emptyHomeBody}
            />
            <button
              type="button"
              onClick={() => setStartingOpen(true)}
              className="min-h-13 w-full cursor-pointer rounded-2xl bg-white font-semibold text-[var(--color-brown)]"
            >
              {COPY.setStartingCash}
            </button>
          </div>
        )}
      </PageHero>

      <div className="stagger space-y-4">
        <HomePayments />

        <DailyCashCheck
          open={showCheck}
          onDone={() => updatePrefs({ dailyCheckDoneOn: today.dayId })}
          onLater={() => setCheckSnoozedOn(today.dayId)}
          onAddExpense={() => {
            setCheckSnoozedOn(today.dayId);
            setExpenseOpen(true);
          }}
        />

        {today.hasDay && (
          <Surface>
            <SectionHead
              title={COPY.timelineTitle}
              sub={`${logCount} ${logCount === 1 ? "entry" : "entries"} today`}
              action={
                <button
                  type="button"
                  onClick={() => setStartingOpen(true)}
                  className={textAction}
                >
                  Edit start
                </button>
              }
            />
            <CashTimeline
              transactions={today.txs}
              currentCash={today.currentCash}
            />
          </Surface>
        )}

        <Surface>
          <SectionHead
            title={COPY.activeGoal}
            action={
              <Link href="/app/goals" className={textAction}>
                {activeGoal ? "See all" : COPY.createGoal}
              </Link>
            }
          />
          {activeGoal ? (
            <div className="flex items-center gap-4">
              <RingProgress
                percent={goalPct}
                size={64}
                stroke={7}
                label={`${goalPct}%`}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{activeGoal.name}</p>
                <p className="text-sm text-[var(--color-deep)]/75">
                  {formatPeso(activeGoal.currentSaved)} of{" "}
                  {formatPeso(activeGoal.targetAmount)}
                </p>
                <p className="text-sm text-[var(--color-deep)]/75">
                  {formatPeso(goalRemaining(activeGoal))} {COPY.remaining}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[var(--color-deep)]/75">
              {COPY.noActiveGoal}
            </p>
          )}
        </Surface>

        <p className="px-5 text-sm leading-relaxed text-[var(--color-deep)]/80">
          {tip}
        </p>
      </div>

      <AddExpenseModal
        open={expenseOpen}
        onClose={() => setExpenseOpen(false)}
        onSubmit={addExpense}
      />
      <AddSavingsModal
        open={savingsOpen}
        onClose={() => setSavingsOpen(false)}
        goals={state.goals.filter((g) => !g.archivedAt)}
        onSubmit={addSavings}
      />
      <StartingCashModal
        open={startingOpen}
        onClose={() => setStartingOpen(false)}
        onSubmit={handleStartingSubmit}
        committed={today.spent + today.saved}
        initialAmount={
          today.hasDay ? today.starting : state.prefs.defaultStartingCash || 500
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
