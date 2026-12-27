"use client";

import { useState } from "react";
import {
  MarkPaidModal,
  PaymentFormModal,
  SetAsideModal,
} from "@/components/PaymentForms";
import { heroAction, PageHero } from "@/components/PageHero";
import { Modal } from "@/components/Modal";
import { PaymentRow, paymentStatus } from "@/components/PaymentRow";
import type { SwipeSide } from "@/components/ui/SwipeRow";
import { SectionHead, Surface } from "@/components/ui/Surface";
import { useCashora } from "@/context/CashoraContext";
import { sendPaymentsToCalendar } from "@/lib/calendar";
import {
  addDays,
  dueLabel,
  isPaidOff,
  openPayments,
  paymentPlan,
  type PaymentPlan,
  totalDueBy,
} from "@/lib/payments";
import type { Payment } from "@/lib/types";
import { formatLongDate, formatPeso, roundCents } from "@/lib/utils";

type Dialog = { type: "form" | "setAside" | "paid" | "details"; id?: string };

export default function PaymentsPage() {
  const { ready, state, today, deletePayment, archivePayment, undoPayment } =
    useCashora();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [swiped, setSwiped] = useState<{
    id: string;
    side: SwipeSide;
  } | null>(null);
  const [showArchived, setShowArchived] = useState(false);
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
  const archived = state.payments.filter((p) => p.archivedAt && !isPaidOff(p));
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
      close();
      deletePayment(payment.id);
    }
  }

  function toggleArchive(payment: Payment) {
    close();
    archivePayment(payment.id, !payment.archivedAt);
  }

  function renderRows(payments: Payment[]) {
    return (
      <ul className="divide-y divide-[var(--color-mist)] border-t border-[var(--color-mist)]">
        {payments.map((payment) => (
          <li key={payment.id}>
            <PaymentRow
              payment={payment}
              plan={paymentPlan(payment, state.transactions, today.dayId)}
              side={swiped?.id === payment.id ? swiped.side : null}
              onSwipe={(side) => setSwiped(side && { id: payment.id, side })}
              onOpen={() => setDialog({ type: "details", id: payment.id })}
              onSetAside={() => setDialog({ type: "setAside", id: payment.id })}
              onPaid={() => setDialog({ type: "paid", id: payment.id })}
              onArchive={() => toggleArchive(payment)}
              onDelete={() => confirmDelete(payment)}
            />
          </li>
        ))}
      </ul>
    );
  }

  const opened = picked("details");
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
            <Surface className="overflow-hidden">
              <div className="px-5 pt-5">
                <SectionHead
                  title="Upcoming"
                  sub="Swipe right to set aside or pay, left to archive or delete"
                />
              </div>
              {renderRows(open)}
            </Surface>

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

        {archived.length > 0 && (
          <Surface className="overflow-hidden">
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              aria-expanded={showArchived}
              className="flex min-h-14 w-full cursor-pointer items-center justify-between px-5 text-left text-lg font-semibold"
            >
              Archived ({archived.length})
              <span className="text-sm text-[#21669f]">
                {showArchived ? "Hide" : "Show"}
              </span>
            </button>
            {showArchived && renderRows(archived)}
          </Surface>
        )}
      </div>

      <Modal open={Boolean(opened)} title={opened?.name ?? ""} onClose={close}>
        {opened && (
          <PaymentDetails
            payment={opened}
            plan={paymentPlan(opened, state.transactions, today.dayId)}
            onSetAside={() => setDialog({ type: "setAside", id: opened.id })}
            onPaid={() => setDialog({ type: "paid", id: opened.id })}
            onEdit={() => setDialog({ type: "form", id: opened.id })}
            onArchive={() => toggleArchive(opened)}
            onDelete={() => confirmDelete(opened)}
          />
        )}
      </Modal>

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

function PaymentDetails({
  payment,
  plan,
  onSetAside,
  onPaid,
  onEdit,
  onArchive,
  onDelete,
}: {
  payment: Payment;
  plan: PaymentPlan;
  onSetAside: () => void;
  onPaid: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const percent = Math.min(100, (plan.setAside / payment.amount) * 100);
  const repeats =
    payment.repeat === "monthly"
      ? "every month"
      : payment.repeat === "weekly"
        ? "every week"
        : "one time";
  const left = payment.paymentsLeft;

  return (
    <div className="space-y-4">
      <div>
        <p className="text-3xl font-bold tabular-nums">
          {formatPeso(payment.amount)}
        </p>
        <p className="text-sm">
          <strong className="font-semibold">{dueLabel(plan.daysLeft)}</strong>,{" "}
          {formatLongDate(payment.dueDate)}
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
      {payment.note && (
        <p className="break-words rounded-xl bg-[var(--color-mist)] px-4 py-3 text-sm">
          {payment.note}
        </p>
      )}
      <div>
        <div className="mb-2 flex justify-between gap-3 text-sm">
          <span>{formatPeso(plan.setAside)} set aside</span>
          <span className="text-right font-semibold">
            {paymentStatus(plan)}
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-[var(--color-mist)]">
          <div
            className="grow h-full rounded-full bg-[image:var(--grad-blue)]"
            style={{ width: `${percent}%` }}
          />
        </div>
      </div>
      {!payment.archivedAt && (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onSetAside}
            disabled={plan.remaining === 0}
            className="btn-save min-h-12 cursor-pointer rounded-xl font-semibold text-white disabled:cursor-default"
          >
            Set aside
          </button>
          <button
            type="button"
            onClick={onPaid}
            className="btn-expense min-h-12 cursor-pointer rounded-xl font-semibold text-white"
          >
            Mark as paid
          </button>
        </div>
      )}
      <div className="grid grid-cols-3 gap-3 text-sm font-semibold">
        <button
          type="button"
          onClick={onEdit}
          className="min-h-11 cursor-pointer rounded-xl bg-[var(--color-mist)]"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onArchive}
          className="min-h-11 cursor-pointer rounded-xl bg-[var(--color-tan)] text-[#4f2f1a]"
        >
          {payment.archivedAt ? "Restore" : "Archive"}
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="min-h-11 cursor-pointer rounded-xl bg-red-50 text-red-700"
        >
          Delete
        </button>
      </div>
    </div>
  );
}
