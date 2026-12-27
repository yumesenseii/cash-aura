"use client";

import { SectionHead, Surface, textAction } from "@/components/ui/Surface";

type Props = {
  open: boolean;
  onDone: () => void;
  onAddExpense: () => void;
  onLater: () => void;
};

export function DailyCashCheck({ open, onDone, onAddExpense, onLater }: Props) {
  if (!open) return null;

  return (
    <Surface>
      <SectionHead
        title="Daily Cash Check"
        sub="Did you log everything today?"
        action={
          <button type="button" onClick={onLater} className={textAction}>
            Later
          </button>
        }
      />
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={onAddExpense}
          className="min-h-12 cursor-pointer rounded-xl bg-[var(--color-tan)] px-2 text-sm font-semibold text-[#4f2f1a]"
        >
          Add missing
        </button>
        <button
          type="button"
          onClick={onDone}
          className="btn-save min-h-12 cursor-pointer rounded-xl px-2 text-sm font-semibold text-white"
        >
          I&apos;m done
        </button>
      </div>
    </Surface>
  );
}
