"use client";

import Link from "next/link";
import { useMemo } from "react";
import { WeekChart } from "@/components/WeekChart";
import { PageHero } from "@/components/PageHero";
import { SectionHead, Surface } from "@/components/ui/Surface";
import { useCashora } from "@/context/CashoraContext";
import {
  dayStreak,
  formatDayLabel,
  formatPeso,
  rangeTotals,
  todayId,
} from "@/lib/utils";

export default function InsightsPage() {
  const { ready, state, today } = useCashora();
  const { dayId } = today;

  const insights = useMemo(() => {
    const now = new Date(`${dayId}T12:00:00`);
    const weekPoints: {
      label: string;
      dayId: string;
      spent: number;
      saved: number;
    }[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const id = todayId(d);
      const dayTx = state.transactions.filter((t) => t.dayId === id);
      const spent = dayTx
        .filter((t) => t.type === "expense")
        .reduce((s, t) => s + t.amount, 0);
      const saved = dayTx
        .filter((t) => t.type === "savings")
        .reduce((s, t) => s + t.amount, 0);
      weekPoints.push({
        label: d.toLocaleDateString("en-PH", { weekday: "short" }),
        dayId: id,
        spent,
        saved,
      });
    }

    const spent = weekPoints.reduce((s, p) => s + p.spent, 0);
    const saved = weekPoints.reduce((s, p) => s + p.saved, 0);
    const total = spent + saved;
    const savedShare = total > 0 ? Math.round((saved / total) * 100) : 0;

    const weekStart = weekPoints[0]?.dayId ?? todayId();
    const weekEnd = weekPoints[weekPoints.length - 1]?.dayId ?? todayId();

    const prevEnd = (() => {
      const d = new Date(`${weekStart}T12:00:00`);
      d.setDate(d.getDate() - 1);
      return todayId(d);
    })();
    const prevStart = (() => {
      const d = new Date(`${prevEnd}T12:00:00`);
      d.setDate(d.getDate() - 6);
      return todayId(d);
    })();
    const prevWeek = rangeTotals(prevStart, prevEnd, state.transactions);
    const weekSpentDelta = spent - prevWeek.spent;

    const categoryMap = new Map<string, number>();
    state.transactions
      .filter((t) => t.type === "expense" && t.dayId >= weekStart)
      .forEach((t) => {
        const key = String(t.category || "Others");
        categoryMap.set(key, (categoryMap.get(key) || 0) + t.amount);
      });

    const topCategories = [...categoryMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const bestSave = [...weekPoints].sort((a, b) => b.saved - a.saved)[0];
    const worstSpend = [...weekPoints].sort((a, b) => b.spent - a.spent)[0];
    const daysWithSpend = weekPoints.filter((p) => p.spent > 0).length || 1;
    const avgDailySpend = spent / Math.max(daysWithSpend, 1);

    const streak = dayStreak(state.days, dayId);

    return {
      spent,
      saved,
      savedShare,
      topCategories,
      streak,
      weekPoints,
      bestSave,
      worstSpend,
      avgDailySpend,
      weekSpentDelta,
      weekEnd,
      prevWeek,
    };
  }, [dayId, state.days, state.transactions]);

  if (!ready) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-[var(--color-deep)]/75">
        Loading…
      </div>
    );
  }

  const active = insights.spent + insights.saved > 0;
  const before = insights.prevWeek.spent;
  const delta = insights.weekSpentDelta;
  const { bestSave, worstSpend } = insights;

  return (
    <div>
      <PageHero
        title="Insights"
        label="Spent in the last 7 days"
        amount={insights.spent}
        stats={[
          { label: "Saved", value: formatPeso(insights.saved) },
          {
            label: "Daily average",
            value: formatPeso(Math.round(insights.avgDailySpend)),
          },
          {
            label: "Streak",
            value: `${insights.streak} ${insights.streak === 1 ? "day" : "days"}`,
          },
        ]}
      />

      <div className="stagger space-y-4">
        {active ? (
          <>
            <Surface>
              <SectionHead
                title="Day by day"
                sub="Tap a day to see its total"
              />
              <WeekChart points={insights.weekPoints} />
            </Surface>

            {insights.topCategories.length > 0 && (
              <Surface>
                <SectionHead title="Where it went" />
                <ul className="space-y-4">
                  {insights.topCategories.map(([category, amount]) => {
                    const share = Math.round((amount / insights.spent) * 100);
                    return (
                      <li key={category}>
                        <div className="mb-1.5 flex items-baseline justify-between gap-3">
                          <span className="min-w-0 truncate font-medium">
                            {category}
                          </span>
                          <span className="shrink-0 text-sm tabular-nums">
                            {share}%{" "}
                            <strong className="ml-2 text-base font-semibold">
                              {formatPeso(amount)}
                            </strong>
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-[var(--color-mist)]">
                          <div
                            className="grow h-full rounded-full bg-[#b0602a]"
                            style={{ width: `${share}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </Surface>
            )}

            <Surface>
              <SectionHead title="This week at a glance" />
              <dl className="-mb-3 -mt-2 divide-y divide-[var(--color-mist)]">
                <Fact
                  label="Versus last week"
                  value={
                    before === 0
                      ? "Nothing logged then"
                      : delta === 0
                        ? "The same"
                        : `${formatPeso(Math.abs(delta))} ${delta < 0 ? "less" : "more"}`
                  }
                />
                {worstSpend?.spent ? (
                  <Fact
                    label="Highest spending day"
                    value={`${formatDayLabel(worstSpend.dayId)}, ${formatPeso(worstSpend.spent)}`}
                  />
                ) : null}
                {bestSave?.saved ? (
                  <Fact
                    label="Best saving day"
                    value={`${formatDayLabel(bestSave.dayId)}, ${formatPeso(bestSave.saved)}`}
                  />
                ) : null}
                <Fact
                  label="Saved out of cash used"
                  value={`${insights.savedShare}%`}
                />
              </dl>
            </Surface>
          </>
        ) : (
          <Surface>
            <SectionHead
              title="Nothing to show yet"
              sub="Log an expense or savings and your week will show here."
            />
            <Link
              href="/app"
              className="btn-save flex min-h-12 items-center justify-center rounded-xl text-sm font-semibold text-white"
            >
              Log cash on Home
            </Link>
          </Surface>
        )}
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3 text-[15px]">
      <dt className="text-[var(--color-deep)]/80">{label}</dt>
      <dd className="text-right font-semibold tabular-nums">{value}</dd>
    </div>
  );
}
