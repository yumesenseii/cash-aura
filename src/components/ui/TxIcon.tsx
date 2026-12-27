import type { Transaction } from "@/lib/types";
import { mapToHistoryBucket } from "@/lib/utils";

const PATHS: Record<ReturnType<typeof mapToHistoryBucket>, string> = {
  Food: "M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 3v18M17 21V3c-2 1.5-3 4-3 7v3h3",
  Transportation:
    "M6 5h12a2 2 0 0 1 2 2v9H4V7a2 2 0 0 1 2-2ZM4 11h16M7 16v3M17 16v3",
  School: "M3 9l9-4 9 4-9 4-9-4ZM7 11v5c3 2 7 2 10 0v-5",
  Personal: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20c1-4 4-5 7-5s6 1 7 5",
  Entertainment: "M4 8h16v9H4zM8 8l2-4M14 8l2-4M10 11v3l3-1.5z",
  Bills: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6",
  Shopping: "M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1",
  Savings: "M4 8h16v11H4zM4 8l12-4v4M12 11v5M9.5 13.5h5",
  Others: "M6 12h.01M12 12h.01M18 12h.01",
};

export function TxIcon({ tx }: { tx: Transaction }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke={
        tx.type === "expense" ? "var(--color-brown)" : "var(--color-deep)"
      }
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={PATHS[mapToHistoryBucket(tx)]} />
    </svg>
  );
}
