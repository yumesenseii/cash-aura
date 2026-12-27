"use client";

import { useState } from "react";
import { useCashora } from "@/context/CashoraContext";
import { paymentPlan } from "@/lib/payments";
import {
  PAYMENT_KINDS,
  type Payment,
  type PaymentKind,
  type PaymentRepeat,
} from "@/lib/types";
import {
  formatLongDate,
  formatPeso,
  overCashMessage,
  parsePeso,
  roundCents,
} from "@/lib/utils";
import { Modal } from "./Modal";
import { NewDayField } from "./NewDayField";

const label = "mb-1 block text-sm font-medium text-[var(--color-deep)]";
const NEW_DAY = "It's a new day. Check today's starting cash, then save again.";

function Message({ children }: { children: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="text-sm text-red-700">
      {children}
    </p>
  );
}

export function PaymentFormModal({
  open,
  payment,
  onClose,
}: {
  open: boolean;
  payment?: Payment;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      title={payment ? "Edit payment" : "Add a payment"}
      onClose={onClose}
    >
      <PaymentForm payment={payment} onClose={onClose} />
    </Modal>
  );
}

function PaymentForm({
  payment,
  onClose,
}: {
  payment?: Payment;
  onClose: () => void;
}) {
  const { state, today, addPayment, updatePayment } = useCashora();
  const [name, setName] = useState(payment?.name ?? "");
  const [kind, setKind] = useState<PaymentKind>(payment?.kind ?? "Loan");
  const [amount, setAmount] = useState(payment ? String(payment.amount) : "");
  const [dueDate, setDueDate] = useState(payment?.dueDate ?? "");
  const [repeat, setRepeat] = useState<PaymentRepeat>(
    payment?.repeat ?? "none"
  );
  const [count, setCount] = useState(payment?.paymentsLeft?.toString() ?? "");
  const [note, setNote] = useState(payment?.note ?? "");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = parsePeso(amount);
    const paymentsLeft = Number(count);
    if (!name.trim()) return setError("Give this payment a name.");
    if (value === null) return setError("Enter the amount to pay.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      return setError("Choose the due date.");
    }
    if (
      repeat !== "none" &&
      count.trim() &&
      (!Number.isInteger(paymentsLeft) || paymentsLeft < 1 || paymentsLeft > 999)
    ) {
      return setError("Payments left should be a whole number, like 6.");
    }
    const setAside = payment
      ? paymentPlan(payment, state.transactions, today.dayId).setAside
      : 0;
    if (value < setAside) {
      return setError(
        `You already set aside ${formatPeso(setAside)} for this. Enter that or more, or edit those savings in History.`
      );
    }
    const input = {
      name: name.trim(),
      kind,
      amount: value,
      dueDate,
      repeat,
      paymentsLeft:
        repeat !== "none" && count.trim() ? paymentsLeft : undefined,
      note: note.trim() || undefined,
    };
    if (payment) updatePayment(payment.id, input);
    else addPayment(input);
    onClose();
  }

  return (
    <form
      onSubmit={handleSubmit}
      onChange={() => setError("")}
      className="space-y-4"
      noValidate
    >
      <label className="block">
        <span className={label}>What do you need to pay?</span>
        <input
          className="field"
          value={name}
          maxLength={50}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Phone loan"
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="block min-w-0">
          <span className={label}>Amount (₱)</span>
          <input
            className="field"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 900"
          />
        </label>
        <label className="block min-w-0">
          <span className={label}>Due date</span>
          <input
            className="field min-h-[3.1rem] min-w-0 appearance-none"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
          />
        </label>
        <label className="block min-w-0">
          <span className={label}>Type</span>
          <select
            className="field"
            value={kind}
            onChange={(e) => setKind(e.target.value as PaymentKind)}
          >
            {PAYMENT_KINDS.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label className="block min-w-0">
          <span className={label}>Repeats</span>
          <select
            className="field"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as PaymentRepeat)}
          >
            <option value="none">Just once</option>
            <option value="monthly">Every month</option>
            <option value="weekly">Every week</option>
          </select>
        </label>
      </div>
      {repeat !== "none" && (
        <label className="block">
          <span className={label}>
            How many payments are left? (blank if it has no end)
          </span>
          <input
            className="field"
            inputMode="numeric"
            value={count}
            onChange={(e) => setCount(e.target.value)}
            placeholder="e.g. 6"
          />
        </label>
      )}
      <label className="block">
        <span className={label}>Note (optional)</span>
        <input
          className="field"
          value={note}
          maxLength={120}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Pay at the branch"
        />
      </label>
      <Message>{error}</Message>
      <button
        type="submit"
        className="btn-expense w-full cursor-pointer rounded-2xl py-3.5 font-semibold text-white"
      >
        {payment ? "Save changes" : "Add payment"}
      </button>
    </form>
  );
}

export function SetAsideModal({
  payment,
  onClose,
}: {
  payment?: Payment;
  onClose: () => void;
}) {
  return (
    <Modal open={Boolean(payment)} title="Set money aside" onClose={onClose}>
      {payment && <SetAsideForm payment={payment} onClose={onClose} />}
    </Modal>
  );
}

