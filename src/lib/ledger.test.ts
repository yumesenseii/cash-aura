import { describe, expect, it } from "vitest";
import {
  adjustGoalSaved,
  applyDefaultStartingCash,
  applyExpense,
  applySavings,
  applyStartingCash,
} from "@/lib/ledger";
import { createEmptyState } from "@/lib/types";
import {
  dayStreak,
  dayTotals,
  formatPeso,
  overCashMessage,
  parsePeso,
  sortTimeline,
} from "@/lib/utils";

const morning = new Date("2026-09-10T08:00:00");
const noon = new Date("2026-09-10T12:00:00");
const afterMidnight = new Date("2026-09-11T00:05:00");
const started = applyStartingCash(createEmptyState(), 500, morning);

describe("logging after midnight", () => {
  it("does not pretend to save when the new day has no starting cash", () => {
    const input = { amount: 45, category: "Snack" };
    expect(applyExpense(started, input, afterMidnight)).toBeNull();
    expect(applySavings(started, { amount: 45 }, afterMidnight)).toBeNull();
  });

  it("starts the new day and keeps the expense when given starting cash", () => {
    const next = applyExpense(
      started,
      { amount: 45, category: "Snack", startingCash: 300 },
      afterMidnight
    )!;
    expect(next.days.map((d) => d.id)).toEqual(["2026-09-10", "2026-09-11"]);
    expect(dayTotals("2026-09-11", next.transactions).safeToSpend).toBe(255);
    expect(dayTotals("2026-09-10", next.transactions).safeToSpend).toBe(500);
  });
});

describe("editing starting cash", () => {
  it("keeps the original entry, its time and its place", () => {
    const spent = applyExpense(started, { amount: 50, category: "Snack" }, noon)!;
    const edited = applyStartingCash(spent, 600, new Date("2026-09-10T15:00:00"));
    const before = started.transactions[0];
    expect(sortTimeline(edited.transactions)[0]).toEqual({
      ...before,
      amount: 600,
    });
    expect(edited.transactions).toHaveLength(2);
    expect(edited.days[0].startingCash).toBe(600);
  });

  it("puts starting cash first even in logs saved by older versions", () => {
    const spent = applyExpense(started, { amount: 50, category: "Snack" }, noon)!;
    const moved = spent.transactions.map((t) =>
      t.type === "starting" ? { ...t, timestamp: "2026-09-10T23:00:00" } : t
    );
    expect(sortTimeline(moved).map((t) => t.type)).toEqual([
      "starting",
      "expense",
    ]);
  });
});

describe("saving the default starting cash", () => {
  it("updates a started day but never starts a new one", () => {
    const sameDay = applyDefaultStartingCash(started, 650, noon);
    expect(sameDay.days[0].startingCash).toBe(650);
    const nextDay = applyDefaultStartingCash(started, 650, afterMidnight);
    expect(nextDay.days).toEqual(started.days);
    expect(nextDay.prefs.defaultStartingCash).toBe(650);
  });
});

describe("archived goals", () => {
  it("are skipped when savings name no goal", () => {
    const goal = { targetAmount: 500, currentSaved: 0, createdAt: "" };
    const state = {
      ...started,
      goals: [
        { ...goal, id: "old", name: "Old", archivedAt: "2026-09-01" },
        { ...goal, id: "new", name: "New" },
      ],
    };
    const next = applySavings(state, { amount: 50 }, noon)!;
    expect(next.goals.map((g) => g.currentSaved)).toEqual([0, 50]);
  });
});

describe("cash limits", () => {
  it("warns only when an amount is over the cash left", () => {
    expect(overCashMessage(50, 50)).toBeNull();
    expect(overCashMessage(0.3, 0.1 + 0.2)).toBeNull();
    expect(overCashMessage(120, 50)).toContain("₱70 more than the ₱50");
    expect(overCashMessage(20, -5)).toContain("no cash left");
  });
});

describe("centavos", () => {
  it("shows them only when there are any", () => {
    expect(formatPeso(10.5)).toBe("₱10.50");
    expect(formatPeso(-1234.05)).toBe("−₱1,234.05");
    expect(formatPeso(10)).toBe("₱10");
    expect(formatPeso(-0.001)).toBe("₱0");
  });

  it("adds them without rounding drift", () => {
    let state = started;
    for (const amount of [0.1, 0.2]) {
      state = applyExpense(state, { amount, category: "Snack" }, noon)!;
    }
    const totals = dayTotals("2026-09-10", state.transactions);
    expect(totals.spent).toBe(0.3);
    expect(totals.safeToSpend).toBe(499.7);
    const goal = {
      id: "g",
      name: "Fare",
      targetAmount: 500,
      currentSaved: 0.1,
      createdAt: "",
    };
    expect(adjustGoalSaved([goal], "g", 0.2)[0].currentSaved).toBe(0.3);
  });

  it("reads typed amounts and rejects anything else", () => {
    expect(parsePeso("10.50")).toBe(10.5);
    expect(parsePeso(" ₱1,000 ")).toBe(1000);
    expect(parsePeso("10.")).toBe(10);
    for (const bad of ["", "0", "-5", "abc", "1e9", "1.2.3", "."]) {
      expect(parsePeso(bad)).toBeNull();
    }
  });
});

describe("dayStreak", () => {
  it("counts back from the given day and stops at a gap", () => {
    const days = ["2026-09-07", "2026-09-09", "2026-09-10"].map((id) => ({
      id,
      date: id,
      startingCash: 100,
      createdAt: "",
    }));
    expect(dayStreak(days, "2026-09-10")).toBe(2);
    expect(dayStreak(days, "2026-09-11")).toBe(0);
  });
});
