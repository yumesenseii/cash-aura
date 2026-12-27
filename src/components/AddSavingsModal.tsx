"use client";

import { useState } from "react";
import { useCashora } from "@/context/CashoraContext";
import type { Goal } from "@/lib/types";
import { formatPeso, parsePeso } from "@/lib/utils";
import { Modal } from "./Modal";
import { NewDayField } from "./NewDayField";

type Props = {
  open: boolean;
  onClose: () => void;
  goals: Goal[];
  preferredGoalId?: string;
  onSubmit: (input: {
    amount: number;
    note?: string;
    goalId?: string;
    startingCash?: number;
  }) => boolean;
};

export function AddSavingsModal({ open, onClose, ...form }: Props) {
  return (
    <Modal open={open} title="Add savings" onClose={onClose}>
      <SavingsForm onClose={onClose} {...form} />
    </Modal>
  );
}

/** Mounted each time the modal opens, so it always starts fresh. */
function SavingsForm({
  onClose,
  goals,
  preferredGoalId,
  onSubmit,
}: Omit<Props, "open">) {
  const { state, today } = useCashora();
  const needsStart = !today.hasDay;
  const [start, setStart] = useState(
    String(state.prefs.defaultStartingCash || "")
  );
  const [amount, setAmount] = useState("");
  const [goalId, setGoalId] = useState(preferredGoalId || goals[0]?.id || "");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = parsePeso(amount);
    if (value === null) {
      setError("Enter an amount above zero, like 100 or 20.50.");
      return;
    }
    const startingCash = needsStart ? parsePeso(start) : undefined;
    if (startingCash === null) {
      setError("Enter your starting cash for today.");
      return;
    }
    const cashLeft = startingCash ?? today.safeToSpend;
    if (value > cashLeft) {
      setError(
        cashLeft > 0
          ? `You have ${formatPeso(cashLeft)} left today. Enter that or less.`
          : "You have no cash left to save today."
      );
      return;
    }
    const saved = onSubmit({
      amount: value,
      note: note.trim() || undefined,
      goalId: goalId || undefined,
      startingCash,
    });
    if (!saved) {
      setError("It's a new day. Check today's starting cash, then save again.");
      return;
    }
    onClose();
  }

  return (
    <>
      <p className="mb-4 text-sm text-[var(--color-deep)]/75">
        Set aside money early — future you will thank you.
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        {needsStart && <NewDayField value={start} onChange={setStart} />}
        <label className="block">
          <span className="mb-1 block text-sm text-[var(--color-deep)]/75">
            Amount (₱)
          </span>
          <input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="e.g. 100"
            className="w-full rounded-2xl border border-[var(--color-deep)]/15 bg-[var(--color-cream)] px-4 py-3 text-2xl font-semibold text-[var(--color-deep)] outline-none focus:border-[var(--color-soft)]"
          />
        </label>
        {goals.length > 0 && (
          <label className="block">
            <span className="mb-1 block text-sm text-[var(--color-deep)]/75">
              Toward goal
            </span>
            <select
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="w-full cursor-pointer rounded-2xl border border-[var(--color-deep)]/15 bg-[var(--color-cream)] px-4 py-3 text-[var(--color-deep)] outline-none"
            >
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block">
          <span className="mb-1 block text-sm text-[var(--color-deep)]/75">
            Note (optional)
          </span>
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Savings First"
            className="w-full rounded-2xl border border-[var(--color-deep)]/15 bg-[var(--color-cream)] px-4 py-3 text-[var(--color-deep)] outline-none"
          />
        </label>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button
          type="submit"
          className="btn-save w-full cursor-pointer rounded-2xl py-3.5 text-base font-semibold text-white"
        >
          Save this amount
        </button>
      </form>
    </>
  );
}
