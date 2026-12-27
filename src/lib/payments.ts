import { withToday } from "./ledger";
import type {
  CashoraState,
  Payment,
  PaymentInput,
  Transaction,
} from "./types";
import { roundCents, todayId, uid } from "./utils";

function noon(dayId: string): Date {
  return new Date(`${dayId}T12:00:00`);
}

export function daysBetween(fromDayId: string, toDayId: string): number {
  const ms = noon(toDayId).getTime() - noon(fromDayId).getTime();
  return Math.round(ms / 86_400_000);
}

export function addDays(dayId: string, days: number): string {
  const date = noon(dayId);
  date.setDate(date.getDate() + days);
  return todayId(date);
}

/** The due date after this one. Day 31 falls on the last day of short months. */
export function nextDueDate(payment: Payment): string | null {
  if (payment.repeat === "none") return null;
  if (payment.repeat === "weekly") return addDays(payment.dueDate, 7);
  const date = noon(payment.dueDate);
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const lastDay = new Date(year, month + 1, 0).getDate();
  return todayId(
    new Date(year, month, Math.min(payment.dueDay, lastDay), 12)
  );
}

export function isPaidOff(payment: Payment): boolean {
  return Boolean(payment.finishedOn);
}

export function openPayments(payments: Payment[]): Payment[] {
  return payments
    .filter((p) => !isPaidOff(p) && !p.archivedAt)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/** Money already set aside for the payment that is due next. */
export function setAsideFor(
  payment: Payment,
  transactions: Transaction[],
  dayId?: string
): number {
  return roundCents(
    transactions
      .filter(
        (t) =>
          t.type === "savings" &&
          t.paymentId === payment.id &&
          t.paymentDue === payment.dueDate &&
          (!dayId || t.dayId === dayId)
      )
      .reduce((sum, t) => sum + t.amount, 0)
  );
}

export type PaymentPlan = {
  daysLeft: number;
  setAside: number;
  remaining: number;
  /** What each day needs, today included, to be ready by the due date. */
  perDay: number;
  /** What is still needed today, after anything set aside today. */
  leftToday: number;
};

export function paymentPlan(
  payment: Payment,
  transactions: Transaction[],
  dayId: string
): PaymentPlan {
  const daysLeft = daysBetween(dayId, payment.dueDate);
  const setAside = setAsideFor(payment, transactions);
  const remaining = Math.max(0, roundCents(payment.amount - setAside));
  const today = setAsideFor(payment, transactions, dayId);
  const perDay = Math.ceil((remaining + today) / Math.max(1, daysLeft));
  const leftToday = Math.min(
    remaining,
    Math.max(0, roundCents(perDay - today))
  );
  return { daysLeft, setAside, remaining, perDay, leftToday };
}

/** Everything due up to a day, counting each repeat. Overdue is included. */
export function totalDueBy(payments: Payment[], untilDayId: string): number {
  let total = 0;
  for (const payment of openPayments(payments)) {
    let due: string | null = payment.dueDate;
    let left = payment.paymentsLeft ?? Infinity;
    while (due && due <= untilDayId && left > 0) {
      total += payment.amount;
      left -= 1;
      due = nextDueDate({ ...payment, dueDate: due });
    }
  }
  return roundCents(total);
}

export function dueLabel(daysLeft: number): string {
  if (daysLeft < -1) return `${-daysLeft} days overdue`;
  if (daysLeft === -1) return "1 day overdue";
  if (daysLeft === 0) return "Due today";
  if (daysLeft === 1) return "Due tomorrow";
  return `Due in ${daysLeft} days`;
}

/** Overdue, or due within three days. */
export function needsAttention(payment: Payment, dayId: string): boolean {
  if (isPaidOff(payment) || payment.archivedAt) return false;
  return daysBetween(dayId, payment.dueDate) <= 3;
}

function dueDayOf(dayId: string): number {
  return Number(dayId.slice(8, 10));
}

export function createPayment(
  state: CashoraState,
  input: PaymentInput,
  now = new Date()
): CashoraState {
  const payment: Payment = {
    ...input,
    id: uid("pay"),
    dueDay: dueDayOf(input.dueDate),
    createdAt: now.toISOString(),
    records: [],
  };
  return { ...state, payments: [...state.payments, payment] };
}

function moveSetAside(
  transactions: Transaction[],
  paymentId: string,
  from: string,
  to: string
): Transaction[] {
  if (from === to) return transactions;
  return transactions.map((t) =>
    t.type === "savings" && t.paymentId === paymentId && t.paymentDue === from
      ? { ...t, paymentDue: to }
      : t
  );
}

export function editPayment(
  state: CashoraState,
  id: string,
  input: PaymentInput
): CashoraState {
  const current = state.payments.find((p) => p.id === id);
  if (!current) return state;
  const dateChanged = input.dueDate !== current.dueDate;
  return {
    ...state,
    payments: state.payments.map((p) =>
      p.id === id
        ? {
            ...p,
            ...input,
            dueDay: dateChanged ? dueDayOf(input.dueDate) : p.dueDay,
          }
        : p
    ),
    transactions: moveSetAside(
      state.transactions,
      id,
      current.dueDate,
      input.dueDate
    ),
  };
}

export function setPaymentArchived(
  state: CashoraState,
  id: string,
  archived: boolean,
  now = new Date()
): CashoraState {
  return {
    ...state,
    payments: state.payments.map((p) =>
      p.id === id
        ? { ...p, archivedAt: archived ? now.toISOString() : undefined }
        : p
    ),
  };
}

/** Logged entries stay in History; they just stop pointing at the payment. */
export function removePayment(state: CashoraState, id: string): CashoraState {
  return {
    ...state,
    payments: state.payments.filter((p) => p.id !== id),
    transactions: state.transactions.map((t) =>
      t.paymentId === id
        ? { ...t, paymentId: undefined, paymentDue: undefined }
        : t
    ),
  };
}

/** Null means nothing was logged: today needs starting cash first. */
export function applySetAside(
  state: CashoraState,
  input: { paymentId: string; amount: number; startingCash?: number },
  now = new Date()
): CashoraState | null {
  const payment = state.payments.find((p) => p.id === input.paymentId);
  if (!payment || isPaidOff(payment)) return state;
  const base = withToday(state, input.startingCash, now);
  if (!base) return null;
  return {
    ...base,
    transactions: [
      ...base.transactions,
      {
        id: uid("tx"),
        dayId: todayId(now),
        type: "savings",
        amount: input.amount,
        category: "Savings",
        note: `Set aside for ${payment.name}`,
        paymentId: payment.id,
        paymentDue: payment.dueDate,
        timestamp: now.toISOString(),
      },
    ],
  };
}

/**
 * Marks the next due payment as paid and moves on to the following one.
 * Money already set aside left Safe to Spend when it was saved, so only the
 * rest is logged as today's expense.
 */
export function applyPaid(
  state: CashoraState,
  input: { paymentId: string; fromCash: boolean; startingCash?: number },
  now = new Date()
): CashoraState | null {
  const payment = state.payments.find((p) => p.id === input.paymentId);
  if (!payment || isPaidOff(payment)) return state;
  const dayId = todayId(now);
  const setAside = Math.min(
    payment.amount,
    setAsideFor(payment, state.transactions)
  );
  const rest = roundCents(payment.amount - setAside);

  let base = state;
  let txId: string | undefined;
  if (input.fromCash && rest > 0) {
    const started = withToday(state, input.startingCash, now);
    if (!started) return null;
    txId = uid("tx");
    base = {
      ...started,
      transactions: [
        ...started.transactions,
        {
          id: txId,
          dayId,
          type: "expense",
          amount: rest,
          category: "Bills",
          note: payment.name,
          paymentId: payment.id,
          timestamp: now.toISOString(),
        },
      ],
    };
  }

  const paymentsLeft =
    payment.paymentsLeft === undefined ? undefined : payment.paymentsLeft - 1;
  const next = paymentsLeft === 0 ? null : nextDueDate(payment);

  return {
    ...base,
    payments: base.payments.map((p) =>
      p.id === payment.id
        ? {
            ...p,
            paymentsLeft,
            dueDate: next ?? p.dueDate,
            finishedOn: next ? undefined : dayId,
            records: [
              ...p.records,
              {
                id: uid("paid"),
                dueDate: p.dueDate,
                paidOn: dayId,
                amount: p.amount,
                setAside,
                txId,
              },
            ],
          }
        : p
    ),
  };
}

/** Takes back the latest "paid", including the expense it logged. */
export function undoPaid(state: CashoraState, id: string): CashoraState {
  const payment = state.payments.find((p) => p.id === id);
  const last = payment?.records.at(-1);
  if (!payment || !last) return state;
  return {
    ...state,
    payments: state.payments.map((p) =>
      p.id === id
        ? {
            ...p,
            dueDate: last.dueDate,
            finishedOn: undefined,
            paymentsLeft:
              p.paymentsLeft === undefined ? undefined : p.paymentsLeft + 1,
            records: p.records.slice(0, -1),
          }
        : p
    ),
    transactions: moveSetAside(
      state.transactions.filter((t) => t.id !== last.txId),
      id,
      payment.dueDate,
      last.dueDate
    ),
  };
}