function SetAsideForm({
  payment,
  onClose,
}: {
  payment: Payment;
  onClose: () => void;
}) {
  const { state, today, setAsideForPayment } = useCashora();
  const plan = paymentPlan(payment, state.transactions, today.dayId);
  const needsStart = !today.hasDay;
  const [start, setStart] = useState(
    String(state.prefs.defaultStartingCash || "")
  );
  const [amount, setAmount] = useState(String(plan.leftToday || ""));
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = parsePeso(amount);
    if (value === null) return setError("Enter an amount, like 100.");
    const startingCash = needsStart ? parsePeso(start) : undefined;
    if (startingCash === null) {
      return setError("Enter your starting cash for today.");
    }
    if (value > plan.remaining) {
      return setError(`This only needs ${formatPeso(plan.remaining)} more.`);
    }
    const cashLeft = startingCash ?? today.safeToSpend;
    if (value > cashLeft) {
      return setError(
        cashLeft > 0
          ? `You have ${formatPeso(cashLeft)} left today. Enter that or less.`
          : "You have no cash left to set aside today."
      );
    }
    if (
      !setAsideForPayment({ paymentId: payment.id, amount: value, startingCash })
    ) {
      return setError(NEW_DAY);
    }
    onClose();
  }

  return (
    <form
      onSubmit={handleSubmit}
      onChange={() => setError("")}
      className="space-y-4"
    >
      <p className="text-sm">
        {payment.name} needs {formatPeso(plan.remaining)} more by{" "}
        {formatLongDate(payment.dueDate)}. What you set aside leaves Safe to
        Spend.
      </p>
      {needsStart && <NewDayField value={start} onChange={setStart} />}
      <label className="block">
        <span className={label}>Amount (₱)</span>
        <input
          className="field text-2xl font-semibold"
          inputMode="decimal"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
      </label>
      <Message>{error}</Message>
      <button
        type="submit"
        className="btn-save w-full cursor-pointer rounded-2xl py-3.5 font-semibold text-white"
      >
        Set aside
      </button>
    </form>
  );
}

export function MarkPaidModal({
  payment,
  onClose,
}: {
  payment?: Payment;
  onClose: () => void;
}) {
  return (
    <Modal open={Boolean(payment)} title="Mark as paid" onClose={onClose}>
      {payment && <MarkPaidForm payment={payment} onClose={onClose} />}
    </Modal>
  );
}

function MarkPaidForm({
  payment,
  onClose,
}: {
  payment: Payment;
  onClose: () => void;
}) {
  const { state, today, payPayment } = useCashora();
  const { setAside, remaining } = paymentPlan(
    payment,
    state.transactions,
    today.dayId
  );
  const [fromCash, setFromCash] = useState(true);
  const needsStart = fromCash && remaining > 0 && !today.hasDay;
  const [start, setStart] = useState(
    String(state.prefs.defaultStartingCash || "")
  );
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const startingCash = needsStart ? parsePeso(start) : undefined;
    if (startingCash === null) {
      return setError("Enter your starting cash for today.");
    }
    const over =
      fromCash && remaining > 0
        ? overCashMessage(remaining, startingCash ?? today.safeToSpend)
        : null;
    if (over && !warning) return setWarning(over);
    if (!payPayment({ paymentId: payment.id, fromCash, startingCash })) {
      setWarning("");
      return setError(NEW_DAY);
    }
    onClose();
  }

  return (
    <form
      onSubmit={handleSubmit}
      onChange={() => setError("")}
      className="space-y-4"
    >
      <div>
        <p className="font-semibold">{payment.name}</p>
        <p className="text-3xl font-bold tabular-nums">
          {formatPeso(payment.amount)}
        </p>
        <p className="mt-1 text-sm">Due {formatLongDate(payment.dueDate)}</p>
      </div>
      {setAside > 0 && (
        <p className="rounded-xl bg-[var(--color-mist)] px-3 py-2 text-sm">
          {remaining > 0
            ? `${formatPeso(Math.min(setAside, payment.amount))} comes from money you set aside. ${formatPeso(roundCents(remaining))} is left to cover.`
            : "The money you set aside covers all of it."}
        </p>
      )}
      {remaining > 0 && (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] border-[#c9d8e6] p-3 text-sm">
          <input
            type="checkbox"
            checked={fromCash}
            onChange={(e) => {
              setFromCash(e.target.checked);
              setWarning("");
              setError("");
            }}
            className="mt-0.5 h-5 w-5 accent-[var(--color-deep)]"
          />
          <span>
            Take {formatPeso(remaining)} from today&apos;s cash. Turn this off
            if you paid another way, like GCash or a bank.
          </span>
        </label>
      )}
      {needsStart && <NewDayField value={start} onChange={setStart} />}
      <Message>{error || warning}</Message>
      <button
        type="submit"
        className="btn-expense w-full cursor-pointer rounded-2xl py-3.5 font-semibold text-white"
      >
        {warning ? "Mark as paid anyway" : "Mark as paid"}
      </button>
    </form>
  );
}
