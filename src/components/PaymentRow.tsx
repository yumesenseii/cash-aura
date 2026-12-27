"use client";

import {
  ArchiveIcon,
  PaidIcon,
  RestoreIcon,
  SaveIcon,
  TrashIcon,
} from "@/components/ui/ActionIcons";
import { DateChip } from "@/components/ui/DateChip";
import {
  SwipeRow,
  type SwipeAction,
  type SwipeSide,
} from "@/components/ui/SwipeRow";
import { dueLabel, type PaymentPlan } from "@/lib/payments";
import type { Payment } from "@/lib/types";
import { formatPeso } from "@/lib/utils";

/** One short line about the money still needed. */
export function paymentStatus(plan: PaymentPlan): string {
  if (plan.remaining === 0) return "Ready to pay";
  if (plan.daysLeft <= 0) return `${formatPeso(plan.remaining)} still needed`;
  if (plan.leftToday === 0) return "Done for today";
  if (plan.daysLeft === 1) return `${formatPeso(plan.leftToday)} needed today`;
  return `Save ${formatPeso(plan.perDay)} a day`;
}

export function PaymentRow({
  payment,
  plan,
  side,
  onSwipe,
  onOpen,
  onSetAside,
  onPaid,
  onArchive,
  onDelete,
}: {
  payment: Payment;
  plan: PaymentPlan;
  side: SwipeSide;
  onSwipe: (side: SwipeSide) => void;
  onOpen: () => void;
  onSetAside: () => void;
  onPaid: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const archived = Boolean(payment.archivedAt);
  const urgent = !archived && plan.daysLeft <= 3;
  const payActions: SwipeAction[] = [];
  if (!archived && plan.remaining > 0) {
    payActions.push({
      label: "Set aside",
      icon: <SaveIcon />,
      color: "#1f659c",
      onClick: onSetAside,
    });
  }
  if (!archived) {
    payActions.push({
      label: "Paid",
      icon: <PaidIcon />,
      color: "var(--color-brown)",
      onClick: onPaid,
    });
  }

  return (
    <SwipeRow
      side={side}
      onSideChange={onSwipe}
      rightActions={payActions}
      leftActions={[
        {
          label: archived ? "Restore" : "Archive",
          icon: archived ? <RestoreIcon /> : <ArchiveIcon />,
          color: "#4d6a82",
          onClick: onArchive,
        },
        {
          label: "Delete",
          icon: <TrashIcon />,
          color: "#b3261e",
          onClick: onDelete,
        },
      ]}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${payment.name}`}
        className="flex w-full cursor-pointer items-center gap-3 px-5 py-3 text-left"
      >
        <DateChip dayId={payment.dueDate} urgent={urgent} />
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="truncate font-semibold">{payment.name}</span>
            <span className="shrink-0 font-bold tabular-nums">
              {formatPeso(payment.amount)}
            </span>
          </span>
          <span
            className={`block truncate text-sm ${
              urgent ? "font-semibold text-[var(--color-brown)]" : ""
            }`}
          >
            {archived ? "Archived" : dueLabel(plan.daysLeft)}
          </span>
          {!archived && (
            <span className="block truncate text-[13px] text-[var(--color-deep)]/75">
              {paymentStatus(plan)}
            </span>
          )}
        </span>
      </button>
    </SwipeRow>
  );
}
