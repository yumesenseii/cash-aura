"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { tickClock, useDayId } from "@/lib/clock";
import {
  adjustGoalSaved,
  applyDefaultStartingCash,
  applyExpense,
  applySavings,
  applyStartingCash,
  type LogInput,
} from "@/lib/ledger";
import {
  applyPaid,
  applySetAside,
  createPayment,
  editPayment,
  removePayment,
  setPaymentArchived,
  undoPaid,
} from "@/lib/payments";
import { shareDuePayments } from "@/lib/reminders";
import {
  getServerState,
  getState,
  resetState,
  subscribeState,
  updateState,
} from "@/lib/store";
import type {
  CashoraState,
  CreateGoalInput,
  ExpenseCategory,
  Goal,
  PaymentInput,
  Transaction,
  UpdateTransactionInput,
  UserPrefs,
} from "@/lib/types";
import { createEmptyState } from "@/lib/types";
import { dayTotals, todayId, uid } from "@/lib/utils";

type CashoraContextValue = {
  ready: boolean;
  state: CashoraState;
  today: ReturnType<typeof dayTotals> & { dayId: string; hasDay: boolean };
  completeOnboarding: (input: {
    name: string;
    startingCash: number;
    goalName?: string;
    goalTarget?: number;
    saveFirstAmount?: number;
  }) => void;
  setStartingCash: (amount: number) => void;
  /** Saves the default. Also updates today, but never starts a new day. */
  setDefaultStartingCash: (amount: number) => void;
  /** False means it was not saved: today has no starting cash yet. */
  addExpense: (
    input: LogInput & { category: ExpenseCategory | string }
  ) => boolean;
  /** False means it was not saved: today has no starting cash yet. */
  addSavings: (input: LogInput & { goalId?: string }) => boolean;
  createGoal: (input: CreateGoalInput) => void;
  updateGoal: (id: string, patch: Partial<Goal>) => void;
  deleteGoal: (id: string) => void;
  addPayment: (input: PaymentInput) => void;
  updatePayment: (id: string, input: PaymentInput) => void;
  deletePayment: (id: string) => void;
  archivePayment: (id: string, archived: boolean) => void;
  /** False means it was not saved: today has no starting cash yet. */
  setAsideForPayment: (input: {
    paymentId: string;
    amount: number;
    startingCash?: number;
  }) => boolean;
  /** False means it was not saved: today has no starting cash yet. */
  payPayment: (input: {
    paymentId: string;
    fromCash: boolean;
    startingCash?: number;
  }) => boolean;
  undoPayment: (id: string) => void;
  updateTransaction: (id: string, patch: UpdateTransactionInput) => void;
  deleteTransaction: (id: string) => void;
  updatePrefs: (patch: Partial<UserPrefs>) => void;
  dismissInstallHint: () => void;
  resetAll: () => void;
};

const EMPTY_STATE = createEmptyState();

const CashoraContext = createContext<CashoraContextValue | null>(null);

/** Saves an entry, or reports that today has not been started yet. */
function commitEntry(next: CashoraState | null): boolean {
  if (!next) {
    tickClock(); // the day changed while the form was open
    return false;
  }
  updateState(() => next);
  return true;
}

const paymentActions = {
  addPayment: (input: PaymentInput) =>
    updateState((prev) => createPayment(prev, input)),
  updatePayment: (id: string, input: PaymentInput) =>
    updateState((prev) => editPayment(prev, id, input)),
  deletePayment: (id: string) => updateState((prev) => removePayment(prev, id)),
  archivePayment: (id: string, archived: boolean) =>
    updateState((prev) => setPaymentArchived(prev, id, archived)),
  setAsideForPayment: (input: Parameters<typeof applySetAside>[1]) =>
    commitEntry(applySetAside(getState(), input)),
  payPayment: (input: Parameters<typeof applyPaid>[1]) =>
    commitEntry(applyPaid(getState(), input)),
  undoPayment: (id: string) => updateState((prev) => undoPaid(prev, id)),
};

