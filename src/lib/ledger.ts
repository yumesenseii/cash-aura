import type { CashoraState, Goal, Transaction } from "./types";
import { roundCents, todayId, uid } from "./utils";

export function adjustGoalSaved(
  goals: Goal[],
  goalId: string | undefined,
  delta: number
): Goal[] {
  if (!goalId || !delta) return goals;
  return goals.map((g) =>
    g.id === goalId
      ? { ...g, currentSaved: Math.max(0, roundCents(g.currentSaved + delta)) }
      : g
  );
}

/** Sets today's starting cash. An edit keeps the original entry and its time. */
export function applyStartingCash(
  state: CashoraState,
  amount: number,
  now = new Date()
): CashoraState {
  const dayId = todayId(now);
  const day = state.days.find((d) => d.id === dayId);
  const existing = state.transactions.find(
    (t) => t.dayId === dayId && t.type === "starting"
  );

  const starting: Transaction = existing
    ? { ...existing, amount }
    : {
        id: uid("tx"),
        dayId,
        type: "starting",
        amount,
        timestamp: day?.createdAt ?? now.toISOString(),
        category: "Starting",
      };

  return {
    ...state,
    days: day
      ? state.days.map((d) =>
          d.id === dayId ? { ...d, startingCash: amount } : d
        )
      : [
          ...state.days,
          {
            id: dayId,
            date: dayId,
            startingCash: amount,
            createdAt: now.toISOString(),
          },
        ],
    transactions: existing
      ? state.transactions.map((t) => (t.id === existing.id ? starting : t))
      : [...state.transactions, starting],
  };
}

/** Saves the default, and updates today only if it was already started. */
export function applyDefaultStartingCash(
  state: CashoraState,
  amount: number,
  now = new Date()
): CashoraState {
  const hasDay = state.days.some((d) => d.id === todayId(now));
  const base = hasDay ? applyStartingCash(state, amount, now) : state;
  return { ...base, prefs: { ...base.prefs, defaultStartingCash: amount } };
}

export type LogInput = {
  amount: number;
  note?: string;
  /** Starts today's log when it has not been started yet. */
  startingCash?: number;
};

/**
 * Returns the state with today's log started, or null when there is no log
 * for today and no starting cash to start one with.
 */
export function withToday(
  state: CashoraState,
  startingCash: number | undefined,
  now: Date
): CashoraState | null {
  if (state.days.some((d) => d.id === todayId(now))) return state;
  if (startingCash === undefined) return null;
  return applyStartingCash(state, startingCash, now);
}

/** Null means nothing was logged: today needs starting cash first. */
export function applyExpense(
  state: CashoraState,
  input: LogInput & { category: string },
  now = new Date()
): CashoraState | null {
  const base = withToday(state, input.startingCash, now);
  if (!base) return null;
  return {
    ...base,
    transactions: [
      ...base.transactions,
      {
        id: uid("tx"),
        dayId: todayId(now),
        type: "expense",
        amount: input.amount,
        category: input.category,
        note: input.note,
        timestamp: now.toISOString(),
      },
    ],
  };
}

/** Null means nothing was logged: today needs starting cash first. */
export function applySavings(
  state: CashoraState,
  input: LogInput & { goalId?: string },
  now = new Date()
): CashoraState | null {
  const base = withToday(state, input.startingCash, now);
  if (!base) return null;
  const goalId = input.goalId ?? base.goals.find((g) => !g.archivedAt)?.id;
  return {
    ...base,
    goals: adjustGoalSaved(base.goals, goalId, input.amount),
    transactions: [
      ...base.transactions,
      {
        id: uid("tx"),
        dayId: todayId(now),
        type: "savings",
        amount: input.amount,
        category: "Savings",
        note: input.note,
        goalId,
        timestamp: now.toISOString(),
      },
    ],
  };
}
