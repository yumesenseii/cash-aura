"use client";

import { useState } from "react";
import {
  MarkPaidModal,
  PaymentFormModal,
  SetAsideModal,
} from "@/components/PaymentForms";
import { PageHeader, Surface } from "@/components/ui/Surface";
import { useCashora } from "@/context/CashoraContext";
import { sendPaymentsToCalendar } from "@/lib/calendar";
import {
  addDays,
  dueLabel,
  isPaidOff,
  openPayments,
  paymentPlan,
  totalDueBy,
} from "@/lib/payments";
import type { Payment } from "@/lib/types";
import { formatLongDate, formatPeso, roundCents } from "@/lib/utils";

type Dialog = { type: "form" | "setAside" | "paid"; id?: string };

export default function PaymentsPage() {
  const { ready, state, today, deletePayment, undoPayment } = useCashora();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [calendarError, setCalendarError] = useState("");

  if (!ready) {
    return <p className="py-20 text-center text-white/85">Loading…</p>;
  }

  const open = openPayments(state.payments);
  const plans = open.map((payment) => ({
    payment,
    plan: paymentPlan(payment, state.transactions, today.dayId),
  }));
  const dueSoon = totalDueBy(state.payments, addDays(today.dayId, 30));
  const setAside = roundCents(plans.reduce((s, p) => s + p.plan.setAside, 0));
  const forToday = roundCents(plans.reduce((s, p) => s + p.plan.leftToday, 0));
  const finished = state.payments.filter(isPaidOff);
  const history = state.payments
    .flatMap((payment) =>
      payment.records.map((record) => ({
        payment,
        record,
        isLatest: record === payment.records.at(-1),
      }))
    )
    .sort((a, b) => b.record.paidOn.localeCompare(a.record.paidOn));
  const picked = (type: Dialog["type"]) =>
    dialog?.type === type
      ? state.payments.find((p) => p.id === dialog.id)
      : undefined;
  const close = () => setDialog(null);

  function confirmDelete(payment: Payment) {
    if (
      window.confirm(
        `Delete “${payment.name}”?\n\nMoney you already logged for it stays in History.`
      )
    ) {
      deletePayment(payment.id);
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payments"
        subtitle="What you owe, and when"
        action={
          <button
            type="button"
            onClick={() => setDialog({ type: "form" })}
            className="min-h-11 cursor-pointer rounded-xl bg-white px-4 text-sm font-semibold text-[var(--color-deep)]"
          >
            Add payment
          </button>
        }
      />

      {open.length === 0 ? (
        <Surface className="p-6">
          <h2 className="text-lg font-semibold">
            {finished.length ? "Nothing left to pay" : "No payments yet"}
          </h2>
          <p className="mt-2 text-sm">
            Add a loan, bill or money you borrowed. Cashora shows when it is due
            and how much to set aside each day.
          </p>
          <button
            type="button"
            onClick={() => setDialog({ type: "form" })}
            className="btn-expense mt-5 w-full cursor-pointer rounded-2xl py-3.5 font-semibold text-white"
          >
            Add a payment
          </button>
        </Surface>
      ) : (
        <>
          <Surface className="p-5">
            {dueSoon > 0 ? (
              <>
                <p className="text-sm">To pay in the next 30 days</p>
                <p className="text-4xl font-bold tabular-nums">
                  {formatPeso(dueSoon)}
                </p>
              </>
            ) : (
              <p className="text-xl font-bold">
                Nothing due in the next 30 days
              </p>
            )}
            <p className="mt-2 text-sm">
              {forToday > 0 ? (
                <>
                  Set aside <strong>{formatPeso(forToday)}</strong> today to be
                  ready on time.
                </>
              ) : (
                "You're on track for today."
              )}
              {setAside > 0 && ` ${formatPeso(setAside)} is set aside so far.`}
            </p>
            <button
              type="button"
              onClick={() => {
                setCalendarError("");
                sendPaymentsToCalendar(state.payments).catch(() =>
                  setCalendarError("The reminders couldn't be created. Try again.")
                );
              }}
              className="mt-4 min-h-11 w-full cursor-pointer rounded-xl border-[1.5px] border-[var(--color-deep)] px-3 text-sm font-semibold"
            >
              Add reminders to calendar
            </button>
            {calendarError && (
              <p role="alert" className="mt-2 text-sm text-red-700">
                {calendarError}
              </p>
            )}
            <p className="mt-2 text-[13px] text-[var(--color-deep)]/75">
              Your calendar alerts you 3 days before and on the due date.
            </p>
          </Surface>

          <ul className="space-y-3">
            {plans.map(({ payment, plan }) => (
              <PaymentCard
                key={payment.id}
                payment={payment}
                plan={plan}
                onSetAside={() =>
                  setDialog({ type: "setAside", id: payment.id })
                }
                onPaid={() => setDialog({ type: "paid", id: payment.id })}
                onEdit={() => setDialog({ type: "form", id: payment.id })}
                onDelete={() => confirmDelete(payment)}
              />
            ))}
          </ul>
        </>
      )}

      {history.length > 0 && (
        <Surface className="p-5">
          <h2 className="font-semibold">Paid</h2>
          <ul className="mt-1 divide-y divide-[var(--color-mist)]">
            {history.slice(0, 20).map(({ payment, record, isLatest }) => (
              <li
                key={record.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className="break-words text-sm font-medium">
                    {payment.name}
                  </p>
                  <p className="text-[13px] text-[var(--color-deep)]/75">
                    Paid {formatLongDate(record.paidOn)}
                    {isLatest && isPaidOff(payment) ? ". All done." : ""}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular-nums">
                    {formatPeso(record.amount)}
                  </p>
                  {isLatest && (
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Undo this payment for “${payment.name}”? The expense it logged will be removed.`
                          )
                        ) {
                          undoPayment(payment.id);
                        }
                      }}
                      className="-mr-2 min-h-9 cursor-pointer px-2 text-[13px] font-semibold underline underline-offset-2"
                    >
                      Undo
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Surface>
      )}

      <PaymentFormModal
        open={dialog?.type === "form"}
        payment={picked("form")}
        onClose={close}
      />
      <SetAsideModal payment={picked("setAside")} onClose={close} />
      <MarkPaidModal payment={picked("paid")} onClose={close} />
    </div>
  );
}

function PaymentCard({
  payment,
  plan,
  onSetAside,
  onPaid,
  onEdit,
  onDelete,
}: {
  payment: Payment;
  plan: ReturnType<typeof paymentPlan>;
  onSetAside: () => void;
  onPaid: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const urgent = plan.daysLeft <= 3;
  const percent = Math.min(100, (plan.setAside / payment.amount) * 100);
  const date = new Date(`${payment.dueDate}T12:00:00`);
  const repeats =
    payment.repeat === "monthly"
      ? "Every month"
      : payment.repeat === "weekly"
        ? "Every week"
        : "Once";
  const left = payment.paymentsLeft;

  return (
    <Surface as="li" className="overflow-hidden">
      <div className="flex">
        <div
          className={`flex w-[4.75rem] shrink-0 flex-col items-center justify-center py-4 text-white ${
            urgent ? "bg-[var(--color-brown)]" : "bg-[var(--color-deep)]"
          }`}
        >
          <span className="text-sm">
            {date.toLocaleDateString("en-PH", { month: "short" })}
          </span>
          <span className="text-3xl font-bold leading-tight tabular-nums">
            {date.getDate()}
          </span>
        </div>
        <div className="min-w-0 flex-1 p-4">
          <div className="flex items-start justify-between gap-3">
            <h2 className="break-words font-semibold leading-snug">
              {payment.name}
            </h2>
            <p className="shrink-0 text-lg font-bold leading-snug tabular-nums">
              {formatPeso(payment.amount)}
            </p>
          </div>
          <p
            className={`text-sm font-semibold ${
              urgent ? "text-[var(--color-brown)]" : ""
            }`}
          >
            {dueLabel(plan.daysLeft)}
          </p>
          <p className="text-[13px] text-[var(--color-deep)]/75">
            {payment.kind}. {repeats}
            {left
              ? `, ${left} ${left === 1 ? "payment" : "payments"} left (${formatPeso(left * payment.amount)})`
              : ""}
            .
          </p>
        </div>
      </div>
      <div className="space-y-3 px-4 pb-3 pt-3">
        {payment.note && (
          <p className="break-words text-sm">{payment.note}</p>
        )}
        <div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--color-mist)]">
            <div
              className="h-full rounded-full bg-[var(--color-blue)]"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-1.5 text-sm">
            {formatPeso(plan.setAside)} set aside.{" "}
            {plan.remaining === 0
              ? "Ready to pay."
              : plan.daysLeft <= 0
                ? `${formatPeso(plan.remaining)} still needed.`
                : plan.leftToday === 0
                  ? "Done for today."
                  : plan.daysLeft === 1
                    ? `Set aside ${formatPeso(plan.leftToday)} today.`
                    : `Set aside ${formatPeso(plan.perDay)} a day to be ready.`}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onSetAside}
            disabled={plan.remaining === 0}
            className="btn-save min-h-11 cursor-pointer rounded-xl text-sm font-semibold text-white disabled:cursor-default"
          >
            Set aside
          </button>
          <button
            type="button"
            onClick={onPaid}
            className="btn-expense min-h-11 cursor-pointer rounded-xl text-sm font-semibold text-white"
          >
            Mark as paid
          </button>
        </div>
        <div className="flex justify-end gap-2 text-sm font-semibold">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${payment.name}`}
            className="min-h-11 cursor-pointer px-3"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${payment.name}`}
            className="-mr-3 min-h-11 cursor-pointer px-3 text-red-700"
          >
            Delete
          </button>
        </div>
      </div>
    </Surface>
  );
}
