"use client";

import { useState } from "react";
import { formatPeso, parsePeso } from "@/lib/utils";
import { Modal } from "./Modal";

type Props = {
  open: boolean;
  onClose: () => void;
  onSubmit: (amount: number) => void;
  initialAmount?: number;
  /** Already spent and saved today. */
  committed?: number;
  title?: string;
  helper?: string;
};

export function StartingCashModal({
  open,
  onClose,
  title = "Starting cash",
  ...form
}: Props) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <StartingCashForm onClose={onClose} {...form} />
    </Modal>
  );
}

/** Mounted each time the modal opens, so it shows the current amount. */
function StartingCashForm({
  onClose,
  onSubmit,
  initialAmount = 500,
  committed = 0,
  helper = "How much cash do you have with you right now?",
}: Omit<Props, "open" | "title">) {
  const [amount, setAmount] = useState(String(initialAmount || ""));
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = parsePeso(amount);
    if (value === null) {
      setError("Enter your starting cash.");
      return;
    }
    if (value < committed && !warning) {
      setError("");
      setWarning(
        `You already logged ${formatPeso(committed)} in spending and savings today, so this would leave you below zero. Check the amount, or save it anyway.`
      );
      return;
    }
    onSubmit(value);
    onClose();
  }

  return (
    <>
      <p className="mb-4 text-sm text-[var(--color-deep)]/75">{helper}</p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-sm text-[var(--color-deep)]/75">
            Amount (₱)
          </span>
          <input
            inputMode="decimal"
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              setError("");
              setWarning("");
            }}
            placeholder="e.g. 500"
            className="w-full rounded-2xl border border-[var(--color-deep)]/15 bg-[var(--color-cream)] px-4 py-3 text-2xl font-semibold text-[var(--color-deep)] outline-none focus:border-[var(--color-soft)]"
          />
        </label>
        {(error || warning) && (
          <p role="alert" className="text-sm text-red-700">
            {error || warning}
          </p>
        )}
        <button
          type="submit"
          className="btn-save w-full cursor-pointer rounded-2xl py-3.5 text-base font-semibold text-white"
        >
          {warning ? "Save anyway" : "Start today"}
        </button>
      </form>
    </>
  );
}
