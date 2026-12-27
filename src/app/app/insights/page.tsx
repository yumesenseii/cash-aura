"use client";

import { useMemo } from "react";
import { AreaSpark } from "@/components/ui/AreaSpark";
import { PageHero } from "@/components/PageHero";
import { SectionHead, Surface } from "@/components/ui/Surface";
import { RingProgress } from "@/components/ui/RingProgress";
import { useCashora } from "@/context/CashoraContext";
import {
  buildInsightNarrative,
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
      value: number;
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
        value: spent + saved,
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

    const narrative = buildInsightNarrative({
      spent,
      saved,
      topCategory: topCategories[0]?.[0],
      topAmount: topCategories[0]?.[1],
      bestSaveDay: bestSave?.saved ? formatDayLabel(bestSave.dayId) : undefined,
      bestSaveAmount: bestSave?.saved,
      avgDailySpend,
      weekSpentDelta:
        prevWeek.spent > 0 || spent > 0 ? weekSpentDelta : undefined,
    });

    return {
      spent,
      saved,
      savedShare,
      topCategories,
      streak,
      weekPoints,
      narrative,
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

  const maxCat = Math.max(...insights.topCategories.map(([, a]) => a), 1);

  const active = insights.spent + insights.saved > 0;
  const delta = insights.weekSpentDelta;

  return (
    <div>
      <PageHero
        title="Insights"
        label="Spent in the last 7 days"
        amount={insights.spent}
        note={
          delta && insights.prevWeek.spent > 0
            ? `${formatPeso(Math.abs(delta))} ${delta < 0 ? "less" : "more"} than the week before`
            : undefined
        }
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
        <Surface>
          <SectionHead title="Your week" />
          <p className="text-[15px] leading-relaxed">{insights.narrative}</p>
        </Surface>

        {active && (
          <Surface>
            <SectionHead title="Day by day" sub="Spent and saved together" />
            <AreaSpark
              points={insights.weekPoints.map(({ label, value }) => ({
                label,
                value,
              }))}
              color="#2f78b7"
            />
            <div className="mt-1 flex justify-between text-[13px] text-[var(--color-deep)]/75">
              {insights.weekPoints.map((p) => (
                <span key={p.dayId}>{p.label.slice(0, 2)}</span>
              ))}
            </div>
          </Surface>
        )}

        <Surface>
          <SectionHead title="Where it went" />
          {insights.topCategories.length === 0 ? (
            <p className="text-sm text-[var(--color-deep)]/75">
              Log a few expenses to see where cash goes — snacks and jeepney
              often surprise people.
            </p>
          ) : (
            <ul className="space-y-3">
              {insights.topCategories.map(([cat, amount]) => (
                <li key={cat}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span className="text-[var(--color-deep)]">{cat}</span>
                    <span className="font-semibold tabular-nums text-[var(--color-deep)]">
                      {formatPeso(amount)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-[var(--color-mist)]">
                    <div
                      className="grow h-full rounded-full bg-[image:var(--grad-brown)]"
                      style={{ width: `${(amount / maxCat) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Surface>

        {active && (
          <Surface>
            <SectionHead title="Saving habit" />
            <div className="flex items-center gap-4">
              <RingProgress
                percent={insights.savedShare}
                size={88}
                stroke={9}
                label={`${insights.savedShare}%`}
              />
              <dl className="min-w-0 flex-1 space-y-2 text-sm">
                <Fact
                  label="Saved the week before"
                  value={formatPeso(insights.prevWeek.saved)}
                />
                {insights.bestSave?.saved ? (
                  <Fact
                    label="Best saving day"
                    value={formatDayLabel(insights.bestSave.dayId)}
                  />
                ) : null}
                {insights.worstSpend?.spent ? (
                  <Fact
                    label="Highest spend day"
                    value={formatDayLabel(insights.worstSpend.dayId)}
                  />
                ) : null}
              </dl>
            </div>
            <p className="mt-3 text-sm text-[var(--color-deep)]/75">
              Share of this week&apos;s logged cash that you saved.
            </p>
          </Surface>
        )}
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{label}</dt>
      <dd className="shrink-0 text-right font-semibold">{value}</dd>
    </div>
  );
}
