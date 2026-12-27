import { describe, expect, it } from "vitest";
import { buildPaymentCalendar } from "@/lib/calendar";
import { applyStartingCash } from "@/lib/ledger";
import {
  applyPaid,
  applySetAside,
  createPayment,
  dueLabel,
  editPayment,
  nextDueDate,
  paymentPlan,
  needsAttention,
  removePayment,
  setPaymentArchived,
  setAsideFor,
  totalDueBy,
  undoPaid,
} from "@/lib/payments";
import { createEmptyState, type PaymentInput } from "@/lib/types";
import { dayTotals } from "@/lib/utils";

const today = "2026-12-27";
const now = new Date("2026-12-27T10:00:00");
const loan: PaymentInput = {
  name: "Phone loan",
  kind: "Loan",
  amount: 900,
  dueDate: "2027-01-05",
  repeat: "monthly",
  paymentsLeft: 3,
};
const base = createPayment(
  applyStartingCash(createEmptyState(), 1000, now),
  loan,
  now
);
const id = base.payments[0].id;

describe("payment plan", () => {
  it("splits what is left over the days before it is due", () => {
    expect(paymentPlan(base.payments[0], [], today)).toEqual({
      daysLeft: 9,
      setAside: 0,
      remaining: 900,
      perDay: 100,
      leftToday: 100,
    });
  });

  it("stops asking today once today's share is set aside", () => {
    const s = applySetAside(base, { paymentId: id, amount: 100 }, now)!;
    const plan = paymentPlan(s.payments[0], s.transactions, today);
    expect(plan).toMatchObject({ remaining: 800, perDay: 100, leftToday: 0 });
    expect(dayTotals(today, s.transactions).safeToSpend).toBe(900);
    const next = paymentPlan(s.payments[0], s.transactions, "2026-12-28");
    expect(next.leftToday).toBe(100);
  });

  it("asks for everything left when due today or overdue", () => {
    const p = base.payments[0];
    expect(paymentPlan(p, [], "2027-01-05").leftToday).toBe(900);
    expect(paymentPlan(p, [], "2027-01-08").leftToday).toBe(900);
  });
});

describe("marking as paid", () => {
  it("spends only what was not set aside, then moves to the next month", () => {
    const saved = applySetAside(base, { paymentId: id, amount: 300 }, now)!;
    const paid = applyPaid(saved, { paymentId: id, fromCash: true }, now)!;
    expect(dayTotals(today, paid.transactions)).toMatchObject({
      saved: 300,
      spent: 600,
      safeToSpend: 100,
    });
    expect(paid.payments[0]).toMatchObject({
      dueDate: "2027-02-05",
      paymentsLeft: 2,
    });
    expect(setAsideFor(paid.payments[0], paid.transactions)).toBe(0);
    expect(undoPaid(paid, id)).toEqual(saved);
  });

  it("leaves today's cash alone when paid another way", () => {
    const paid = applyPaid(
      { ...base, days: [], transactions: [] },
      { paymentId: id, fromCash: false },
      now
    )!;
    expect(paid.transactions).toEqual([]);
    expect(paid.payments[0].records).toHaveLength(1);
  });

  it("finishes after the last payment and can be undone", () => {
    let s = base;
    for (let i = 0; i < 3; i++) {
      s = applyPaid(s, { paymentId: id, fromCash: false }, now)!;
    }
    expect(s.payments[0]).toMatchObject({ paymentsLeft: 0, finishedOn: today });
    expect(applyPaid(s, { paymentId: id, fromCash: false }, now)).toBe(s);
    expect(undoPaid(s, id).payments[0]).toMatchObject({
      paymentsLeft: 1,
      finishedOn: undefined,
      dueDate: "2027-03-05",
    });
  });

  it("does not pretend to log when today has no starting cash", () => {
    const empty = { ...base, days: [], transactions: [] };
    expect(applyPaid(empty, { paymentId: id, fromCash: true }, now)).toBeNull();
    expect(applySetAside(empty, { paymentId: id, amount: 5 }, now)).toBeNull();
  });
});

describe("due dates", () => {
  it("keeps the 31st through short months", () => {
    const p = { ...base.payments[0], dueDate: "2027-01-31", dueDay: 31 };
    const feb = nextDueDate(p)!;
    expect(feb).toBe("2027-02-28");
    expect(nextDueDate({ ...p, dueDate: feb })).toBe("2027-03-31");
    expect(nextDueDate({ ...p, repeat: "none" })).toBeNull();
  });

  it("totals every repeat in the period, up to the payments left", () => {
    expect(totalDueBy(base.payments, "2027-01-04")).toBe(0);
    expect(totalDueBy(base.payments, "2027-02-05")).toBe(1800);
    expect(totalDueBy(base.payments, "2028-01-01")).toBe(2700);
  });

  it("describes how soon it is due", () => {
    expect([-2, -1, 0, 1, 9].map(dueLabel)).toEqual([
      "2 days overdue",
      "1 day overdue",
      "Due today",
      "Due tomorrow",
      "Due in 9 days",
    ]);
  });
});

describe("editing and deleting", () => {
  const saved = applySetAside(base, { paymentId: id, amount: 100 }, now)!;

  it("keeps set-aside money when the due date moves", () => {
    const moved = editPayment(saved, id, { ...loan, dueDate: "2027-01-10" });
    expect(setAsideFor(moved.payments[0], moved.transactions)).toBe(100);
    expect(moved.payments[0].dueDay).toBe(10);
  });

  it("keeps the cash log when a payment is deleted", () => {
    const gone = removePayment(saved, id);
    expect(gone.payments).toEqual([]);
    expect(dayTotals(today, gone.transactions).safeToSpend).toBe(900);
  });
});

describe("archiving", () => {
  it("stops counting and reminding, and can be brought back", () => {
    const away = setPaymentArchived(base, id, true, now);
    expect(totalDueBy(away.payments, "2028-01-01")).toBe(0);
    expect(needsAttention(away.payments[0], "2027-01-05")).toBe(false);
    expect(buildPaymentCalendar(away.payments, now)).not.toContain("VEVENT");
    const back = setPaymentArchived(away, id, false);
    expect(totalDueBy(back.payments, "2027-01-05")).toBe(900);
    expect(needsAttention(back.payments[0], "2027-01-05")).toBe(true);
  });
});

describe("calendar file", () => {
  it("adds repeats and two alerts, and escapes text", () => {
    const s = createPayment(createEmptyState(), {
      ...loan,
      name: "Rent, room; 2",
      dueDate: "2027-01-31",
    });
    const ics = buildPaymentCalendar(s.payments, now).replace(/\r\n /g, "");
    expect(ics).toContain("DTSTART;VALUE=DATE:20270131");
    expect(ics).toContain(
      "RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1;COUNT=3"
    );
    expect(ics).toContain("SUMMARY:Pay Rent\\, room\\; 2: ₱900");
    expect(ics.match(/BEGIN:VALARM/g)).toHaveLength(2);
  });
});