export function CashoraProvider({ children }: { children: ReactNode }) {
  const loaded = useSyncExternalStore(
    subscribeState,
    getState,
    getServerState
  );
  const ready = loaded !== null;
  const state = loaded ?? EMPTY_STATE;
  const dayId = useDayId();
  const persist = updateState;

  useEffect(() => {
    if (ready) void shareDuePayments(state.payments);
  }, [ready, state.payments]);

  const completeOnboarding: CashoraContextValue["completeOnboarding"] =
    useCallback(
      ({ name, startingCash, goalName, goalTarget, saveFirstAmount }) => {
        const dayId = todayId();
        const now = new Date().toISOString();
        const goal: Goal | null =
          goalName && goalTarget && goalTarget > 0
            ? {
                id: uid("goal"),
                name: goalName,
                targetAmount: goalTarget,
                currentSaved: saveFirstAmount ?? 0,
                createdAt: now,
                category: "Other",
                icon: "🎯",
              }
            : null;

        const txs: Transaction[] = [
          {
            id: uid("tx"),
            dayId,
            type: "starting",
            amount: startingCash,
            timestamp: now,
            category: "Starting",
          },
        ];

        if (saveFirstAmount && saveFirstAmount > 0) {
          txs.push({
            id: uid("tx"),
            dayId,
            type: "savings",
            amount: saveFirstAmount,
            timestamp: new Date(Date.now() + 1000).toISOString(),
            category: "Savings",
            note: "Savings First",
            goalId: goal?.id,
          });
        }

        persist((prev) => ({
          ...prev,
          prefs: {
            ...prev.prefs,
            name: name.trim(),
            onboardingComplete: true,
          },
          days: [
            ...prev.days.filter((d) => d.id !== dayId),
            { id: dayId, date: dayId, startingCash, createdAt: now },
          ],
          transactions: [
            ...prev.transactions.filter((t) => t.dayId !== dayId),
            ...txs,
          ],
          goals: goal ? [...prev.goals, goal] : prev.goals,
        }));
      },
      [persist]
    );

  const addExpense: CashoraContextValue["addExpense"] = useCallback(
    (input) => commitEntry(applyExpense(getState(), input)),
    []
  );

  const addSavings: CashoraContextValue["addSavings"] = useCallback(
    (input) => commitEntry(applySavings(getState(), input)),
    []
  );

  const createGoal = useCallback(
    (input: CreateGoalInput) => {
      persist((prev) => ({
        ...prev,
        goals: [
          ...prev.goals,
          {
            id: uid("goal"),
            name: input.name.trim(),
            targetAmount: input.targetAmount,
            currentSaved: Math.max(0, input.currentSaved ?? 0),
            createdAt: new Date().toISOString(),
            targetDate: input.targetDate,
            category: input.category,
            icon: input.icon,
          },
        ],
      }));
    },
    [persist]
  );

  const updateGoal = useCallback(
    (id: string, patch: Partial<Goal>) => {
      persist((prev) => ({
        ...prev,
        goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch, id } : g)),
      }));
    },
    [persist]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      persist((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== id),
        transactions: prev.transactions.map((t) =>
          t.goalId === id ? { ...t, goalId: undefined } : t
        ),
      }));
    },
    [persist]
  );

  const updateTransaction = useCallback(
    (id: string, patch: UpdateTransactionInput) => {
      persist((prev) => {
        const existing = prev.transactions.find((t) => t.id === id);
        if (!existing) return prev;

        let goals = prev.goals;
        if (existing.type === "savings") {
          const oldGoal = existing.goalId;
          const newGoal =
            patch.goalId === null
              ? undefined
              : patch.goalId !== undefined
                ? patch.goalId
                : existing.goalId;
          const oldAmt = existing.amount;
          const newAmt = patch.amount ?? existing.amount;

          if (oldGoal) goals = adjustGoalSaved(goals, oldGoal, -oldAmt);
          if (newGoal) goals = adjustGoalSaved(goals, newGoal, newAmt);
        }

        const nextTx: Transaction = {
          ...existing,
          amount: patch.amount ?? existing.amount,
          category: patch.category ?? existing.category,
          note: patch.note !== undefined ? patch.note : existing.note,
          timestamp: patch.timestamp ?? existing.timestamp,
          goalId:
            patch.goalId === null
              ? undefined
              : patch.goalId !== undefined
                ? patch.goalId
                : existing.goalId,
        };

        // Keep day startingCash in sync if editing starting tx
        let days = prev.days;
        if (existing.type === "starting" && patch.amount !== undefined) {
          days = prev.days.map((d) =>
            d.id === existing.dayId ? { ...d, startingCash: patch.amount! } : d
          );
        }

        return {
          ...prev,
          goals,
          days,
          transactions: prev.transactions.map((t) =>
            t.id === id ? nextTx : t
          ),
        };
      });
    },
    [persist]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      persist((prev) => {
        const existing = prev.transactions.find((t) => t.id === id);
        if (!existing) return prev;
        if (existing.type === "starting") return prev; // keep day integrity

        let goals = prev.goals;
        if (existing.type === "savings" && existing.goalId) {
          goals = adjustGoalSaved(goals, existing.goalId, -existing.amount);
        }

        return {
          ...prev,
          goals,
          transactions: prev.transactions.filter((t) => t.id !== id),
        };
      });
    },
    [persist]
  );

  const updatePrefs = useCallback(
    (patch: Partial<UserPrefs>) => {
      persist((prev) => ({
        ...prev,
        prefs: { ...prev.prefs, ...patch },
      }));
    },
    [persist]
  );

  const dismissInstallHint = useCallback(() => {
    updatePrefs({ installedHintSeen: true });
  }, [updatePrefs]);

  const resetAll = resetState;

  const setStartingCash = useCallback(
    (amount: number) => persist((prev) => applyStartingCash(prev, amount)),
    [persist]
  );

  const setDefaultStartingCash = useCallback(
    (amount: number) => persist((prev) => applyDefaultStartingCash(prev, amount)),
    [persist]
  );

  const today = useMemo(() => {
    const hasDay = state.days.some((d) => d.id === dayId);
    const totals = dayTotals(dayId, state.transactions);
    return { ...totals, dayId, hasDay };
  }, [dayId, state.days, state.transactions]);

  const value: CashoraContextValue = {
    ready,
    state,
    today,
    completeOnboarding,
    setStartingCash,
    setDefaultStartingCash,
    addExpense,
    addSavings,
    createGoal,
    updateGoal,
    deleteGoal,
    ...paymentActions,
    updateTransaction,
    deleteTransaction,
    updatePrefs,
    dismissInstallHint,
    resetAll,
  };

  return (
    <CashoraContext.Provider value={value}>{children}</CashoraContext.Provider>
  );
}

export function useCashora() {
  const ctx = useContext(CashoraContext);
  if (!ctx) throw new Error("useCashora must be used within CashoraProvider");
  return ctx;
}
