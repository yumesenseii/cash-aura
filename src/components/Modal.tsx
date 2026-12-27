"use client";

import { useEffect, useId, type ReactNode } from "react";
import { createPortal } from "react-dom";

type ModalProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
};

export function Modal({ open, title, onClose, children }: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  // Drawn over the whole screen, tab bar included.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center text-[var(--color-deep)] sm:items-center sm:p-4">
      <button
        type="button"
        className="veil-in absolute inset-0 cursor-pointer bg-[#0c2c4d]/60 backdrop-blur-[2px] active:!transform-none"
        aria-label="Close"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="surface-card sheet-in relative z-10 flex max-h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl shadow-[var(--shadow-lift)]"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--color-mist)] px-5 py-3">
          <h2
            id={titleId}
            className="font-[family-name:var(--font-display)] text-lg font-semibold text-[var(--color-deep)]"
          >
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer min-h-11 rounded-xl bg-[var(--color-mist)] px-4 text-sm font-semibold"
          >
            Close
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 [-webkit-overflow-scrolling:touch]">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}
