"use client";

import { useState } from "react";
import {
  MarkPaidModal,
  PaymentFormModal,
  SetAsideModal,
} from "@/components/PaymentForms";
import { heroAction, PageHero } from "@/components/PageHero";
import { DateChip } from "@/components/ui/DateChip";
import { SectionHead, Surface } from "@/components/ui/Surface";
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
    return (
      <p className="py-20 text-center text-[var(--color-deep)]/75">Loading…</p>
    );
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
      })),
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
        `Delete “${payment.name}”?\n\nMoney you already logged for it stays in History.`,
      )
    ) {
      deletePayment(payment.id);
    }
  }

  const dueCount = plans.filter((p) => p.plan.daysLeft <= 3).length;

  return (
    <div>
      <PageHero
        title="Payments"
        action={
          <button
            type="button"
            onClick={() => setDialog({ type: "form" })}
            className={heroAction}
          >
            Add payment
          </button>
        }
        label="To pay in the next 30 days"
        amount={dueSoon}
        stats={[
          { label: "Save today", value: formatPeso(forToday) },
          { label: "Set aside", value: formatPeso(setAside) },
          { label: "Due soon", value: String(dueCount) },
        ]}
      />

      <div className="stagger space-y-4">
        {open.length === 0 ? (
          <Surface>
            <SectionHead
              title={
                finished.length ? "Nothing left to pay" : "No payments yet"
              }
              sub="Add a loan, bill or money you borrowed. Cashora shows when it is due and how much to set aside each day."
            />
            <button
              type="button"
              onClick={() => setDialog({ type: "form" })}
              className="btn-expense min-h-13 w-full cursor-pointer rounded-2xl font-semibold text-white"
            >
              Add a payment
            </button>
          </Surface>
        ) : (
          <>
            <ul className="space-y-4">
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

            <Surface>
              <SectionHead
                title="Never miss one"
                sub="Your phone's calendar alerts you 3 days before and on the due date."
              />
              <button
                type="button"
                onClick={() => {
                  setCalendarError("");
                  sendPaymentsToCalendar(state.payments).catch(() =>
                    setCalendarError(
                      "The reminders couldn't be created. Try again.",
                    ),
                  );
                }}
                className="min-h-12 w-full cursor-pointer rounded-xl bg-[var(--color-mist)] px-3 text-sm font-semibold"
              >
                Add reminders to calendar
              </button>
              {calendarError && (
                <p role="alert" className="mt-2 text-sm text-red-700">
                  {calendarError}
                </p>
              )}
            </Surface>
          </>
        )}

        {history.length > 0 && (
          <Surface>
            <SectionHead title="Paid" />
            <ul className="-mt-2 -mb-3 divide-y divide-[var(--color-mist)]">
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
                              `Undo this payment for “${payment.name}”? The expense it logged will be removed.`,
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
      </div>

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
  const repeats =
    payment.repeat === "monthly"
      ? "every month"
      : payment.repeat === "weekly"
        ? "every week"
        : "one time";
  const left = payment.paymentsLeft;

  return (
    <Surface as="li">
      <div className="flex items-start gap-3">
        <DateChip dayId={payment.dueDate} urgent={urgent} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="break-words text-lg font-semibold leading-snug">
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
          <p className="text-sm text-[var(--color-deep)]/75">
            {payment.kind}, {repeats}
          </p>
          {left ? (
            <p className="text-sm text-[var(--color-deep)]/75">
              {left} {left === 1 ? "payment" : "payments"} left,{" "}
              {formatPeso(left * payment.amount)} in total
            </p>
          ) : null}
        </div>
      </div>
      {payment.note && (
        <p className="mt-3 break-words text-sm">{payment.note}</p>
      )}
      <div className="mt-4 space-y-4">
        <div>
          <div className="mb-2 flex justify-between gap-3 text-sm">
            <span>{formatPeso(plan.setAside)} set aside</span>
            <span className="text-right font-semibold">
              {plan.remaining === 0
                ? "Ready to pay"
                : plan.daysLeft <= 0
                  ? `${formatPeso(plan.remaining)} still needed`
                  : plan.leftToday === 0
                    ? "Done for today"
                    : plan.daysLeft === 1
                      ? `${formatPeso(plan.leftToday)} needed today`
                      : `${formatPeso(plan.perDay)} a day`}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-[var(--color-mist)]">
            <div
              className="grow h-full rounded-full bg-[image:var(--grad-blue)]"
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onSetAside}
            disabled={plan.remaining === 0}
            className="btn-save min-h-12 cursor-pointer rounded-xl text-sm font-semibold text-white disabled:cursor-default"
          >
            Set aside
          </button>
          <button
            type="button"
            onClick={onPaid}
            className="btn-expense min-h-12 cursor-pointer rounded-xl text-sm font-semibold text-white"
          >
            Mark as paid
          </button>
        </div>
        <div className="-mb-3 -mt-2 grid grid-cols-2 gap-3 text-sm font-semibold">
          <button
            type="button"
            onClick={onEdit}
            aria-label={`Edit ${payment.name}`}
            className="min-h-11 cursor-pointer"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={onDelete}
            aria-label={`Delete ${payment.name}`}
            className="min-h-11 cursor-pointer text-red-700"
          >
            Delete
          </button>
        </div>
      </div>
    </Surface>
  );
}
