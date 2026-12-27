"use client";

import { useState } from "react";
import { useCashora } from "@/context/CashoraContext";
import { EXPENSE_CATEGORIES, type ExpenseCategory } from "@/lib/types";
import { overCashMessage, parsePeso } from "@/lib/utils";
import { Modal } from "./Modal";
import { NewDayField } from "./NewDayField";

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: {
    amount: number;
    category: ExpenseCategory;
    note?: string;
    startingCash?: number;
  }) => boolean;
};

export function AddExpenseModal({ open, onClose, onSubmit }: Props) {
  const { state, today } = useCashora();
  const needsStart = !today.hasDay;
  const [start, setStart] = useState<string | null>(null);
  const startText = start ?? String(state.prefs.defaultStartingCash || "");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory>("Snack");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  function clearMessages() {
    setError("");
    setWarning("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = parsePeso(amount);
    if (value === null) {
      setError("Enter an amount above zero, like 50 or 10.50.");
      return;
    }
    const startingCash = needsStart ? parsePeso(startText) : undefined;
    if (startingCash === null) {
      setError("Enter your starting cash for today.");
      return;
    }
    const over = overCashMessage(value, startingCash ?? today.safeToSpend);
    if (over && !warning) {
      setError("");
      setWarning(over);
      return;
    }
    const saved = onSubmit({
      amount: value,
      category,
      note: note.trim() || undefined,
      startingCash,
    });
    if (!saved) {
      setWarning("");
      setError("It's a new day. Check today's starting cash, then save again.");
      return;
    }
    setAmount("");
    setNote("");
    setStart(null);
    clearMessages();
    onClose();
  }

  return (
    <Modal open={open} title="Add expense" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {needsStart && (
          <NewDayField
            value={startText}
            onChange={(v) => {
              setStart(v);
              clearMessages();
            }}
          />
        )}
        <label className="block">
          <span className="mb-1 block text-sm text-[var(--color-deep)]/70">
            Amount (₱)
          </span>
          <input
            inputMode="decimal"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              clearMessages();
            }}
            placeholder="e.g. 50"
            className="w-full rounded-2xl border border-[var(--color-deep)]/15 bg-[var(--color-cream)] px-4 py-3 text-2xl font-semibold text-[var(--color-deep)] outline-none focus:border-[var(--color-brown)]"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm text-[var(--color-deep)]/70">
            Category
          </span>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
            className="w-full cursor-pointer rounded-2xl border border-[var(--color-deep)]/15 bg-[var(--color-cream)] px-4 py-3 text-[var(--color-deep)] outline-none"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm text-[var(--color-deep)]/70">
            Note (optional)
          </span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What was it?"
            className="w-full rounded-2xl border border-[var(--color-deep)]/15 bg-[var(--color-cream)] px-4 py-3 text-[var(--color-deep)] outline-none"
          />
        </label>
        {(error || warning) && (
          <p role="alert" className="text-sm text-red-700">
            {error || warning}
          </p>
        )}
        <button
          type="submit"
          className="btn-expense w-full cursor-pointer rounded-2xl py-3.5 text-base font-semibold text-white"
        >
          {warning ? "Save anyway" : "Save expense"}
        </button>
      </form>
    </Modal>
  );
}
